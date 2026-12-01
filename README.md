# OAU Storefront

A mobile-first web app for Obafemi Awolowo University student vendors. Purple-and-white UI,
crisp cards, a bottom tab bar and a top bar on every screen.

No build step, no framework, no dependencies: plain ES modules and CSS.

## Run it

```bash
npm start          # serves http://localhost:3000
```

Any static file server works, e.g. `python3 -m http.server 3000`.

## Screens

| Route | Screen |
| --- | --- |
| `#/store` | Vendor storefront — verified badge, campus pickup point, bio, share/message, product search, product grid with ₦ prices and stock |
| `#/product/:id` | Product detail — gallery, description, stock, required option selectors (checkout stays blocked until they are chosen), Add to cart, Buy now |
| `#/orders` | Orders with To send / On the way / Done / All pills, buyer, item, delivery status, amount |
| `#/chats` | Chats with Questions / Orders toggle, search, All / Unread / Top customer / Follow up chips |
| `#/chats/:id` | Message thread for buyer questions and pickup arrangements, with quick replies |
| `#/dashboard` | Monthly paid orders and revenue, money breakdown (held safely / on its way / in your bank), Share my store and Add product, to-do orders, store views and visitors with 24h / 7d / 30d / 3m / 6m pills |
| `#/payouts` | Balance breakdown, payout bank, payment history |
| `#/account` | Profile card, setup checklist (email, ID/NIN, bank, pickup), Free Forever plan badge, referral card |

Every filter, tab, chat, task and product page works out of the box on the bundled sample data.

## Data

- `js/data.js` — sample OAU student vendor data: vendor profile, 6 products with photos and
  options, 8 orders, 8 chat threads, balances, payment history, dashboard stats, setup checklist.
- `js/cms.js` — catalog loader.

### Connecting a CMS (public read only)

The storefront shows published items from the Sanity project **`l1refbnu`**, dataset
**`production`**. Set in `index.html`:

```html
<script>
  window.OAU_CMS = {
    provider: 'sanity',
    projectId: 'l1refbnu',
    dataset: 'production',
    apiVersion: '2023-01-01'
  };
</script>
```

The app then requests published `product` and `vendor` documents from the CMS **CDN with public
read access only** — a `GET` query, no token, no headers with credentials. Documents map onto the
shape below. If the project is empty, unpublished or the request fails, the app falls back to the
sample catalog, and the storefront footer reports exactly which state it is in (live, connected but
empty, or read failed) with a **Retry** button.

#### Studio schemas

`studio/` is a ready-to-run Sanity Studio with the two schemas the query reads, so you can publish
items that show up in the storefront straight away:

```
studio/sanity.config.js      project l1refbnu, dataset production
studio/schemaTypes/product.js  title, slug, price, stock, stockCount, description,
                               details, options, image, gallery, published
studio/schemaTypes/vendor.js   name, slug, handle, verified, location, pickupPoint,
                               bio, rating, reviews, followers, published
```

```bash
cd studio
npm install
npm run dev        # opens Studio at http://localhost:3333
```

Sign in with the Sanity account that owns `l1refbnu`, create a **Vendor** document, then add
**Products**. Use **Publish** for anything that should appear in the storefront — a document left as
a draft is not returned by the public query.

#### Publishing the Studio (so you can post from a phone)

`studio/sanity.cli.js` fixes the address to **https://oau-mart.sanity.studio**. From the machine that
holds the `studio/` folder:

```bash
cd studio
npx sanity login      # opens a browser; sign in with the account that owns l1refbnu
npm run deploy        # builds and uploads the Studio
```

Then open `https://oau-mart.sanity.studio` on your phone and sign in once — "Add to Home Screen"
gives you an app-like icon. Future content changes need no redeploy; only schema changes do.

#### Document shapes

```json
// product
{
  "_type": "product",
  "title": "Ankara Print Tote Bag",
  "slug": { "_type": "slug", "current": "ankara-tote" },
  "price": 4800,
  "stock": "in",
  "stockCount": 8,
  "description": "Room for a 15-inch laptop…",
  "details": ["Cotton Ankara outer", "Fully lined"],
  "options": [
    { "name": "Colour", "values": ["Indigo", "Amber"], "required": true }
  ],
  "image": { "_type": "image", "asset": { "_type": "reference", "_ref": "image-…" } },
  "gallery": [],
  "published": true
}
```

- `stock` is `in`, `low` or `out`. `published: true` is optional — a non-draft document is already
  treated as published, and `published: false` hides it.
- `vendor` uses `name`, `handle`, `verified`, `location`, `pickupPoint`, `bio`, `rating`,
  `followers`, `slug`.

### Two things to check in Sanity

1. **Add the site origin to CORS.** Sanity only answers browser reads from allowed origins:
   *manage.sanity.io → your project → API → CORS origins → Add origin*. Add the origin shown in the
   Browser panel here (`https://<preview-host>.freebuff.site`, no trailing slash) and your real
   domain later. Without this, the browser gets a 403 and the app stays on sample data — server-side
   `curl` reads still work, which is why the connection can look fine outside the browser.
2. **Publish some products.** `l1refbnu/production` currently has **0 documents**, so the storefront
   correctly says "CMS connected — nothing published yet" and keeps the sample catalog visible.
   Publish one `product` document and it replaces the sample items on reload.

## Security notes

- No API secrets, write tokens, private webhook URLs, custom login/password code or file-upload
  handlers exist in this frontend.
- The CMS integration is read-only and public (`apicdn`), so nothing sensitive can leak from the browser.
- `Add product` explains that catalog writes and uploads belong in the CMS, not in the client.
- Checkout is a demo sheet: no card fields, no payment calls.

## Structure

```
index.html          app shell + CMS config
styles.css          design tokens and all screen styles
studio/             Sanity Studio: config + product and vendor schemas
js/app.js           state, hash router, actions, sheets, toasts
js/data.js          sample OAU vendor data
js/cms.js           read-only CMS catalog loader
js/ui.js            formatting helpers and inline SVG icons
js/views/           store, product, orders, chats, dashboard, payouts, account
public/images/      product photography
```
