#!/usr/bin/env python3
"""PRODUCTION deploy for the DFS Collective Promos MCP worker - STAGED, NOT RUN.

Prepared 2026-12-28 (WS7). This file has never deployed anything. It is
the production counterpart of the staging deploy at
~/workspace/brainrot-dfs-collective/mcp-server/worker-staging/deploy.py
and it does not modify, replace, or interfere with that staging worker
(script `dfs-mcp-staging`) or its daily collector cron in any way.

Recommended production hostname (HOSTNAME-DECISION.md in this folder):
    script name:  dfs-mcp
    endpoint:     https://dfs-mcp.jzeichner.workers.dev  (POST / or /mcp)
    registry:     app.classactionhero/dfs, remote .../mcp
If the owner picks an alternative hostname, change SCRIPT_NAME /
EXPECTED_HOST here and the hostname in server.json + README.md before
running; a custom domain (alternatives B/C) is attached to this same
Worker afterwards, it is not a different deploy.

What the production build does, on top of the staging worker:
  1. Regenerates the staging worker.js snapshot via the staging
     build_worker.py (the exact step the daily cron already runs), so
     production ships the freshest collector data.
  2. Applies the production substitutions below to a COPY
     (worker-prod.js in this folder): staging flags off, version
     1.0.0, production transport/user-agent labels. The staging
     worker.js and worker-template.js are never edited.
  3. Injects the real discovery documents (the launch gate in
     E-reach/dfs/REACH.md: on staging, /llms.txt, /server-card and
     /.well-known/ai-catalog.json all return the index JSON). The
     payloads are read from llms.txt, server-card.json and
     ai-catalog.json in this folder at build time.
  4. Uploads script `dfs-mcp` via the Cloudflare Workers Scripts API
     (same surrogate-credential pattern as staging deploy.py),
     including the API_TIERS service binding (the chassis 1042 key
     funnel fix), and enables its workers.dev subdomain.

Safety gates:
  - Default mode is --dry-run: builds worker-prod.js and stops. No
    network calls except none at all.
  - A real deploy requires BOTH `--deploy` AND the environment
    variable DFS_PROD_LAUNCH_APPROVED=1, which is set only after
    The owner makes the launch call recorded in WS7-RECEIPT.md.
  - No DNS changes, no custom domain, no cron changes. Since
    2026-12-29 the upload also carries the ToolStats Durable Object
    binding (migration on first deploy) and sets the ADMIN_SECRET
    worker secret from ~/.config/dfs-mcp-admin-secret.

Usage:
    python3 deploy-prod.py            # dry-run build only
    DFS_PROD_LAUNCH_APPROVED=1 python3 deploy-prod.py --deploy
"""
import io
import json
import os
import re
import subprocess
import sys
import urllib.request
import uuid

HERE = os.path.dirname(os.path.abspath(__file__))
STAGING_DIR = os.path.expanduser(
    "~/workspace/brainrot-dfs-collective/mcp-server/worker-staging")

ACCOUNT_ID = "e8ad89a2576096f90b76be3f8f562dbf"  # same account as staging
SCRIPT_NAME = "dfs-mcp"
EXPECTED_HOST = "dfs-mcp.jzeichner.workers.dev"
BASE = "https://api.cloudflare.com/client/v4"

# (old, new, expected_count) - the build fails loudly if the staging
# worker drifts from any of these, rather than shipping a half-flipped
# production worker.
SUBSTITUTIONS = [
    ("Cloudflare Workers STAGING port",
     "Cloudflare Workers production port", 1),
    ('transport: "workers-staging"',
     'transport: "workers-production"', 1),
    ("dfs-collective-promos-mcp/0.1 (staging)",
     "dfs-collective-promos-mcp/1.0 (production)", 1),
    ('title: "DFS Collective Promos (staging)", version: "0.1.0-staging"',
     'title: "DFS Collective Promos", version: "1.0.0"', 1),
    ('{ ok: true, server: "dfs-collective-promos", staging: true }',
     '{ ok: true, server: "dfs-collective-promos", production: true, '
     'version: "1.0.0" }', 1),
    ("        staging: true,",
     "        production: true,", 1),
    ('"Staging endpoint for the Dec 27 DFS Collective MCP bundle. '
     'Promo data is a build-time snapshot; freshness flags are '
     'computed live at answer time."',
     '"DFS Collective MCP bundle. Promo data is a build-time snapshot '
     'refreshed daily by the collector; freshness flags are computed '
     'live at answer time. Discovery: /llms.txt, /server-card, '
     '/.well-known/ai-catalog.json."', 1),
]

DISCOVERY_CONST = '''
// ---------- Production discovery documents (injected by deploy-prod.py) ----------
// Real SEP-2127 card, AI catalog, and llms.txt. On staging these routes
// fall through to the index JSON (E-reach/dfs/REACH.md launch gate);
// production serves the documents staged in dfs-prod-prep/.
const PROD_LLMS = /*__PROD_LLMS__*/null;
const PROD_CARD = /*__PROD_CARD__*/null;
const PROD_CATALOG = /*__PROD_CATALOG__*/null;
// SEO pass 2026-12-30: crawler directives + sitemap + the
// well-known server-card path. Before this, /robots.txt and
// /sitemap.xml fell through to the index JSON and the well-known
// card path served the index JSON too. DFS has no HTML page, so
// the sitemap lists only the machine-readable public surfaces.
const PROD_ROBOTS = /*__PROD_ROBOTS__*/null;
const PROD_SITEMAP = /*__PROD_SITEMAP__*/null;
'''

DISCOVERY_ROUTES = '''
    if (request.method === "GET" && url.pathname === "/llms.txt") {
      return new Response(PROD_LLMS, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" } });
    }
    if (request.method === "GET" && (url.pathname === "/server-card" || url.pathname === "/mcp/server-card")) {
      return new Response(JSON.stringify(PROD_CARD, null, 2), { headers: { "Content-Type": "application/mcp-server-card+json", "Cache-Control": "public, max-age=3600" } });
    }
    if (request.method === "GET" && url.pathname === "/.well-known/ai-catalog.json") {
      return new Response(JSON.stringify(PROD_CATALOG, null, 2), { headers: { "Content-Type": "application/ai-catalog+json", "Cache-Control": "public, max-age=300" } });
    }
    if (request.method === "GET" && url.pathname === "/.well-known/mcp/server-card.json") {
      return new Response(JSON.stringify(PROD_CARD, null, 2), { headers: { "Content-Type": "application/mcp-server-card+json", "Cache-Control": "public, max-age=3600" } });
    }
    if (request.method === "GET" && url.pathname === "/robots.txt") {
      return new Response(PROD_ROBOTS, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" } });
    }
    if (request.method === "GET" && url.pathname === "/sitemap.xml") {
      return new Response(PROD_SITEMAP, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" } });
    }
'''

# Cloudflare content-signals preamble (the text the platform served
# for /robots.txt across the fleet before workers owned the route;
# preserved verbatim) + allow-all group + sitemap pointer.
ROBOTS_PREAMBLE = """# As a condition of accessing this website, you agree to abide by the following
# content signals:

# (a)  If a content-signal = yes, you may collect content for the corresponding
#      use.
# (b)  If a content-signal = no, you may not collect content for the
#      corresponding use.
# (c)  If the website operator does not include a content signal for a
#      corresponding use, the website operator neither grants nor restricts
#      permission via content signal with respect to the corresponding use.

# The content signals and their meanings are:

# search:   building a search index and providing search results (e.g., returning
#           hyperlinks and short excerpts from your website's contents). Search does not
#           include providing AI-generated search summaries.
# ai-input: inputting content into one or more AI models (e.g., retrieval
#           augmented generation, grounding, or other real-time taking of content for
#           generative AI search answers).
# ai-train: training or fine-tuning AI models.

# ANY RESTRICTIONS EXPRESSED VIA CONTENT SIGNALS ARE EXPRESS RESERVATIONS OF
# RIGHTS UNDER ARTICLE 4 OF THE EUROPEAN UNION DIRECTIVE 2019/790 ON COPYRIGHT
# AND RELATED RIGHTS IN THE DIGITAL SINGLE MARKET."""


def build_prod_worker():
    """Regenerate the staging snapshot, then build worker-prod.js."""
    subprocess.run([sys.executable, "build_worker.py"],
                   cwd=STAGING_DIR, check=True)
    with open(os.path.join(STAGING_DIR, "worker.js")) as f:
        src = f.read()
    for old, new, expected in SUBSTITUTIONS:
        count = src.count(old)
        if count != expected:
            raise SystemExit(
                f"BUILD FAILED: expected {expected} occurrence(s) of "
                f"{old[:60]!r}, found {count}. Staging worker has "
                "drifted; update SUBSTITUTIONS deliberately.")
        src = src.replace(old, new)
    if "staging: true" in src or "0.1.0-staging" in src:
        raise SystemExit("BUILD FAILED: staging markers remain in prod build")

    with open(os.path.join(HERE, "llms.txt")) as f:
        llms = f.read()
    with open(os.path.join(HERE, "server-card.json")) as f:
        card = json.load(f)
    with open(os.path.join(HERE, "ai-catalog.json")) as f:
        catalog = json.load(f)
    robots = (ROBOTS_PREAMBLE +
              "\n\nUser-agent: *\nAllow: /\n\n"
              f"Sitemap: https://{EXPECTED_HOST}/sitemap.xml\n")
    sm_paths = ["/", "/llms.txt", "/server-card",
                "/.well-known/mcp/server-card.json"]
    sm_rows = "\n".join(
        f"  <url><loc>https://{EXPECTED_HOST}{p}</loc></url>"
        for p in sm_paths)
    sitemap = ('<?xml version="1.0" encoding="UTF-8"?>\n'
               '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
               f"{sm_rows}\n</urlset>\n")
    consts = (DISCOVERY_CONST
              .replace("/*__PROD_LLMS__*/null", json.dumps(llms))
              .replace("/*__PROD_CARD__*/null", json.dumps(card))
              .replace("/*__PROD_CATALOG__*/null", json.dumps(catalog))
              .replace("/*__PROD_ROBOTS__*/null", json.dumps(robots))
              .replace("/*__PROD_SITEMAP__*/null", json.dumps(sitemap)))
    anchor = re.compile(r'const DATA_SNAPSHOT = "[^"]*";')
    src, n = anchor.subn(lambda m: m.group(0) + consts, src, count=1)
    if n != 1:
        raise SystemExit("BUILD FAILED: DATA_SNAPSHOT anchor not found")
    fetch_anchor = "    const url = new URL(request.url);"
    if src.count(fetch_anchor) != 1:
        raise SystemExit("BUILD FAILED: fetch URL anchor not unique")
    src = src.replace(fetch_anchor, fetch_anchor + DISCOVERY_ROUTES)

    out = os.path.join(HERE, "worker-prod.js")
    with open(out, "w") as f:
        f.write(src)
    print(f"worker-prod.js written: {len(src)} bytes -> {out}")
    return src


# --- Cloudflare API (same pattern as staging deploy.py) -------------------
sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request  # noqa: E402


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise RuntimeError("redirect refused")


def api(method, path, data=None, content_type="application/json"):
    url = BASE + path
    body = data if isinstance(data, bytes) else (
        json.dumps(data).encode() if data is not None else None)
    req = urllib.request.Request(url, data=body, method=method)
    if body:
        req.add_header("Content-Type", content_type)
    add_surrogate_to_request(req, "custom.cloudflare",
                             allowed_hosts=["api.cloudflare.com"])
    try:
        with urllib.request.build_opener(NoRedirect()).open(req, timeout=120) as r:
            raw = r.read().decode()
            try:
                return json.loads(raw)
            except json.JSONDecodeError:
                return {"success": r.status == 200, "_raw": raw[:200]}
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            return {"success": False, "_raw": raw[:200]}


def build_multipart(metadata, script_text):
    boundary = "----dfsproddeploy" + uuid.uuid4().hex
    buf = io.BytesIO()

    def part(name, filename, ctype, content: bytes):
        buf.write(f"--{boundary}\r\n".encode())
        disp = f'Content-Disposition: form-data; name="{name}"'
        if filename:
            disp += f'; filename="{filename}"'
        buf.write(disp.encode() + b"\r\n")
        buf.write(f"Content-Type: {ctype}\r\n\r\n".encode())
        buf.write(content)
        buf.write(b"\r\n")

    part("metadata", None, "application/json", json.dumps(metadata).encode())
    part("worker.js", "worker.js", "application/javascript+module",
         script_text.encode())
    buf.write(f"--{boundary}--\r\n".encode())
    return buf.getvalue(), f"multipart/form-data; boundary={boundary}"


def deploy(script_text):
    if "export default" not in script_text or "dfs-collective-promos" not in script_text:
        print("FAIL: worker-prod.js missing expected markers", file=sys.stderr)
        sys.exit(1)
    existing = api("GET", f"/accounts/{ACCOUNT_ID}/workers/scripts/{SCRIPT_NAME}")
    print("script already exists:" if existing.get("success")
          else "script is new (create)")
    metadata = {
        "main_module": "worker.js",
        "compatibility_date": "2025-01-01",
        "bindings": [
            {"type": "service", "name": "API_TIERS", "service": "cah-api-tiers"},
            # ToolStats Durable Object (fleet chassis pattern, added
            # 2026-12-29) backs /admin/tool-stats on production too.
            {"type": "durable_object_namespace", "name": "TOOL_STATS",
             "class_name": "ToolStats"},
        ],
        # First deploy with the class needs the migration; re-sending
        # it after the class exists trips Cloudflare error 10074, so on
        # failure we retry once without migrations.
        "migrations": {"new_sqlite_classes": ["ToolStats"]},
    }
    body, ctype = build_multipart(metadata, script_text)
    print("uploading worker script...")
    res = api("PUT", f"/accounts/{ACCOUNT_ID}/workers/scripts/{SCRIPT_NAME}",
              data=body, content_type=ctype)
    if not res.get("success"):
        print("upload with migration failed, retrying without migrations:",
              json.dumps(res)[:500])
        metadata.pop("migrations", None)
        body, ctype = build_multipart(metadata, script_text)
        res = api("PUT", f"/accounts/{ACCOUNT_ID}/workers/scripts/{SCRIPT_NAME}",
                  data=body, content_type=ctype)
    if not res.get("success"):
        print("UPLOAD FAILED:", json.dumps(res)[:2000], file=sys.stderr)
        sys.exit(1)
    print("script uploaded.")

    # ADMIN_SECRET worker secret from the per-server file the fleet
    # health check already reads (~/.config/dfs-mcp-admin-secret).
    # Value is never printed, only its length.
    secret_file = os.path.expanduser("~/.config/dfs-mcp-admin-secret")
    with open(secret_file) as f:
        secret_value = f.read().strip()
    assert len(secret_value) >= 32, "dfs admin secret file looks wrong"
    sres = api("PUT",
               f"/accounts/{ACCOUNT_ID}/workers/scripts/{SCRIPT_NAME}/secrets",
               data={"name": "ADMIN_SECRET", "text": secret_value,
                     "type": "secret_text"})
    print("secret ADMIN_SECRET set:", bool(sres.get("success")),
          "len", len(secret_value))
    if not sres.get("success"):
        print("SECRET SET FAILED:", json.dumps(sres)[:1000], file=sys.stderr)
        sys.exit(1)
    sub = api("GET", f"/accounts/{ACCOUNT_ID}/workers/subdomain")
    account_sub = (sub.get("result") or {}).get("subdomain")
    if not account_sub:
        print("SUBDOMAIN LOOKUP FAILED:", json.dumps(sub)[:1000], file=sys.stderr)
        sys.exit(1)
    res = api("POST", f"/accounts/{ACCOUNT_ID}/workers/scripts/{SCRIPT_NAME}/subdomain",
              {"enabled": True})
    if not res.get("success"):
        print("SUBDOMAIN ENABLE FAILED:", json.dumps(res)[:1000], file=sys.stderr)
        sys.exit(1)
    url = f"https://{SCRIPT_NAME}.{account_sub}.workers.dev"
    print(f"\nDEPLOYED: {url}")
    if url != f"https://{EXPECTED_HOST}":
        print(f"WARNING: deployed host differs from staged EXPECTED_HOST "
              f"{EXPECTED_HOST}; update server.json/README before publishing.")
    print(f"Verify: curl {url}/health && curl {url}/llms.txt && curl {url}/server-card")


def main():
    script_text = build_prod_worker()
    if "--deploy" not in sys.argv:
        print("DRY RUN ONLY: worker-prod.js built, nothing deployed. "
              "A real deploy needs --deploy AND DFS_PROD_LAUNCH_APPROVED=1 "
              "(set only after the owner's launch call).")
        return
    if os.environ.get("DFS_PROD_LAUNCH_APPROVED") != "1":
        print("REFUSED: --deploy without DFS_PROD_LAUNCH_APPROVED=1. "
              "The production launch decision is the owner's (WS7-RECEIPT.md).",
              file=sys.stderr)
        sys.exit(2)
    deploy(script_text)


if __name__ == "__main__":
    main()
