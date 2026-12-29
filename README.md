<p align="center">
  <a href="https://crossly.net"><img src="https://crossly.net/logo.png" alt="Crossly" height="64"></a>
</p>
<h1 align="center">Crossly on RapidAPI</h1>
<p align="center">Curated OpenAPI spec, listing content and sync tooling for the Crossly API on the RapidAPI Hub.</p>
<p align="center">
  <a href="https://crossly.net"><img src="https://raw.githubusercontent.com/crossly-dev/.github/main/badges/official-integration.svg" alt="Official Crossly integration" height="28"></a><br>
  <a href="https://github.com/crossly-dev/crossly-rapidapi/actions/workflows/ci.yml"><img src="https://github.com/crossly-dev/crossly-rapidapi/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/crossly-dev/crossly-rapidapi/blob/main/LICENSE"><img src="https://img.shields.io/github/license/crossly-dev/crossly-rapidapi" alt="License"></a>
</p>
<p align="center">
  <a href="https://crossly.net/docs">Docs</a> ·
  <a href="https://crossly.net/docs/api-quickstart">Quickstart</a> ·
  <a href="https://crossly.net/register">Free account</a> ·
  <a href="https://github.com/crossly-dev">All Crossly repos</a>
</p>

## What this is

[Crossly](https://crossly.net) is a crosslisting platform for resellers: add an item once, list it on eBay, Poshmark, Mercari, Depop, Etsy, Shopify and more, with inventory, orders and offers in one place. The full seller OpenAPI spec has about 3,300 operations and 15 MB, far too big for a marketplace listing. This repo builds a **58-operation core slice** (`openapi/crossly-rapidapi.json`, 433 KB) and holds everything for the RapidAPI Hub listing.

| Tag | Operations |
| --- | --- |
| Account | 2 |
| Inventory | 11 |
| Listings | 13 |
| Orders | 9 |
| Sales | 1 |
| Offers | 5 |
| Analytics | 5 |
| Webhooks | 8 |
| Platforms | 4 |

## Using the API through RapidAPI

1. Create a free Crossly account, then a Personal Access Token (Crossly > Settings > API & developers > Personal Access Tokens).
2. Subscribe to the free plan on the Hub listing.
3. Send `X-RapidAPI-Key`, `X-RapidAPI-Host` and `Authorization: Bearer crossly_pat_...` on every call.

Direct access without RapidAPI works the same way against `https://crossly.net/api` with only the bearer token.

## Repo layout

| Path | Purpose |
| --- | --- |
| `openapi/crossly-rapidapi.json` | Generated curated spec (commit it; do not hand-edit) |
| `scripts/allowlist.json` | The operations included, grouped by tag |
| `scripts/summaries.json` | Short endpoint names shown in the Hub |
| `scripts/build-spec.mjs` | Downloads the live spec and builds the curated one (zero dependencies, deterministic) |
| `scripts/validate.mjs` | Structural checks |
| `LISTING.md` | Exact Hub listing content and the publish steps |
| `.github/workflows/` | `ci`, `refresh-spec` (daily), `publish` |

```bash
node scripts/build-spec.mjs     # downloads https://crossly.net/openapi/seller.json
node scripts/validate.mjs
```

Add an operation by listing `"METHOD /path"` in `scripts/allowlist.json` (and a name in `summaries.json`). The build prints any allow-list entry missing upstream and exits non-zero.

## Publishing

RapidAPI's Platform API is documented as Enterprise Hub only, so on the public hub the spec is imported by hand in Studio (Hub Listing > Definitions > CI/CD > Import OpenAPI). See [LISTING.md](LISTING.md) for the steps and `publish.yml` for the optional automation.

MIT licensed. Crossly API terms: <https://crossly.net/legal/terms>.
