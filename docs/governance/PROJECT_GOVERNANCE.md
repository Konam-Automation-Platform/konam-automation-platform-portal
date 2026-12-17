# Konam Automation Platform Portal — Project Governance

**Document ID:** KONAM-AUTOMATION-PLATFORM-PORTAL-GOV-001  
**Version:** 1.0  
**Status:** Proposed for project adoption  
**Parent structure:** Konam Automation Platform  
**Repository:** https://github.com/Konam-Automation-Platform/konam-automation-platform-portal  
**Project status:** Phase 1 public foundation; registry, schemas, public-only repository discovery and CI exist; website not yet built.  
**Approval:** Pending confirmation by the appropriate authority.

## 1. Purpose and scope

Public portal and developer hub for Konam Automation Platform.

Public repository registry, schema validation, discovery and future portal presentation. Only explicitly approved public repository metadata may be published.

## 2. Inherited governance

See [INHERITED_POLICIES.md](INHERITED_POLICIES.md) for the authoritative KONAM and KAP policy references. This document implements those requirements locally; it does not replace or override them.

## 3. Accountability and decision rights

- Project owner and named accountable roles: **Not assigned**.
- Product direction and material scope decisions: reserved to the formally authorized project owner.
- Security, privacy, legal, financial and external commitments: escalate to the relevant authorized KAP authority.
- Repository write access or technical capability does not establish approval authority.

## 4. Agent and automation permissions

**Standing project permission level: Not yet assigned.** The `BRANCH_AND_PR` level approved for KonamCAD is project-specific and is not automatically extended to this repository.

For this governance rollout, changes are proposed through a topic branch and pull request only. Until the project authority records a permission boundary, agents may inspect and analyze project materials and prepare proposals when explicitly tasked. Implementation, repository writes, merge, deployment, migrations, spending or other consequential actions require separately confirmed task-specific authorization.

As an interim safeguard, no agent may merge a pull request without separate explicit owner approval for that specific PR. No agent may publish releases, deploy production, perform destructive changes, apply hosted migrations, spend money, enter contracts, change legal/licensing positions or materially expand scope without the applicable explicit approval.

## 5. Repository and change management

- Use focused, reviewable changes linked to a project objective or issue.
- Use topic branches and pull requests for substantive changes.
- Add or update tests for behavior changes; do not weaken tests to obtain passing results.
- Record checks as passed, failed, skipped or unavailable; do not claim unrun checks.
- Preserve source provenance, upstream licences and notices.
- CI success does not itself authorize merge or release.

## 6. Security, privacy and data

Public repository metadata and curated approval records. Never publish private repository names, descriptions, URLs, internal governance content, credentials or other non-public metadata.

**Project-specific controls:** Keep publication approval separate from repository visibility and lifecycle. Publish only public repositories with explicit approval keyed by permanent GitHub repository ID. If discovery fails, preserve last known-good output. Validate generated data against schemas; review allow-list changes; never infer publication permission from public visibility alone.

Additionally, document data flows, access controls, retention/deletion and recovery before introducing new data categories or processors. Keep credentials and private data out of commits, prompts and logs. Treat user submissions and external content as untrusted.

## 7. Dependencies and integrations

Depends on GitHub public repository discovery, curated registry policy, JSON schemas and CI validation. Remain independent of private KAP control-plane services.

Changes to a dependency, public API, authentication boundary, data schema or external integration require compatibility, security and failure-mode assessment. Do not treat planned components as operational until implementation and verification are evidenced.

## 8. Quality and operations

Define acceptance criteria and proportionate testing. Distinguish local tests from hosted/production verification. Identify monitoring, support, backup and recovery requirements before production use. Production releases, hosted migrations, destructive operations and material service interruptions require explicit approval.

## 9. Financial, legal and third-party commitments

No budget, spending threshold or signatory authority is established here. Paid services, purchases, contracts, legal commitments and material third-party data sharing require explicit approval by the authorized role. If authority is not recorded, do not make the commitment.

## 10. Risks, exceptions and escalation

Record material risks, mitigations, owners and review dates. Escalate policy conflicts, uncertain authority, security/privacy exposure, legal/licensing uncertainty, unexpected agent behavior, unverified production changes and material dependency failures.

Exceptions must identify the requirement, rationale, scope, duration, risk treatment, compensating controls, authorized approver and expiry/review date. Project-level exceptions cannot waive law or higher-level requirements.

## 11. Review and approval

Review when parent policies, scope, data, dependencies, architecture, agent permissions or operational risk materially change. Named reviewer and periodic cadence remain to be assigned.

This document is proposed and is not self-approving. It becomes effective only when the person/body with delegated authority approves it and the decision is recorded. A commit, PR, agent action or CI result is not approval.

| Version | Date | Change | Status |
|---|---|---|---|
| 1.0 | 17 December 2026 | Initial project governance baseline | Proposed |
