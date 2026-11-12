---
name: release
description: Release a new version of @onlyoffice/volto - bump the version, prepare the release PR, and follow the automated tag, npm and GitHub Release pipeline plus the manual steps around it. Use when asked to release, publish, cut a version or ship the Volto add-on.
---

# Release @onlyoffice/volto

Publishing is automated by GitHub Actions on the public GitHub mirror. The repo you work in is
`origin` = `git.onlyoffice.com/ONLYOFFICE/onlyoffice-volto`. Never push, open PRs, or merge without explicit
confirmation from the user. Never put npm tokens or other secrets in files or commands.

## 0. Decide the version and the backend dependency

- Read `CHANGELOG.md` and `git log master..develop`. Semver: feature → minor, fixes → patch, breaking (new minimum backend/Volto) → major.
- If the release needs new backend endpoints or behavior, `onlyoffice.plone` must be released **first**
  (its repo has the same `release` skill). Note the minimum backend version in `CHANGELOG.md` and `README.md`.
- Ask the user to confirm the version number.

## 1. Prepare `develop`

```bash
git checkout develop && git pull && pnpm install --frozen-lockfile
```

1. Sync the format table if the backend updated `document-formats`: copy `onlyoffice-docs-formats.json` from the
   `document-formats` revision used by the backend submodule into `src/helpers/onlyoffice-docs-formats.json`.
2. Update translations when UI strings changed: run `pnpm i18n` inside a Volto project, commit `locales/`.
3. Bump the version in **both** places (must match):
   - `package.json` → `"version": "X.Y.Z"`
   - `CHANGELOG.md` → new top section. CI takes the **first** `X.Y.Z` in this file as the tag and the release notes:
     ```
     ## X.Y.Z
     ## Added
     - ...
     ```
4. Year in license headers: when the year changed, update `Copyright (c) Ascensio System SIA <year>` everywhere.
5. Commit with a Conventional Commit message (commitlint blocks others), e.g. `chore: X.Y.Z`.

## 2. Check

```bash
pnpm lint && pnpm prettier
bash scripts/test-standalone.sh
npm pack --dry-run      # must list src/, locales/, package.json; must NOT list CLAUDE.md, HANDOVER.md, .claude, scripts, *.test.js
```

Then in a cookieplone project with the new code, a backend with the matching `onlyoffice.plone` and the target Docs
version: go through the manual checklist in `HANDOVER.md` → Tests. Also run `stand_smoke.py` from `onlyoffice-plone`
against that backend.

## 3. Release PR (with user confirmation)

1. Push `develop` (after the user confirms).
2. Open a PR `Release/X.Y.Z` from `develop` into `master` on git.onlyoffice.com. If `master` has commits that are not in
   `develop`, merge `master` into `develop` first.
3. After the merge into `master`, merge `master` back into `develop`.

## 4. Automated part (GitHub mirror)

After `master` reaches GitHub:
1. `create-tag.yml` creates tag `vX.Y.Z` (skipped when only `.github/**`, `AUTHORS.md`, `LICENSE`, `README.md` changed).
2. `release.yml` on the tag: `pnpm install --frozen-lockfile` → `pnpm publish --provenance --access public`
   (npm trusted publishing / OIDC) → GitHub Release with the CHANGELOG section. It can also be started manually
   (`workflow_dispatch`).

Verify:
- the workflow runs on GitHub Actions are green;
- `npm view @onlyoffice/volto version` prints `X.Y.Z` and the npm page shows the provenance badge;
- a fresh cookieplone project with `"@onlyoffice/volto": "X.Y.Z"` installs and starts.

Typical failures:
- `pnpm install --frozen-lockfile` fails → `pnpm-lock.yaml` not updated after a `package.json` change; run `pnpm install` and commit the lock file;
- npm rejects the publish because the version exists → bump the patch version, npm versions cannot be reused;
- OIDC/provenance error → trusted publisher settings on npmjs.com no longer match the repo/workflow (workflow renamed, repo moved);
- tag already exists → version in `CHANGELOG.md` not bumped.

## 5. Manual steps after the release

Outside the repo; who does them is still to be settled with the team lead (`HANDOVER.md` → Publishing):
- Help Center article (helpcenter.onlyoffice.com/integration/volto.aspx) — versions, new features;
- release blog post / forum announcement;
- optionally propose the add-on to `collective/awesome-volto` (not listed yet).
