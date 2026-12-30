// DFS Collective Promos - MCP server, Cloudflare Workers production port.
//
// Faithful JS port of ../server.py (Python FastMCP, stdio) to a stateless
// streamable-HTTP MCP endpoint, so the Dec 27 bundle can be exercised on
// the chosen Phase 0.2 host (Cloudflare Workers, the CAH stack).
//
// Same five tools as the stdio server, plus one hosted-only tool
// (best_offer, value build 2026-12-29, defined in build_worker.py),
// same freshness contract (offers 14d, legality 45d,
// f2p 7d), same prohibited-code scrub, same answer shapes. Data is a
// build-time snapshot of ../promo-db/*.json (see DATA_SNAPSHOT below);
// record dates are served exactly as recorded, never advanced.
//
// Differences from the local server, by necessity of the host:
// - Transport: HTTP JSON-RPC instead of stdio.
// - Query log: appended to console.log (Workers log stream) instead of
//   query-log.jsonl; there is no filesystem on Workers. Aggregate
//   per-tool/per-day usage counts live in the ToolStats Durable Object
//   (fleet chassis pattern, added 2026-12-29), read back at
//   GET /admin/tool-stats.
// - expiring_offers' value-extraction DB leg reads a build-time subset
//   (VE_RECORDS). Against the Dec 28, 2026 VE database that subset is
//   empty (no live DFS record carries an expiry date), so behavior is
//   identical to the local server tonight.

const DATA = {"offers":{"schema_version":2,"generated_from":["api-product/data/snapshots/2026-12-21.json","goals/sports-betting/hidden_files/referral-code-registry.json"],"note":"verified_date is per-record source truth, never the seed date. status starts 'active' as of each record's own verified_date; collector.py updates check state, staleness.py ages records.","records":[{"slug":"chalkboard","platform":"Chalkboard","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"50% deposit match up to $500 + free pick on first lineup","offer_kind":"personal","code":"cb-ethicalbuckets","link":"https://links.chalkboard.io/refer/cb-ethicalbuckets","cta_kind":"referral","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"referral-code-registry","registry_verified":"2026-11-15","referrer_gets":"unverified","referee_gets":"unverified (referral terms not yet checked)","status":"active","check":{"mode":"machine","url":"https://links.chalkboard.io/refer/cb-ethicalbuckets","fingerprint":["100%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://links.chalkboard.io/refer/cb-ethicalbuckets"],"fields_found":[]}},{"slug":"wow-picks","platform":"Wow Picks","type":"sweepstakes","sports":["nba","wnba","mlb","nfl"],"offer":"250,000 WOW Coins + 5 Sweeps Coins (no purchase)","offer_kind":"generic","code":"WOWBONUS2026","link":"https://www.wowvegas.com","cta_kind":"public","ca_available":"NO","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"referral-code-registry","registry_verified":"2026-12-09","referrer_gets":"n/a \u2014 public promo code","referee_gets":"250,000 WOW Coins + 5 Sweeps Coins on signup (no purchase, spread over first 3 days); first purchase 1,500,000 WOW Coins + 30 SC for $9.99","status":"active","check":{"mode":"machine","url":"https://www.wowvegas.com","fingerprint":[],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://www.wowvegas.com"],"fields_found":[]}},{"slug":"sleeper","platform":"Sleeper Picks","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"100% deposit match up to $100 (code PLAY)","offer_kind":"generic","code":"PLAY","link":"https://sleeper.com/","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"referral-code-registry","registry_verified":"2026-12-09","referrer_gets":"$25 both sides, cap 20 (per matrix \u2014 verify)","referee_gets":"100% deposit match up to $100","status":"active","check":{"mode":"machine","url":"https://sleeper.com/","fingerprint":["$1","$3","$4","$43","$84","$88","8%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://sleeper.com/"],"fields_found":[]}},{"slug":"parlayplay","platform":"ParlayPlay","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"Free Entry or Free Pack + 50% deposit match (paid in free entries)","offer_kind":"personal","code":"kliiaspirellc","link":"https://parlayplay.io/account/signup?coupon=kliiaspirellc","cta_kind":"referral","ca_available":"YES","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"referral-code-registry","registry_verified":"2026-11-15","referrer_gets":"unverified","referee_gets":"unverified (referral terms not yet checked)","status":"active","check":{"mode":"manual","url":"https://parlayplay.io/account/signup?coupon=kliiaspirellc","fingerprint":null,"last_checked":"2026-12-27","http_status":null,"note":"Plain script fetch failed/blocked on 2026-12-27 (bot wall, JS-only page, or dead link). Needs browser or in-app check; verified_date remains the last human/source verification."},"terms_checked":{"date":"2026-12-30","pages":["https://parlayplay.io/account/signup?coupon=kliiaspirellc"],"fields_found":[]}},{"slug":"dk-predictions","platform":"DraftKings Predictions","type":"prediction market (CFTC DKeX)","sports":["nba","wnba","mlb","nfl"],"offer":"Trade $5+, Get $150 in Predictions Dollars","offer_kind":"generic","code":null,"link":"https://predictions.draftkings.com/","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":"2026-10-25","referrer_gets":"$25 in Predictions Dollars per friend who signs up + spends $5+","referee_gets":"Spend $5 Get $200 promo (ends 11/29/26)","status":"active","check":{"mode":"manual","url":"https://predictions.draftkings.com/","fingerprint":null,"last_checked":"2026-12-27","http_status":null,"note":"Plain script fetch failed/blocked on 2026-12-27 (bot wall, JS-only page, or dead link). Needs browser or in-app check; verified_date remains the last human/source verification."},"terms":{"offer_expiry":{"date":"2026-11-29","raw":"Spend $5 Get $200 promo (ends 11/29/26)","source_kind":"record_text","source_url":null,"scope":"referee","checked_date":"2026-12-30"}},"terms_checked":{"date":"2026-12-30","pages":["https://predictions.draftkings.com/"],"fields_found":["offer_expiry"]}},{"slug":"underdog","platform":"Underdog","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"Play $5, Get $50 in Bonus Funds / 25% match to $1000","offer_kind":"personal","code":"ZIZZLE420","link":"https://play.underdogsports.com/vgwg/svccw10c","cta_kind":"referral","ca_available":"YES","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"referral-code-registry","registry_verified":"2026-11-15","referrer_gets":"$10 per referred friend","referee_gets":"Play $10, Get $50 in Bonus Funds","status":"active","check":{"mode":"manual","url":"https://play.underdogsports.com/vgwg/svccw10c","fingerprint":null,"last_checked":"2026-12-27","http_status":null,"note":"Plain script fetch failed/blocked on 2026-12-27 (bot wall, JS-only page, or dead link). Needs browser or in-app check; verified_date remains the last human/source verification."},"terms_checked":{"date":"2026-12-30","pages":["https://play.underdogsports.com/vgwg/svccw10c"],"fields_found":[]}},{"slug":"fanduel-predicts","platform":"FanDuel Predicts","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"Trade $5, Get $100","offer_kind":"generic","code":null,"link":"https://www.fanduel.com","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://www.fanduel.com","fingerprint":["$1","$10","$100","$25","17.6%","42%","55%","75%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://www.fanduel.com"],"fields_found":[]}},{"slug":"wanna-parlay","platform":"Wanna Parlay","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"100% match up to $250","offer_kind":"generic","code":null,"link":"https://wannaparlay.com","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://wannaparlay.com","fingerprint":["$250","$4","$4,000","0%","100%","1000x","20%","40%","50%","60%","80%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://wannaparlay.com"],"fields_found":[]}},{"slug":"prizepicks","platform":"PrizePicks","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"Play $5, Get $50 in Bonus Lineups","offer_kind":"personal","code":"PR-BG4FXS3","link":"https://app.prizepicks.com/sign-up?invite_code=PR-BG4FXS3&source=prizepicks&medium=user_referral&campaign=229827f1-d123-446a-990c-36aabd8ef5fa&content=copy_link","cta_kind":"referral","ca_available":"YES","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"referral-code-registry","registry_verified":"2026-11-15","referrer_gets":"$25 per referred friend","referee_gets":"Play $5, Get $50","status":"active","check":{"mode":"manual","url":"https://app.prizepicks.com/sign-up?invite_code=PR-BG4FXS3&source=prizepicks&medium=user_referral&campaign=229827f1-d123-446a-990c-36aabd8ef5fa&content=copy_link","fingerprint":null,"last_checked":"2026-12-27","http_status":null,"note":"Plain script fetch failed/blocked on 2026-12-27 (bot wall, JS-only page, or dead link). Needs browser or in-app check; verified_date remains the last human/source verification."},"terms_checked":{"date":"2026-12-30","pages":["https://app.prizepicks.com/sign-up?invite_code=PR-BG4FXS3&source=prizepicks&medium=user_referral&campaign=229827f1-d123-446a-990c-36aabd8ef5fa&content=copy_link"],"fields_found":[]}},{"slug":"playsqor","platform":"PlaySqor","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"100% match up to $100","offer_kind":"generic","code":null,"link":"https://playsqor.com","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://playsqor.com","fingerprint":[],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://playsqor.com"],"fields_found":[]}},{"slug":"bleacher-nation","platform":"Bleacher Nation Fantasy","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"100% match up to $100","offer_kind":"generic","code":null,"link":"https://fantasy.bleachernation.com","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://fantasy.bleachernation.com","fingerprint":["0%","100%","20%","25%","40%","50%","60%","75%","80%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://fantasy.bleachernation.com"],"fields_found":[]}},{"slug":"prophetx","platform":"ProphetX","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"Trade $50, Get $75","offer_kind":"generic","code":"NYPBONUS","link":"https://prophetx.co","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"referral-code-registry","registry_verified":"2026-10-09","referrer_gets":"n/a \u2014 public promo code","referee_gets":"per public terms","status":"drift","check":{"mode":"machine","url":"https://prophetx.co","fingerprint":["$1","$1,038,735","$1,089,890","$1,180","$1,241,813","$1,275","$1,544","$1,669","$1,790","$1,820","$14","$2,045","$2,124","$2,200","$2,335","$2,336","$2,409","$2,458","$2,542","$3,017","$3,201,804","$3,498,416","$4,739,743","$470,105","$6","$680,713","$835,617","$859,950","$909","0x"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://prophetx.co"],"fields_found":[]}},{"slug":"boom","platform":"Boom Fantasy","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"Play $5, Get $40 in Bonus Lineups","offer_kind":"personal","code":null,"link":"https://boomdfs.app.link/kMzCU6xAS2b","cta_kind":"referral","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://boomdfs.app.link/kMzCU6xAS2b","fingerprint":["100%","25%","50%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://boomdfs.app.link/kMzCU6xAS2b"],"fields_found":[]}},{"slug":"dabble","platform":"Dabble","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"100% deposit match up to $50 (code P2026)","offer_kind":"personal","code":"kl2aspirellc","link":"https://www.dabble.com/","cta_kind":"referral","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"referral-code-registry","registry_verified":"2026-11-15","referrer_gets":"$30 Bonus Cash when your referral places their first entry (Aug 14 \u2013 Dec 31, 2026)","referee_gets":"Play $5, Get $10 in Bonus Cash (friend-referral offer \u2014 the public signup offer is separate: Play $10, Get $20)","status":"active","check":{"mode":"machine","url":"https://www.dabble.com/","fingerprint":["$0.05","$10","0%","000x","100%","150%","20%","25%","40%","50%","60%","75%","80%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://www.dabble.com/"],"fields_found":[]}},{"slug":"novig","platform":"Novig","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"Deposit $10, Get $50","offer_kind":"generic","code":"NYPOST","link":"https://novig.com","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"referral-code-registry","registry_verified":"2026-10-09","referrer_gets":"n/a \u2014 public promo code","referee_gets":"per public terms","status":"active","check":{"mode":"machine","url":"https://novig.com","fingerprint":["100%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://novig.com"],"fields_found":[]}},{"slug":"courtside","platform":"Courtside","type":"social sportsbook","sports":["nba","wnba","mlb","nfl"],"offer":"Play $10, get 100 in free play (50 free picks + 50 flex spins) on first purchase","offer_kind":"personal","code":"YR803178","link":"https://api.courtside.app/r/YR803178","cta_kind":"referral","ca_available":"NO","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"referral-code-registry","registry_verified":"2026-10-05","referrer_gets":"unspecified \u2014 confirm in-app before quoting","referee_gets":"100 free play (50 Free Picks + 50 Free Spins) on first purchase","status":"active","check":{"mode":"machine","url":"https://api.courtside.app/r/YR803178","fingerprint":["$10","10%","100%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://api.courtside.app/r/YR803178"],"fields_found":[]}},{"slug":"betr","platform":"Betr Picks","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"Earn two No Sweat Tokens each up to $100 + $20 extra","offer_kind":"personal","code":null,"link":"https://promos.betr.app/referafriend/pickem?userId=ca579d22-4a5c-4869-8ad6-b248e9c7a5fd","cta_kind":"referral","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://promos.betr.app/referafriend/pickem?userId=ca579d22-4a5c-4869-8ad6-b248e9c7a5fd","fingerprint":["$1","$10","$20","$8"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://promos.betr.app/referafriend/pickem?userId=ca579d22-4a5c-4869-8ad6-b248e9c7a5fd"],"fields_found":[]}},{"slug":"fliff","platform":"Fliff","type":"social sportsbook","sports":["nba","wnba","mlb","nfl"],"offer":"100% extra Fliff Coins first purchase","offer_kind":"personal","code":"1DK3K","link":"https://get.fliffapp.com/QlC3/k8syo0j8","cta_kind":"referral","ca_available":"NO","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"referral-code-registry","registry_verified":"2026-11-15","referrer_gets":"20 XP per $1 referred friend spends, max 10,000 XP (~$100), uncapped referrals","referee_gets":"100% extra Fliff Coins on first purchase","status":"active","check":{"mode":"machine","url":"https://get.fliffapp.com/QlC3/k8syo0j8","fingerprint":["0%","100%","25%","27%","27.34%","32.81%","48%","50%","56%","57%","60%","63%","66%","67.97%","75%","8.59%","83%","83.29%","90.79%","98.9%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://get.fliffapp.com/QlC3/k8syo0j8"],"fields_found":[]}},{"slug":"polymarket","platform":"Polymarket","type":"prediction market (CFTC US venue)","sports":["nba","wnba","mlb","nfl"],"offer":"Deposit $10, Get $25 trading bonus","offer_kind":"personal","code":"dorkyfrog6806","link":"https://polymarket.us/","cta_kind":"referral","ca_available":"YES","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"referral-code-registry","registry_verified":"2026-11-16","referrer_gets":"$25 bonus credit per qualifying referral (50-referral cap; program runs to Mar 10, 2027)","referee_gets":"$25 bonus credit (friend deposits $10+)","status":"drift","check":{"mode":"machine","url":"https://polymarket.us/","fingerprint":["$0.10","$1","$2.80","$7.71","$9.70","$99","0%","02x","12%","13x","16%","19x","1x","22%","25x","27%","2x","30%","33x","40%","44%","47x","50%","51x","55%","6%","60%","66x","83x","84%","88%","99%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://polymarket.us/"],"fields_found":[]}},{"slug":"kalshi","platform":"Kalshi","type":"prediction market (CFTC DCM)","sports":["nba","wnba","mlb","nfl"],"offer":"Trade $25, Get $25 (std; NYPMAX2000 to $2000 volume tier)","offer_kind":"generic","code":"NYPMAX2000","link":"https://kalshi.com/","cta_kind":"public","ca_available":"YES","verified_date":"2026-10-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"referral-code-registry","registry_verified":"2026-10-09","referrer_gets":"n/a \u2014 public promo code","referee_gets":"$20 bonus (per public terms)","status":"active","check":{"mode":"manual","url":"https://kalshi.com/","fingerprint":null,"last_checked":"2026-12-27","http_status":null,"note":"Plain script fetch failed/blocked on 2026-12-27 (bot wall, JS-only page, or dead link). Needs browser or in-app check; verified_date remains the last human/source verification."},"terms_checked":{"date":"2026-12-30","pages":["https://kalshi.com/"],"fields_found":[]}},{"slug":"robinhood","platform":"Robinhood Predictions","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"Up to $200 free stock","offer_kind":"generic","code":null,"link":"https://robinhood.com","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://robinhood.com","fingerprint":["$1","$100","$5","0%","0.000%","10%","100%","100.000%","120%","130%","20%","25%","2x","3%","30%","33.333%","3x","40%","45%","4x","5%","50%","50.000%","75%","90%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://robinhood.com"],"fields_found":[]}},{"slug":"aries","platform":"Aries","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"No signup promo","offer_kind":"generic","code":null,"link":"https://www.aries.com","cta_kind":"public","ca_available":"unknown","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"drift","check":{"mode":"machine","url":"https://www.aries.com","fingerprint":["$0","0%","0.00%","100%","105%","106%","107.89%","110.19%","110.95%","12%","120%","15x","1x","22%","22.36%","23.11%","25.17%","37x","40%","45%","50%","55%","58%","60%","70%","75%","78%","7x","80%","85%","86.79%","88%","88.41%","89.79%","90%","92%","95%","9x"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://www.aries.com"],"fields_found":[]}},{"slug":"atlasdfs","platform":"AtlasDFS","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"No signup offer disclosed","offer_kind":"generic","code":null,"link":"https://www.atlasdfs.com","cta_kind":"public","ca_available":"NO","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://www.atlasdfs.com","fingerprint":["$100","$25","$50","0%","100%","100x","25x","35x"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://www.atlasdfs.com"],"fields_found":[]}},{"slug":"bettoredge","platform":"BettorEdge","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"Random reward up to $100 (no deposit)","offer_kind":"generic","code":null,"link":"https://www.bettoredge.com","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://www.bettoredge.com","fingerprint":["$1","$100","$100,","$14.2","$18.4","$2","$3","$4","$63","0%","112.4%","23.5%","24%","28%","32%","37.7%","38%","40.0%","48.4%","50%","55%","58%","7%","72%","82%","85%","91.2%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://www.bettoredge.com"],"fields_found":[]}},{"slug":"coinbase","platform":"Coinbase Prediction Markets","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"No promo currently","offer_kind":"generic","code":null,"link":"https://coinbase.com","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"manual","url":"https://coinbase.com","fingerprint":null,"last_checked":"2026-12-27","http_status":null,"note":"Plain script fetch failed/blocked on 2026-12-27 (bot wall, JS-only page, or dead link). Needs browser or in-app check; verified_date remains the last human/source verification."},"terms_checked":{"date":"2026-12-30","pages":["https://coinbase.com"],"fields_found":[]}},{"slug":"colossus","platform":"Colossus Fantasy","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"No signup bonus","offer_kind":"generic","code":null,"link":"https://www.colossusfantasy.com","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://www.colossusfantasy.com","fingerprint":["$1,000,000","$20","$20,","$25","$50","0%","0.48%","0.99%","1.42%","1.49%","10%","100%","101.97%","146.13%","15%","19.37%","20%","23.06%","28.05%","3.44%","4.12%","4.88%","46.68%","5%","50%","55.79%","8.33%","89.83%","9.32%","93.76%","95.62%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://www.colossusfantasy.com"],"fields_found":[]}},{"slug":"crypto-com","platform":"Crypto.com Predictions","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"Up to $50 signup bonus (in CRO)","offer_kind":"generic","code":null,"link":"https://crypto.com","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"drift","check":{"mode":"machine","url":"https://crypto.com","fingerprint":["$1","$1.65","$1.75","$1.88","$10","$12","$17.73","$18","$18.15","$21.06","$22.86","$27","$28","$3.95","$50","$52","$53","$55","$810","$9.34","$92","$952","0%","100%","12.82%","124%","25.52%","34.83%","4.66%","44.58%","50%","5x","76.35%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://crypto.com"],"fields_found":[]}},{"slug":"dober","platform":"Dober Games","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"100% signup bonus (amount disputed \u2014 see terms)","offer_kind":"generic","code":null,"link":"https://www.dober.games","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"manual","url":"https://www.dober.games","fingerprint":null,"last_checked":"2026-12-27","http_status":null,"note":"Plain script fetch failed/blocked on 2026-12-27 (bot wall, JS-only page, or dead link). Needs browser or in-app check; verified_date remains the last human/source verification."},"terms_checked":{"date":"2026-12-30","pages":["https://www.dober.games"],"fields_found":[]}},{"slug":"pick6","platform":"DraftKings Pick6","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"Play $5, Get $50 in Bonus Picks","offer_kind":"generic","code":null,"link":"https://pick6.draftkings.com/","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"manual","url":"https://pick6.draftkings.com/","fingerprint":null,"last_checked":"2026-12-27","http_status":null,"note":"Plain script fetch failed/blocked on 2026-12-27 (bot wall, JS-only page, or dead link). Needs browser or in-app check; verified_date remains the last human/source verification."},"terms_checked":{"date":"2026-12-30","pages":["https://pick6.draftkings.com/"],"fields_found":[]}},{"slug":"drafters","platform":"Drafters","type":"dfs","sports":["nba","wnba","mlb","nfl"],"offer":"50% deposit bonus up to $100 (code WELCOME50)","offer_kind":"generic","code":"WELCOME50","link":"https://drafters.com","cta_kind":"public","ca_available":"unknown","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"referral-code-registry","registry_verified":"2026-12-09","referrer_gets":"n/a \u2014 public promo code","referee_gets":"50% first-deposit bonus up to $100 (code WELCOME50, published on Drafters' own homepage)","status":"drift","check":{"mode":"machine","url":"https://drafters.com","fingerprint":["$1.5","$100","$15","$250","$44,226,230.08","100x","50%"],"last_checked":"2026-12-30","http_status":200},"terms":{"rollover":{"multiple":1.0,"raw":". All bonuses received have a 1x playthrough requirement on the deposit +","source_kind":"terms_page","source_url":"https://drafters.com/pages/termsofuse","checked_date":"2026-12-30"}},"terms_checked":{"date":"2026-12-30","pages":["https://drafters.com"],"fields_found":[]}},{"slug":"fanatics-markets","platform":"Fanatics Markets","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"FanCash equal to the value of their first trade, up to $25; +$75 more if they trade $10,000+ in their first 7 days (VIP tier)","offer_kind":"personal","code":"M9ZHWUJW","link":"https://fanaticsmarkets.onelink.me/3MFw/d0kcg2v1","cta_kind":"referral","ca_available":"YES","verified_date":"2026-10-25","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"referral-code-registry","registry_verified":"2026-10-25","referrer_gets":"FanCash equal to the referee's first trade, up to $25 per referral (+$75 VIP tier); program cap $1,000 FanCash per account","referee_gets":"FanCash equal to the value of their first trade, up to $25; +$75 more if they trade $10,000+ in their first 7 days (VIP tier)","status":"drift","check":{"mode":"machine","url":"https://fanaticsmarkets.onelink.me/3MFw/d0kcg2v1","fingerprint":["$100","$111","$199","$200","$283","$36","$37","$52","$97"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://fanaticsmarkets.onelink.me/3MFw/d0kcg2v1"],"fields_found":[]}},{"slug":"fantasyspin","platform":"FantasySpin","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"Free-roll entry on signup \u2014 win the 1v1 matchup, get up to $10 in free play","offer_kind":"personal","code":"qge2224e","link":"https://fantasyspin1.onelink.me/kjUP/qge2224e","cta_kind":"referral","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"referral-code-registry","registry_verified":"2026-10-25","referrer_gets":"$30 referral bonus when the referee plays any single cash contest (HelloRookie review \u2014 third-party, UNVERIFIED against FantasySpin terms)","referee_gets":"unverified (referral terms not yet checked)","status":"active","check":{"mode":"machine","url":"https://fantasyspin1.onelink.me/kjUP/qge2224e","fingerprint":["$1,","$1,000,000"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://fantasyspin1.onelink.me/kjUP/qge2224e"],"fields_found":[]}},{"slug":"gemini","platform":"Gemini Predictions","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"Trade $20, Get $40 Predict Cash","offer_kind":"generic","code":null,"link":"https://gemini.com","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"drift","check":{"mode":"machine","url":"https://gemini.com","fingerprint":["$0.00","$0.42","$0.60","$1","$1,500","$1,500,000","$1.00","$10","$100","$100,000","$12","$14","$15","$2,500","$200","$2400","$3","$300","$514.85","$6,000","$64,409.23","$75","$760","1%","10%","100%","100x","12%","17.24%","2%","2.1%","237%","25x","29.24%","2x","3%","30.24%","33x","34.24%","3x","4%","40%","4x","5%","5x","6%","6.12%","75%","75x","8%","8.05%","80%"],"last_checked":"2026-12-30","http_status":200},"terms":{"offer_expiry":{"date":"2026-02-09","raw":". Open to U.S. residents 18+. Ends 2/9/26. Void where prohibited. {link","source_kind":"offer_page","source_url":"https://gemini.com","checked_date":"2026-12-30"}},"terms_checked":{"date":"2026-12-30","pages":["https://gemini.com"],"fields_found":["offer_expiry"]}},{"slug":"getpicks","platform":"GetPicks","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"Play $5, Get $50 Promo Credit","offer_kind":"generic","code":null,"link":"https://getpicks.app","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://getpicks.app","fingerprint":["0%","0.0%","1%","10%","100%","101%","102%","103%","109.98%","11.5%","12%","120%","130%","14%","15%","16%","18%","19%","2%","20%","21.33%","21.55%","24%","26%","28%","3%","30%","33%","34%","35%","36%","39%","4%","40%","42%","45%","48%","49%","50%","500%","51.77%","54%","55%","56%","56.7%","58%","6%","60%","61%","62%","63%","65%","66%","67%","70%","71%","72%","75%","77%","78%","8%","80%","81%","82%","82.21%","84%","85%","86%","88%","89%","9%","90%","90.93%","91%","94%","95%","96%","96.4%","96.58%","97%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://getpicks.app"],"fields_found":[]}},{"slug":"lumina","platform":"Lumina Markets","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"No signup promo","offer_kind":"generic","code":null,"link":"https://luminamarkets.com","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"drift","check":{"mode":"machine","url":"https://luminamarkets.com","fingerprint":["$0","$1","$1,500","$1,567","$1,600","$1,730","$1.01","$10","$100","$11","$14","$15","$16","$17","$18","$19","$2","$2,000","$20","$200","$21","$22","$23","$24","$27","$3","$30","$31","$32","$33","$34","$35","$4","$43","$44","$45","$46","$47","$48","$5","$50","$50,000","$50,262","$57","$59","$8","0.875%","1.125%","1.375%","1.625%","1.875%","10%","14.0%","16.0%","18.0%","2.125%","2.375%","2.625%","2.875%","20.0%","22.0%","24.0%","25%","25.89%","26.0%","27.15%","28.0%","3.125%","3.375%","3.625%","3.875%","30.0%","32.0%","34.0%","36.0%","38.0%","4%","4.00%","4.125%","4.25%","4.375%","4.50%","4.625%","40.0%","42.0%","44.0%","46.0%","50%","63.19%","8%","85%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://luminamarkets.com"],"fields_found":[]}},{"slug":"manifold","platform":"Manifold","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"M1000 free play-money on signup","offer_kind":"generic","code":null,"link":"https://manifold.markets","cta_kind":"public","ca_available":"unknown","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://manifold.markets","fingerprint":[],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://manifold.markets"],"fields_found":[]}},{"slug":"og","platform":"OG.com","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"Same tiered rewards as referrer ($10 at $100 volume, up to $150 total). Code must be entered AT signup; enrolling via referral code replaces the welcome offer (since 2026-09-11)","offer_kind":"personal","code":"cnzhf7x6","link":"https://og.com/signup/r/cnzhf7x6?referral_type=url","cta_kind":"referral","ca_available":"YES","verified_date":"2026-12-28","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"api-snapshot-2026-12-21","registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"drift","check":{"mode":"machine","url":"https://og.com/signup/r/cnzhf7x6?referral_type=url","fingerprint":["$0,","$0.80","$1","$10","$10,000","$10,000,","$100","$10000","$2","$25","$25,","$250","$26","$27","$28","$29","$3","$30","$31","$32","$33","$34","$35","$36","$37","$38","$39","$4","$40","$41","$42","$43","$44","$45","$46","$47","$48","$49","$5","$50","$50,","$500","$51","$52","$53","$54","$55","$56","$57","$58","$59","$6","$64","$65","$66","$67","$68","$71","$75","$78","0%","100%","2x","5x","60%","80%","85%","88%","90%","95%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://og.com/signup/r/cnzhf7x6?referral_type=url"],"fields_found":[]}},{"slug":"onyx","platform":"Onyx Odds","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"Spend $10, Get up to 2,000 in Bonus Picks (sweeps welcome offer)","offer_kind":"personal","code":"giannissmoothie","link":"https://app.onyxodds.com/predictions/profile/giannissmoothie","cta_kind":"referral","ca_available":"unknown","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":"api-snapshot-2026-12-21","registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://app.onyxodds.com/predictions/profile/giannissmoothie","fingerprint":["$0","$1","$14","$16","$18","$20","$5","$8"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://app.onyxodds.com/predictions/profile/giannissmoothie"],"fields_found":[]}},{"slug":"overtake","platform":"Overtake","type":"sweepstakes","sports":["nba","wnba","mlb","nfl"],"offer":"Play $10, Get $25 in Free Play","offer_kind":"generic","code":null,"link":"https://overtake.app","cta_kind":"public","ca_available":"NO","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://overtake.app","fingerprint":["0%","10%","100%","12%","14%","18%","2%","26%","2x","30%","35%","4%","40%","42%","45%","46%","50%","54%","55%","58%","6%","60%","64%","70%","72%","75%","85%","88%","97%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://overtake.app"],"fields_found":[]}},{"slug":"payday","platform":"Payday Fantasy","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"$20 Protected Play + 100% match up to 100 promo credits (code ALARM)","offer_kind":"generic","code":null,"link":"https://paydayfantasy.com","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://paydayfantasy.com","fingerprint":["$1","$1,","$10","$11","$13","$2","$25","$250","$26","$27","$50","$8","0%","0.0%","10%","100%","107.12%","110%","129.7%","20%","22%","22.52%","30%","36%","36.29%","40%","44%","50%","52%","55%","56%","58%","6%","60%","66%","70%","75%","78%","8%","80%","90%","90.44%","90.69%"],"last_checked":"2026-12-30","http_status":200},"terms":{"payout_speed":{"text":"instant payouts","approx_hours":null,"raw":"come Bundle Pick MORE or LESS Instant Payouts Alternate Lines Available Sca","source_kind":"offer_page","source_url":"https://paydayfantasy.com","checked_date":"2026-12-30"}},"terms_checked":{"date":"2026-12-30","pages":["https://paydayfantasy.com"],"fields_found":["payout_speed"]}},{"slug":"plus500","platform":"Plus500","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"Trade $10, Get $20 bonus","offer_kind":"generic","code":null,"link":"https://us.plus500.com/","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":"2026-12-09","referrer_gets":"n/a \u2014 public promo code","referee_gets":"$20 bonus after $10 in qualifying prediction-market trades (per public terms)","status":"active","check":{"mode":"manual","url":"https://us.plus500.com/","fingerprint":null,"last_checked":"2026-12-27","http_status":null,"note":"Plain script fetch failed/blocked on 2026-12-27 (bot wall, JS-only page, or dead link). Needs browser or in-app check; verified_date remains the last human/source verification."},"terms_checked":{"date":"2026-12-30","pages":["https://us.plus500.com/"],"fields_found":[]}},{"slug":"predictarena","platform":"PredictArena","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"No signup promo","offer_kind":"generic","code":null,"link":"https://predictarena.com","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://predictarena.com","fingerprint":[],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://predictarena.com"],"fields_found":[]}},{"slug":"predictit","platform":"PredictIt","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"No promo (politics only)","offer_kind":"generic","code":null,"link":"https://predictit.org","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://predictit.org","fingerprint":["0%","018.564%","021.284%","023%","024%","092.706%","1.058%","1.082%","1.105%","1.142%","1.188%","1.277%","1.34%","1.344%","1.376%","1.379%","1.455%","1.461%","1.462%","1.481%","1.496%","1.567%","1.569%","1.587%","1.588%","1.615%","1.664%","1.675%","1.698%","1.72%","1.741%","1.763%","1.784%","1.853%","10.314%","10.956%","116.683%","12.043%","12.26%","13.725%","13.847%","13.89%","13.946%","130.762%","14.092%","142.303%","170.372%","19.882%","2.012%","2.1%","2.127%","2.182%","2.28%","2.316%","2.364%","2.422%","2.468%","2.565%","2.672%","2.677%","2.717%","2.744%","2.756%","2.77%","2.842%","20.249%","20.499%","200%","201%","201.024%","201.06%","201.173%","201.376%","201.38%","201.389%","201.422%","201.534%","201.569%","201.604%","201.662%","201.711%","201.718%","2012.104%","2012.212%","2012.26%","2012.6%","2013.695%","2013.725%","2013.847%","2013.89%","2013.946%","2014.092%","2014.342%","2018.372%","2018.4%","2019.882%","202.114%","202.184%","202.185%","202.195%","202.269%","202.423%","202.458%","202.551%","202.599%","202.602%","202.67%","202.708%","202.78%","202.822%","202.883%","202.993%","2020.249%","2020.435%","2025.94%","20254%","203.167%","203.524%","203.529%","203.752%","203.808%","203.823%","203.883%","203.938%","203.99%","204%","204.026%","204.338%","204.649%","204.668%","204.822%","204.911%","204.964%","205.362%","205.416%","205.472%","206.236%","2067.937%","207.079%","207.552%","207.868%","207.92%","208.22%","208.728%","208.75%","208.824%","212%","218.454%","22.079%","24.917%","243.772%","247%","25.94%","253.654%","264.459%","286.282%","3.064%","3.1%","3.135%","3.139%","3.14%","3.183%","3.24%","3.488%","3.967%","307.847%","317.141%","329%","333%","334%","365.748%","375%","4.03%","4.062%","4.097%","4.127%","4.134%","4.199%","4.29%","4.374%","4.516%","4.668%","4.808%","4.863%","402.118%","411.867%","427%","428%","446%","45.15%","459%","464%","498%","5.11%","5.328%","5.443%","5.702%","5.855%","5.961%","55.348%","57.564%","57.565%","6.03%","6.279%","6.52%","603.322%","657.427%","665%","666%","67.937%","671%","689%","693.285%","694.285%","7.15%","7.514%","7.552%","7.833%","7.868%","7.92%","70%","704%","71.847%","711.847%","731.41%","745%","784%","8.22%","8.728%","8.824%","822.856%","823.856%","847.571%","86.815%","9.027%","917%","928.205%","938.842%","971.917%","987%","999%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://predictit.org"],"fields_found":[]}},{"slug":"predictor","platform":"Predictor","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"No signup promo","offer_kind":"generic","code":null,"link":"https://predictor.io","cta_kind":"public","ca_available":"unknown","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"drift","check":{"mode":"machine","url":"https://predictor.io","fingerprint":["$1","$10","$11","$12","$13","$14","$15","$16","$17","$18","$19","$2","$20","$21","$22","$23","$24","$25","$26","$27","$28","$29","$3","$30","$31","$32","$34","$35","$4","$43","$44","$45","$46","$49,250","$49,500","$49,750","$5","$50","$50,000","$51,000","$52","$58","$6","$60","$62","$65","$67","$69","$7","$71","$73","$75","$77","$8","$80","$81","$82","$83","100x"],"last_checked":"2026-12-30","http_status":200},"terms":{"min_deposit":{"usd":20.0,"raw":"ve successfully completed the minimum deposit of $20.\\\"}}},\\\"feed\\\":{\\\"disclaimer\\","source_kind":"offer_page","source_url":"https://predictor.io","checked_date":"2026-12-30"}},"terms_checked":{"date":"2026-12-30","pages":["https://predictor.io"],"fields_found":["min_deposit"]}},{"slug":"prospect-markets","platform":"Prospect Markets","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"No signup promo","offer_kind":"generic","code":null,"link":"https://prospectmarkets.com","cta_kind":"public","ca_available":"unknown","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"manual","url":"https://prospectmarkets.com","fingerprint":null,"last_checked":"2026-12-27","http_status":null,"note":"Plain script fetch failed/blocked on 2026-12-27 (bot wall, JS-only page, or dead link). Needs browser or in-app check; verified_date remains the last human/source verification."},"terms_checked":{"date":"2026-12-30","pages":["https://prospectmarkets.com"],"fields_found":[]}},{"slug":"rolr","platform":"ROLR","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"Trade $5, Get $10 in Bonus Cash","offer_kind":"generic","code":null,"link":"https://rolr.com/","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":"2026-10-26","referrer_gets":"n/a \u2014 no active referral program (Refer a friend listed 'Coming soon' per Covers FAQ, checked 2026-10-26)","referee_gets":"$10 cash after identity verification + $5 in qualifying trades (1,000 ROLR Points, manually redeemed; per public terms)","status":"drift","check":{"mode":"machine","url":"https://rolr.com/","fingerprint":["$10","$100","$114","$200","$769","0.0%","0.1%","10%","11%","13%","18%","20%","23%","27%","3%","31%","32%","33%","35%","36%","4%","40%","43%","44%","50%","51%","52%","57%","64%","68%","69%","71%","84%","88%","90%","91%","99%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://rolr.com/"],"fields_found":[]}},{"slug":"splash","platform":"Splash Sports","type":"dfs","sports":["nba","wnba","mlb","nfl"],"offer":"$10 Splash credit","offer_kind":"personal","code":null,"link":"https://link.splashsports.com/6OOI/h7qss7tl","cta_kind":"referral","ca_available":"YES","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":"2026-10-31","referrer_gets":"$10 Splash credit per qualifying referral (same trigger as referee)","referee_gets":"$10 Splash credit \u2014 friend signs up via referral, deposits $10+, and joins a contest worth $10+; credit lands after that contest locks (Splash's own Refer a Friend blog, checked 2026-10-31)","status":"active","check":{"mode":"machine","url":"https://link.splashsports.com/6OOI/h7qss7tl","fingerprint":["0%","100%","14.43%","21.54%","44.31%","52.85%","65.65%","78.46%","85.57%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://link.splashsports.com/6OOI/h7qss7tl"],"fields_found":[]}},{"slug":"sporttrade","platform":"Sporttrade","type":"prediction","sports":["nba","wnba","mlb","nfl"],"offer":"Relaunching soon \u2014 no live offer","offer_kind":"generic","code":null,"link":"https://sporttrade.com","cta_kind":"public","ca_available":"NO","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"machine","url":"https://sporttrade.com","fingerprint":["0%","10%","100%","20%","30%","32.54%","40%","45%","50%","54%","55%","56%","60%","62.5%","70%","80%","90%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://sporttrade.com"],"fields_found":[]}},{"slug":"sportzino","platform":"Sportzino","type":"sweepstakes","sports":["nba","wnba","mlb","nfl"],"offer":"170K Gold Coins + 7 Sweeps Coins","offer_kind":"generic","code":null,"link":"https://www.sportzino.com","cta_kind":"public","ca_available":"NO","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"manual","url":"https://www.sportzino.com","fingerprint":null,"last_checked":"2026-12-27","http_status":null,"note":"Plain script fetch failed/blocked on 2026-12-27 (bot wall, JS-only page, or dead link). Needs browser or in-app check; verified_date remains the last human/source verification."},"terms_checked":{"date":"2026-12-30","pages":["https://www.sportzino.com"],"fields_found":[]}},{"slug":"thrillzz","platform":"Thrillzz","type":"sweepstakes","sports":["nba","wnba","mlb","nfl"],"offer":"100% match up to $100 in Coins package","offer_kind":"generic","code":null,"link":"https://thrillzz.com","cta_kind":"public","ca_available":"NO","verified_date":"2026-12-30","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":"2026-12-09","referrer_gets":"n/a \u2014 public/affiliate offer","referee_gets":"100% first-purchase match up to $100 in bonus (per Thrillzz's own FAQ, re-verified 2026-12-09; the $1-in-Sweeps signup figure from Oct 2026 research was not found on Thrillzz's own pages in this re-check)","status":"active","check":{"mode":"machine","url":"https://thrillzz.com","fingerprint":["0%","100%","20%","25%","40%","50%","60%","75%","80%"],"last_checked":"2026-12-30","http_status":200},"terms_checked":{"date":"2026-12-30","pages":["https://thrillzz.com"],"fields_found":[]}},{"slug":"thrive","platform":"ThriveFantasy","type":"pick'em","sports":["nba","wnba","mlb","nfl"],"offer":"100% match up to $250 (2x playthrough)","offer_kind":"generic","code":null,"link":"https://thrivefantasy.com","cta_kind":"public","ca_available":"YES","verified_date":"2026-12-09","source":"api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)","code_source":null,"registry_verified":null,"referrer_gets":null,"referee_gets":null,"status":"active","check":{"mode":"manual","url":"https://thrivefantasy.com","fingerprint":null,"last_checked":"2026-12-27","http_status":null,"note":"Plain script fetch failed/blocked on 2026-12-27 (bot wall, JS-only page, or dead link). Needs browser or in-app check; verified_date remains the last human/source verification."},"terms":{"rollover":{"multiple":2.0,"raw":"100% match up to $250 (2x playthrough)","source_kind":"record_text","source_url":null,"scope":"offer","checked_date":"2026-12-30"}},"terms_checked":{"date":"2026-12-30","pages":["https://thrivefantasy.com"],"fields_found":["rollover"]}}]},"legality":{"schema":"dfs-legality-v1","generated":"2026-12-27","jurisdictions":["AL","AK","AZ","AR","CA","CO","CT","DE","DC","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY"],"formats":["pickem","sweeps_coins","p2p","sportsbook"],"status_values":["legal","not_available","restricted","unknown"],"notes":["A cell exists only where a source was recorded. Missing cell = unknown; the server answers unknown and never infers legality.","CA is covered for all 51 platforms from the promo DB's own recorded CA availability.","Full 51-jurisdiction rows exist only for PrizePicks, Underdog, Sleeper Picks, and Dabble (platform-published lists). ParlayPlay's row is a third-party summary and is labeled as such.","No platform in the DB currently has a sourced sportsbook-format row; the sportsbook format returns unknown everywhere until a sourced list is collected."],"cells":[{"slug":"chalkboard","platform":"Chalkboard","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-27"},{"slug":"wow-picks","platform":"Wow Picks","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"CA","status":"not_available","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-27"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"dk-predictions","platform":"DraftKings Predictions","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"fanduel-predicts","platform":"FanDuel Predicts","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-27"},{"slug":"wanna-parlay","platform":"Wanna Parlay","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"playsqor","platform":"PlaySqor","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"bleacher-nation","platform":"Bleacher Nation Fantasy","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"prophetx","platform":"ProphetX","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"boom","platform":"Boom Fantasy","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"novig","platform":"Novig","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"courtside","platform":"Courtside","format":"sweeps_coins","format_detail":"Social sportsbook with sweepstakes coins","state":"CA","status":"not_available","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"betr","platform":"Betr Picks","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"fliff","platform":"Fliff","format":"sweeps_coins","format_detail":"Social sportsbook with sweepstakes coins","state":"CA","status":"not_available","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-11-15"},{"slug":"polymarket","platform":"Polymarket","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"kalshi","platform":"Kalshi","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-10-09"},{"slug":"robinhood","platform":"Robinhood Predictions","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"aries","platform":"Aries","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"unknown","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"atlasdfs","platform":"AtlasDFS","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"not_available","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"bettoredge","platform":"BettorEdge","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"coinbase","platform":"Coinbase Prediction Markets","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"colossus","platform":"Colossus Fantasy","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-14"},{"slug":"crypto-com","platform":"Crypto.com Predictions","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"dober","platform":"Dober Games","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"pick6","platform":"DraftKings Pick6","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"drafters","platform":"Drafters","format":"p2p","format_detail":"Peer-to-peer fantasy contests","state":"CA","status":"unknown","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"fanatics-markets","platform":"Fanatics Markets","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-10-25"},{"slug":"fantasyspin","platform":"FantasySpin","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-10-25"},{"slug":"gemini","platform":"Gemini Predictions","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"getpicks","platform":"GetPicks","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"lumina","platform":"Lumina Markets","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"manifold","platform":"Manifold","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"unknown","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"og","platform":"OG.com","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-11-03"},{"slug":"onyx","platform":"Onyx Odds","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"unknown","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"overtake","platform":"Overtake","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"CA","status":"not_available","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"payday","platform":"Payday Fantasy","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-14"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"predictarena","platform":"PredictArena","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"predictit","platform":"PredictIt","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"predictor","platform":"Predictor","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"unknown","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"prospect-markets","platform":"Prospect Markets","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"unknown","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"rolr","platform":"ROLR","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"splash","platform":"Splash Sports","format":"p2p","format_detail":"Peer-to-peer fantasy contests","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-10-31"},{"slug":"sporttrade","platform":"Sporttrade","format":"p2p","format_detail":"Prediction market (peer-to-peer exchange trading)","state":"CA","status":"not_available","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-10-17"},{"slug":"sportzino","platform":"Sportzino","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"CA","status":"not_available","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"CA","status":"not_available","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"thrive","platform":"ThriveFantasy","format":"pickem","format_detail":"Pick'em (player props, more/less)","state":"CA","status":"legal","source":"DFS Collective promo DB record (underlying source: api-product snapshot 2026-12-21 (staged refresh, per-platform verified_date)); CA availability as recorded in the DB","source_date":"2026-12-09"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"AK","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"AL","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27","min_age":"19+"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"AR","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"AZ","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27","min_age":"21+"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"CA","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"CO","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27","min_age":"19+"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"DE","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"FL","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"GA","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"IL","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27","min_age":"21+"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"IN","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"KS","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"KY","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"MA","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27","min_age":"21+"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"ME","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"MN","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"MO","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"NC","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"ND","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"NE","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"NH","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"NM","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"NY","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"OK","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"OR","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"RI","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"SC","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"SD","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"TN","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"TX","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"UT","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"VA","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27","min_age":"21+"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"VT","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"WI","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"WV","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"WY","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"DC","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"CT","status":"not_available","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"HI","status":"not_available","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"ID","status":"not_available","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"IA","status":"not_available","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"LA","status":"not_available","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"MD","status":"not_available","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"MI","status":"not_available","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"MS","status":"not_available","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"MT","status":"not_available","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"NV","status":"not_available","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"NJ","status":"not_available","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"OH","status":"not_available","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"PA","status":"not_available","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"WA","status":"not_available","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"AK","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"AL","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27","min_age":"19+"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"AR","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"CA","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"FL","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"GA","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"HI","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"IA","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27","min_age":"21+"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"ID","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"IN","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"KS","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"ME","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"MN","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"MS","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"MT","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"NE","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"NH","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"NC","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"ND","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"OK","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"OR","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"RI","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"SC","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"SD","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"TX","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"VA","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27","min_age":"21+"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"VT","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"WI","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"WV","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"prizepicks","platform":"PrizePicks","format":"p2p","format_detail":"Team Picks / Culture Picks (PrizePicks Predict event contracts)","state":"WY","status":"legal","source":"PrizePicks 'Where Can I Play' page (prizepicks.com/help-center/where-can-i-play), the platform's own published state lists, read 2026-12-27. Note: the page states 32 states + DC for Team Picks but names 30 states; unlisted states are left unknown, not filled in.","source_date":"2026-12-27"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"AL","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"AK","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"AZ","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"AR","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"CA","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"CO","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"FL","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"GA","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"IL","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"IN","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"KY","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"MN","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"MO","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"NE","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"NH","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"NM","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"NY","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"NC","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"ND","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"OK","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"OR","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"RI","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"SC","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"SD","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"TN","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"TX","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"UT","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"VT","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"VA","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"WV","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"WI","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"WY","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"CT","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"DE","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"HI","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"ID","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"IA","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"KS","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"LA","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"ME","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"MD","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"MA","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"MI","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"MS","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"MT","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"NV","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"NJ","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"OH","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"PA","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"pickem","format_detail":"Pick'em (Classic)","state":"WA","status":"not_available","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02)","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"p2p","format_detail":"Pick'em Champions (peer-to-peer)","state":"AL","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02). States not listed for Champions are left unknown.","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"p2p","format_detail":"Pick'em Champions (peer-to-peer)","state":"AZ","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02). States not listed for Champions are left unknown.","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"p2p","format_detail":"Pick'em Champions (peer-to-peer)","state":"AR","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02). States not listed for Champions are left unknown.","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"p2p","format_detail":"Pick'em Champions (peer-to-peer)","state":"CO","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02). States not listed for Champions are left unknown.","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"p2p","format_detail":"Pick'em Champions (peer-to-peer)","state":"FL","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02). States not listed for Champions are left unknown.","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"p2p","format_detail":"Pick'em Champions (peer-to-peer)","state":"KS","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02). States not listed for Champions are left unknown.","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"p2p","format_detail":"Pick'em Champions (peer-to-peer)","state":"MO","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02). States not listed for Champions are left unknown.","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"p2p","format_detail":"Pick'em Champions (peer-to-peer)","state":"NH","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02). States not listed for Champions are left unknown.","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"p2p","format_detail":"Pick'em Champions (peer-to-peer)","state":"NC","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02). States not listed for Champions are left unknown.","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"p2p","format_detail":"Pick'em Champions (peer-to-peer)","state":"TN","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02). States not listed for Champions are left unknown.","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"p2p","format_detail":"Pick'em Champions (peer-to-peer)","state":"VA","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02). States not listed for Champions are left unknown.","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"p2p","format_detail":"Pick'em Champions (peer-to-peer)","state":"WV","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02). States not listed for Champions are left unknown.","source_date":"2026-12-02"},{"slug":"underdog","platform":"Underdog","format":"p2p","format_detail":"Pick'em Champions (peer-to-peer)","state":"WY","status":"legal","source":"Underdog's published state article and September 2026 exit notice, as summarized in Lines.com 'Underdog Fantasy States 2026' (checked 2026-12-02). States not listed for Champions are left unknown.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"AL","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02","min_age":"19+"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"AK","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"AR","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"CA","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"FL","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"GA","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"IL","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"IN","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"KS","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"MA","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02","min_age":"21+"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"MN","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"MO","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"NE","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02","min_age":"19+"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"NH","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"NM","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"NC","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"ND","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"OK","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"OR","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"RI","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"SC","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"SD","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"TN","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"TX","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"UT","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"VT","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"VA","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02","min_age":"21+"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"WV","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"WI","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"WY","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"DC","status":"legal","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"AZ","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"CO","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"CT","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"DE","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"HI","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"ID","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"IA","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"KY","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"LA","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"ME","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"MD","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"MI","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"MS","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"MT","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"NV","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"NJ","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"NY","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"OH","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"PA","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"pickem","format_detail":"Player Picks (pick'em)","state":"WA","status":"not_available","source":"Sleeper's published iOS state list for paid contests, as republished in Lines.com 'Sleeper Legal States 2026' (checked 2026-12-02). Sleeper's own older blog list (sleeper.com/blog/what-is-dfs) names fewer states; the December 2026 list is used and the conflict is recorded here.","source_date":"2026-12-02"},{"slug":"sleeper","platform":"Sleeper Picks","format":"p2p","format_detail":"PicksVS (peer-to-peer pick'em)","state":"AL","status":"legal","source":"Legal Sports Report, Sleeper promo page (updated 2026-12-08): in these states the pick'em product runs as PicksVS instead of standard Picks.","source_date":"2026-12-08"},{"slug":"sleeper","platform":"Sleeper Picks","format":"p2p","format_detail":"PicksVS (peer-to-peer pick'em)","state":"FL","status":"legal","source":"Legal Sports Report, Sleeper promo page (updated 2026-12-08): in these states the pick'em product runs as PicksVS instead of standard Picks.","source_date":"2026-12-08"},{"slug":"sleeper","platform":"Sleeper Picks","format":"p2p","format_detail":"PicksVS (peer-to-peer pick'em)","state":"KS","status":"legal","source":"Legal Sports Report, Sleeper promo page (updated 2026-12-08): in these states the pick'em product runs as PicksVS instead of standard Picks.","source_date":"2026-12-08"},{"slug":"sleeper","platform":"Sleeper Picks","format":"p2p","format_detail":"PicksVS (peer-to-peer pick'em)","state":"MA","status":"legal","source":"Legal Sports Report, Sleeper promo page (updated 2026-12-08): in these states the pick'em product runs as PicksVS instead of standard Picks.","source_date":"2026-12-08"},{"slug":"sleeper","platform":"Sleeper Picks","format":"p2p","format_detail":"PicksVS (peer-to-peer pick'em)","state":"NH","status":"legal","source":"Legal Sports Report, Sleeper promo page (updated 2026-12-08): in these states the pick'em product runs as PicksVS instead of standard Picks.","source_date":"2026-12-08"},{"slug":"sleeper","platform":"Sleeper Picks","format":"p2p","format_detail":"PicksVS (peer-to-peer pick'em)","state":"TN","status":"legal","source":"Legal Sports Report, Sleeper promo page (updated 2026-12-08): in these states the pick'em product runs as PicksVS instead of standard Picks.","source_date":"2026-12-08"},{"slug":"sleeper","platform":"Sleeper Picks","format":"p2p","format_detail":"PicksVS (peer-to-peer pick'em)","state":"WV","status":"legal","source":"Legal Sports Report, Sleeper promo page (updated 2026-12-08): in these states the pick'em product runs as PicksVS instead of standard Picks.","source_date":"2026-12-08"},{"slug":"sleeper","platform":"Sleeper Picks","format":"p2p","format_detail":"PicksVS (peer-to-peer pick'em)","state":"WY","status":"legal","source":"Legal Sports Report, Sleeper promo page (updated 2026-12-08): in these states the pick'em product runs as PicksVS instead of standard Picks.","source_date":"2026-12-08"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"AK","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"AZ","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27","min_age":"21+"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"AR","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"CA","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"CO","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"FL","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"GA","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"IL","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27","min_age":"21+"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"IN","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"KS","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"KY","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"MA","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27","min_age":"21+"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"MN","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"NE","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27","min_age":"19+"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"NH","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"NM","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"NC","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"ND","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"OK","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"OR","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"RI","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"SC","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"SD","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"TN","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"TX","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"UT","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"VA","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27","min_age":"21+"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"WV","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"WI","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"WY","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"DC","status":"legal","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"AL","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"CT","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"DE","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"HI","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"ID","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"IA","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"LA","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"MD","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"MI","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"MS","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"MO","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"MT","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"NV","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"NJ","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"NY","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"OH","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"PA","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"VT","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"dabble","platform":"Dabble","format":"pickem","format_detail":"Pick'em (All-In / Hedge)","state":"WA","status":"not_available","source":"Dabble's own homepage state list (dabble.com), read 2026-12-27; not-available set is the complement of that list, corroborated by PickFinder's Dabble page (checked 2026-12-25)","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"AL","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"AK","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"AZ","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"AR","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"CA","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"CO","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"DC","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"FL","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"GA","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"IL","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"IN","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"KS","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"KY","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"MA","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"MN","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"NE","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"NH","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"NM","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"NC","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"ND","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"OK","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"OR","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"RI","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"SC","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"SD","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"TN","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"TX","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"UT","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"VA","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"WV","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"WI","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"parlayplay","platform":"ParlayPlay","format":"pickem","format_detail":"Pick'em","state":"WY","status":"legal","source":"SportsMillions DFS apps availability table (updated Jan 2027). Third-party summary, not platform-published; unlisted states left unknown.","source_date":"2026-12-27"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"CA","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"AL","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"AZ","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"CT","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"GA","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"HI","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"ID","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"IN","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"KY","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"LA","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"ME","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"MI","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"MS","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"MT","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"NJ","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"NY","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"NV","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"OH","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"TN","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"thrillzz","platform":"Thrillzz","format":"sweeps_coins","format_detail":"Sweepstakes coins","state":"WA","status":"not_available","source":"Thrillzz Terms of Use exclusion list, as recorded in the DFS referral registry (verified 2026-12-09). States not on the exclusion list are left unknown, not assumed legal.","source_date":"2026-12-09"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction markets","state":"AZ","status":"not_available","source":"Plus500's own prediction-markets page (us.plus500.com) exclusion list, as recorded in the DFS referral registry (verified 2026-12-09).","source_date":"2026-12-09"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction markets","state":"CT","status":"not_available","source":"Plus500's own prediction-markets page (us.plus500.com) exclusion list, as recorded in the DFS referral registry (verified 2026-12-09).","source_date":"2026-12-09"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction markets","state":"IL","status":"not_available","source":"Plus500's own prediction-markets page (us.plus500.com) exclusion list, as recorded in the DFS referral registry (verified 2026-12-09).","source_date":"2026-12-09"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction markets","state":"IA","status":"not_available","source":"Plus500's own prediction-markets page (us.plus500.com) exclusion list, as recorded in the DFS referral registry (verified 2026-12-09).","source_date":"2026-12-09"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction markets","state":"KY","status":"not_available","source":"Plus500's own prediction-markets page (us.plus500.com) exclusion list, as recorded in the DFS referral registry (verified 2026-12-09).","source_date":"2026-12-09"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction markets","state":"MD","status":"not_available","source":"Plus500's own prediction-markets page (us.plus500.com) exclusion list, as recorded in the DFS referral registry (verified 2026-12-09).","source_date":"2026-12-09"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction markets","state":"MA","status":"not_available","source":"Plus500's own prediction-markets page (us.plus500.com) exclusion list, as recorded in the DFS referral registry (verified 2026-12-09).","source_date":"2026-12-09"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction markets","state":"MI","status":"not_available","source":"Plus500's own prediction-markets page (us.plus500.com) exclusion list, as recorded in the DFS referral registry (verified 2026-12-09).","source_date":"2026-12-09"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction markets","state":"MN","status":"not_available","source":"Plus500's own prediction-markets page (us.plus500.com) exclusion list, as recorded in the DFS referral registry (verified 2026-12-09).","source_date":"2026-12-09"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction markets","state":"MT","status":"not_available","source":"Plus500's own prediction-markets page (us.plus500.com) exclusion list, as recorded in the DFS referral registry (verified 2026-12-09).","source_date":"2026-12-09"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction markets","state":"NV","status":"not_available","source":"Plus500's own prediction-markets page (us.plus500.com) exclusion list, as recorded in the DFS referral registry (verified 2026-12-09).","source_date":"2026-12-09"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction markets","state":"NM","status":"not_available","source":"Plus500's own prediction-markets page (us.plus500.com) exclusion list, as recorded in the DFS referral registry (verified 2026-12-09).","source_date":"2026-12-09"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction markets","state":"NY","status":"not_available","source":"Plus500's own prediction-markets page (us.plus500.com) exclusion list, as recorded in the DFS referral registry (verified 2026-12-09).","source_date":"2026-12-09"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction markets","state":"OH","status":"not_available","source":"Plus500's own prediction-markets page (us.plus500.com) exclusion list, as recorded in the DFS referral registry (verified 2026-12-09).","source_date":"2026-12-09"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction markets","state":"RI","status":"not_available","source":"Plus500's own prediction-markets page (us.plus500.com) exclusion list, as recorded in the DFS referral registry (verified 2026-12-09).","source_date":"2026-12-09"},{"slug":"plus500","platform":"Plus500","format":"p2p","format_detail":"Prediction markets","state":"TN","status":"not_available","source":"Plus500's own prediction-markets page (us.plus500.com) exclusion list, as recorded in the DFS referral registry (verified 2026-12-09).","source_date":"2026-12-09"},{"slug":"rolr","platform":"ROLR","format":"p2p","format_detail":"Prediction markets","state":"AZ","status":"not_available","source":"ROLR offer terms exclusion list (rolr.com fee disclosures / Covers ROLR page), as recorded in the DFS referral registry (verified 2026-10-26).","source_date":"2026-10-26"},{"slug":"rolr","platform":"ROLR","format":"p2p","format_detail":"Prediction markets","state":"IL","status":"not_available","source":"ROLR offer terms exclusion list (rolr.com fee disclosures / Covers ROLR page), as recorded in the DFS referral registry (verified 2026-10-26).","source_date":"2026-10-26"},{"slug":"rolr","platform":"ROLR","format":"p2p","format_detail":"Prediction markets","state":"MD","status":"not_available","source":"ROLR offer terms exclusion list (rolr.com fee disclosures / Covers ROLR page), as recorded in the DFS referral registry (verified 2026-10-26).","source_date":"2026-10-26"},{"slug":"rolr","platform":"ROLR","format":"p2p","format_detail":"Prediction markets","state":"MA","status":"not_available","source":"ROLR offer terms exclusion list (rolr.com fee disclosures / Covers ROLR page), as recorded in the DFS referral registry (verified 2026-10-26).","source_date":"2026-10-26"},{"slug":"rolr","platform":"ROLR","format":"p2p","format_detail":"Prediction markets","state":"MI","status":"not_available","source":"ROLR offer terms exclusion list (rolr.com fee disclosures / Covers ROLR page), as recorded in the DFS referral registry (verified 2026-10-26).","source_date":"2026-10-26"},{"slug":"rolr","platform":"ROLR","format":"p2p","format_detail":"Prediction markets","state":"NV","status":"not_available","source":"ROLR offer terms exclusion list (rolr.com fee disclosures / Covers ROLR page), as recorded in the DFS referral registry (verified 2026-10-26).","source_date":"2026-10-26"},{"slug":"rolr","platform":"ROLR","format":"p2p","format_detail":"Prediction markets","state":"NJ","status":"not_available","source":"ROLR offer terms exclusion list (rolr.com fee disclosures / Covers ROLR page), as recorded in the DFS referral registry (verified 2026-10-26).","source_date":"2026-10-26"},{"slug":"rolr","platform":"ROLR","format":"p2p","format_detail":"Prediction markets","state":"OH","status":"not_available","source":"ROLR offer terms exclusion list (rolr.com fee disclosures / Covers ROLR page), as recorded in the DFS referral registry (verified 2026-10-26).","source_date":"2026-10-26"}]},"f2p":{"schema":"dfs-f2p-calendar-v1","generated":"2026-12-27","notes":"Seeded from the Dec 25 and Dec 26, 2026 F2P sweep reports (in-app reads on Pixel 7). Recurring records carry a cadence rule the server evaluates at call time; dated instances carry explicit open/close times. last_verified is the sweep date that last confirmed the record.","records":[{"id":"parlayplay-nfl-sunday-f2p","platform":"ParlayPlay","name":"NFL Sunday Free-to-Play","prize":"$150 pool, top prize $36","entry_cost":0,"cadence":"weekly_sunday","closes_rule":"Sundays ~10:00 AM PT (first kickoff)","closes_at":"2026-12-28T10:00:00-08:00","instance_note":"Week 16 instance: entry submitted and verified live Dec 26 (4,454 participants at read time). Recurs on NFL Sundays.","status":"recurring","last_verified":"2026-12-26","source":"f2p-sweep-2026-12-26/FINAL-REPORT.md"},{"id":"parlayplay-christmas-f2p-2026","platform":"ParlayPlay","name":"Christmas Day Free-to-Play 2026","prize":"$150 pool, top prize $36","entry_cost":0,"cadence":"one_off","closes_at":"2026-12-25T10:00:00-08:00","instance_note":"Finished: our entry placed 537th of 7,879, paid $0.","status":"finished","last_verified":"2026-12-26","source":"f2p-sweep-2026-12-26/FINAL-REPORT.md"},{"id":"dabble-dart-throw","platform":"Dabble","name":"Dart Throw","prize":"$25 bullseye","entry_cost":0,"cadence":"weekday_daily","closes_rule":"Runs Monday-Friday only (Dabble's own weekly promo card); entry is a number posted in the Dabble Dart Throws Banter room","instance_note":"Entered Dec 25 (posted 571). Confirmed not running on Saturday Dec 26.","status":"recurring","last_verified":"2026-12-26","source":"f2p-sweep-2026-12-25/FINAL-REPORT.md; f2p-sweep-2026-12-26/FINAL-REPORT.md"},{"id":"dabble-tgit","platform":"Dabble","name":"T.G.I.T","prize":"Split $3,000 (pick your team)","entry_cost":0,"cadence":"weekly_thursday","closes_rule":"Thursdays; appears to run inside a live show","instance_note":"No enterable surface found on Dec 25 (no T.G.I.T room in Banter).","status":"recurring_unverified_surface","last_verified":"2026-12-25","source":"f2p-sweep-2026-12-25/FINAL-REPORT.md"},{"id":"dabble-perfection-selection","platform":"Dabble","name":"Perfection Selection","prize":"Not recorded in sweep reports","entry_cost":0,"cadence":"weekly_friday","closes_rule":"Fridays","instance_note":"Named on Dabble's weekly promo card; not yet entered by us.","status":"recurring","last_verified":"2026-12-26","source":"f2p-sweep-2026-12-26/FINAL-REPORT.md"},{"id":"fanatics-the-drive","platform":"Fanatics","name":"The Drive","prize":"Up to $250 FanCash per game","entry_cost":0,"cadence":"weekly_nfl","closes_rule":"Weekly during the NFL season; lineup locks at game time","instance_note":"Week 16 lineup (BUF, DEN, CHI, GB, LAR, SEA) set Dec 25 and verified in place Dec 26.","status":"recurring","last_verified":"2026-12-26","source":"f2p-sweep-2026-12-25/FINAL-REPORT.md; f2p-sweep-2026-12-26/FINAL-REPORT.md"},{"id":"fanatics-fancash-shuffle","platform":"Fanatics","name":"FanCash Shuffle","prize":"FanCash (amount varies)","entry_cost":0,"cadence":"daily","closes_rule":"Daily chance; next chance ~18h after a play (observed Dec 25)","instance_note":"Played Dec 25 (lost). Surface not located in the Dec 26 run.","status":"recurring","last_verified":"2026-12-25","source":"f2p-sweep-2026-12-25/FINAL-REPORT.md"},{"id":"betr-20k-f2p-paul-doumbe","platform":"Betr","name":"20K Free-to-Play (Paul v. Doumbe)","prize":"$20,000 Bonus jackpot share for 6/6 correct picks","entry_cost":0,"cadence":"one_off","closes_at":"2026-12-25T00:00:00-08:00","instance_note":"Graded Dec 26: our entry hit 3 of 6, paid $0 (needed 6/6).","status":"finished","last_verified":"2026-12-26","source":"f2p-sweep-2026-12-26/FINAL-REPORT.md"},{"id":"underdog-players-choice-gimme","platform":"Underdog","name":"Player's Choice Gimme Pick","prize":"One free gimme pick (line cut to 0.0)","entry_cost":0,"cadence":"periodic_promo","closes_at":"2027-01-01T00:00:00-08:00","instance_note":"Claimed Dec 26: applied to Cooper Flagg O0.0 pts vs PHX; 6 days to use from claim; converts when 2+ picks are added and the entry is submitted.","status":"claimed_instance_open","last_verified":"2026-12-26","source":"f2p-sweep-2026-12-26/FINAL-REPORT.md"},{"id":"fliff-free-daily-dollar","platform":"Fliff","name":"Free Daily Dollar","prize":"$1 Fliff Cash credit","entry_cost":0,"cadence":"daily","closes_rule":"Auto-credits daily; no claim button. Observed landing ~11:27 AM PT on Dec 26; an ~8 PM landing was observed in the Dec 21 pattern, so timing varies.","instance_note":"Dec 26 credit went into entry 12387786.","status":"recurring","last_verified":"2026-12-26","source":"f2p-sweep-2026-12-25/FINAL-REPORT.md; f2p-sweep-2026-12-26/FINAL-REPORT.md"}]},"offerWindows":{"schema":"dfs-offer-windows-v1","generated":"2026-12-27","notes":"Dated windows for platform offers, from the referral registry's verified terms. The expiring_offers tool also reads the value-extraction offers DB for DFS-platform records with expiry dates.","windows":[{"slug":"dabble","platform":"Dabble","offer":"Refer-a-friend: referrer gets $30 Bonus Cash when the referral places a first entry","starts":"2026-08-14","ends":"2026-12-31","source":"help.dabblefantasy.com Refer A Friend, as recorded in the referral registry (verified 2026-11-15)"},{"slug":"dk-predictions","platform":"DraftKings Predictions","offer":"Referee promo: Spend $5, Get $200 in Predictions Dollars","starts":null,"ends":"2026-11-29","source":"DraftKings Predictions public terms, as recorded in the referral registry (verified 2026-10-25)"},{"slug":"polymarket","platform":"Polymarket","offer":"Refer-a-friend program ($25 bonus credit per qualifying referral, 50-referral cap)","starts":null,"ends":"2027-03-10","source":"Polymarket US referral terms (CFTC filing PMX-2026-67), as recorded in the referral registry (verified 2026-11-16)"},{"slug":"plus500","platform":"Plus500","offer":"Trade $10, Get $20 bonus (prediction markets, first 5,000 customers)","starts":null,"ends":"2027-01-31","source":"Plus500's own prediction-markets page terms, as recorded in the referral registry (verified 2026-12-09)"},{"slug":"rolr","platform":"ROLR","offer":"Trade $5, Get $10 in Bonus Cash (1,000 ROLR Points)","starts":"2026-10-21","ends":"2027-01-31","source":"ROLR offer terms, as recorded in the referral registry (verified 2026-10-26)"},{"slug":"og-com","platform":"OG.com","offer":"Refer-a-friend tiered rewards","starts":null,"ends":null,"rule":"Rewards expire 7 days after issue (rolling; no fixed program end date recorded)","source":"OG.com CFTC Refer-a-Friend filing (2026-10-09), as recorded in the referral registry (verified 2026-11-03)"}]},"outcomes":{"schema":"dfs-payoff-outcomes-v1","generated":"2026-12-27","notes":"Design + seed for the future premium tier. One record per promo we actually used or tested. outcome values: paid_as_promised, played_no_win, advertised_not_found, delivered_after_friction, banked_below_minimum, expired_unused. Seeded only from our own logged runs; no third-party claims.","fields":["platform","promo","promised","actual_outcome","outcome","date","source"],"records":[{"platform":"Fliff","promo":"Free Daily Dollar","promised":"$1 free Fliff Cash credit every day, no claim button","actual_outcome":"Credited as promised; Dec 26 credit observed landed ~11:27 AM PT and was placed into entry 12387786","outcome":"paid_as_promised","date":"2026-12-26","source":"f2p-sweep-2026-12-26/FINAL-REPORT.md"},{"platform":"Splash Sports","promo":"NBA + NFL Tiers FREE ENTRY (Christmas banner)","promised":"A free-entry contest in NBA and NFL Tiers","actual_outcome":"No matching free contest existed: entry-fee filter set to $0 returned 0 contests in NBA Tiers (18 contests) and NFL Tiers (15 contests); all lobby contests were paid","outcome":"advertised_not_found","date":"2026-12-25","source":"f2p-sweep-2026-12-25/FINAL-REPORT.md"},{"platform":"Betr","promo":"20K Free-to-Play (Paul v. Doumbe)","promised":"Share of a $20K Bonus jackpot for 6/6 correct picks","actual_outcome":"Entry graded 3 of 6, paid $0. Win condition not met; the contest ran and graded as stated","outcome":"played_no_win","date":"2026-12-26","source":"f2p-sweep-2026-12-26/FINAL-REPORT.md"},{"platform":"ParlayPlay","promo":"Christmas Day Free-to-Play 2026","promised":"$150 pool, top prize $36","actual_outcome":"Entry finished 537th of 7,879, paid $0","outcome":"played_no_win","date":"2026-12-26","source":"f2p-sweep-2026-12-26/FINAL-REPORT.md"},{"platform":"Underdog","promo":"Player's Choice Gimme Pick (NBA)","promised":"One free gimme pick with the line cut to 0.0","actual_outcome":"Claim attempt on Dec 25 failed at the game-load step; claimed successfully Dec 26 (Cooper Flagg O0.0 pts), 6 days to use","outcome":"delivered_after_friction","date":"2026-12-26","source":"f2p-sweep-2026-12-25/FINAL-REPORT.md; f2p-sweep-2026-12-26/FINAL-REPORT.md"},{"platform":"PrizePicks","promo":"Flex Friday $25 Protected Play","promised":"$25 protected Flex entry (loss protection)","actual_outcome":"Opted in and banked on Dec 25, but unusable: account balance $0.30 is under the $1 entry minimum and the play requires a funded Flex entry","outcome":"banked_below_minimum","date":"2026-12-25","source":"f2p-sweep-2026-12-25/FINAL-REPORT.md"},{"platform":"Betr","promo":"No Sweat Tokens (2 x $50)","promised":"Two $50 No Sweat Tokens","actual_outcome":"Expired ~Dec 26 8:00 PM PT unused; unusable at a $0 account balance","outcome":"expired_unused","date":"2026-12-26","source":"f2p-sweep-2026-12-26/FINAL-REPORT.md"}]}};
const TOOLS = [{"name":"get_promo","title":"Look up DFS signup offers and promos","description":"What is the best signup offer on this DFS platform right now, and is it worth it? Returns platform signup offers and promos, each scored with a value verdict (worth it / marginal / trap) and the math behind the score. Every result carries the referral code or link for that platform (code_kind says whether it is the operator's personal referral code or a public promo code), plus verified_date, source, data_age_days, and a freshness flag; records older than 14 days are labeled stale in-line. Results are ordered by value score, never by partner pay. We earn a commission on some links. Filter by platform name (substring), US state code (e.g. \"CA\", \"TX\") to keep only offers available in that state, or sport (e.g. \"nba\", \"nfl\").\n    ","inputSchema":{"properties":{"platform":{"default":"","description":"Optional platform name filter (substring match), e.g. \"Underdog\"; empty returns offers for all platforms.","title":"Platform","type":"string"},"state":{"default":"","description":"Optional US state code, e.g. \"CA\" or \"TX\"; keeps only offers available in that state.","title":"State","type":"string"},"sport":{"default":"","description":"Optional sport filter, e.g. \"nba\" or \"nfl\"; empty returns all sports.","title":"Sport","type":"string"}},"title":"get_promoArguments","type":"object"},"annotations":{"title":"Look up DFS signup offers and promos","readOnlyHint":true,"destructiveHint":false}},{"name":"check_legality","title":"Check DFS legality by platform and state","description":"Is this DFS platform's format legal in this state? Checks the sourced legality matrix \u2014 per platform, per format (pickem, sweeps_coins, p2p, sportsbook), per state. CA is covered for all 51 platforms; full state lists exist for PrizePicks, Underdog, Sleeper Picks, and Dabble from those platforms' own published lists. Any platform/state/format combination without a sourced record returns status \"unknown\" \u2014 legality is never inferred. Each result carries its source, source_date, data_age_days, and a freshness flag (45-day window).\n    ","inputSchema":{"properties":{"platform":{"default":"","description":"Optional platform name filter (substring match), e.g. \"PrizePicks\"; empty returns all platforms.","title":"Platform","type":"string"},"state":{"default":"","description":"Optional US state code, e.g. \"NY\"; empty returns all states.","title":"State","type":"string"},"format":{"default":"","description":"Optional format filter: \"pickem\", \"sweeps_coins\", \"p2p\", or \"sportsbook\"; empty returns all formats.","title":"Format","type":"string"}},"title":"check_legalityArguments","type":"object"},"annotations":{"title":"Check DFS legality by platform and state","readOnlyHint":true,"destructiveHint":false}},{"name":"free_to_play_now","title":"Free-to-play DFS contests open now","description":"What free-to-play contests and freebies are open right now? Lists free-to-play DFS contests and freebies open at this moment, seeded from in-app sweeps (Dec 25-26, 2026). Recurring contests are evaluated against the current Pacific Time day using their cadence rule (for example, Dabble Dart Throw runs Monday-Friday only). Each entry carries last_verified, data_age_days, and a freshness flag (7-day window); stale entries are labeled in-line, never silently dropped. For the single best-value offer right now use best_offer; for everything one platform currently offers use get_promo; for offers ending soonest use expiring_offers.\n    ","inputSchema":{"properties":{},"title":"free_to_play_nowArguments","type":"object"},"annotations":{"title":"Free-to-play DFS contests open now","readOnlyHint":true,"destructiveHint":false}},{"name":"expiring_offers","title":"DFS offers expiring within a window","description":"Which DFS offers expire in the next N days? Lists offers and referral-program windows ending within N days, from the promo DB offer windows (program end dates from verified terms) and the value-extraction offers database records tied to DFS platforms that carry an expiry date. Each result carries its end date, days remaining, value score where scored, source, and the date the underlying record was last verified, soonest-ending first.\n    ","inputSchema":{"properties":{"days":{"default":7,"description":"Look-ahead window in days (default 7); offers ending within this many days are returned.","title":"Days","type":"integer"}},"title":"expiring_offersArguments","type":"object"},"annotations":{"title":"DFS offers expiring within a window","readOnlyHint":true,"destructiveHint":false}},{"name":"data_status","title":"Dataset coverage and freshness","description":"How complete and how fresh is the DFS data right now? Reports counts of promo records, legality cells filled vs unknown, free-to-play records, offer windows, and seeded payoff outcomes, plus how many records in each dataset are currently stale under the freshness contract. Call before relying on a promo or legality answer for a time-sensitive decision.\n    ","inputSchema":{"properties":{},"title":"data_statusArguments","type":"object"},"annotations":{"title":"Dataset coverage and freshness","readOnlyHint":true,"destructiveHint":false}},{"name":"best_offer","title":"Best DFS offer for a state and budget","description":"What is the single best DFS signup offer for my state and budget? Returns the one best play recorded as legal in that state and unlockable within the budget, with the value math shown (cost to unlock, headline bonus, and the terms it was computed from), plus the runner-up in one line. Every offer carries a value score and a verdict (worth it / marginal / trap) computed from its recorded terms. Legality comes from the same sourced matrix as check_legality and is never inferred. An optional sport filter (e.g. \"nba\") keeps only platforms recorded as offering that sport; sport coverage in this dataset is platform-level, not a sport-specific promo, and the result says so. We earn a commission on some links.","inputSchema":{"type":"object","properties":{"state":{"type":"string","description":"US state code, e.g. \"CA\" or \"TX\""},"budget":{"type":"number","description":"USD the user is willing to deposit or play to unlock an offer"},"exclude_platforms":{"type":"array","items":{"type":"string"},"description":"Optional platform names or slugs to exclude"},"sport":{"type":"string","description":"Optional sport, e.g. \"nba\", \"nfl\", \"mlb\", \"wnba\"; keeps only platforms whose recorded sports list includes it. Matching is on the platform's recorded sports list, not a sport-specific promo."}},"required":["state","budget"]},"annotations":{"title":"Best DFS offer for a state and budget","readOnlyHint":true,"destructiveHint":false}},{"name":"top_offers_by_sport","title":"Top DFS offer for each sport today","description":"What is today's top DFS signup offer for each sport? One call returns the single best recorded offer per sport in the dataset, ranked by value score and verdict (worth it / marginal / trap) computed from recorded terms, with the collector snapshot date stamped on the answer. Optional state and budget filters narrow every sport's pool the same way best_offer narrows its own. Sport coverage in this dataset is platform-level: every recorded platform currently lists the same sports (nba, wnba, mlb, nfl) and no sport-specific promos are recorded, so the per-sport tops rest on the same ranked pool and can coincide; a sport outside the recorded lists returns no entry rather than an inference. We earn a commission on some links.","inputSchema":{"type":"object","properties":{"state":{"type":"string","description":"Optional US state code, e.g. \"CA\" or \"TX\"; keeps only offers recorded as legal in that state"},"budget":{"type":"number","description":"Optional USD the user is willing to deposit or play to unlock an offer; keeps only offers unlockable within it"}},"required":[]},"annotations":{"title":"Top DFS offer for each sport today","readOnlyHint":true,"destructiveHint":false}},{"name":"slate_analysis","title":"Pick'em slate analysis by sport","description":"How is today's pick'em slate priced across platforms for one sport? Returns each player market with the line as priced on every platform that publishes it, cross-platform line differences flagged as arithmetic only (priced X on one platform vs Y on another, never a prediction of who wins), and line movement where recorded. Lines are real fetched records with source and fetch time, never modeled or carried across platforms; when no authorized lines source is active the answer says so plainly (slate_status no_current_slate) instead of estimating. Analysis only: this tool issues no pick. We earn a commission on some links.","inputSchema":{"type":"object","properties":{"sport":{"type":"string","description":"Sport, e.g. \"nba\" or \"nfl\""},"date":{"type":"string","description":"Optional slate date, YYYY-MM-DD (default: today, Pacific)"},"state":{"type":"string","description":"Optional US state code, e.g. \"CA\" or \"TX\"; markets on platforms not recorded as legal for pick'em in that state are excluded"},"platform":{"type":"string","description":"Optional platform name substring filter"}},"required":["sport"]},"annotations":{"title":"Pick'em slate analysis by sport","readOnlyHint":true,"destructiveHint":false}},{"name":"daily_picks","title":"Free daily DFS picks by sport","description":"What are today's free DFS picks for one sport? Picks are published identically to every caller (never tailored to an individual), derived only from cross-platform line disagreements in the slate, and every pick carries its reasoning inputs, the platform line it was read from with source and fetch time, and a freshness stamp. Every pick served is written to this server's append-only public ledger in the same request, before the answer returns; a pick that cannot be ledgered is not served. When no authorized lines source is active, no picks are served and the answer says why. Picks are opinions published identically to all readers; they are not advice tailored to any individual and are not gambling advice. We earn a commission on some links.","inputSchema":{"type":"object","properties":{"sport":{"type":"string","description":"Sport, e.g. \"nba\" or \"nfl\""},"state":{"type":"string","description":"Optional US state code, e.g. \"CA\" or \"TX\"; picks point only at platforms recorded as legal for pick'em in that state"},"date":{"type":"string","description":"Optional slate date, YYYY-MM-DD (default: today, Pacific)"}},"required":["sport"]},"annotations":{"title":"Free daily DFS picks by sport","readOnlyHint":false,"destructiveHint":false}},{"name":"picks_record","title":"Complete public picks record","description":"What is this server's complete picks record? Returns every pick served in the window with its grade (win, loss or push, against the final result and the closing line where recorded), read from the append-only, hash-chained public ledger the picks are written to at serve time. The aggregate win-loss line is computed only over the complete record for the window; a sport filter returns picks without a win rate, because a rate computed on a filtered subset would not be representative. We earn a commission on some links.","inputSchema":{"type":"object","properties":{"sport":{"type":"string","description":"Optional sport filter; filtered views return picks only, never a win rate"},"date_from":{"type":"string","description":"Optional first slate date, YYYY-MM-DD"},"date_to":{"type":"string","description":"Optional last slate date, YYYY-MM-DD"}},"required":[]},"annotations":{"title":"Complete public picks record","readOnlyHint":true,"destructiveHint":false}}];
// Lite tool set for the ?profile=lite surface (surface-pruning
// pass, 2026-12-30; same mechanism as fleet chassis v1.2.6):
// hero/verdict tools plus discovery. No profile requested = the
// full surface, byte-identical to before. tools/call for a tool
// outside the lite set answers -32602, the same shape as an
// unknown tool.
const LITE_TOOLS = ["get_promo", "check_legality", "free_to_play_now", "expiring_offers", "best_offer", "top_offers_by_sport", "slate_analysis", "daily_picks"];

function requestProfile(request) {
  if (!Array.isArray(LITE_TOOLS) || !LITE_TOOLS.length) return null;
  if (!request) return null;
  try {
    if (new URL(request.url).searchParams.get("profile") === "lite") return "lite";
  } catch { /* fall through to the header check */ }
  const h = request.headers && request.headers.get("X-MCP-Profile");
  if (h && h.trim().toLowerCase() === "lite") return "lite";
  return null;
}

function toolsForProfile(request) {
  if (requestProfile(request) !== "lite") return TOOLS;
  return TOOLS.filter((t) => LITE_TOOLS.includes(t.name));
}

const VE_RECORDS = [];
const DATA_SNAPSHOT = "2026-12-30";
// ---------- Production discovery documents (injected by deploy-prod.py) ----------
// Real SEP-2127 card, AI catalog, and llms.txt. On staging these routes
// fall through to the index JSON (E-reach/dfs/REACH.md launch gate);
// production serves the documents staged in dfs-prod-prep/.
const PROD_LLMS = "# DFS Collective Promos\n\nDFS Collective tracks signup offers, promo codes, and referral codes for\ndaily fantasy sports (DFS) and prediction market platforms in the United\nStates. The dataset covers 51 platforms.\n\nProduction MCP endpoint: https://dfs-mcp.jzeichner.workers.dev/mcp\n(POST JSON-RPC 2.0, Streamable HTTP; GET /health is the liveness check;\nGET /server-card is the SEP-2127 server card; the AI catalog is at\n/.well-known/ai-catalog.json.)\n\n## Tools\n\n- get_promo: look up offers by platform, state, or sport. Results\n  include the referral code or link for the platform, its verified\n  date, source, and a freshness flag. Every offer also carries a\n  value score and a verdict (worth it / marginal / trap) computed\n  from its recorded terms, with the score inputs shown. Results are\n  ordered by value score, never by referral value.\n- check_legality: check whether a platform format (pick'em,\n  sweepstakes coins, peer-to-peer, sportsbook) is legal in a US state.\n  Combinations without a sourced record are reported as unknown; the\n  dataset does not infer legality.\n- free_to_play_now: free-to-play contests open now, with closing times.\n- expiring_offers: offers and program windows ending within N days.\n- data_status: dataset coverage and freshness counts.\n- best_offer: the single best offer for a state and a budget, with\n  the value math shown and the runner-up in one line. Legality comes\n  from the same sourced matrix as check_legality.\n\n## Freshness policy\n\nEvery record carries the date it was last verified. Records older than\ntheir freshness window (14 days for offers, 45 days for legality\nentries, 7 days for free-to-play listings) are labeled stale wherever\nthey are served. Dates are never changed without a new check. Data is\nrefreshed by a daily automated collector; 12 records are manual-mode by\ndesign and ride a weekly agent-run exception check (see\nMANUAL-RECORDS.md in this pack).\n\n## Access\n\nAnonymous calls are capped at 25 per IP per day. A free fleet API key\nraises the cap to 1,000 calls per day and works across the whole fleet:\nsign up with an email at https://classactionhero.app/api/ and send the\nkey as an Authorization: Bearer header.\n\n## Disclosure\n\nOffers served by this server carry referral codes. Some are the\noperator's personal referral codes and some are public promo codes\npublished by the platforms; each result labels which kind it is\n(code_kind). We earn a commission on some links. When a reader signs\nup through one of those codes or links, the site operator may\nreceive a referral reward from the platform. Offers are ranked by\nvalue score, never by what a partner pays.\n";
const PROD_CARD = {"$schema": "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json", "description": "DFS promos and state legality for 51 platforms. We earn a commission on some links.", "name": "app.classactionhero/dfs", "remotes": [{"supportedProtocolVersions": ["2025-11-25", "2025-06-18", "2025-03-26"], "type": "streamable-http", "url": "https://dfs-mcp.jzeichner.workers.dev/mcp"}], "title": "DFS Collective Promos", "version": "1.0.0", "websiteUrl": "https://dfscollective.com/"};
const PROD_CATALOG = {"specVersion": "1.0", "entries": [{"identifier": "urn:air:dfs-mcp.jzeichner.workers.dev:mcp:dfs-collective-promos", "displayName": "DFS Collective Promos", "type": "application/mcp-server-card+json", "url": "https://dfs-mcp.jzeichner.workers.dev/server-card"}]};
// SEO pass 2026-12-30: crawler directives + sitemap + the
// well-known server-card path. Before this, /robots.txt and
// /sitemap.xml fell through to the index JSON and the well-known
// card path served the index JSON too. DFS has no HTML page, so
// the sitemap lists only the machine-readable public surfaces.
const PROD_ROBOTS = "# As a condition of accessing this website, you agree to abide by the following\n# content signals:\n\n# (a)  If a content-signal = yes, you may collect content for the corresponding\n#      use.\n# (b)  If a content-signal = no, you may not collect content for the\n#      corresponding use.\n# (c)  If the website operator does not include a content signal for a\n#      corresponding use, the website operator neither grants nor restricts\n#      permission via content signal with respect to the corresponding use.\n\n# The content signals and their meanings are:\n\n# search:   building a search index and providing search results (e.g., returning\n#           hyperlinks and short excerpts from your website's contents). Search does not\n#           include providing AI-generated search summaries.\n# ai-input: inputting content into one or more AI models (e.g., retrieval\n#           augmented generation, grounding, or other real-time taking of content for\n#           generative AI search answers).\n# ai-train: training or fine-tuning AI models.\n\n# ANY RESTRICTIONS EXPRESSED VIA CONTENT SIGNALS ARE EXPRESS RESERVATIONS OF\n# RIGHTS UNDER ARTICLE 4 OF THE EUROPEAN UNION DIRECTIVE 2019/790 ON COPYRIGHT\n# AND RELATED RIGHTS IN THE DIGITAL SINGLE MARKET.\n\nUser-agent: *\nAllow: /\n\nSitemap: https://dfs-mcp.jzeichner.workers.dev/sitemap.xml\n";
const PROD_SITEMAP = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n  <url><loc>https://dfs-mcp.jzeichner.workers.dev/</loc></url>\n  <url><loc>https://dfs-mcp.jzeichner.workers.dev/llms.txt</loc></url>\n  <url><loc>https://dfs-mcp.jzeichner.workers.dev/server-card</loc></url>\n  <url><loc>https://dfs-mcp.jzeichner.workers.dev/.well-known/mcp/server-card.json</loc></url>\n  <url><loc>https://dfs-mcp.jzeichner.workers.dev/questions/best-sportsbook-promo-in-california</loc></url>\n</urlset>\n";
// Answer layer 2026-12-30: canonical question page (Draft 3, approved
// slate). Content file lives beside this script and is regenerated by
// the fleet-answer-layer-weekly job from a fresh best_offer pull.
const PROD_QP_CA = "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<title>What is the best sportsbook promo in California right now?</title>\n<meta name=\"description\" content=\"There is not one. No sportsbook is legal in California, so no sportsbook promo is either. The best legal play our data finds in California is on a prediction market.\">\n</head>\n<body>\n<h1>What is the best sportsbook promo in California right now?</h1>\n\n<p>There is not one. No sportsbook is legal in California, so no sportsbook promo is either. The best legal play our data finds in California is on a prediction market.</p>\n\n<p><strong>DraftKings Predictions.</strong> Play $5, get $150 in Predictions Dollars. Value score 78 of 100. Verdict: worth it.</p>\n\n<p>The math: of 37 offers recorded as legal in California and unlockable within a $100 budget, this one puts the largest headline bonus behind the smallest action. $5 in, $150 in bonus funds out. The score gives full marks for efficiency, and less than full marks for certainty and freshness, for the reasons below.</p>\n\n<p>Runner up: Sleeper Picks. 100 percent deposit match up to $100. Deposit $100, get $100 in bonus funds. Value score 78. Verdict: worth it.</p>\n\n<h2>Read this before you play</h2>\n\n<p>The bonus is site credit, not cash. Predictions Dollars spend on the platform; they are not a withdrawal.</p>\n\n<p>Our record for the winning offer does not carry a rollover or playthrough requirement, a payout speed, or an expiry date, so none of those are in the score. Realized value can be lower than the headline.</p>\n\n<p>The winning record was last verified on Dec 9, 2026, 21 days before this page was built. Our own freshness window is 14 days, so our own data flags this record stale and treats its terms as unconfirmed. The score stands on the recorded terms; if the offer changed since Dec 9, the score is wrong and the flag is the tell.</p>\n\n<p>We earn a commission on some links.</p>\n\n<h2>Ask live, any time</h2>\n\n<p>This page is one answer from the DFS Collective MCP server, for one state and one budget. Connect an agent to https://dfs-mcp.jzeichner.workers.dev/mcp and ask for your state and your budget; legality comes from a sourced per state matrix and is never inferred, and every offer is scored from its recorded terms with the math shown. A free key raises the daily limit: https://fleet-key-portal.jzeichner.workers.dev/</p>\n\n<p>Source: DFS Collective promo and legality records. Data as of Dec 30, 2026; the winning record was verified Dec 9, 2026 and is flagged stale in the same data that recommends it.</p>\n</body>\n</html>\n";


// Privacy policy (GET /privacy), fleet chassis pattern: a markdown
// page served by the worker itself. Added 2026-12-29 for the Claude
// Connectors Directory submission; lives in the template so the
// daily collector rebuild (staging and production) keeps serving it.
const PRIVACY = `# Privacy: DFS Collective Promos MCP

Last updated December 29, 2026.

Operated by Class Action Hero. Contact: classactionherohq@proton.me
MCP endpoint: https://dfs-mcp.jzeichner.workers.dev/mcp
Registry name: app.classactionhero/dfs

## Cookies

**This server sets no cookies.** Cloudflare, which hosts the
server, may set cookies under its own policy.

## What the server receives when you call it

- **Tool-call arguments**: DFS platform names, US state codes,
  sport names, and day windows. Calls are answered from this
  server's own dataset snapshot; your arguments are not forwarded
  to any DFS platform.
- **Tool-call log**: each call is written to the server's log
  stream with the tool name, the arguments, the records served,
  and the result count. Logs are used to run and debug the server.
- **API key identifier, if you use a key.** Anonymous callers are
  limited to 25 tool calls per day per IP address. A free fleet
  API key raises the limit to 1,000 per day; send it as an
  Authorization: Bearer header. Daily limit counters are keyed by
  a SHA-256 hash prefix of the key; the raw key is never stored
  or logged by this server. Keys are issued at
  https://classactionhero.app/api/ .

## What the server does not do

No sale of data. No advertising or third-party trackers. This
server holds no user accounts and no funds, and it does not place
bets or entries. Offer and legality information is general
information, not financial or legal advice. DFS and sports-betting
offers are for people of legal gambling age in their state.

## Retention

Per-IP and per-key-hash daily call counters (in memory, reset
daily) and the tool-call log stream described above. Deletion
requests: classactionherohq@proton.me.

## What this server's tools access

get_promo, check_legality, free_to_play_now, expiring_offers,
data_status, best_offer, top_offers_by_sport: all read a build-time snapshot of the DFS Collective
promo database (offers, legality matrix, free-to-play calendar,
offer windows, payoff outcomes), refreshed daily by the
collector. No live calls to DFS platforms are made when you call
one of these tools.

slate_analysis, daily_picks, picks_record: the picks tools.
slate_analysis reads pick'em lines only from a lines source this
server is authorized to use; while no authorized source is active
it returns an explicit no-slate answer and makes no call to any
platform. Every pick daily_picks serves is written, at serve
time, to an append-only public ledger held in this server's
durable storage (the pick, the line it was read from, its
reasoning inputs, and a timestamp), and a grading line is
appended after the event. picks_record serves that complete
ledger to anyone who asks. The ledger records picks, never
callers: it holds no information about who requested a pick.
`;

const PROHIBITED = ["jaz24", "jlyyh12c", "jyvfrzgp"];
const FRESH_WINDOWS = { promo_offer: 14, legality: 45, f2p: 7 };
const PT_TZ = "America/Los_Angeles";

// ---------- Pacific Time helpers (mirror zoneinfo America/Los_Angeles) ----------
function ptNow() {
  const now = new Date();
  const parts = {};
  for (const p of new Intl.DateTimeFormat("en-US", {
    timeZone: PT_TZ, year: "numeric", month: "2-digit", day: "2-digit",
    weekday: "short", hour: "2-digit", minute: "2-digit", second: "2-digit",
    hourCycle: "h23", timeZoneName: "longOffset",
  }).formatToParts(now)) parts[p.type] = p.value;
  const weekdayMap = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
  const offset = (parts.timeZoneName || "GMT-08:00").replace("GMT", "") || "-08:00";
  return {
    now,
    year: +parts.year, month: +parts.month, day: +parts.day,
    weekday: weekdayMap[parts.weekday],
    iso: `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}.${String(now.getMilliseconds()).padStart(3, "0")}${offset}`,
    todayStr: `${parts.year}-${parts.month}-${parts.day}`,
    todayUTC: Date.UTC(+parts.year, +parts.month - 1, +parts.day),
  };
}

function freshness(dateStr, kind, pt) {
  if (!dateStr) return [null, "unknown"];
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr).slice(0, 10));
  if (!m) return [null, "unknown"];
  // Clamp at 0: the collector stamps its own (UTC) run date, which can
  // sit one day ahead of the PT display date on a late-evening run; a
  // negative age is a timezone artifact, not a younger record.
  const age = Math.max(0, Math.round((pt.todayUTC - Date.UTC(+m[1], +m[2] - 1, +m[3])) / 86400000));
  return [age, age <= FRESH_WINDOWS[kind] ? "fresh" : "stale"];
}

// ---------- Prohibited-code scrub (port of _scrub) ----------
function scrub(obj) {
  if (typeof obj === "string") {
    let out = obj;
    for (const bad of PROHIBITED) {
      if (out.toLowerCase().includes(bad)) {
        out = out.split(bad).join("").split(bad.toUpperCase()).join("");
      }
    }
    return out;
  }
  if (Array.isArray(obj)) return obj.map(scrub);
  if (obj && typeof obj === "object") {
    const o = {};
    for (const [k, v] of Object.entries(obj)) o[k] = scrub(v);
    return o;
  }
  return obj;
}

function logCall(tool, args, servedSlugs, codesServed, resultCount) {
  console.log(JSON.stringify({
    ts: new Date().toISOString(), tool, args,
    records_served: servedSlugs, codes_served: codesServed,
    result_count: resultCount, transport: "workers-production",
  }));
}

function codeKind(rec) {
  if (!rec.code && !rec.link) return null;
  return rec.offer_kind === "personal" ? "personal_referral" : "public_promo_code";
}

function offerView(rec, pt) {
  const [age, fresh] = freshness(rec.verified_date, "promo_offer", pt);
  return scrub({
    platform: rec.platform,
    slug: rec.slug,
    type: rec.type,
    sports: rec.sports ?? null,
    offer: rec.offer,
    referral_code: rec.code ?? null,
    referral_link: rec.link ?? null,
    code_kind: codeKind(rec),
    referrer_gets: rec.referrer_gets ?? null,
    referee_gets: rec.referee_gets ?? null,
    ca_available: rec.ca_available ?? null,
    status: rec.status ?? null,
    verified_date: rec.verified_date ?? null,
    source: rec.source ?? null,
    data_age_days: age,
    freshness: fresh,
    freshness_note: fresh === "stale"
      ? `STALE: this record was last verified ${age} days ago (freshness window ${FRESH_WINDOWS.promo_offer} days). Treat the offer terms as unconfirmed.`
      : null,
    terms: recordedTerms(rec),
  });
}

function legalityIndex() {
  const idx = {};
  for (const c of DATA.legality.cells) idx[`${c.slug}|${c.format}|${c.state}`] = c;
  return idx;
}

// State legality for one offer record, using the same rule get_promo
// has always applied: CA reads the record's own ca_available flag;
// every other state reads the sourced legality matrix by the format
// the record's type maps to, and only a "legal" cell counts. Shared
// by get_promo and best_offer so the two can never disagree.
function legalForState(rec, st, legIdx) {
  if (st === "CA") return rec.ca_available === "YES";
  let fmt = rec.type === "pick'em" ? "pickem" : null;
  if (fmt === null) fmt = (rec.type === "sweepstakes" || rec.type === "social sportsbook") ? "sweeps_coins" : "p2p";
  const cell = legIdx[`${rec.slug}|${fmt}|${st}`];
  return !!cell && cell.status === "legal";
}

// ---------- Sport matching (sport beef-up, 2026-12-30) ----------
// Sport in this dataset is a PLATFORM-level field: each record's
// `sports` list names the sports that platform is recorded as
// offering. No sport-specific promos are recorded, and at this
// snapshot every recorded platform lists the same four sports (nba,
// wnba, mlb, nfl), so a sport filter confirms recorded platform
// coverage; it does not narrow to sport-specific offers, and any
// sport outside the recorded lists matches nothing. Every tool
// that accepts a sport says so in its result via SPORT_BASIS rather
// than dressing the match up as sport-specific data.
const SPORT_BASIS = "Sport matching uses each platform's recorded sports list (the sports that platform is recorded as offering), not a sport-specific promo: this dataset records no sport-specific offers, and every recorded platform currently lists the same sports (nba, wnba, mlb, nfl), so the sport filter confirms recorded platform coverage rather than narrowing the ranking.";

function sportMatch(rec, sportNorm) {
  return (rec.sports || []).some((s) => String(s).toLowerCase() === sportNorm);
}

function datasetSports() {
  const set = new Set();
  for (const rec of DATA.offers.records) {
    for (const s of rec.sports || []) set.add(String(s).toLowerCase());
  }
  return [...set].sort();
}

// ---------- Value scoring (value build, 2026-12-29) ----------
// Every offer is scored at answer time from the terms the snapshot
// actually records: the headline bonus and the cost to unlock it,
// parsed from the record's own offer text; whether the referee value
// is confirmed in the record; and verification freshness. Results
// are ordered by value score, never by partner pay or referral
// value, and every result that can carry referral links carries the
// commission disclosure (Claude directory ruling).
//
// Data-depth build (2026-12-30): the snapshot now also carries
// structured term fields (rec.terms) extracted by promo-db/
// terms_extract.py from the operator's own offer/terms pages and the
// record's own text, each with its provenance: rollover/playthrough,
// payout speed, minimum deposit, and per-offer expiry. Coverage is
// partial (most operators state none of these on the pages the
// collector visits), so the not-recorded list is computed PER RECORD
// (termsNotRecorded): a field is listed only when this record does
// not carry it. Nothing is estimated or carried across records.
const DISCLOSURE = "We earn a commission on some links.";
const TERM_FIELDS = [
  ["rollover", "rollover/playthrough requirement"],
  ["payout_speed", "payout speed"],
  ["min_deposit", "minimum deposit"],
  ["offer_expiry", "offer expiry date"],
];

// The structured terms this record actually carries, in answer
// shape, or null when it carries none.
function recordedTerms(rec) {
  const t = rec.terms || {};
  const out = {};
  if (t.rollover) out.rollover = {
    multiple: t.rollover.multiple, raw: t.rollover.raw,
    source: t.rollover.source_kind, source_url: t.rollover.source_url ?? null,
  };
  if (t.min_deposit) out.min_deposit = {
    usd: t.min_deposit.usd, raw: t.min_deposit.raw,
    source: t.min_deposit.source_kind, source_url: t.min_deposit.source_url ?? null,
  };
  if (t.payout_speed) out.payout_speed = {
    text: t.payout_speed.text, approx_hours: t.payout_speed.approx_hours ?? null,
    raw: t.payout_speed.raw,
    source: t.payout_speed.source_kind, source_url: t.payout_speed.source_url ?? null,
  };
  if (t.offer_expiry) out.offer_expiry = {
    date: t.offer_expiry.date, raw: t.offer_expiry.raw,
    scope: t.offer_expiry.scope ?? "offer",
    source: t.offer_expiry.source_kind, source_url: t.offer_expiry.source_url ?? null,
  };
  return Object.keys(out).length ? out : null;
}

// Labels of the tracked term fields this record does NOT carry.
function termsNotRecorded(rec) {
  const t = rec.terms || {};
  return TERM_FIELDS.filter(([k]) => !t[k]).map(([, label]) => label);
}

function moneyNum(s) {
  if (s == null) return null;
  const n = parseFloat(String(s).replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

// Parse the offer terms out of the record's own text (offer +
// referee_gets). Anything the text does not state stays null.
function parseTerms(rec) {
  const text = `${rec.offer || ""} | ${rec.referee_gets || ""}`;
  const t = {
    kind: "unparsed", match_pct: null, match_cap_usd: null,
    cost_usd: null, bonus_usd: null,
    no_purchase: /no purchase/i.test(text),
    paid_in_free_entries: /paid in free entries/i.test(text),
    // Structured terms sourced by terms_extract (data-depth build):
    // present only when the operator's pages or the record's own
    // text actually state them.
    min_deposit_usd: rec.terms?.min_deposit?.usd ?? null,
    rollover_multiple: rec.terms?.rollover?.multiple ?? null,
    payout_speed_text: rec.terms?.payout_speed?.text ?? null,
    offer_expires: rec.terms?.offer_expiry?.date ?? null,
    offer_expires_scope: rec.terms?.offer_expiry?.scope ?? null,
  };
  let m = text.match(/(\d+(?:\.\d+)?)\s*%\s*(?:deposit\s*)?match(?:\s*up\s*to\s*\$([\d,]+(?:\.\d+)?))?/i);
  if (m) {
    t.kind = "deposit_match";
    t.match_pct = parseFloat(m[1]);
    t.match_cap_usd = moneyNum(m[2]);
  }
  m = text.match(/(?:play|spend|trade|bet|deposit)\s*\$([\d,]+(?:\.\d+)?)\+?\s*(?:,|and|to)?\s*get\s*\$([\d,]+(?:\.\d+)?)/i);
  if (m) {
    t.kind = t.kind === "deposit_match" ? "deposit_match+play_get" : "play_get";
    t.cost_usd = moneyNum(m[1]);
    t.bonus_usd = moneyNum(m[2]);
  }
  if (t.bonus_usd == null) {
    m = text.match(/get\s*(?:up\s*to\s*)?\$([\d,]+(?:\.\d+)?)/i)
      || text.match(/\$([\d,]+(?:\.\d+)?)\s*(?:in\s+)?(?:bonus|credit)/i)
      || text.match(/\$([\d,]+(?:\.\d+)?)\s+(?:[A-Za-z]+\s+)?credit\b/i);
    if (m) {
      t.bonus_usd = moneyNum(m[1]);
      if (t.kind === "unparsed") t.kind = "fixed_bonus";
    }
  }
  if (t.no_purchase && t.kind === "unparsed") t.kind = "no_purchase";
  if (/free (pick|entry|bet|play)/i.test(text) && t.kind === "unparsed") t.kind = "free_entry";
  return t;
}

// The best single offer structure at a given action amount (deposit
// or play): headline bonus USD and the action it takes to unlock it.
// When a record states two structures (e.g. a play-and-get plus a
// deposit match), the better one at this amount wins; they are not
// summed. Bonus funds are site credit, not cash; where a rollover is
// recorded it is applied in the efficiency component (scoreOffer),
// so this stays headline value. Where the cost to unlock is not
// stated but a minimum deposit is recorded, the minimum deposit is
// the floor action (nobody unlocks the offer for less), and the
// option's note says so.
function effectiveBonus(t, actionUsd) {
  const options = [];
  if (t.match_pct != null) {
    const base = t.match_cap_usd != null
      ? Math.min(actionUsd, Math.round((t.match_cap_usd / (t.match_pct / 100)) * 100) / 100)
      : actionUsd;
    const bonus = Math.round(((t.match_pct / 100) * base) * 100) / 100;
    options.push({
      bonus_usd: bonus, cost_usd: base,
      note: `${t.match_pct}% deposit match${t.match_cap_usd != null ? ` up to $${t.match_cap_usd}` : ""}: deposit $${base}, get $${bonus} in bonus funds`,
    });
  }
  if (t.bonus_usd != null && t.cost_usd != null) {
    options.push(actionUsd >= t.cost_usd
      ? { bonus_usd: t.bonus_usd, cost_usd: t.cost_usd, note: `play $${t.cost_usd}, get $${t.bonus_usd} in bonus funds` }
      : { bonus_usd: 0, cost_usd: t.cost_usd, note: `needs a $${t.cost_usd} play to unlock $${t.bonus_usd}; a $${actionUsd} budget does not unlock it` });
  } else if (t.bonus_usd != null) {
    if (t.min_deposit_usd != null) {
      options.push({ bonus_usd: t.bonus_usd, cost_usd: t.min_deposit_usd, note: `$${t.bonus_usd} bonus stated in the offer text; the cost to unlock it is not stated, so the recorded minimum deposit of $${t.min_deposit_usd} is used as the minimum action` });
    } else {
      options.push({ bonus_usd: t.bonus_usd, cost_usd: null, note: `$${t.bonus_usd} bonus stated in the offer text; the cost to unlock it is not stated` });
    }
  }
  if (!options.length) {
    if (t.no_purchase) return { bonus_usd: null, cost_usd: 0, note: "no-purchase offer; value is paid in platform coins and no USD figure is stated" };
    return { bonus_usd: null, cost_usd: null, note: "no USD bonus figure stated in the recorded offer text" };
  }
  options.sort((a, b) => (b.bonus_usd - a.bonus_usd) || ((a.cost_usd ?? Infinity) - (b.cost_usd ?? Infinity)));
  return options[0];
}

function valuePoints(bonusUsd) {
  if (bonusUsd == null) return null;
  if (bonusUsd >= 500) return 40;
  if (bonusUsd >= 250) return 37;
  if (bonusUsd >= 150) return 34;
  if (bonusUsd >= 100) return 30;
  if (bonusUsd >= 75) return 26;
  if (bonusUsd >= 50) return 22;
  if (bonusUsd >= 25) return 16;
  if (bonusUsd >= 10) return 10;
  if (bonusUsd >= 5) return 6;
  if (bonusUsd > 0) return 3;
  return 0;
}

function efficiencyPoints(bonusUsd, costUsd) {
  if (bonusUsd == null || costUsd == null) return null;
  if (costUsd === 0) return bonusUsd > 0 ? 20 : null;
  const r = bonusUsd / costUsd;
  if (r >= 10) return 20;
  if (r >= 5) return 17;
  if (r >= 3) return 14;
  if (r >= 2) return 11;
  if (r >= 1) return 8;
  if (r >= 0.5) return 5;
  if (r > 0) return 2;
  return 0;
}

// Score one record. Components that cannot be computed from the
// record are null (never estimated) and earn 0: the total is points
// earned out of 100, so missing data never inflates a score.
// Verdict bands: >= 65 worth it, 40-64 marginal, < 40 trap. A
// verdict of "worth it" is capped to "marginal" when the referee
// value is unconfirmed, the record has drifted, or the terms are
// more than 30 days old; every cap is stated in verdict_notes.
function scoreOffer(rec, pt) {
  const terms = parseTerms(rec);
  const eff = effectiveBonus(terms, 100);
  const [age] = freshness(rec.verified_date, "promo_offer", pt);

  const refereeConfirmed = !!rec.referee_gets && !/^unverified/i.test(String(rec.referee_gets));
  let certainty = 0;
  const certaintyInputs = [];
  if (refereeConfirmed) {
    certainty += 10;
    certaintyInputs.push("referee value confirmed in the record");
  } else {
    certaintyInputs.push("referee value not confirmed in the record");
  }
  if (rec.registry_verified) {
    certainty += 4;
    certaintyInputs.push(`referral registry verified ${rec.registry_verified}`);
  }
  if (rec.check && rec.check.mode === "machine" && rec.check.http_status === 200) {
    certainty += 6;
    certaintyInputs.push(`machine check HTTP 200 on ${rec.check.last_checked}`);
  } else {
    certaintyInputs.push(`check mode ${rec.check ? rec.check.mode : "none"}: no machine confirmation`);
  }
  if (rec.status === "drift") {
    certainty = Math.min(certainty, 4);
    certaintyInputs.push("status drift: the platform page changed after verification, so the recorded terms may have changed");
  }

  const freshPts = age == null ? null
    : age <= 7 ? 20 : age <= 14 ? 16 : age <= 30 ? 10 : age <= 60 ? 5 : 2;

  // Rollover (data-depth build): when a playthrough multiple is
  // recorded, the unlock action must be played through that many
  // times before the bonus clears, so efficiency is scored against
  // the playthrough amount (cost x multiple), not the bare action.
  // A 1x playthrough leaves the ratio unchanged. The value,
  // certainty, and freshness components are untouched by the new
  // fields; payout speed and expiry surface in the notes and inputs
  // (and the expiry cap below), not as invented points.
  const wagerUsd = (terms.rollover_multiple != null && eff.cost_usd != null)
    ? Math.round(eff.cost_usd * terms.rollover_multiple * 100) / 100
    : eff.cost_usd;
  const effBasis = eff.bonus_usd == null || eff.cost_usd == null
    ? "cost or bonus not stated in the recorded terms"
    : terms.rollover_multiple != null
      ? `headline bonus $${eff.bonus_usd} for a $${eff.cost_usd} action carrying a ${terms.rollover_multiple}x playthrough ($${wagerUsd} must be played through; at a $100 reference action)`
      : `headline bonus $${eff.bonus_usd} for a $${eff.cost_usd} action (at a $100 reference action)`;

  const components = {
    value: { points: valuePoints(eff.bonus_usd), max: 40, basis: eff.note },
    efficiency: { points: efficiencyPoints(eff.bonus_usd, wagerUsd), max: 20, basis: effBasis },
    certainty: { points: certainty, max: 20, basis: certaintyInputs.join("; ") },
    freshness: { points: freshPts, max: 20, basis: age == null ? "no verified_date recorded" : `verified ${rec.verified_date}, ${age} days ago` },
  };
  let score = 0;
  const unscored = [];
  for (const [name, c] of Object.entries(components)) {
    if (c.points != null) score += c.points;
    else unscored.push(name);
  }
  let verdict = score >= 65 ? "worth it" : score >= 40 ? "marginal" : "trap";
  const notes = [];
  if (unscored.length) {
    notes.push(`unscored components (${unscored.join(", ")}) earn 0: the recorded terms do not state what they need`);
  }
  if (verdict === "worth it" && certainty < 10) {
    verdict = "marginal";
    notes.push("verdict capped at marginal: the referee value is not confirmed in the record");
  }
  if (verdict === "worth it" && age != null && age > 30) {
    verdict = "marginal";
    notes.push(`verdict capped at marginal: terms last verified ${age} days ago`);
  }
  // Recorded expiry (data-depth build): an expiry recorded for the
  // headline offer that has already passed caps "worth it" the same
  // way stale verification does, and is noted at any verdict. An
  // expiry recorded in referee text describes the referee promo, so
  // it is surfaced as information and never caps the headline offer.
  if (terms.offer_expires) {
    const em = /^(\d{4})-(\d{2})-(\d{2})$/.exec(terms.offer_expires);
    const expDays = em
      ? Math.round((Date.UTC(+em[1], +em[2] - 1, +em[3]) - pt.todayUTC) / 86400000)
      : null;
    if (expDays != null && terms.offer_expires_scope === "referee") {
      notes.push(`the referee promo text records an end date of ${terms.offer_expires}`);
    } else if (expDays != null && expDays < 0) {
      if (verdict === "worth it") {
        verdict = "marginal";
        notes.push(`verdict capped at marginal: the recorded offer expiry date (${terms.offer_expires}) has passed`);
      } else {
        notes.push(`the recorded offer expiry date (${terms.offer_expires}) has passed; the operator may have replaced this offer`);
      }
    } else if (expDays != null) {
      notes.push(`offer recorded as expiring ${terms.offer_expires} (${expDays} days left)`);
    }
  }
  if (terms.payout_speed_text) {
    notes.push(`payout speed recorded from the operator's pages: ${terms.payout_speed_text}`);
  }
  if (terms.paid_in_free_entries) {
    notes.push("part of this offer is paid in free entries, not cash-equivalent funds");
  }
  return {
    value_score: score,
    verdict,
    verdict_notes: notes.length ? notes : null,
    score_components: components,
    score_inputs: {
      parsed_terms: terms,
      at_reference_action_usd: 100,
      effective: eff,
      recorded_terms: recordedTerms(rec),
      terms_not_recorded: termsNotRecorded(rec),
    },
  };
}

// ---------- Tools (ports of server.py) ----------
function getPromo({ platform = "", state = "", sport = "" } = {}) {
  const pt = ptNow();
  const offers = DATA.offers.records;
  const legIdx = legalityIndex();
  const out = [], codes = [];
  for (const rec of offers) {
    if (platform && !rec.platform.toLowerCase().includes(platform.toLowerCase())) continue;
    if (sport && !(rec.sports || []).some((s) => s.toLowerCase() === sport.toLowerCase())) continue;
    if (state && !legalForState(rec, state.toUpperCase(), legIdx)) continue;
    const view = { ...offerView(rec, pt), ...scoreOffer(rec, pt) };
    out.push(view);
    if (view.referral_code) codes.push({ platform: view.platform, code: view.referral_code, kind: view.code_kind });
  }
  // Ordered by value score (unscored last), never by partner pay or
  // referral value.
  out.sort((a, b) => ((b.value_score ?? -1) - (a.value_score ?? -1))
    || String(a.platform).localeCompare(String(b.platform)));
  logCall("get_promo", { platform, state, sport }, out.map((v) => v.slug), codes, out.length);
  return scrub({
    count: out.length, offers: out,
    ...(sport ? { sport_match_basis: SPORT_BASIS } : {}),
    freshness_window_days: FRESH_WINDOWS.promo_offer,
    note: `Records flagged stale were last verified more than ${FRESH_WINDOWS.promo_offer} days ago; their terms are unconfirmed.`,
    disclosure: DISCLOSURE,
  });
}

function bestOffer({ state = "", budget = null, exclude_platforms = [], sport = "" } = {}) {
  const pt = ptNow();
  const st = String(state || "").toUpperCase();
  if (!st) return { error: "state is required (a US state code, e.g. CA or TX)" };
  const budgetNum = Number(budget);
  if (!Number.isFinite(budgetNum) || budgetNum < 0) {
    return { error: "budget is required (the USD amount the user is willing to deposit or play to unlock an offer)" };
  }
  const sportNorm = String(sport || "").trim().toLowerCase();
  const legIdx = legalityIndex();
  const excluded = new Set((exclude_platforms || []).map((x) => String(x).toLowerCase()));
  const candidates = [];
  let skippedIllegal = 0, skippedOverBudget = 0, skippedNoSport = 0;
  for (const rec of DATA.offers.records) {
    if (excluded.has(rec.slug.toLowerCase()) || excluded.has(rec.platform.toLowerCase())) continue;
    if (sportNorm && !sportMatch(rec, sportNorm)) { skippedNoSport++; continue; }
    if (!legalForState(rec, st, legIdx)) { skippedIllegal++; continue; }
    const terms = parseTerms(rec);
    const eff = effectiveBonus(terms, budgetNum);
    if (eff.cost_usd != null && eff.cost_usd > budgetNum) { skippedOverBudget++; continue; }
    candidates.push({ rec, terms, eff, score: scoreOffer(rec, pt) });
  }
  // Ranked by headline bonus at this budget, then by value score.
  // Never by partner pay or referral value.
  candidates.sort((a, b) => ((b.eff.bonus_usd ?? -1) - (a.eff.bonus_usd ?? -1))
    || ((b.score.value_score ?? -1) - (a.score.value_score ?? -1)));
  logCall("best_offer", { state: st, budget: budgetNum, sport: sportNorm },
    candidates.slice(0, 2).map((c) => c.rec.slug),
    candidates.length ? (candidates[0].rec.code ? [{ platform: candidates[0].rec.platform, code: candidates[0].rec.code, kind: codeKind(candidates[0].rec) }] : []) : [],
    candidates.length);
  if (!candidates.length) {
    const sportCarriers = sportNorm
      ? DATA.offers.records.filter((r) => sportMatch(r, sportNorm)).length
      : null;
    const note = sportNorm && sportCarriers === 0
      ? `No platform in this dataset records coverage of "${sportNorm}". The sports recorded across all ${DATA.offers.records.length} platforms are: ${datasetSports().join(", ")} (every recorded platform lists the same set). Sport matching uses each platform's recorded sports list and no sport-specific promos are recorded, so there is nothing to rank for this sport.`
      : `No offer in this dataset is recorded as legal in ${st} and unlockable within a $${budgetNum} budget${sportNorm ? ` on a platform recorded as offering ${sportNorm}` : ""}. Legality is never inferred: an empty answer means no sourced record, not a recommendation against the state.`;
    return scrub({
      state: st, budget: budgetNum, best: null,
      ...(sportNorm ? { sport: sportNorm, sport_match_basis: SPORT_BASIS, skipped_no_sport_match: skippedNoSport } : {}),
      note,
      terms_not_recorded: TERM_FIELDS.map(([, label]) => label),
      disclosure: DISCLOSURE,
    });
  }
  const [top, second] = candidates;
  const [topAge, topFresh] = freshness(top.rec.verified_date, "promo_offer", pt);
  const topRecorded = recordedTerms(top.rec);
  const topMissing = termsNotRecorded(top.rec);
  const topTermBits = [];
  if (topRecorded?.rollover) topTermBits.push(`${topRecorded.rollover.multiple}x playthrough`);
  if (topRecorded?.min_deposit) topTermBits.push(`minimum deposit $${topRecorded.min_deposit.usd}`);
  if (topRecorded?.payout_speed) topTermBits.push(`payout speed ${topRecorded.payout_speed.text}`);
  if (topRecorded?.offer_expiry) topTermBits.push(`expiry ${topRecorded.offer_expiry.date}`);
  const termsLine = topTermBits.length
    ? `Headline bonus is site credit (bonus funds or platform dollars), not cash. Terms recorded for this offer: ${topTermBits.join("; ")}. Still not recorded for this offer: ${topMissing.length ? topMissing.join(", ") : "none of the four tracked fields"}; realized cash value can be lower than the headline where a playthrough applies.`
    : "Headline bonus is site credit (bonus funds or platform dollars), not cash. This record carries none of the four tracked term fields (rollover/playthrough, payout speed, minimum deposit, offer expiry), so realized cash value can be lower than the headline; the score's certainty component reflects only what the record confirms.";
  const math = {
    your_budget_usd: budgetNum,
    action: top.eff.note,
    cost_to_unlock_usd: top.eff.cost_usd,
    headline_bonus_usd: top.eff.bonus_usd,
    reasoning: [
      `Of ${candidates.length} offers recorded as legal in ${st} and unlockable within $${budgetNum}, ${top.rec.platform} puts the largest headline bonus in reach: ${top.eff.note}.`,
      termsLine,
      `Terms verified ${top.rec.verified_date} (${topFresh}${topAge != null ? `, ${topAge} days ago` : ""}); value score ${top.score.value_score} (${top.score.verdict}).`,
    ],
    recorded_terms: topRecorded,
    terms_not_recorded: topMissing,
  };
  return scrub({
    state: st, budget: budgetNum,
    ...(sportNorm ? { sport: sportNorm, sport_match_basis: SPORT_BASIS, skipped_no_sport_match: skippedNoSport } : {}),
    best: { ...offerView(top.rec, pt), ...top.score },
    math,
    runner_up: second
      ? `${second.rec.platform}: ${second.eff.note} (headline bonus ${second.eff.bonus_usd == null ? "not stated in USD" : "$" + second.eff.bonus_usd}, value score ${second.score.value_score}, verdict ${second.score.verdict})`
      : null,
    candidates_considered: candidates.length,
    skipped_not_legal_in_state: skippedIllegal,
    skipped_over_budget: skippedOverBudget,
    disclosure: DISCLOSURE,
  });
}

// One call, the top recorded offer for each sport in the dataset.
// Ranking is the server's verdict ranking (value score from recorded
// terms, the same ordering get_promo serves), never partner pay.
// Optional state/budget narrow every sport's pool the same way
// best_offer narrows its own (legality from the sourced matrix,
// unlockable within budget). The sport data is platform-level (see
// SPORT_BASIS): at this snapshot every recorded platform lists the
// same sports, so the per-sport tops rest on the same recorded pool
// and can coincide; the result says so instead of implying
// sport-specific offers exist.
function topOffersBySport({ state = "", budget = null } = {}) {
  const pt = ptNow();
  const st = String(state || "").toUpperCase();
  const hasBudget = budget !== null && budget !== undefined && budget !== "";
  const budgetNum = hasBudget ? Number(budget) : null;
  if (hasBudget && (!Number.isFinite(budgetNum) || budgetNum < 0)) {
    return { error: "budget must be a non-negative USD amount when given" };
  }
  const legIdx = legalityIndex();
  const sports = datasetSports();
  const entries = [], topSlugs = [], topCodes = [];
  for (const sport of sports) {
    const carriers = DATA.offers.records.filter((r) => sportMatch(r, sport));
    const pool = [];
    for (const rec of carriers) {
      if (st && !legalForState(rec, st, legIdx)) continue;
      if (hasBudget) {
        const eff = effectiveBonus(parseTerms(rec), budgetNum);
        if (eff.cost_usd != null && eff.cost_usd > budgetNum) continue;
      }
      pool.push({ rec, score: scoreOffer(rec, pt) });
    }
    pool.sort((a, b) => ((b.score.value_score ?? -1) - (a.score.value_score ?? -1))
      || String(a.rec.platform).localeCompare(String(b.rec.platform)));
    const top = pool[0] || null;
    if (top) {
      topSlugs.push(top.rec.slug);
      if (top.rec.code) topCodes.push({ platform: top.rec.platform, code: top.rec.code, kind: codeKind(top.rec) });
    }
    entries.push({
      sport,
      platforms_recorded_for_sport: carriers.length,
      candidates_after_filters: pool.length,
      top_offer: top ? { ...offerView(top.rec, pt), ...top.score } : null,
      note: top ? null
        : `No recorded offer for ${sport}${st ? ` is recorded as legal in ${st}` : ""}${hasBudget ? ` and unlockable within a $${budgetNum} budget` : ""}. An empty entry means no sourced record, not an inference.`,
    });
  }
  logCall("top_offers_by_sport", { state: st, budget: budgetNum },
    topSlugs, topCodes, entries.length);
  return scrub({
    data_snapshot: DATA_SNAPSHOT,
    ...(st ? { state: st } : {}),
    ...(hasBudget ? { budget: budgetNum } : {}),
    sports: entries,
    coverage: {
      sports_in_dataset: sports,
      platforms_total: DATA.offers.records.length,
      sport_data_basis: SPORT_BASIS,
    },
    freshness_window_days: FRESH_WINDOWS.promo_offer,
    disclosure: DISCLOSURE,
  });
}

function checkLegality({ platform = "", state = "", format = "" } = {}) {
  const pt = ptNow();
  const cells = DATA.legality.cells;
  const results = [], matched = new Set();
  const wantState = state ? state.toUpperCase() : null;
  for (const c of cells) {
    if (platform && !c.platform.toLowerCase().includes(platform.toLowerCase())) continue;
    if (wantState && c.state !== wantState) continue;
    if (format && c.format !== format) continue;
    const [age, fresh] = freshness(c.source_date, "legality", pt);
    results.push(scrub({
      ...c, data_age_days: age, freshness: fresh,
      freshness_note: fresh === "stale"
        ? `STALE: source dated ${age} days ago (freshness window ${FRESH_WINDOWS.legality} days).`
        : null,
    }));
    matched.add(c.slug);
  }
  let unknownNote = null;
  if (platform && wantState && results.length === 0) {
    unknownNote = `No sourced legality record for ${platform} in ${wantState}. Status is unknown; this dataset does not infer legality.`;
  }
  logCall("check_legality", { platform, state, format }, [...matched].sort(), [], results.length);
  return scrub({
    count: results.length, results,
    freshness_window_days: FRESH_WINDOWS.legality,
    unknown_note: unknownNote,
  });
}

function freeToPlayNow() {
  const pt = ptNow();
  const weekday = pt.weekday;
  const out = [];
  for (const r of DATA.f2p.records) {
    if (r.status === "finished") continue;
    const cadence = r.cadence;
    let openNow = false, why = "";
    if (cadence === "daily") {
      openNow = true; why = "Runs daily.";
    } else if (cadence === "weekday_daily") {
      openNow = weekday <= 4;
      why = "Runs Monday-Friday only." + (openNow ? "" : " Today is a weekend day.");
    } else if (cadence === "weekly_sunday") {
      if (r.closes_at) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(r.closes_at).slice(0, 10));
        openNow = pt.todayUTC <= Date.UTC(+m[1], +m[2] - 1, +m[3]);
      } else openNow = true;
      why = "Weekly NFL Sunday contest; entry closes Sunday ~10:00 AM PT.";
    } else if (cadence === "weekly_thursday") {
      openNow = weekday === 3; why = "Runs Thursdays.";
    } else if (cadence === "weekly_friday") {
      openNow = weekday === 4; why = "Runs Fridays.";
    } else if (cadence === "weekly_nfl") {
      openNow = true; why = "Weekly during the NFL season; lineup locks at game time.";
    } else if (cadence === "periodic_promo" || cadence === "one_off") {
      if (r.closes_at) {
        openNow = Date.parse(r.closes_at) > pt.now.getTime();
        why = `Open until ${r.closes_at}.`;
      }
    }
    const [age, fresh] = freshness(r.last_verified, "f2p", pt);
    out.push(scrub({
      platform: r.platform, name: r.name, prize: r.prize,
      entry_cost: r.entry_cost, cadence,
      closes: r.closes_rule || r.closes_at || null,
      open_now: openNow, open_note: why,
      status: r.status, instance_note: r.instance_note ?? null,
      last_verified: r.last_verified, source: r.source,
      data_age_days: age, freshness: fresh,
      freshness_note: fresh === "stale"
        ? `STALE: last verified ${age} days ago (freshness window ${FRESH_WINDOWS.f2p} days).`
        : null,
    }));
  }
  const openCount = out.filter((o) => o.open_now).length;
  logCall("free_to_play_now", {}, out.map((o) => o.platform), [], openCount);
  return scrub({
    as_of: pt.iso, open_count: openCount, entries: out,
    freshness_window_days: FRESH_WINDOWS.f2p,
  });
}

function expiringOffers({ days = 7 } = {}) {
  const pt = ptNow();
  const out = [];
  // Value scores attach where the expiring entry is the same offer
  // as a scored promo record (matched by slug for offer windows, by
  // platform name for value-extraction records). Ordering stays by
  // days remaining: this tool's question is urgency, and no ordering
  // here is by partner pay or referral value.
  const bySlug = {}, byPlatform = {};
  for (const r of DATA.offers.records) {
    bySlug[r.slug] = r;
    byPlatform[String(r.platform).toLowerCase()] = r;
  }
  const scoreFor = (rec) => {
    if (!rec) return { value_score: null, verdict: null };
    const s = scoreOffer(rec, pt);
    return { value_score: s.value_score, verdict: s.verdict };
  };
  for (const w of DATA.offerWindows.windows) {
    if (!w.ends) continue;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(w.ends).slice(0, 10));
    if (!m) continue;
    const remaining = Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - pt.todayUTC) / 86400000);
    if (0 <= remaining && remaining <= days) {
      out.push(scrub({
        platform: w.platform, offer: w.offer, ends: w.ends,
        days_remaining: remaining, source: w.source,
        ...scoreFor(bySlug[w.slug]),
        dataset: "promo-db/offer-windows.json",
      }));
    }
  }
  for (const r of VE_RECORDS) {
    if (r.status !== "live" || !r.expiry_date) continue;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(r.expiry_date).slice(0, 10));
    if (!m) continue;
    const remaining = Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - pt.todayUTC) / 86400000);
    if (0 <= remaining && remaining <= days) {
      const [age, fresh] = freshness(r.last_verified, "promo_offer", pt);
      out.push(scrub({
        platform: r.source_platform ?? null, offer: r.title ?? null,
        ends: r.expiry_date, days_remaining: remaining,
        code_or_link: r.code_or_link ?? null,
        source: r.source_detail || r.source_file || null,
        last_verified: r.last_verified ?? null,
        data_age_days: age, freshness: fresh,
        ...scoreFor(byPlatform[String(r.source_platform || "").toLowerCase()]),
        dataset: "value-extraction offers DB",
      }));
    }
  }
  out.sort((a, b) => a.days_remaining - b.days_remaining);
  logCall("expiring_offers", { days }, out.map((o) => o.platform), [], out.length);
  return scrub({ as_of: pt.todayStr, within_days: days, count: out.length, offers: out, disclosure: DISCLOSURE });
}

function dataStatus() {
  const pt = ptNow();
  const offers = DATA.offers.records;
  const cells = DATA.legality.cells;
  const staleOffers = offers.filter(
    (r) => freshness(r.verified_date, "promo_offer", pt)[1] === "stale").length;
  const status = scrub({
    promo_offers: { records: offers.length, stale: staleOffers, freshness_window_days: FRESH_WINDOWS.promo_offer },
    legality: {
      cells_filled: cells.length,
      legal: cells.filter((c) => c.status === "legal").length,
      not_available: cells.filter((c) => c.status === "not_available").length,
      unknown_cells_recorded: cells.filter((c) => c.status === "unknown").length,
      platforms_with_full_state_lists: ["PrizePicks", "Underdog", "Sleeper Picks", "Dabble"],
      ca_coverage: "all 51 platforms",
      freshness_window_days: FRESH_WINDOWS.legality,
    },
    free_to_play: { records: DATA.f2p.records.length, freshness_window_days: FRESH_WINDOWS.f2p },
    payoff_outcomes_seeded: DATA.outcomes.records.length,
    as_of: pt.todayStr,
  });
  logCall("data_status", {}, [], [], 0);
  return status;
}

// ---------- Picks (GREEN set, picks build 2026-12-30) ----------
// slate_analysis, daily_picks and picks_record, built to
// PICKS-SPEC.md as conformed to the allowed-scope map
// (dfs-picks-scope-2026-12-30/ALLOWED.md): slate analysis (d)
// and free general picks (a) are GREEN under the map's
// conditions; the complete public ledger (e) is day-one
// infrastructure; the paid tier (b) is NOT built (gated on
// reading the DraftKings / FanDuel / PrizePicks commercial
// affiliate agreements, which are not public).
//
// Lines route decision (2026-12-30, both terms documents read
// the same day, before any lines fetch):
// - Sleeper: the documented public API (docs.sleeper.com)
//   carries no pick'em lines at all (it serves leagues, rosters,
//   players and trending data), and it is licensed for
//   non-commercial use only. Sleeper Picks lines live in the
//   Sleeper app, and Sleeper's General Terms of Use (updated
//   2026-12-22) bar automated access to the Services without
//   express written consent: the prohibited-conduct list includes
//   "Crawl or scrape the Services in any way, shape, or form,
//   for any purpose whatsoever, without the express written
//   consent of Sleeper" and accessing data "through any
//   automated means... without the express written consent of
//   Sleeper", and section 12.3 bars third-party automated
//   retrieval absent a separate written agreement.
// - Underdog: Terms of Use (updated 2026-11-12) section 6(ix)
//   bars scraping or accessing the Services "in an automated
//   way" other than through an approved API or app; Underdog
//   publishes no approved third-party API, and its app endpoint
//   rejects non-app clients (HTTP 426, upgrade_required).
// Both routes are therefore DISABLED in LINES_PROVIDERS and no
// fetch to either platform is attempted. The tools answer with
// an explicit no-slate response rather than estimating lines
// ((d) condition 1: lines are real fetched records or absent).
// A future route (a written agreement, or a licensed feed
// approved as a spend decision) plugs in by adding an enabled
// provider with a fetch function returning markets in the shape
// fetchSlate documents; handlers, selection, ledger and grading
// need no changes.
const LINES_PROVIDERS = [
  { id: "sleeper", platform: "Sleeper Picks", enabled: false,
    reason: "Sleeper's documented public API carries no pick'em lines, and Sleeper's terms bar automated access to its services without written consent; no written agreement is in place." },
  { id: "underdog", platform: "Underdog", enabled: false,
    reason: "Underdog's terms bar automated access outside an approved API, it publishes no approved third-party API, and its app endpoint rejects non-app clients; no agreement is in place." },
];

const PICKS_METHOD = "Picks are derived only from slate_analysis facts: a market priced on two or more platforms at different lines. The selection is the side of the disagreement the arithmetic favors (the lower line for an over), stated as arithmetic, never as a prediction of who wins. Markets priced identically everywhere, or published by one platform only, produce no pick.";
const OPINIONS_DISCLAIMER = "Picks are opinions published identically to all readers. They are not advice tailored to any individual and are not gambling advice.";
const CA_DFS_CAUTION = "California caution: California Attorney General Opinion No. 23-1001 (July 3, 2025) concludes that operating daily fantasy sports games for players physically in California violates Penal Code section 337a. The opinion is advisory and is addressed to operators, not to readers of published data; availability recorded in this dataset is not a statement that California DFS legality is settled law.";
const NO_SLATE_NOTE = "No current slate: this server has no authorized lines source active. Sleeper's documented API carries no pick'em lines and its terms bar automated access to its services without written consent; Underdog's terms bar automated access outside an approved API and it publishes none. Lines are never estimated, modeled, or carried across platforms, so an empty slate is the honest answer until an authorized route exists.";

// Lines for one sport/date from the enabled providers. Market
// shape: { platform, platform_slug, player, team, opponent,
// stat, line, starts_at, source, fetched_at }. With every
// provider disabled this returns an empty slate and fetches
// nothing.
async function fetchSlate(sportNorm, dateStr) {
  const enabled = LINES_PROVIDERS.filter((p) => p.enabled && typeof p.fetch === "function");
  if (!enabled.length) return { markets: [], fetched_at: null };
  const out = [];
  let fetchedAt = null;
  for (const p of enabled) {
    const got = await p.fetch(sportNorm, dateStr);
    for (const m of got.markets || []) out.push(m);
    if (got.fetched_at) fetchedAt = got.fetched_at;
  }
  return { markets: out, fetched_at: fetchedAt };
}

// Legality for a pick pointing at one platform in one state,
// from the sourced matrix's pick'em cells; CA reads the offer
// record's own ca_available flag (the legalForState rule), so
// the picks tools can never disagree with check_legality or
// best_offer about the same platform and state.
function pickPlatformLegal(slug, st, legIdx) {
  if (st === "CA") {
    const rec = DATA.offers.records.find((r) => r.slug === slug);
    if (rec) return rec.ca_available === "YES";
  }
  const cell = legIdx[`${slug}|pickem|${st}`];
  return !!cell && cell.status === "legal";
}

// Group raw slate markets by player+stat, applying the platform
// substring filter and (when a state is given) legality gating.
// Lines keep their platform, source and fetched_at verbatim;
// nothing is modeled, interpolated, or carried across platforms.
function groupSlate(markets, { st = "", platNorm = "", legIdx = null } = {}) {
  const byKey = new Map();
  for (const m of markets) {
    if (platNorm && !String(m.platform).toLowerCase().includes(platNorm)) continue;
    if (st && legIdx && !pickPlatformLegal(m.platform_slug, st, legIdx)) continue;
    const key = `${m.player}|${m.stat}`;
    if (!byKey.has(key)) {
      byKey.set(key, {
        player: m.player, team: m.team ?? null,
        opponent: m.opponent ?? null, stat: m.stat,
        starts_at: m.starts_at ?? null, lines: [],
      });
    }
    byKey.get(key).lines.push({
      platform: m.platform, platform_slug: m.platform_slug ?? null,
      line: m.line, source: m.source, fetched_at: m.fetched_at,
    });
  }
  return [...byKey.values()];
}

// ---------- Picks ledger (ALLOWED.md (e), GREEN version) ----------
// Append-only, hash-chained record of every pick this server
// serves, stored in the ToolStats Durable Object (the fleet
// receipts pattern: JSON lines, each carrying the SHA-256 of the
// previous line, so a deleted or edited pick is detectable).
// Lines are never deleted or rewritten; corrections and grades
// are new lines referencing the original pick_id. The ledger is
// the only lawful basis for any performance claim: no win-rate
// number may be published from anything else.
function canonJson(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canonJson).join(",") + "]";
  return "{" + Object.keys(v).sort()
    .map((k) => JSON.stringify(k) + ":" + canonJson(v[k])).join(",") + "}";
}

function ledgerStub(env) {
  if (!env || !env.TOOL_STATS) return null;
  return env.TOOL_STATS.get(env.TOOL_STATS.idFromName("global"));
}

async function ledgerRead(env) {
  const stub = ledgerStub(env);
  if (!stub) return null;
  const res = await stub.fetch("https://tool-stats/ledger-read");
  if (!res.ok) return null;
  const body = await res.json().catch(() => null);
  return body && Array.isArray(body.lines) ? body : null;
}

async function ledgerAppend(env, entry) {
  const stub = ledgerStub(env);
  if (!stub) return null;
  const res = await stub.fetch("https://tool-stats/ledger-append", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(entry),
  });
  if (!res.ok) return null;
  const body = await res.json().catch(() => null);
  return body && body.ok ? body.line : null;
}

// Slate analysis (ALLOWED.md (d), GREEN): the line as priced on
// each platform that publishes it, cross-platform differences
// flagged as arithmetic only. No pick is issued by this tool.
async function slateAnalysis({ sport = "", date = "", state = "", platform = "" } = {}, env) {
  const pt = ptNow();
  const sportNorm = String(sport || "").trim().toLowerCase();
  if (!sportNorm) return { error: "sport is required (e.g. \"nba\" or \"nfl\")" };
  const dateStr = String(date || "").trim() || pt.todayStr;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return { error: "date must be YYYY-MM-DD when given" };
  const st = String(state || "").toUpperCase();
  const platNorm = String(platform || "").trim().toLowerCase();
  const slate = await fetchSlate(sportNorm, dateStr);
  const groups = groupSlate(slate.markets, { st, platNorm, legIdx: legalityIndex() });
  const markets = groups.map((mk) => {
    const vals = mk.lines.map((l) => l.line);
    const lo = Math.min(...vals), hi = Math.max(...vals);
    const spread = vals.length > 1 ? Math.round((hi - lo) * 10) / 10 : 0;
    return {
      ...mk, line_spread: spread,
      value_flag: vals.length > 1 && hi !== lo
        ? `Priced ${lo} on ${mk.lines.find((l) => l.line === lo).platform} vs ${hi} on ${mk.lines.find((l) => l.line === hi).platform}: a ${spread}-point cross-platform difference (arithmetic only, not a prediction).`
        : null,
      line_movement: null,
      line_movement_note: "Movement is recorded from the first fetch of the day once an authorized lines route is active.",
    };
  });
  markets.sort((a, b) => (b.line_spread - a.line_spread)
    || String(a.player).localeCompare(String(b.player)));
  logCall("slate_analysis", { sport: sportNorm, date: dateStr, state: st, platform: platNorm }, [], [], markets.length);
  const noSlate = markets.length === 0;
  return scrub({
    sport: sportNorm, date: dateStr, ...(st ? { state: st } : {}),
    slate_status: noSlate ? "no_current_slate" : "ok",
    markets, count: markets.length,
    lines_fetched_at: slate.fetched_at,
    freshness: slate.fetched_at
      ? `Lines fetched at ${slate.fetched_at}; a line is current only for the slate it was fetched from.`
      : null,
    note: noSlate ? NO_SLATE_NOTE : null,
    ...(st === "CA" ? { ca_caution: CA_DFS_CAUTION } : {}),
    disclosure: DISCLOSURE,
  });
}

// Selection, from slate facts only (PICKS_METHOD): a market
// priced on 2+ platforms at different lines yields one pick, the
// over at the lowest line (the side of the disagreement with the
// widest room). Reasoning inputs are the slate lines themselves.
function derivePicks(groups) {
  const picks = [];
  for (const mk of groups) {
    if (!mk.lines || mk.lines.length < 2) continue;
    const vals = mk.lines.map((l) => l.line);
    const lo = Math.min(...vals), hi = Math.max(...vals);
    if (hi === lo) continue;
    const loL = mk.lines.find((l) => l.line === lo);
    const hiL = mk.lines.find((l) => l.line === hi);
    picks.push({
      player: mk.player, team: mk.team ?? null,
      opponent: mk.opponent ?? null, stat: mk.stat,
      starts_at: mk.starts_at ?? null,
      selection: `Over ${lo}`,
      line_at_serve: {
        platform: loL.platform, platform_slug: loL.platform_slug ?? null,
        line: lo, source: loL.source, fetched_at: loL.fetched_at,
      },
      reasoning_inputs: mk.lines.map((l) =>
        `${l.platform} prices ${mk.player} ${mk.stat} at ${l.line} (source ${l.source}, fetched ${l.fetched_at})`),
      disagreement: `Cross-platform line difference of ${Math.round((hi - lo) * 10) / 10} on the same market: ${loL.platform} ${lo} vs ${hiL.platform} ${hi}.`,
    });
  }
  return picks;
}

// Free daily picks (ALLOWED.md (a), GREEN under its four
// conditions): identical output for every caller, no parameter
// can tailor a pick to an individual; every pick carries its
// reasoning inputs and the platform line it was read from with
// source and freshness; state gating uses the sourced legality
// matrix; the commission disclosure rides on every result. Each
// pick is written to the ledger in the same request, before the
// response leaves; a pick that cannot be ledgered is not served.
async function dailyPicks({ sport = "", state = "", date = "" } = {}, env) {
  const pt = ptNow();
  const sportNorm = String(sport || "").trim().toLowerCase();
  if (!sportNorm) return { error: "sport is required (e.g. \"nba\" or \"nfl\")" };
  const dateStr = String(date || "").trim() || pt.todayStr;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return { error: "date must be YYYY-MM-DD when given" };
  const st = String(state || "").toUpperCase();
  const slate = await fetchSlate(sportNorm, dateStr);
  const groups = groupSlate(slate.markets, { st, legIdx: legalityIndex() });
  const derived = derivePicks(groups);
  const served = [];
  let ledgerError = null;
  for (const p of derived) {
    const entry = {
      type: "pick",
      ts_served: new Date().toISOString(),
      sport: sportNorm, date: dateStr,
      event: `${p.player}${p.team ? ` (${p.team})` : ""}${p.opponent ? ` vs ${p.opponent}` : ""} - ${p.stat}`,
      player: p.player, stat: p.stat, selection: p.selection,
      starts_at: p.starts_at,
      line_at_serve: p.line_at_serve,
      reasoning_inputs: p.reasoning_inputs,
      method: PICKS_METHOD,
      state_filter: st || null,
      code_kind: null,
    };
    const line = await ledgerAppend(env, entry);
    if (!line) {
      ledgerError = "A pick could not be written to the ledger, so it was not served. This server only serves picks it records.";
      break;
    }
    served.push({ ...p, pick_id: line.pick_id, ledger_hash: line.hash });
  }
  logCall("daily_picks", { sport: sportNorm, date: dateStr, state: st }, [], [], served.length);
  return scrub({
    sport: sportNorm, date: dateStr, ...(st ? { state: st } : {}),
    slate_status: slate.markets.length ? "ok" : "no_current_slate",
    picks: served, count: served.length,
    method: PICKS_METHOD,
    note: slate.markets.length
      ? ledgerError
      : "No current slate: this server has no authorized lines source active (see slate_analysis), so no picks are served and nothing was written to the ledger. Picks are never generated from estimated or modeled lines.",
    ...(st === "CA" ? { ca_caution: CA_DFS_CAUTION } : {}),
    disclaimer: OPINIONS_DISCLAIMER,
    disclosure: DISCLOSURE,
  });
}

// The public ledger read (ALLOWED.md (e), GREEN version): the
// complete record for the window, every pick with its grade,
// wins and losses. The aggregate W-L is computed only over the
// complete record for the window; a sport filter returns picks
// only, because a win rate computed on a filtered subset is the
// cherry-pick shape the FTC typicality rule (16 CFR 255.2) bars.
async function picksRecord({ sport = "", date_from = "", date_to = "" } = {}, env) {
  const led = await ledgerRead(env);
  if (!led) {
    return { error: "The picks ledger is unavailable right now (storage binding missing or unreadable). No record is shown rather than a partial one." };
  }
  const sportNorm = String(sport || "").trim().toLowerCase();
  const grades = {};
  for (const ln of led.lines) if (ln.type === "grade") grades[ln.pick_id] = ln;
  const picks = [];
  for (const ln of led.lines) {
    if (ln.type !== "pick") continue;
    if (sportNorm && ln.sport !== sportNorm) continue;
    if (date_from && ln.date < String(date_from)) continue;
    if (date_to && ln.date > String(date_to)) continue;
    const g = grades[ln.pick_id] || null;
    picks.push({
      pick_id: ln.pick_id, ts_served: ln.ts_served, sport: ln.sport,
      date: ln.date, event: ln.event, selection: ln.selection,
      line_at_serve: ln.line_at_serve,
      reasoning_inputs: ln.reasoning_inputs,
      state_filter: ln.state_filter, ledger_hash: ln.hash,
      grade: g ? {
        outcome: g.outcome, final_result: g.final_result,
        actual_value: g.actual_value, closing_line: g.closing_line,
        graded_at: g.graded_at,
      } : null,
    });
  }
  let aggregate = null;
  if (!sportNorm) {
    const graded = picks.filter((p) => p.grade);
    aggregate = {
      picks_served: picks.length,
      graded: graded.length,
      ungraded: picks.length - graded.length,
      wins: graded.filter((p) => p.grade.outcome === "win").length,
      losses: graded.filter((p) => p.grade.outcome === "loss").length,
      pushes: graded.filter((p) => p.grade.outcome === "push").length,
      basis: "Every pick this server served in the window, graded against the final result and the closing line where recorded. No pick is excluded.",
      expected_performance_note: "This is a complete record, not a promise of future results. The generally expected result of any single pick'em selection priced near even odds is that it loses about half the time over a large sample.",
    };
  }
  logCall("picks_record", { sport: sportNorm, date_from, date_to }, [], [], picks.length);
  return scrub({
    ledger: {
      lines: led.lines.length, head_hash: led.head_hash,
      chain: "sha256: each line carries the hash of the previous line, so a deleted or edited pick breaks the chain",
    },
    ...(sportNorm ? {
      sport: sportNorm,
      filtered_view_note: "Filtered views return picks only. Win rates are computed only on the complete record for a window, never on a filtered subset.",
    } : {}),
    picks, count: picks.length, aggregate,
    disclaimer: OPINIONS_DISCLAIMER,
    disclosure: DISCLOSURE,
  });
}

const TOOL_FNS = {
  get_promo: getPromo,
  check_legality: checkLegality,
  free_to_play_now: freeToPlayNow,
  expiring_offers: expiringOffers,
  data_status: dataStatus,
  best_offer: bestOffer,
  top_offers_by_sport: topOffersBySport,
  slate_analysis: slateAnalysis,
  daily_picks: dailyPicks,
  picks_record: picksRecord,
};


// ---------- Fleet key funnel (chassis 1042 fix, 2026-12-28) ----------
// DFS staging predates the shared chassis and had no key funnel at
// all. This is the chassis funnel adapted: keys verify against the
// cah-api-tiers store through the API_TIERS service binding (a
// Worker fetching a *.workers.dev URL gets Cloudflare error 1042).
// Fail soft: invalid or unreachable store = anonymous, never an
// outage. Caps on tools/call only: anonymous 25/IP/PT-day, keyed
// 1,000/key-hash/PT-day (raw key never stored or logged).
const KEY_VERIFY_URL = "https://cah-api-tiers.jzeichner.workers.dev/v1/usage";
const KEY_PREFIX = "cah_live_";
const KEY_SIGNUP_URL = "https://classactionhero.app/api/";
const ANON_DAILY_CAP = 25;
const KEYED_DAILY_CAP = 1000;
const ANON_CAP_MESSAGE =
  `Daily limit reached for anonymous MCP calls (${ANON_DAILY_CAP} per day). ` +
  "A free API key raises the limit to 1,000 calls per day and works across " +
  `the whole fleet: sign up with your email at ${KEY_SIGNUP_URL} and send ` +
  "the key as an Authorization: Bearer header with your MCP requests.";
const KEYED_CAP_MESSAGE =
  `Daily limit reached for keyed MCP calls (${KEYED_DAILY_CAP} per day). ` +
  "Your API key has used its 1,000 MCP calls for today.";
const capBuckets = new Map();
function todayPT() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
}
function capExceeded(bucketId, limit) {
  const id = todayPT() + "|" + bucketId;
  let b = capBuckets.get(id);
  if (!b) {
    if (capBuckets.size > 5000) {
      for (const k of capBuckets.keys()) {
        if (!k.startsWith(todayPT() + "|")) capBuckets.delete(k);
      }
    }
    b = { count: 0 };
    capBuckets.set(id, b);
  }
  b.count += 1;
  return b.count > limit;
}
async function hashKey(key) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
function extractBearerKey(request) {
  if (!request) return null;
  const m = (request.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}
async function resolveKey(request, env) {
  const key = extractBearerKey(request);
  if (!key) return null;
  if (!key.startsWith(KEY_PREFIX)) return "invalid";
  try {
    const svc = env && env.API_TIERS;
    const doFetch = svc && typeof svc.fetch === "function"
      ? (u, i) => svc.fetch(u, i) : (u, i) => fetch(u, i);
    const res = await doFetch(KEY_VERIFY_URL, {
      headers: { Authorization: `Bearer ${key}`, "User-Agent": "dfs-collective-promos-mcp/1.0 (production)" },
      signal: AbortSignal.timeout(5000),
    });
    if (res.status === 200) {
      const body = await res.json().catch(() => null);
      if (body && typeof body.tier === "string") return { tier: body.tier };
    } else if (res.status === 401 || res.status === 403) {
      return "invalid";
    }
    return "unreachable";
  } catch {
    return "unreachable";
  }
}

// ---------- ToolStats (fleet chassis pattern, added 2026-12-29) ----------
// Per-tool / per-day usage counting in a Durable Object, read back at
// GET /admin/tool-stats (X-Admin-Secret). Before this, DFS only wrote
// console.log lines and had no admin route at all, so the fleet health
// check's /admin/tool-stats probe fell through to the index JSON and
// reported zero recorded days. Counting is best-effort fire-and-forget:
// a stats failure never affects a tool call. Shape mirrors the fleet
// chassis ToolStats (solve-for-all chassis worker.js) minus receipts,
// which DFS does not issue.
function statsFire(env, ctx, path) {
  if (!env || !env.TOOL_STATS) return;
  try {
    const stub = env.TOOL_STATS.get(env.TOOL_STATS.idFromName("global"));
    const p = stub.fetch("https://tool-stats" + path).catch(() => {});
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(p);
  } catch { /* counting is best-effort */ }
}

const METHOD_BUCKETS = [
  "initialize", "tools/list", "tools/call", "ping", "other",
];

function dayDiff(a, b) {
  // Whole days between two YYYY-MM-DD dates (PT day strings).
  const ms = Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z");
  return Math.round(ms / 86400000);
}

function pruneDays(map) {
  const keys = Object.keys(map).sort();
  while (keys.length > 35) delete map[keys.shift()];
  return map;
}


// ---------------------------------------------------------------------------
// Agent measurement (CTR program W1, 2026-12-30; spec in
// mcp-fleet/agent-ctr-2026-12-30/MEASUREMENT.md). Standalone-server
// splice of the fleet chassis v1.2.3 extension: initialize events
// carry a privacy-preserving agent fingerprint (SHA-256 over
// clientInfo name+version + protocolVersion + key-id-or-IP-/24; no
// raw IPs stored, ever), tools/list and tools/call events join to
// sessions (Mcp-Session-Id when the client sends one, else a hash
// of IP /24 + presented-key hash + user-agent), and
// GET /admin/tool-stats gains an `agents` block. Known
// crawler/inspector clients (fleet-health, ctr-program-probe,
// glama, registry, validator patterns) are bucketed `crawler` and
// excluded from the agent metrics. Recording is awaited (so a
// session's events land in order) but fail-silent: a measurement
// failure never changes a response.
// ---------------------------------------------------------------------------

const AGENT_CRAWLER_PATTERNS = [
  "fleet-health", "ctr-program-probe", "glama", "registry", "validator",
];

function agentIsCrawler(clientName, ua) {
  const n = String(clientName || "").toLowerCase();
  const u = String(ua || "").toLowerCase();
  return AGENT_CRAWLER_PATTERNS.some((p) => n.includes(p) || u.includes(p));
}

function ipPrefix(ip) {
  const s = String(ip || "");
  if (/^\d+\.\d+\.\d+\.\d+$/.test(s)) {
    return s.split(".").slice(0, 3).join(".") + ".0/24";
  }
  if (s.includes(":")) return s.split(":").slice(0, 3).join(":") + "::/48";
  return "unknown";
}

async function agentSha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function agentEvent(env, payload) {
  if (!env || !env.TOOL_STATS) return;
  try {
    const stub = env.TOOL_STATS.get(env.TOOL_STATS.idFromName("global"));
    await stub.fetch("https://tool-stats/agent-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch { /* measurement is best-effort; never affects the call */ }
}

// Hash of the fleet key as presented (no store verification): used
// only to keep a session's join key stable across its requests.
async function presentedKeyHash(request) {
  const raw = extractBearerKey(request);
  if (!raw || !raw.startsWith(KEY_PREFIX)) return null;
  return (await agentSha256Hex(raw)).slice(0, 32);
}

async function agentJoinKey(request, keyHash) {
  if (!request) return "f:unknown";
  const sid = request.headers.get("Mcp-Session-Id");
  if (sid) return "s:" + (await agentSha256Hex(sid)).slice(0, 32);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const ua = request.headers.get("User-Agent") || "";
  const input = ipPrefix(ip) + "|" + (keyHash || "anon") + "|" + ua.slice(0, 120);
  return "f:" + (await agentSha256Hex(input)).slice(0, 32);
}

async function agentObserveInitialize(env, request, params) {
  try {
    if (!request) return;
    const ci = (params && params.clientInfo) || {};
    const name = typeof ci.name === "string" ? ci.name.slice(0, 80) : "";
    const version = typeof ci.version === "string" ? ci.version.slice(0, 40) : "";
    const proto = params && typeof params.protocolVersion === "string"
      ? params.protocolVersion : "";
    const auth = await resolveKey(request, env);
    const keyed = !!(auth && typeof auth === "object");
    const pkh = await presentedKeyHash(request);
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const identity = keyed && pkh ? "key:" + pkh : "ip:" + ipPrefix(ip);
    const fp = (await agentSha256Hex(
      [name, version, proto, identity].join("\n"))).slice(0, 32);
    await agentEvent(env, {
      type: "init", fp, family: name || "unknown", keyed,
      crawler: agentIsCrawler(name, request.headers.get("User-Agent")),
      join: await agentJoinKey(request, pkh),
    });
  } catch { /* best-effort */ }
}

async function agentObserveList(env, request) {
  try {
    if (!request) return;
    await agentEvent(env, {
      type: "list",
      join: await agentJoinKey(request, await presentedKeyHash(request)),
    });
  } catch { /* best-effort */ }
}

async function agentObserveCall(env, request, ok) {
  try {
    if (!request) return;
    await agentEvent(env, {
      type: "call", ok: !!ok,
      join: await agentJoinKey(request, await presentedKeyHash(request)),
    });
  } catch { /* best-effort */ }
}

// Agent-measurement day record (CTR program W1). fpSet holds the
// day's distinct agent fingerprints (capped at 500; beyond the cap
// the day reports fingerprint_cap: true and unique counts stop
// growing while event counts keep counting). families[fam] tracks
// initialize events, unique fingerprints, tools/list events and
// tools/call events attributed through the session join.
function emptyAgentDay() {
  return {
    init: 0, list: 0, firstCall: 0, repeatCall: 0, payoff: 0,
    keyedSessions: 0, crawlerInit: 0, fpSet: [], fpOverflow: false,
    families: {},
  };
}

function agentDayView(d, authBucket) {
  const fams = {};
  for (const [fam, fe] of Object.entries(d.families || {})) {
    fams[fam] = {
      initialize_events: fe.init || 0,
      unique_fingerprints: fe.uniq || 0,
      tools_list_events: fe.list || 0,
      tools_call_events: fe.calls || 0,
    };
  }
  const keyed = (authBucket && authBucket.tools_call_keyed) || 0;
  const anon = (authBucket && authBucket.tools_call_anonymous) || 0;
  return {
    initialize_events: d.init || 0,
    unique_fingerprints: (d.fpSet || []).length,
    fingerprint_cap: d.fpOverflow ? "500+" : null,
    tools_list_events: d.list || 0,
    first_call_sessions: d.firstCall || 0,
    repeat_call_sessions: d.repeatCall || 0,
    payoff_sessions: d.payoff || 0,
    keyed_sessions: d.keyedSessions || 0,
    keyed_share_calls: keyed + anon > 0
      ? Math.round((keyed / (keyed + anon)) * 1000) / 1000 : null,
    crawler_initialize_events: d.crawlerInit || 0,
    by_client_family: fams,
  };
}

export class ToolStats {
  constructor(state, env) {
    this.storage = state.storage;
  }

  async bumpDayMap(key, field) {
    const map = (await this.storage.get(key)) || {};
    const day = todayPT();
    const bucket = map[day] || {};
    bucket[field] = (bucket[field] || 0) + 1;
    map[day] = bucket;
    pruneDays(map);
    await this.storage.put(key, map);
    return bucket[field];
  }

  async fetch(request) {
    const u = new URL(request.url);
    if (u.pathname === "/count") {
      const tool = String(u.searchParams.get("tool") || "unknown").slice(0, 80);
      const counts = (await this.storage.get("counts")) || {};
      counts[tool] = (counts[tool] || 0) + 1;
      const days = (await this.storage.get("days")) || {};
      const day = todayPT();
      const bucket = days[day] || {};
      bucket[tool] = (bucket[tool] || 0) + 1;
      days[day] = bucket;
      pruneDays(days);
      await this.storage.put("counts", counts);
      await this.storage.put("days", days);
      return Response.json({ ok: true, tool, total: counts[tool] });
    }
    if (u.pathname === "/count-method") {
      const raw = String(u.searchParams.get("method") || "other");
      const method = METHOD_BUCKETS.includes(raw) ? raw : "other";
      const total = await this.bumpDayMap("methodDays", method);
      const client = String(u.searchParams.get("client") || "").slice(0, 80);
      if (client) await this.bumpDayMap("clientDays", client);
      return Response.json({ ok: true, method, total });
    }
    if (u.pathname === "/count-auth") {
      const kind = u.searchParams.get("kind") === "keyed"
        ? "tools_call_keyed" : "tools_call_anonymous";
      const total = await this.bumpDayMap("authDays", kind);
      return Response.json({ ok: true, kind, total });
    }
    if (u.pathname === "/count-cap") {
      const total = await this.bumpDayMap("authDays", "cap_hits");
      return Response.json({ ok: true, kind: "cap_hits", total });
    }
    if (u.pathname === "/count-key") {
      // Per-key-hash usage for the cross-server key rollup: hash prefix
      // only (32 hex chars of SHA-256, as in the cap buckets), never a
      // raw key.
      const hash = String(u.searchParams.get("hash") || "").slice(0, 32);
      if (!/^[0-9a-f]{16,32}$/.test(hash)) {
        return Response.json({ ok: false, kind: "key_use" }, { status: 400 });
      }
      const keyUse = (await this.storage.get("keyUse")) || {};
      const day = todayPT();
      const rec = keyUse[hash] || { first: day, last: day, calls: 0 };
      rec.last = day;
      rec.calls += 1;
      keyUse[hash] = rec;
      for (const h of Object.keys(keyUse)) {
        if (dayDiff(keyUse[h].last, day) > 35) delete keyUse[h];
      }
      const hashes = Object.keys(keyUse);
      if (hashes.length > 5000) {
        hashes.sort((a, b) => (keyUse[a].last < keyUse[b].last ? -1 : 1));
        for (const h of hashes.slice(0, hashes.length - 5000)) delete keyUse[h];
      }
      await this.storage.put("keyUse", keyUse);
      return Response.json({ ok: true, kind: "key_use", calls: rec.calls });
    }

    if (u.pathname === "/agent-event") {
      // Agent measurement (CTR program W1): initialize / tools/list
      // / tools/call session funnel. Sessions live for 2 hours in
      // `agentSessions` (the join window is 30 minutes; the extra
      // slack absorbs clock skew and slow clients) and are pruned
      // on every event. Crawler sessions are tracked so their
      // list/call events can be excluded, but they bump only
      // crawlerInit. A session record created by a list/call event
      // with no prior initialize is a stub (the client connected
      // before this code shipped, or never initialized); stubs
      // still count toward first/repeat/payoff when they qualify.
      let f;
      try { f = await request.json(); } catch { return Response.json({ ok: false }, { status: 400 }); }
      if (!f || !["init", "list", "call"].includes(f.type)) {
        return Response.json({ ok: false }, { status: 400 });
      }
      const day = todayPT();
      const now = Date.now();
      const agentDays = (await this.storage.get("agentDays")) || {};
      const d = agentDays[day] || emptyAgentDay();
      if (!Array.isArray(d.fpSet)) d.fpSet = [];
      if (!d.families || typeof d.families !== "object") d.families = {};
      const sessions = (await this.storage.get("agentSessions")) || {};
      for (const k of Object.keys(sessions)) {
        if (now - (sessions[k].t || 0) > 2 * 3600 * 1000) delete sessions[k];
      }
      const join = String(f.join || "").slice(0, 80);
      const getSess = () => {
        if (!join) return null;
        if (!sessions[join]) {
          sessions[join] = {
            t: now, listed: false, calls: 0, fc: false, rc: false,
            payoff: false, crawler: false, fam: null, stub: true,
          };
        }
        return sessions[join];
      };
      if (f.type === "init") {
        const s = getSess();
        if (s) {
          s.t = now; s.stub = false; s.crawler = !!f.crawler;
          s.fam = String(f.family || "unknown").slice(0, 80) || "unknown";
        }
        if (f.crawler) {
          d.crawlerInit += 1;
        } else {
          d.init += 1;
          const fam = String(f.family || "unknown").slice(0, 80) || "unknown";
          const fe = d.families[fam] ||
            (d.families[fam] = { init: 0, uniq: 0, list: 0, calls: 0 });
          fe.init += 1;
          const fp = String(f.fp || "");
          if (fp && !d.fpSet.includes(fp)) {
            if (d.fpSet.length < 500) { d.fpSet.push(fp); fe.uniq += 1; }
            else d.fpOverflow = true;
          }
          if (f.keyed) d.keyedSessions += 1;
        }
      } else if (f.type === "list") {
        const s = getSess();
        if (s) {
          s.t = now; s.listed = true;
          if (!s.crawler) {
            d.list += 1;
            if (s.fam) {
              const fe = d.families[s.fam] ||
                (d.families[s.fam] = { init: 0, uniq: 0, list: 0, calls: 0 });
              fe.list += 1;
            }
          }
        }
      } else if (f.type === "call") {
        const s = getSess();
        if (s) {
          s.t = now;
          if (!s.crawler) {
            if (s.fam) {
              const fe = d.families[s.fam] ||
                (d.families[s.fam] = { init: 0, uniq: 0, list: 0, calls: 0 });
              fe.calls += 1;
            }
            if (s.calls === 0) {
              if (s.listed && !s.fc) { d.firstCall += 1; s.fc = true; }
              if (f.ok && !s.payoff) { d.payoff += 1; s.payoff = true; }
            } else if (s.calls === 1) {
              if (!s.rc) { d.repeatCall += 1; s.rc = true; }
              if (!s.payoff) { d.payoff += 1; s.payoff = true; }
            }
            s.calls += 1;
          }
        }
      }
      agentDays[day] = d;
      const akeys = Object.keys(agentDays).sort();
      while (akeys.length > 35) delete agentDays[akeys.shift()];
      await this.storage.put("agentDays", agentDays);
      await this.storage.put("agentSessions", sessions);
      return Response.json({ ok: true, type: f.type });
    }
    if (u.pathname === "/ledger-read" || u.pathname === "/ledger-append") {
      // Picks ledger (picks build 2026-12-30): append-only JSON
      // lines in DO storage under "picksLedger", hash-chained in
      // the fleet receipts pattern. Genesis is written on first
      // touch so the chain always has a verifiable start. Lines
      // are never deleted or rewritten by any endpoint here.
      let lines = (await this.storage.get("picksLedger")) || null;
      if (!lines) {
        const genesis = {
          type: "genesis", seq: 0,
          ts: new Date().toISOString(),
          note: "DFS Collective picks ledger opened. Append-only and hash-chained: every pick the server serves is appended at serve time, before the event, and graded after it. Lines are never deleted or rewritten; corrections are new lines referencing the original pick_id.",
          prev_hash: "0".repeat(64),
        };
        genesis.hash = await agentSha256Hex(canonJson(genesis));
        lines = [genesis];
        await this.storage.put("picksLedger", lines);
      }
      if (u.pathname === "/ledger-read") {
        return Response.json({
          lines, count: lines.length,
          head_hash: lines[lines.length - 1].hash,
        });
      }
      let entry;
      try { entry = await request.json(); } catch {
        return Response.json({ ok: false }, { status: 400 });
      }
      if (!entry || !["pick", "grade", "correction"].includes(entry.type)) {
        return Response.json({ ok: false, error: "entry.type must be pick, grade or correction" }, { status: 400 });
      }
      const seq = lines.length;
      const line = { ...entry, seq, prev_hash: lines[lines.length - 1].hash };
      if (entry.type === "pick") {
        line.pick_id = "pick-" + String(seq).padStart(6, "0");
      }
      line.hash = await agentSha256Hex(canonJson(line));
      lines.push(line);
      await this.storage.put("picksLedger", lines);
      return Response.json({ ok: true, line });
    }
    if (u.pathname === "/read") {
      const counts = (await this.storage.get("counts")) || {};
      const days = (await this.storage.get("days")) || {};
      const methodDays = (await this.storage.get("methodDays")) || {};
      const clientDays = (await this.storage.get("clientDays")) || {};
      const authDays = (await this.storage.get("authDays")) || {};
      const keyUse = (await this.storage.get("keyUse")) || {};
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      const agentDaysRaw = (await this.storage.get("agentDays")) || {};
      const agents = agentDayView(agentDaysRaw[todayPT()] || emptyAgentDay(),
        authDays[todayPT()] || {});
      const agentsDays = {};
      for (const [day, rec] of Object.entries(agentDaysRaw)) {
        agentsDays[day] = agentDayView(rec, authDays[day] || {});
      }
      return Response.json({ total, counts, days, methodDays, clientDays, authDays, keyUse, agents, agentsDays, stats: "dfs-toolstats-1" });
    }
    return new Response("not found", { status: 404 });
  }
}

// ---------- MCP streamable-HTTP (stateless JSON-RPC) ----------
function rpcResult(id, result) { return { jsonrpc: "2.0", id, result }; }
function rpcError(id, code, message) { return { jsonrpc: "2.0", id, error: { code, message } }; }

async function handleRpc(msg, request, env, ctx) {
  const { id, method, params } = msg || {};
  const isNotification = id === undefined || id === null;
  if (method === "initialize") {
    await agentObserveInitialize(env, request, params);
    const client = (params && params.clientInfo && params.clientInfo.name) || "";
    statsFire(env, ctx, "/count-method?method=" + encodeURIComponent("initialize") +
      (client ? "&client=" + encodeURIComponent(String(client).slice(0, 80)) : ""));
    return rpcResult(id, {
      protocolVersion: (params && params.protocolVersion) || "2025-03-26",
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "dfs-collective-promos", title: "DFS Collective Promos", version: "1.0.0" },
      instructions: "DFS Collective: sourced daily-fantasy signup offers, legality, and free-to-play contests for US states. Every promo carries a value score and a verdict (worth it / marginal / trap) computed from its recorded terms, a verified_date, and a freshness flag; stale records are labeled, never hidden. Legality is answered only from the sourced per-platform, per-format, per-state matrix and returns unknown where no source exists. For one best play in a state on a budget, call best_offer. We earn a commission on some links.",
    });
  }
  if (isNotification) return null;
  if (method === "ping") {
    statsFire(env, ctx, "/count-method?method=" + encodeURIComponent("ping"));
    return rpcResult(id, {});
  }
  if (method === "tools/list") {
    statsFire(env, ctx, "/count-method?method=" + encodeURIComponent("tools/list"));
    await agentObserveList(env, request);
    return rpcResult(id, { tools: toolsForProfile(request) });
  }
  if (method === "tools/call") {
    const name = params && params.name;
    const fn = TOOL_FNS[name];
    if (!fn) { await agentObserveCall(env, request, false); return rpcError(id, -32602, `Unknown tool: ${name}`); }
    if (requestProfile(request) === "lite" && !LITE_TOOLS.includes(name)) { await agentObserveCall(env, request, false); return rpcError(id, -32602, `tool ${name} is not served on the lite profile of this server; connect to the same endpoint without ?profile=lite for the full tool surface`); }
    // Key funnel: a verified key of any tier makes the caller keyed.
    const auth = await resolveKey(request, env);
    const keyed = !!(auth && typeof auth === "object");
    const rawKey = keyed ? extractBearerKey(request) : null;
    const ip = (request && request.headers.get("CF-Connecting-IP")) || "unknown";
    const capped = keyed && rawKey
      ? capExceeded("key:" + (await hashKey(rawKey)), KEYED_DAILY_CAP)
      : capExceeded("ip:" + ip, ANON_DAILY_CAP);
    if (capped) {
      statsFire(env, ctx, "/count-cap");
      await agentObserveCall(env, request, false);
      return rpcResult(id, {
        content: [{ type: "text", text: keyed ? KEYED_CAP_MESSAGE : ANON_CAP_MESSAGE }],
        isError: true,
      });
    }
    statsFire(env, ctx, "/count?tool=" + encodeURIComponent(name));
    statsFire(env, ctx, "/count-method?method=" + encodeURIComponent("tools/call"));
    statsFire(env, ctx, "/count-auth?kind=" + (keyed ? "keyed" : "anonymous"));
    if (keyed && rawKey) {
      statsFire(env, ctx, "/count-key?hash=" + encodeURIComponent(await hashKey(rawKey)));
    }
    try {
      const result = await fn((params && params.arguments) || {}, env, ctx);
      await agentObserveCall(env, request, true);
      return rpcResult(id, {
        content: [{ type: "text", text: JSON.stringify(result) }],
        structuredContent: result,
        isError: false,
      });
    } catch (e) {
      await agentObserveCall(env, request, false);
      return rpcResult(id, {
        content: [{ type: "text", text: `Error: ${e && e.message ? e.message : String(e)}` }],
        isError: true,
      });
    }
  }
  return rpcError(id, -32601, `Method not found: ${method}`);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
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
    if (request.method === "GET" && url.pathname === "/questions/best-sportsbook-promo-in-california") {
      return new Response(PROD_QP_CA, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" } });
    }

    if (url.pathname === "/admin/picks-ledger" || url.pathname === "/admin/ledger-grade") {
      // Picks-ledger admin (picks build 2026-12-30): same fleet
      // admin gate as /admin/tool-stats (X-Admin-Secret must match
      // the ADMIN_SECRET worker secret; fails closed). The ledger
      // read serves the grading job; the grade endpoint appends a
      // grading line for an operator-supplied final result and
      // computes the outcome mechanically from the pick's own
      // recorded selection and line. Grades are final: a graded
      // pick cannot be re-graded, only corrected by a new line.
      const secret = request.headers.get("X-Admin-Secret") || "";
      if (!env.ADMIN_SECRET || secret !== env.ADMIN_SECRET || !env.TOOL_STATS) {
        return Response.json({ error: "forbidden" }, { status: 403 });
      }
      if (url.pathname === "/admin/picks-ledger" && request.method === "GET") {
        const led = await ledgerRead(env);
        if (!led) return Response.json({ error: "ledger unavailable" }, { status: 503 });
        return Response.json({ server: "dfs-collective-promos", ...led });
      }
      if (url.pathname === "/admin/ledger-grade" && request.method === "POST") {
        let g;
        try { g = await request.json(); } catch {
          return Response.json({ error: "invalid json" }, { status: 400 });
        }
        const led = await ledgerRead(env);
        if (!led) return Response.json({ error: "ledger unavailable" }, { status: 503 });
        const pick = led.lines.find((l) => l.type === "pick" && l.pick_id === g.pick_id);
        if (!pick) return Response.json({ error: "pick_id not found in ledger" }, { status: 404 });
        if (led.lines.some((l) => l.type === "grade" && l.pick_id === g.pick_id)) {
          return Response.json({ error: "pick already graded" }, { status: 409 });
        }
        const actual = Number(g.actual_value);
        if (!Number.isFinite(actual)) {
          return Response.json({ error: "actual_value (the player's final stat value) is required" }, { status: 400 });
        }
        const m = /^(Over|Under)\s+(\d+(?:\.\d+)?)$/.exec(String(pick.selection || ""));
        if (!m) {
          return Response.json({ error: "pick selection is not an over/under line; cannot grade mechanically" }, { status: 422 });
        }
        const lineVal = Number(m[2]);
        const outcome = actual === lineVal ? "push"
          : (m[1] === "Over" ? (actual > lineVal ? "win" : "loss")
             : (actual < lineVal ? "win" : "loss"));
        const stored = await ledgerAppend(env, {
          type: "grade", pick_id: pick.pick_id,
          final_result: String(g.final_result || ""),
          actual_value: actual,
          closing_line: g.closing_line ?? null,
          outcome, graded_at: new Date().toISOString(),
          graded_by: "admin/ledger-grade (operator-supplied final result)",
        });
        if (!stored) return Response.json({ error: "ledger append failed" }, { status: 503 });
        return Response.json({ ok: true, grade: stored });
      }
      return Response.json({ error: "method not allowed" }, { status: 405 });
    }
    if (request.method === "GET") {
      if (url.pathname === "/admin/tool-stats") {
        // Fleet admin gate: X-Admin-Secret must match the ADMIN_SECRET
        // worker secret. Fails closed when unset or when the ToolStats
        // binding is missing.
        const secret = request.headers.get("X-Admin-Secret") || "";
        if (!env.ADMIN_SECRET || secret !== env.ADMIN_SECRET || !env.TOOL_STATS) {
          return Response.json({ error: "forbidden" }, { status: 403 });
        }
        const stub = env.TOOL_STATS.get(env.TOOL_STATS.idFromName("global"));
        const res = await stub.fetch("https://tool-stats/read");
        const body = await res.json().catch(() => ({}));
        return Response.json({ server: "dfs-collective-promos", ...body });
      }
      if (url.pathname === "/health") {
        return Response.json({ ok: true, server: "dfs-collective-promos", production: true, version: "1.0.0" });
      }
      if (url.pathname === "/privacy" || url.pathname === "/privacy/") {
        return new Response(PRIVACY, {
          headers: { "Content-Type": "text/markdown; charset=utf-8" },
        });
      }
      return Response.json({
        name: "dfs-collective-promos",
        production: true,
        transport: "streamable-http (stateless JSON-RPC over POST)",
        tools: Object.keys(TOOL_FNS),
        data_snapshot: DATA_SNAPSHOT,
        note: "DFS Collective MCP bundle. Promo data is a build-time snapshot refreshed daily by the collector; freshness flags are computed live at answer time. Discovery: /llms.txt, /server-card, /.well-known/ai-catalog.json.",
      });
    }
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json(rpcError(null, -32700, "Parse error"), { status: 400 });
    }
    if (Array.isArray(body)) {
      const responses = [];
      for (const msg of body) {
        const r = await handleRpc(msg, request, env, ctx);
        if (r) responses.push(r);
      }
      if (responses.length === 0) return new Response(null, { status: 202 });
      return Response.json(responses);
    }
    const r = await handleRpc(body, request, env, ctx);
    if (r === null) return new Response(null, { status: 202 });
    return Response.json(r);
  },
};
