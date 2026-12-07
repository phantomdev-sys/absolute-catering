# Open items register — Absolute Catering Supplies

Last updated: 2026-11-06 · Open: 34 · Blocked: 3

## Open

| # | Item | Owner | Raised | Status | Notes |
|---|------|-------|--------|--------|-------|
| 2 | Hosting/retainer figure | Alex | 2026-10-20 | Waiting | Keep off all client-facing pages until confirmed |
| 3 | Product data sheet (due 16 Oct): no sign of it in Drive or email | Client | 2026-10-20 | Blocked | Gates launch: price, pack size, VAT, sell-online, allergens. Alex pushing client; launch asap with what arrives |
| 4 | Allergen + ingredients data with named written sign-off | Client | 2026-10-20 | Blocked | Legal requirement before any product is sold online |
| 6 | Download WP media library (114 files, renamed by slug) | Alex | 2026-10-20 | Waiting | Export received 20 Oct. Run `bash scripts/fetch-wp-media.sh` on the Mac (site blocked from Claude's side); then Claude sorts the 24 unsorted files |
| 8 | Collection slots: hours, capacity | Client | 2026-10-20 | Waiting | |
| 11 | Stripe: new or existing account, business email, who holds it | Client | 2026-10-20 | Waiting | No Stripe connector in session; Alex sets up |
| 13 | Order notifications: recipients and format (email, printed picking list) | Client | 2026-10-20 | Waiting | |
| 14 | Range beyond the 56 online | Alex | 2026-10-20 | Decided | Launch with the 56; range grows on the retainer. Notes: WP pages exist for Ham, Butter, Cheese, Pre Packed Dinners, Chicken Chunks, Food Wrap, Christmas with 0 products; 12 menu links 404 (Drinks, Pasta, Condiments, Cleaning…) |
| 15 | Age-restricted lines (alcohol, energy drinks, lighters, knives)? | Client | 2026-10-20 | Open | Changes checkout and delivery handover |
| 16 | Business legal details: Ltd? company number, registered office, VAT number | Client | 2026-10-20 | Open | Required in footer/T&Cs if Ltd |
| 21 | Taxonomy clean-up: duplicate Pizza/Sausages (fresh+frozen), Prosecco Glasses under Cutlery, Plastic Cups top-level, Absolute Range as aisle | Alex | 2026-10-20 | Decided | Provisional aisle map in `scripts/seed_from_wp.py`; Absolute Range becomes a brand filter + landing page |
| 22 | Absolute Catering Salmon has no aisle (only in Absolute Range) | Client | 2026-10-20 | Open | Fresh or frozen? |
| 23 | Slug `hanfwers-pork-sausages` vs name "Hanfers Pork Sausages": correct brand spelling | Client | 2026-10-20 | Open | Product URL kept as-is until confirmed |
| 24 | Image rights on current WP screenshots unknown | Client | 2026-10-20 | Open | Treat as dev placeholders only; don't launch with them unless client confirms rights |
| 25 | One WooCommerce price exists (Cooked Pulled Chicken Breast £5.99) | Client | 2026-10-20 | Open | Stored as `legacy_price_pence_unverified`, not used |
| 26 | VAT treatment of delivery charge on mixed zero/standard-rated baskets | Client | 2026-10-20 | Open | Ask their accountant; affects receipts |
| 29 | Order email addresses (e.g. orders@) for sending/receiving order mail via Resend | Alex | 2026-10-20 | Open | Later; domain email is with Google (per Alex), leave existing mailboxes untouched |
| 30 | Gift cards, sweets, fizzy drinks: WP media has gift card and drinks/sweets banners. Sold? | Client | 2026-10-20 | Open | Gift cards would need their own build (not v1) |
| 31 | Share payment explainer with Ciaran and Noel; it asks who picks, no-substitutions at launch, who gets order emails | Alex | 2026-10-20 | Open | Claude Doc "How payment works on your new website" |

| 35 | WP product images have prices/captions baked in (and Gluten Free Turkey Burgers shows a Chicken Kiev) | Alex | 2026-10-20 | Decided | Not used on the new site; neutral placeholders until the Drive packshots arrive |
| 36 | 30-mile radius reaches Derry~Londonderry (27.9 mi), Lisnaskea (27.0), Magherafelt (29.4) | Client | 2026-10-20 | Open | Big area for one van; confirm Ciaran is happy before slots are set |
| 37 | Claude sessions can't push to the repo | Alex | 2026-10-20 | Open | Optional: install the Claude GitHub App on phantomdev-sys. Meanwhile Claude commits locally, Alex pushes |
| 38 | Drafted copy to verify: homepage "from cafés and takeaways to families stocking the freezer", About page | Client | 2026-10-20 | Open | Facts only elsewhere; their own story should replace About |
| 39 | Opening hours | Client | 2026-10-20 | Open | Not shown anywhere until confirmed |
| 40 | 21st.dev components | Alex | 2026-10-20 | Decided | Quantity Stepper (Spectrum UI) chosen for the Phase 3 basket; Product Listing Card used as layout reference for tiles |

| 41 | Demo prices (£1.00, NEXT_PUBLIC_DEMO_PRICES=1) must be OFF in Production | Alex | 2026-10-20 | Open | Set only on Vercel Preview; launch checklist item. Banner shows whenever it's on |

| 45 | Demo slot templates (is_demo) in the database: Mon–Sat delivery 10–12/2–4, collection 9–11/11–1/2–4 | Client | 2026-10-20 | Open | Replace with real slots (#7, #8): `delete from slot_templates where is_demo;` |
| 46 | Stripe webhook (order confirmation if the customer closes the tab after paying) | Alex | 2026-10-20 | Open | Needs a Vercel protection bypass for /api/stripe/webhook; success page confirms orders meanwhile |
| 47 | Staff order screen: picking list, mark unavailable, capture payment | Alex | 2026-10-20 | Built 29 Oct, awaiting end-to-end test | `/staff`: list by slot, pick with steppers, two-step "charge £X" captures picked items + delivery via Stripe, or cancels and releases the hold; printable picking list; status steps to delivered/collected. Staff = rows in `public.staff`. Needs a test-mode order run on Vercel before launch |
| 58 | Stripe live setup by Noel: activate the account in the business's name, then set the statement descriptor (currently "Stripe") to e.g. ABSOLUTE CATERING, and time zone to Europe/London | Client | 2026-10-29 | Waiting | Business details tab is empty until activation. Alex must not activate with his own details. Picking/capture tested end to end in sandbox 29 Oct (order 1002: £70.49 captured, £18.50 released) |
| 48 | Resend: confirmation email for newsletter double opt-in, order emails | Alex | 2026-10-20 | Open | Newsletter sign-ups stored unconfirmed until then |

| 51 | 5 photo products may duplicate, or be flavour/size variants of, old-site products | Client | 2026-10-26 | Open | In info-needed.csv; if variants, consider one product with options |
| 55 | Before the public domain goes live: catalogue switches to live-only once a product is live in Supabase; DB `live_requires_complete_data` still needs signed-off allergens to sell | Alex | 2026-10-26 | Open | Decision: everything shows on the site now; information is completed before the domain cutover |
| 56 | Tell Ciaran we've used pack/sticker prices; send him the info-needed sheet | Alex | 2026-10-26 | Waiting | Sent 27 Oct; sheet is link-editable and Ciaran has passed it to staff (29 Oct) |
| 49 | Pack-photo text (ingredients, allergy advice) is a Claude transcription, unchecked | Client | 2026-10-26 | Open | Shown on product pages as "from the pack photo" under a disclaimer (decision: missing info must not keep products off the site). Needs checking + named sign-off; `data/pack-labels/info-needed.csv` is the to-do list |
| 52 | 8 Rosie & Jim back-of-pack photos are identical brand panels with no product name | Client | 2026-10-26 | Open | 29 Oct: Ciaran named them; 4 attached (burgers, battered nuggets, salt & chilli shredded, GF turkey burgers), the wrong back removed from GF salt & chilli. 3 still unnamed. Ingredients-panel photos still wanted |
| 53 | 45 old-site products still have no photo; 3 cutouts worth a reshoot (AIA wings, Steak Crunch n Seal tub, Vista Popcorn Chicken) | Client | 2026-10-26 | Open | Placeholders sort after photographed products on every shelf. 29 Oct: Noel's "Steak Crispy Onions" upload is a duplicate of the 75g photo; 1kg tub retake still needed. Also asked: are the cup photos one product or two |
| 59 | Second photo batch (113 photos, 30 Oct–1 Nov) and Ciaran's filled-in sheet imported 3 Nov: 59 new products (frozen veg, chips & potatoes, pastries, GF lines, drinks), photos for 4 old-site products, sheet prices/VAT/pack sizes for 141 products (`data/client/product-sheet.json`, DB updated) | Alex | 2026-11-03 | Open | All prices now in (6 Nov). No photo: Blue Roll 6 pack, Lutosa Oven Classic. Pack size "???" for GF Pork Sausages. Freezer photos with busy backgrounds (3 Nov: all product images now use the whole original photo; a reshoot on a plain background would look better): sweetcorn, garden peas, savoy cabbage, fine green beans, broad beans, cauliflower, sprouts, mushrooms, Super Crunch fries, seasoned cubes, seasoned wedges, GF pizza base |
| 60 | Sheet queries: Punjana tea VAT, Crunch n Seal 1kg price | Client | 2026-11-03 | Resolved 6 Nov | Ciaran: Punjana £21.99 zero VAT; Crunch n Seal 1kg £14.99. Also priced: Aviko spicy jacket wedges £6.25, Lutosa crinkle and oven classic £5.99, doner kebab meat 500g £4.99, cooked chicken breast fillet £24.50 |
| 61 | Energy drinks: age check | Client | 2026-11-03 | Resolved 6 Nov | Ciaran: ask customers to confirm their age. Built: checkout requires "I confirm I am 16 or over" when the basket holds energy drinks, checked on the server and recorded on the order |
| 62 | Duplicates confirmed by Ciaran: "Chicken Goujons" = blue-bag 2kg goujons; Roosters Chicken Fillets = Roosters Crunchy Coated Fillets 1kg. Merge each pair keeping the old /product/ URL via a 301 | Alex | 2026-11-03 | Open | Pulled vs Sliced Chicken Breast are two different products (Ciaran) |
| 63 | Unplaced photos from batch 2: 4 unnamed back-of-pack shots (Lamb Weston ×2, a veg bag, a potato bag) and a "frozen green beans" green bag (2 photos) that isn't on the sheet | Client | 2026-11-03 | Waiting | Ciaran (6 Nov) thinks the green beans are the ones being retaken (Country Range fine green beans, £2.99); confirm when the retakes arrive |
| 64 | Ciaran has more products to list and is sending the retaken photos; he asked for a list of everything on the site to review | Client | 2026-11-06 | Partly done 13 Nov | Shop filled in the list sheet (12 Nov). Applied 13 Nov: 11 prices/pack sizes (bacon x4, puddings, Halfners, pulled chicken, fresh fillets, seasoned kebabs, Diggers wings), eggs split 15/30, 2 new Apollo noodles, green knives/spoons/forks (100) replacing 'Cutlery' (old URL 301s to the shelf), black plastic spoons priced, Roosters renamed Coosters (Alex confirmed), 4 lines no longer sold marked in data/client/availability.json (hidden, pages kept) |
| 65 | 23 new photos uploaded 6 Nov in 'Absolute Catering - Photography', named by the camera (uuid.jpg), not by product: identify each by eye and import | Phantom | 2026-11-13 | Resolved 23 Nov | Imported: 12 products got new front and/or back photos (veg, wedges, cubes, Aviko Super Crunch, Crunch n Seal). New product: Gluten Free Stone Baked Pizza Base 12" £1.75 (shop label). 'Ardo' savoy/broad beans/sprouts/mushrooms/half corn/red & green peppers/stir-fry are Darta packs: renamed (slugs kept); mixed peppers 2.5kg is genuinely Ardo. Ingredients copied from photos for wedges, peas, sweetcorn, green beans, 12" pizza base (unverified) |
| 66 | Supabase products table not yet updated with the 13 Nov changes (prices, names, new lines, not-stocked status). Site serves seed + sheet layer, so nothing is wrong live, but the DB must match before go-live | Phantom | 2026-11-13 | Resolved 23 Nov | DB updated: 189 products incl. 6 new; 5 withdrawn; Coosters names (23 Nov batch added after) |
| 67 | Still no price or pack size: Fresh Steak Burgers, Chocolate Fudge Cake, Pizza Snack | Client | 2026-11-13 | Waiting | Ask Ciaran |
| 68 | Confirm with Ciaran: does the shop sell both 10" (£1.25) and 12" (£1.75) gluten-free pizza bases? Seasoned Crispy Cubes brand (Chef's Excellence?) | Client | 2026-11-23 | Open | From the 6 Nov photo batch |
| 69 | Seasonal homepage heroes: December (Christmas) done 23 Nov. Plan photos and copy for the other months/seasons (e.g. New Year, Easter, summer BBQ, back to school, Halloween) | Phantom | 2026-11-23 | Open | content/seasonal-heroes.ts; each photo costs 1 Adobe Stock credit (~37 left) |
| 71 | New-order email (lib/notify-order.ts, 23 Nov) needs, in Vercel Production: RESEND_API_KEY, ORDER_EMAIL_FROM (an address on a domain verified in Resend) and ORDER_NOTIFY_EMAILS = Noel, Ciaran, Alex. Take Alex off once the shop is comfortable (Alex: first week or so after launch) | Phantom | 2026-11-23 | Open | Until set, no email is sent; orders still show on /staff |
| 72 | Orders are confirmed only when the customer reaches the success page after paying. If they close the tab first, the card is held but the order stays 'awaiting payment' and no email is sent. Add a Stripe webhook (checkout.session.completed) before launch | Phantom | 2026-11-23 | Open | Pre-existing; found while adding the order email |
| 73 | 44 products hidden 23 Nov until they have a photo and/or a price (25 need a photo only: bacon x5, puddings, eggs x2, fresh/pulled chicken, Halfners, goujons, kebabs, Diggers wings, Lutosa oven fries, salmon, noodles x2, blue roll x2, green cutlery x3, black spoons; 19 need both). List sent to Ciaran. 141 products live | Client | 2026-11-23 | Waiting | They reappear automatically once photo + price are in |
| 74 | Delivery capacity per day: set to 12 orders (assumption; old demo slots were 2 × 6). Confirm with Ciaran, then update `slot_templates.capacity` | Client | 2026-12-03 | Waiting | Data change only |
| 75 | Single-day areas and the 6-day booking horizon: a customer on a one-day round (e.g. Cookstown, Wednesday) who orders on that weekday after the 22:00 cut-off the night before sees no slot until the next day (next week's run is 7 days out; card holds last ~7 days, so not extended) | Phantom | 2026-12-03 | Open | Revisit if customers report it; option: allow 7 days for delivery and capture on the morning |
| 76 | Areas dropped from delivery by the rounds (3 Dec): Derry~Londonderry, Limavady, Dungiven, Claudy, Feeny, Belleek, Armagh. Ciaran to be told (update note) | Alex | 2026-12-03 | Waiting | Click & collect only there |
| 77 | (Resolved 7 Dec: Young Serif) Heading font: Alex finds Barlow Condensed too serious. Four options on the design canvas (Alfa Slab One recommended, Lilita One, Bricolage Grotesque, Bowlby One); waiting on his pick | Alex | 2026-12-03 | Waiting | Body text stays Barlow |
| 78 | Homepage carousel, Absolute Range grid and new delivery map built on branch `preview/homepage-rounds` for a Vercel preview; merge to main once Alex approves | Alex | 2026-12-03 | Waiting | |
| 79 | Delivery map redesigned 7 Dec (day colours, town stops, Find your town table) on `preview/homepage-rounds`; also fixed: the old shading crossed the border into Donegal. Merge once Alex approves the preview | Alex | 2026-12-07 | Waiting | |
| 80 | Aisle tile photos for Gluten Free, Food Cupboard and Drinks: showing a row of the shop's own pack photos for now. Better: store photos of those shelves from Ciaran, or Adobe Stock (needs Alex's yes per asset) | Alex | 2026-12-07 | Open | Fresh, Frozen, Household use the store's own photos; Seasonal the licensed Christmas photo |

## Resolved

| # | Item | Resolved | Outcome |
|---|------|----------|---------|
| 7 | Delivery slots | 2026-12-03 | Rounds by day (Ciaran's list): Mon Omagh/Ballygawley/Augher/Clogher; Tue Enniskillen; Wed Cookstown/Magherafelt; Thu Omagh/Fintona/Trillick/Loughmacrory; Fri Omagh/Castlederg/Newtownstewart/Drumquin; 10:00–16:00; cut-off 22:00 night before. Capacity still #74 |
| 10 | Delivery radius | 2026-12-03 | Replaced by the rounds: 15 miles straight line around each round's towns, every day (Alex's call). Checker, map, checkout and server all use `content/delivery.ts`. No ROI delivery |
| 70 | Map a11y flag (nested-interactive) | 2026-12-03 | The map box had role="img" with MapLibre's focusable canvas inside. Role removed, description moved to an sr-only line, hidden box made `inert`. check:a11y clean |
| 0 | Deposit ABS-CAT-WEB160926 (£1,950) | 2026-10-20 | Paid; work clear to proceed |
| 1 | Fee for the custom rebuild | 2026-10-20 | £3,900 stands for this build (showcase project, covered by the retainer); future similar builds scoped accordingly |
| 12 | Newsletter platform | 2026-10-20 | Resend, for newsletter and order emails |
| 20 | DNS cutover vs Noel's email | 2026-10-20 | Email is with Google and wasn't touched in the original build; standard MX check at cutover, no change planned |
| 27 | Account required at checkout? | 2026-10-20 | Yes, like Tesco |
| 28 | Slot booking horizon | 2026-10-20 | Up to 6 days ahead (authorise-then-capture) |
| 32 | Architecture plan | 2026-10-20 | Approved as written; adjust as we go |
| 17 | GitHub repo | 2026-10-20 | Published from VS Code (no gh/brew on the Mac) to slightlymucky by mistake, transferred to `phantomdev-sys/absolute-catering` |
| 33 | Design direction | 2026-10-20 | B · Within 30 Miles, plus A's label treatment on product pages and allergen panel. Logo teal #60C4CA fails on white (2.1:1); deep teal #00747C for interactive |
| 34 | Fontshare fonts | 2026-10-20 | Clash Display + Satoshi variable woff2 self-hosted in public/fonts; FFL licences in docs/fonts (self-hosting for websites permitted) |
| 18 | Vercel project | 2026-10-20 | Imported by Alex: `prj_1VRDG6Pk0evirDnuBHzZLDCBPMI7`, first deploy of 2bd7e79 READY, Standard Protection on |
| 44 | Stock imagery | 2026-10-20 | 5 Adobe Stock images licensed (4 by Claude, 1 by Alex); record in docs/STOCK-LICENCES.md; mood/category slots only |
| 19 | Supabase project | 2026-10-20 | Created by Alex in the dashboard: `zlzdjentqmjjnxmojtko` (eu-west-1, Ireland, not London; fine for NI) |
| 42 | Schema applied | 2026-10-20 | 5 migrations applied, 56 products seeded as awaiting_client; advisors: security flags intentional, FK indexes added |
| 5 | Product photography | 2026-10-26 | 112 photos from Ciaran (23 Oct): 79 products now have packshots on white (68 new products + 11 old-site ones), all 124 in Supabase as awaiting_client |
| 50 | Price stickers in photos | 2026-10-26 | Run with prices printed on pack/sticker (29 products, `data/pack-labels/prices.json`); Ciaran to be told (#56) |
| 54 | Product cap | 2026-10-26 | No cap for now; upload whatever the client sends |
| 9 | Delivery charge and minimum order | 2026-10-27 | £5 delivery, £50 minimum spend for delivery (items total); click & collect free, no minimum. Enforced at checkout; `content/delivery.ts` + `store_settings`. VAT on the charge still #26 |
| 57 | Delivery charge on short picks | 2026-10-29 | £5 delivery stays if anything is delivered; nothing charged if nothing can be picked (Alex). As built in `lib/picking.ts` |
| 43 | Stripe test keys | 2026-10-20 | Alex's own new 'Absolute Catering Supplies' Stripe account, sandbox keys added to Vercel |
