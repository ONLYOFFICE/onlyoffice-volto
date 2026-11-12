# @onlyoffice/volto

Volto add-on (frontend) for ONLYOFFICE Docs. All server logic lives in the backend add-on `onlyoffice.plone`
(repo `onlyoffice-plone`), which must be installed on the Plone site. Background and gotchas: `HANDOVER.md`.
Release procedure: `.claude/skills/release/SKILL.md`.

## Commands

```bash
pnpm install          # dev tooling only (eslint, prettier, husky, commitlint)
pnpm lint             # eslint --max-warnings=0
pnpm prettier         # format check; pnpm prettier:fix to fix
pnpm i18n             # extract messages to locales/ — only works inside a Volto project
```

The add-on has no build of its own; it is compiled by the Volto project that includes it
(cookieplone project: see `README.md`, `make install && make start`).

Tests (`src/**/*.test.js`, jest) without a Volto project — installs jest into a temp dir:

```bash
bash scripts/test-standalone.sh
```

Only pure modules can be tested this way (helpers, actions, reducers); components need Volto's jest setup.
The backend side of the same REST contract is tested in `onlyoffice-plone` (`tests/test_smoke.py`, `tests/stand_smoke.py`).

## Layout

- `src/index.js` — `applyConfig`: routes, toolbar buttons (`appExtras`), toolbar menus, control panel, reducers
- `src/components/Views/OnlyofficeEditor.jsx` — editor page, loads Docs `api.js`, config from the backend
- `src/components/Views/OnlyofficeConfiguration.jsx` — settings page
- `src/components/Toolbar*.jsx` — Open / Create / Convert buttons and their menus
- `src/actions`, `src/reducers`, `src/constants/ActionTypes.js` — Redux, one pair per backend endpoint
- `src/helpers/onlyoffice-docs-formats.json` — copy of the format table from `ONLYOFFICE/document-formats`
- `locales/` — `volto.po` per language

## Conventions

- Commits: Conventional Commits, enforced by commitlint (husky `commit-msg`); `pre-commit` runs `pnpm lint && pnpm prettier`.
- Branches: `develop` → PR `Release/x.y.z` → `master`.
- Version: `package.json` + first entry of `CHANGELOG.md` (CI tags from CHANGELOG). Keep them equal.
- License header (`Copyright (c) Ascensio System SIA <year>`) on every source file.
- UI strings via `defineMessages` + `pnpm i18n`; ids prefixed `onlyoffice_`.

## Do not

- Do not change the backend REST paths or the `-onlyoffice-<mode>` suffix trick in `OnlyofficeEditor.jsx`
  without the matching change in `onlyoffice-plone/src/onlyoffice/plone/restapi/`.
- Do not remove the empty `Plug` into `main.toolbar.bottom` in `ToolbarOpen`/`ToolbarCreate` — it is how the
  top-toolbar buttons get Volto's menu `onClickHandler` (see HANDOVER, section 5).
- Do not rename `nutsnames` in only some reducers/components — it is the data field of most reducers.
- Never commit secrets. npm publishing uses trusted publishing (OIDC), no token in the repo.
