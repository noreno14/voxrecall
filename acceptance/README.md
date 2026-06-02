# Acceptance tests

These verify **behavior and deliverables**, not internal functions. Three layers:

| Layer | File(s) | Runs on | Verifies |
|---|---|---|---|
| Data contract | `contract/cards_contract.mjs` | Node (CI) | The shipped `cards.json` is clean, complete, study-ordered |
| Feature specs | `features/*.feature` | Human + agent (Gherkin) | What each capability must do |
| E2E flows | `maestro/*.yaml` | Real iPhone 14/15 | The app actually does it |

## Run

```bash
# 1. Data contract gate (fast, run in CI on every change to data/)
node acceptance/contract/cards_contract.mjs ./data/cards.json

# 2. Mobile E2E (requires Maestro + a connected device/simulator with a dev build installed)
#    Install Maestro: https://maestro.mobile.dev  (curl -fsSL https://get.maestro.mobile.dev | bash)
maestro test acceptance/maestro/01_smoke_swipe.yaml
maestro test acceptance/maestro/02_voice_to_grade.yaml
maestro test acceptance/maestro/03_self_grade_fallback.yaml
maestro test acceptance/maestro/04_pathway_and_export.yaml
```

## Definition of Done
The MVP is done when **all four Maestro flows pass on a real iPhone 14 or 15** and the
**data contract gate passes**. The `.feature` files are the human-readable source of truth;
the Maestro flows are their executable form. They assert on the `testID` registry in
`../HANDOFF.md` — keep those IDs stable.

> Maestro can't speak, so `02_voice_to_grade` drives the grader through the editable-transcript
> field (the same UI a learner uses to fix a misheard term) with a known reference answer. The
> on-device model still runs for real on the device.
