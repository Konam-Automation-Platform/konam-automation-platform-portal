# Konam Automation Platform Portal

**Build. Automate. Innovate.**

Official public portal and developer hub for Konam Automation Platform, one structure under the wider Konam organisation.

## Status

Phase 1 (public foundation) is in progress. This repository currently contains the registry, schemas, public-only repository discovery, validation and CI. The website is not built yet.

## How the registry works

- `registry/` holds version-controlled, curated metadata (JSON, validated with JSON Schema).
- `scripts/discover.mjs` reads public repositories from the `Konam-Automation-Platform` organisation and writes `data/repositories.json`.
- A repository is published only if it is public on GitHub **and** has an explicit `approved` entry in `registry/policies/repository-approvals.json`, keyed by GitHub's permanent repository ID.
- Lifecycle, visibility and publication approval are separate concepts and are never inferred from each other.
- If discovery fails, the last successful `data/repositories.json` is kept unchanged.

## Commands

```
npm install
npm run validate
npm test
GITHUB_TOKEN=... npm run discover
```

## Privacy

Private repositories are never listed, named or referenced here. Only fields on the public allow-list in `lib/filter.mjs` are written to generated files.

## Governance

- [Project Governance](docs/governance/PROJECT_GOVERNANCE.md)
- [Inherited KONAM and KAP Policies](docs/governance/INHERITED_POLICIES.md)
