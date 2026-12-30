# Pricing and monetization copy: DFS Collective Promos (production pack)

Staged 2026-12-28. Copied in substance from the monetization pack of
record, ~/workspace/mcp-fleet/solve-for-all-2026-12-28/A-stores/dfs/
PRICING.md + MARKETPLACES.md (drafted 2026-12-28). Nothing created in
Stripe, nothing submitted. SPEC ONLY until production launch.

## The money shape (from the pack of record, unchanged)

Nobody pays for promo lookup. The money is referral/affiliate
economics riding the answers (the referral code inside the answer
pays on the platform's own checkout) plus a consumer subscription for
alerts.

- Free (the acquisition surface): promo lookup, legality check,
  free-to-play list. Fleet caps: 25 anonymous calls/IP/day, 1,000/day
  with a free fleet API key. Referral codes ride free answers, each
  labeled personal_referral or public_promo_code.
- [SPEC ONLY] "DFS Collective, Alerts", $10/mo recurring (Stripe
  metadata sku=dfs-alerts, store=dfs): expiring-offer alerts and
  new-platform bonus alerts.
- [SPEC ONLY] "DFS Collective, Pro", $30/mo: alerts plus full
  historical promo terms and per-code value tracking.
- B2B $499/mo shape: NOT offered. No honest B2B payer exists for
  consumer promo data; recorded in the pack of record so nobody
  invents one later.
- No DFS product exists in the CAH Stripe account today (verified
  read 2026-12-28 in the pack of record). Both Stripe products above
  are created at production launch, and Stripe product creation runs
  through the CAH Stripe API lane until the general Stripe connector
  re-auth (an owner sitting item, UNLOCKS.md A2) lands.

## Listing copy (billing stores, from MARKETPLACES.md)

- MCPize: Name "DFS Collective Promos". Tagline: "Every DFS and
  pick'em promo, checked for your state, with expiry dates."
  Category: Entertainment / Gaming. Note the fleet MCPize rule: the
  3 free marketplace slots are already spoken for (CAH, Granary,
  Almanac per A-stores/SATURATION.md), so DFS lists by direct link
  unless the owner reallocates a slot; paid slots stay NO. Payouts gate
  on the MCPize Stripe Connect KYC sitting item.
- API.market: Title "DFS Promo and Legality API". Short: "Current
  DFS promos by platform and state, with terms, expiries and a
  legality matrix."
- RapidAPI: Title "DFS Promos and State Legality API". Free Basic
  plan at launch; paid plans mirror the $10 / $30 spec above.
- AWS Marketplace: deliberate NO (no enterprise buyer for consumer
  promo data; recorded in the pack of record, do not re-litigate).

## Guardrails carried from the pack of record

- Legality answers are state-specific and dated; data_status rides
  every surface.
- No gambling advice claims; promo facts and terms only.
- DFS referral work follows the standing carve-outs only.
