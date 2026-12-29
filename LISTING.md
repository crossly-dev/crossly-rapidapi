# RapidAPI Hub listing: Crossly

Everything to paste into RapidAPI Studio (rapidapi.com/studio) once a provider account exists. Nothing here has been published. Facts about RapidAPI are from docs.rapidapi.com as of 2026-12-29; where the docs say nothing it says "not documented".

## How to create and update the listing

The RapidAPI Platform API (GraphQL and REST) and the official GitHub Action `RapidAPI/create_or_update_rapidapi_listing` are documented as **Enterprise Hub only** ("The Platform API is for Enterprise Hub customers only", docs.rapidapi.com/docs/graphql-platform-api-overview). The public hub (rapidapi.com) has no documented API for creating or updating a listing, so the supported route is the Studio UI.

**First time**

1. Create a RapidAPI account, open <https://rapidapi.com/studio>, switch the top-right dropdown to **Personal** (or a team), click **Add API Project**.
2. Name `Crossly`, short description and category from below, import option **OpenAPI**, upload `openapi/crossly-rapidapi.json`. Click **Add API Project**.
3. **Hub Listing > General**: logo, long description, website, terms, tags, then set visibility to **Public** (tick the Terms of Service box).
4. **Hub Listing > Definitions > Security**: confirm the Bearer scheme (see "Authentication" below).
5. **Hub Listing > Gateway**: base URL `https://crossly.net/api`, request-schema validation "Pass through everything" (the default) so the `Authorization` header reaches Crossly.
6. **Hub Listing > Docs**: paste the README below. **Monetize**: keep the free BASIC plan only.

**Every spec update** (the daily `refresh-spec` workflow commits `openapi/crossly-rapidapi.json` when Crossly's API changed): Studio > Crossly > Hub Listing > Definitions > **CI/CD > Import OpenAPI** > upload the new file. RapidAPI recommends updating endpoints this way rather than hand-editing. Not documented: whether endpoint edits made by hand in the UI survive a re-import, so avoid hand edits to endpoints.

If RapidAPI ever opens the Platform API to public-hub providers, `.github/workflows/publish.yml` can already run the official Action (secrets `RAPIDAPI_KEY`, `RAPIDAPI_IDENTITY_KEY` optional, `RAPIDAPI_OWNER_ID`, `RAPIDAPI_GRAPHQL_HOST`); it is off by default and skips with a warning when secrets are missing.

## Listing fields

| Field | Value |
| --- | --- |
| API name | `Crossly` (taken from `info.title`; cannot be changed later) |
| Category | `eCommerce` (the Hub's exact category list is rendered client-side and could not be fetched; if `eCommerce` is not offered pick the closest of Commerce / eCommerce) |
| Short description | `Crosslisting API for resellers: list once, sell on eBay, Poshmark, Mercari, Depop, Etsy and Shopify.` (99 characters; RapidAPI documents no limit, the tile truncates long text) |
| Website | https://crossly.net |
| Terms of use | https://crossly.net/legal/terms |
| Privacy policy | https://crossly.net/legal/privacy |
| Support | support@crossly.net |
| Logo | https://crossly.net/logo.png. RapidAPI: JPEG or PNG, **max 500 x 500 px**. Resize first if the file is larger. |
| Base URL | `https://crossly.net/api` |
| Visibility | Public (after review of the listing by you) |
| Plans | One free **BASIC** plan (see below) |

### Tags / keywords

`crosslisting`, `reselling`, `ecommerce`, `inventory`, `orders`, `ebay`, `poshmark`, `mercari`, `depop`, `etsy`, `shopify`, `marketplace`, `listings`, `webhooks`

(RapidAPI "tags" are admin-defined name/value badges; on the public hub add keywords wherever the UI offers a tag field, and repeat them in the long description.)

## Plans

- **BASIC (free, $0).** The default plan, free to use. RapidAPI's public-hub free-plan caps in its docs: 1,000 requests/hour and 500K/month on the monetization page; the Monetize tab page says one million/month. Treat the lower figure as binding.
- Crossly's own per-token rate limits and scopes still apply behind RapidAPI and return `429`. Do not add paid plans: "You can not collect payments through Rapid for the consumption of a free API", and Crossly bills through Crossly.

## Authentication through RapidAPI

Every call through the Hub runs on the Rapid Runtime proxy, so the consumer always sends **two** things:

1. `X-RapidAPI-Key` (their RapidAPI app key) and `X-RapidAPI-Host` (the host RapidAPI assigns to the listing, `<slug>.p.rapidapi.com`). Required by RapidAPI for usage tracking and rate limiting.
2. `Authorization: Bearer crossly_pat_...`, their **own** Crossly Personal Access Token. Crossly, not RapidAPI, validates it. In Studio the OpenAPI `bearer` scheme appears under Definitions > Security; RapidAPI documents that with the Bearer scheme "the consumer must supply a value for the Authorization header" and the provider verifies it.

The proxy adds `X-RapidAPI-Proxy-Secret`, `X-RapidAPI-User` and `X-RapidAPI-Subscription` to forwarded requests. Crossly authenticates by PAT only and does not need them. No secret header is required for this design.

If the importer drops the bearer scheme, rebuild with `node scripts/build-spec.mjs --auth-header-param`, which adds an explicit `Authorization` header parameter to every operation.

## README tab (Hub Listing > Docs)

```markdown
# Crossly API

Crossly is a crosslisting platform for resellers. Add an item once, list it on eBay, Poshmark, Mercari, Depop, Etsy, Shopify and more, and manage inventory, orders and offers in one place. This API is the seller side of Crossly: everything you can do in the app, from your code.

## What you can do

- **Inventory**: create, read, update and archive items; set stock across many items at once.
- **Listings**: create a listing and crosspost it to your connected marketplaces, edit it everywhere, delist, relist.
- **Orders and sales**: pull orders from every marketplace in one shape, add tracking, message buyers, cancel.
- **Offers**: list buyer offers and accept, decline or counter them.
- **Analytics**: headline KPIs, sales and profit by marketplace, daily time series.
- **Webhooks**: have Crossly push sales, order, listing and offer events to your URL.

## Quickstart

1. **Create a free Crossly account** at https://crossly.net/register and connect a marketplace.
2. **Create a Personal Access Token**: Crossly > Settings > API & developers > Personal Access Tokens. Free accounts can create one. It starts with `crossly_pat_`. Grant only the scopes you need.
3. **Subscribe to the free BASIC plan** on this page.
4. **Pass the token** in the `Authorization` header as `Bearer crossly_pat_...`, next to the RapidAPI headers `X-RapidAPI-Key` and `X-RapidAPI-Host`.
5. **Make your first call**: `GET /v1/me` returns your account and the scopes of your token.

## Authentication

Two headers on every request: your RapidAPI key (`X-RapidAPI-Key`) and your own Crossly token (`Authorization: Bearer crossly_pat_...`). Your Crossly token never goes to RapidAPI's billing, only to Crossly for authorization.

## Limits

Crossly applies its own rate limits per token. A `429` response means slow down.

## Links

- Full API reference (about 3,300 operations; this listing shows the core 58): https://crossly.net/docs
- Quickstart: https://crossly.net/docs/api-quickstart
- Authentication: https://crossly.net/docs/api-authentication
- Webhooks: https://crossly.net/docs/api-webhooks
- Support: support@crossly.net
- Terms: https://crossly.net/legal/terms, Privacy: https://crossly.net/legal/privacy
```

## Tutorials / use cases

1. **Sync stock when an item sells.** Subscribe a webhook (`POST /v1/webhooks`, event `sale.detected`) and have your system call `POST /v1/inventory/bulk-quantity` so every channel shows the right count.
2. **Daily profit digest.** Call `GET /v1/analytics/summary?days=1` and `GET /v1/analytics/by-platform` each morning and post the numbers to Slack or email.
3. **Ship faster.** Poll `GET /v1/orders?status=paid`, buy your label elsewhere, then `POST /v1/orders/{id}/tracking` with carrier and tracking number so the marketplace is notified.

## Code samples

RapidAPI shows its own generated snippets; these use the same header conventions. Replace `crossly.p.rapidapi.com` with the host shown on the listing.

curl

```bash
curl -s "https://crossly.p.rapidapi.com/v1/me" \
  -H "X-RapidAPI-Key: $RAPIDAPI_KEY" \
  -H "X-RapidAPI-Host: crossly.p.rapidapi.com" \
  -H "Authorization: Bearer $CROSSLY_PAT"
```

JavaScript (fetch)

```js
const res = await fetch('https://crossly.p.rapidapi.com/v1/inventory?limit=20', {
  headers: {
    'X-RapidAPI-Key': process.env.RAPIDAPI_KEY,
    'X-RapidAPI-Host': 'crossly.p.rapidapi.com',
    Authorization: `Bearer ${process.env.CROSSLY_PAT}`,
  },
});
console.log(await res.json());
```

Python (requests)

```python
import os, requests

r = requests.get(
    "https://crossly.p.rapidapi.com/v1/orders",
    headers={
        "X-RapidAPI-Key": os.environ["RAPIDAPI_KEY"],
        "X-RapidAPI-Host": "crossly.p.rapidapi.com",
        "Authorization": f"Bearer {os.environ['CROSSLY_PAT']}",
    },
    params={"limit": 20},
)
print(r.json())
```

## Open questions to check in Studio

- Exact Hub category name, and whether `eCommerce` exists.
- The assigned host (`<slug>.p.rapidapi.com`), which replaces `crossly.p.rapidapi.com` in samples.
- That the bearer scheme survives import and that `Authorization` reaches Crossly (test `GET /v1/me` in the playground).
- Whether the importer accepts the curated file's size (433 KB; RapidAPI documents no limit).
