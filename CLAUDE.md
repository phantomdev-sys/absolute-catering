# Absolute Catering Supplies — e-commerce rebuild

British English throughout: site copy, comments, commits.

## Disambiguation
- **Client:** Absolute Catering Supplies, 23D Gortrush Industrial Estate, Omagh, BT78 5EJ. A local food wholesale/retail outlet. Owner Noel Carlin (payments, `noel@` — NOT `neol@`), son Ciaran (day-to-day decisions, WhatsApp).
- **Domain:** absolutecateringsupplies.com (live WP/WooCommerce catalogue site, built by Phantom in Nov 2025).
- Not to be confused with any other "Absolute Catering" business. Only this domain and this address.

## Working directory
`/Users/Dad/Desktop/Website Builds/absolute-catering`. Never read or write outside it without asking.

## Pinned identifiers
| Platform | Identifier |
|---|---|
| Supabase org | phantomdev-sys (`tniqszshwsqrjsvxaxlb`) |
| Supabase project | `absolute-catering` · ref `zlzdjentqmjjnxmojtko` · eu-west-1 (Ireland) · created by Alex 20 Oct 2026 |
| Vercel team | phantom-dev1 (`team_HqP6SQwx4jkuTVYNACgBcyyI`) |
| Vercel project | `absolute-catering` · `prj_1VRDG6Pk0evirDnuBHzZLDCBPMI7` · absolute-catering.vercel.app (Standard Protection: Vercel login required) |
| GitHub repo | `phantomdev-sys/absolute-catering` (private). Never `slightlymucky`, an old account Alex no longer uses |
| Stripe account | Alex's 'Absolute Catering Supplies' account, **sandbox/test keys only** while demo prices are on |

Existing Supabase projects in the org that this build must NEVER touch: bowery-intelligence, Emberbox, mcn-painting, jordan-victory-church, yuutani-crm.

## Hard rules
- Never invent allergen, ingredient, price, VAT or pack-size data. Null + `data_status` until the client supplies it; allergens need a named person's written sign-off.
- Decisions 26 Oct 2026 (Alex): every product the client sends goes on the site, with or without full information; no product cap. Prices printed on the pack or the shop's sticker in the client's photos ARE the price (`data/pack-labels/prices.json`; Ciaran is told). Ingredient/allergy text read off pack photos is shown only as "from the pack photo" under the unchecked-information disclaimer, never as confirmed data. Gaps are tracked in `data/pack-labels/info-needed.csv` and filled before the public domain goes live.
- No Phantom fees (hosting, retainer, build) on any client-facing page or document — figure still TBC.
- Product images are keyed by product slug so Drive photos (`<slug>-front.jpg`, `<slug>-back.jpg`) drop in without code changes.
- Product URLs stay `/product/<slug>` (identical to WooCommerce). Category and page URLs 301 per `data/redirects/redirects.csv`.
- Never publish to production before the balance invoice is paid.
- Decision 13 Nov 2026 (Alex): never delete a product. Lines no longer sold go in `data/client/availability.json` (`not_stocked`): with a photo they stay listed as "Not in stock", without one they're hidden from shelves and search but the page still loads (noindex). Split/renamed lines use `replaced_by` (301 to a shelf).
- Decision 23 Nov 2026 (Alex): a product is listed (shelves, search, basket, checkout) only with BOTH a confirmed price (DB, client sheet or shop sticker; never demo £1) and the shop's own photo (`isOnShelves` in lib/catalogue.ts). Others are hidden, their pages still load (noindex, no Add button), and they reappear by themselves once both exist.
- Decision 3 Dec 2026 (Ciaran's rounds, Alex's radius): delivery is by round, not distance from the store. Each weekday has a round of towns; an address gets a day if it is within 15 miles (straight line) of any town on that day's round. Slots: Mon–Fri 10:00–16:00, cut-off 22:00 the night before (`slot_templates`, migration 20261203T1400). The postcode checker, map, checkout slot list AND the server (`startCheckout` checks the slot's UK weekday) all use the same rule. Saved addresses are re-evaluated against current rounds, never trusted from when saved. Nowhere outside the rounds gets delivery (Derry, Limavady, Armagh, Belleek… dropped).
- Decision 6 Nov 2026 (Ciaran): energy drinks need an age declaration at checkout (tick box "I confirm I am 16 or over", enforced server-side, recorded in order history). Not ID verification. Categories and age in `lib/age-restricted.ts`.

## Key files
- `briefs/ABSOLUTE-CATERING-BRIEF.md`: source of truth for scope.
- `briefs/OPEN-ITEMS-REGISTER.md`: read first every session.
- `docs/ARCHITECTURE-PLAN.md`: architecture and phases (approved 20 Oct 2026).
- `docs/DESIGN-DIRECTIONS.md`: chosen direction (B · Within 30 Miles + A's label treatment) and the measured palette.
- `content/taxonomy.ts`: aisles and shelves, mapped from the WooCommerce categories. Drives navigation AND the 301s (`lib/redirects.ts`, exported to `data/redirects/redirects.csv` by `npm run redirects:export`).
- `content/delivery.ts`: the van's delivery rounds (one per weekday), the 15-mile radius, map towns, charge and minimum. `lib/delivery.ts` works out a postcode's days. **After changing a round, a town on it or the radius, run `npm run delivery:map`**: it rebuilds the map shapes (`content/delivery-map.json` SVG paths, `public/maps/delivery-rounds.json` GeoJSON) from `scripts/build-delivery-map.ts`, clipped to dry land from `data/geo/omagh-area-base.json` (Natural Earth).
- Delivery map (7 Dec 2026, Alex, canvas "new direction"; replaced the 3 Dec shaded patches as too washed-out): one strong colour per weekday (`--color-day-mon…fri`; Thursday's amber takes ink text). `components/delivery/rounds-map.tsx` puts it on the live MapLibre map (OpenFreeMap "liberty" style, coloured, since 7 Dec): delivery area tinted the brand teal inside a dashed teal edge, Northern Ireland only (the Republic greyed, "no delivery"); round towns as stops whose marker is split into their days' colours; pick a day to outline and tint its area; point anywhere for that spot's days. `rounds-drawn.tsx` is the drawn fallback. `day-list.tsx` (the five rounds beside the map), `town-table.tsx` ("Find your town": every town A–Z with day dots), wrapped by `rounds-explorer.tsx` (homepage `RoundsExplorer`, delivery page `RoundsPage`). Day colours must be written out in full as `var(--color-day-…)` in source, or Tailwind drops the variables.
- `lib/catalogue.ts`: product data access. Supabase when configured, the WooCommerce seed otherwise.
- `supabase/migrations/`: schema, validated in PGlite, applied to `zlzdjentqmjjnxmojtko` on 20 Oct 2026.
- `data/scrape/`: raw 20 Oct 2026 WooCommerce Store API dump. `data/seed/`: generated seed. `scripts/seed_from_wp.py` regenerates.

## Homepage hero by season
- `content/seasonal-heroes.ts` (23 Nov 2026, Alex): each entry runs between two dates ('MM-DD', UK time, every year) and can override the hero photo, copy and up to five "favourites" chips; outside them the all-year hero shows. Christmas runs 23 Nov – 26 Dec (Adobe Stock 312380078, red festive panel and price-sticker motif). The homepage revalidates hourly. Preview another date with `HERO_DATE=MM-DD` at build time; never set it in Production. Other seasons to follow.

## Product images
- Packshots go in `public/images/packshots/<slug>-front.webp` / `-back.webp` / `-extra-N.webp`, then `npm run packshots`. Until then, neutral placeholders. Decision 3 Nov 2026 (Alex): product images are the client's whole original photo, untouched (no cut-out, no crop), resized to 1200px on the long edge; the tile fits it on white. Cut-outs (26 Oct) clipped clear bags and kept only labels. Stock images never go on product tiles without a visible "illustration" label.
- **Do not use the old WordPress product images on the site.** They are social-media screenshots with prices and captions printed on them (and at least one is the wrong product). They're kept in `media/wp-library/` for reference only.

## Working setup
- Claude builds in a cloud clone, syncs files into this folder and commits here; **Alex pushes** (Claude sessions can read the repo but can't push until the Claude GitHub App is installed on phantomdev-sys).
- Fonts and colour (decision 7 Dec 2026, Alex, design pass): **Young Serif** for display (`.font-display`: headings, hero, prices; one weight, sentence case, `font-synthesis: none`), Barlow for text; OFL, self-hosted in `public/fonts/` from @fontsource. Replaced Barlow Condensed capitals (23 Nov) as too serious. **Accent is the Absolute Catering teal #66c1cc** (exact value from Alex, 7 Dec) (buttons, with ink text); text links and outlines use `--color-link` #1a6f86, a deeper shade of the same hue for 4.5:1. The old green-teal #00747c is gone. Ground-subtle is neutral grey #f1f1ef. Seasonal colours: `--color-festive`, `--color-sticker-edge/face`. Map base: OpenFreeMap "liberty" (coloured). Homepage aisles are photo tiles (`components/shop/aisle-tiles.tsx`, images in `content/images.ts` `aisleTiles`).
- Verify: `npm run typecheck && npm run lint && npm run build`, then `check:contrast`, `check:a11y`, `check:screens` (cloud: `PLAYWRIGHT_CHROMIUM_PATH=$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome | head -1)`; the version folder changes).
