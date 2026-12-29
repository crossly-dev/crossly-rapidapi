# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Curated 58-operation OpenAPI 3.0 spec of the Crossly seller API (`openapi/crossly-rapidapi.json`), built from the live spec by `scripts/build-spec.mjs` using an explicit allow-list.
- `scripts/validate.mjs` structural checks; CI with Redocly lint; daily `refresh-spec`; manual-first `publish` workflow.
- `LISTING.md`: ready-to-paste RapidAPI Hub listing content, plans, code samples and the manual publish steps.
