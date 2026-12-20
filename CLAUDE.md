# Fjord handoff

Start with [the remaining roadmap](ROADMAP.md), [nine-reference checklist](INTEGRATION-PLAN.md) and [release checks](RELEASE.md). The last verified release at handoff is [v2.5.1](https://github.com/CaskStack/fjord/tree/v2.5.1), commit `6903e2a`. The next planned milestone is **2.6, effects and complete templates**. The 2.5.2 maintenance branch starts from main at `eadc9a0`.

## First session

1. Check `git status -sb`, `git log -5 --oneline` and `git diff --stat v2.5.1...HEAD`. Preserve local edits. If the base has advanced, review the intervening changes. Start a feature branch from the handoff branch or from main once these docs are merged.
2. Use Node 24, npm and Python 3. Run `npm ci`, `npm test` and `node scripts/distribute.mjs`. Serve the repository root with `python3 -m http.server 4173 --bind 127.0.0.1`. Open `/dist/index.html#assistant` and replay the baseline in [the roadmap](ROADMAP.md#protect-the-shipped-workflow). Stop that server before launching Playwright, which owns port 4173.
3. Start with the reference review and measurements in the roadmap. For the first implementation, wire one existing shader into a working Studio report preview, then expand the controls and presets. Keep each change independently reviewable.
4. Update the integration plan with exact source paths, a runnable workflow and evidence. Keep incomplete checks open. A gallery tile or isolated component alone does not complete a Studio feature.

## Preserve these decisions

- Use original Fjord code and assets. Record what each reference contributes before adapting it.
- Keep the glass bars translucent with a narrow rim. Preserve exact values, smooth bounded curves and readable fallback states. Avoid diagonal metallic stripes.
- Keep simulated assistant behavior clearly labeled. The host owns authorization, effects and undo. Never put provider secrets in browser code.
- Keep offline builds usable. Change generator inputs, then regenerate. Keep public API compatibility, existing saved layouts and all ten package versions aligned.
- Separate implementation from release. Follow the current user's scope for publishing, merging, tagging or deploying. A push to main can deploy immediately through Workers Builds.

## Return for review

Include the base and head SHAs, changed paths, Studio URLs and reproduction steps, before/after results, test counts with run links for that SHA, untested cases, budget deltas and rollback instructions. Use the [Monday review](ROADMAP.md#monday-review) before recommending a merge.
