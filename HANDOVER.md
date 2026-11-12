# HANDOVER — @onlyoffice/volto

Volto (Plone 6 React frontend) add-on for ONLYOFFICE Docs. **Requires the backend add-on `onlyoffice.plone`**
(repo `onlyoffice-plone`) on the Plone site: all server logic, settings storage and communication with Docs are there.
Read `onlyoffice-plone/HANDOVER.md` as well. Day-to-day commands: `CLAUDE.md`. Release: `.claude/skills/release/SKILL.md`.

## 1. Integration type

- **Embedded add-on**: npm package `@onlyoffice/volto`, shipped as source (`main: src/index.js`), compiled by the
  host Volto project. Enabled in the project's `volto.config.js` (`addons: ['@onlyoffice/volto']`) and `package.json`.
- Talks to ONLYOFFICE Docs only from the browser: loads `<docUrl>/web-apps/apps/api/documents/api.js?shardkey=<key>`
  and creates `DocsAPI.DocEditor` with the (JWT-signed) config it gets from the backend.
- Backend calls (`plone.restapi` services from `onlyoffice.plone/restapi`):

  | Request | Used by |
  |---|---|
  | `GET @onlyoffice-volto-get-config/<path>-onlyoffice-<mode>` | editor page |
  | `GET @onlyoffice-volto-get-permissions/<path>` | "Open" menu (which modes to show) |
  | `POST @onlyoffice-volto-create-file` `{documentType, folderUID}` | "Create" menu |
  | `POST @onlyoffice-volto-convert-file` `{path, targetType}` | "Convert" modal |
  | `GET @registry?q=onlyoffice.plone`, `POST @onlyoffice-volto-settings-save` | control panel |

- Versions: no Volto version is declared. The peer dependency React 18.2.0 and `@plone/scripts` 3.x match Volto 18,
  and `tsconfig.json` assumes the cookieplone monorepo layout (`../../core/packages/volto`).
  Needs `onlyoffice.plone` **4.1.0+** (form filling, permissions endpoint and shardkey in the REST API were added for this add-on).
  ONLYOFFICE Docs: **8.1+** in practice (PDF document type and `shardkey`); the editor page only rejects Docs ≤ 6.0.
- Repositories: work and PRs on `git.onlyoffice.com/ONLYOFFICE/onlyoffice-volto` (`origin`);
  `github.com/ONLYOFFICE/onlyoffice-volto` is the public mirror where GitHub Actions run.

## 2. Main features

- **Open in ONLYOFFICE** toolbar button on a file page → menu with View / Edit / Review / Fill, depending on the
  user's permissions → editor page `…/onlyoffice-<mode>`.
- **Create with ONLYOFFICE** toolbar button on `…/contents` → Document / Spreadsheet / Presentation / PDF form →
  the file is created from a localized template and opened in the editor.
- **Convert with ONLYOFFICE** toolbar button on a file page → choose a target format → the converted file downloads.
- **ONLYOFFICE Configuration** control panel (Site Setup → Add-on Configuration): Docs URL, secret, internal URLs,
  30-day demo server. Saving runs the backend validation against Docs.
- Demo server warning (toast) in the editor.
- Translations: de, en, es, fr, it, ja, nl, pt, pt_BR, ru, zh_CN.

Available in the Classic UI (`onlyoffice.plone`) but **not in Volto**: Save copy as from the editor, insert image /
compare file / mail merge from Plone, "Conversion in ONLYOFFICE" (convert to OOXML and save next to the source),
browser-side check that Docs is reachable when saving settings.

## 3. Build

- No build of its own. For development use a cookieplone project (README → "Generating a new add-on"):
  `uvx cookieplone` → Frontend Add-on, replace the generated add-on in `packages/` with this repo, `make install && make start`.
  The backend of that project needs `onlyoffice.plone` installed and activated.
- Plain local stand without cookieplone: the backend + Docs from `onlyoffice-plone/HANDOVER.md` → "Local stand"
  (use `TYPE=volto`) and a Volto project pointing at it (`RAZZLE_INTERNAL_API_PATH=http://<backend>:8080/Plone`).
  The add-on settings must use addresses the **browser** can reach for Docs.
- Toolchain: CI uses pnpm 9 with Node 22 (licenses) and Node 24 (release). `pnpm-lock.yaml` is committed; CI installs with `--frozen-lockfile`.
- Dev tooling only in `devDependencies` (eslint 8, prettier 3.1, husky 9, commitlint 19). `@plone/scripts` provides `i18n`.
- No private dependencies.
- The format table `src/helpers/onlyoffice-docs-formats.json` is a **manual copy** of `ONLYOFFICE/document-formats`
  and already differs from the version in the backend submodule (e.g. `md`, review actions). Update it from the same
  `document-formats` revision the backend uses.

## 4. Publishing

| Channel | How |
|---|---|
| npm `@onlyoffice/volto` (1.0.0, 2026-05-12) | automatic, `release.yml`: `pnpm publish --provenance` with npm trusted publishing (OIDC, no token) |
| GitHub Releases | automatic, `release.yml` |
| Help Center (helpcenter.onlyoffice.com/integration/volto.aspx), release blog posts / forum | outside this repo; done for 1.0.0 |
| `collective/awesome-volto` (linked from plone.org → Add-ons) | not listed |

Flow: `develop` → PR `Release/x.y.z` into `master` → `create-tag.yml` tags `v<first version in CHANGELOG.md>` →
`release.yml` publishes to npm and creates the GitHub Release. Details: `.claude/skills/release/SKILL.md`.

**Open question (to settle with the team lead):** who merges releases, whether QA tests before a release,
and who updates the Help Center / blog for a new version.

## 5. Implicit knowledge

- **Toolbar menu trick.** Volto can show custom menus (`additionalToolbarComponents`) only from the bottom part of the
  toolbar; a dropdown in the top part could not be added the normal way. So `ToolbarOpen` / `ToolbarCreate` plug an
  empty component into `main.toolbar.bottom` only to capture the toolbar's `onClickHandler`, then call it from a button
  in `main.toolbar.top`. Depends on Volto `Toolbar` internals — check it after every Volto upgrade.
- **Mode in the path.** `OnlyofficeEditor` turns `/a/file.docx/onlyoffice-edit` into `/a/file.docx-onlyoffice-edit` for
  the config request; the backend (`onlyoffice.plone/restapi/get.py:Config`) strips the suffix. Change both together.
- **Buttons are matched by URL.** `appExtras` routes are built from the format table (`*(docx|xlsx|…)`), so the Open and
  Convert buttons appear only when the object id ends with a known extension.
- `applyConfig` **overwrites project-wide settings**: `config.settings.supportedLanguages` (fixed list) and
  `isMultilingual = false`. This affects the whole host site, not only the add-on.
- Most reducers keep their payload in a field called `nutsnames` (the permissions reducer uses `permissions`).
  Components read that name; rename everywhere at once or not at all.
- The settings page always sends `docUrlPublicValidation: true`; the backend's "Docs reachable from the browser" check is bypassed.
- The demo-server state, JWT and all Docs calls are handled by the backend; the frontend never sees the secret except
  on the settings page (read from `@registry`).

## 6. Known issues and tech debt

- Format table copy is out of sync with the backend (section 3).
- `helpers/file.js:getDefaultExtByType('form')` returns `docxf`; the backend creates `pdf` (helper not used for creation).
- `ToolbarConvert.jsx` uses `class=` instead of `className` (React warning).
- Settings form: `docInnerUrl` and `ploneUrl` are marked required although optional; `docInnerUrl` is not disabled in demo mode.
- Editor error messages ("DocumentServer not accessible", version errors) are hard-coded English.
- Editor version check still allows Docs 6.1+ (see section 1).
- `applyConfig` overrides languages globally (section 5).
- `.project.eslintrc.js` expects a `./project` folder that is not part of the cookieplone layout.
- Component tests are missing; only pure modules are covered (`src/smoke.test.js`).
- Branches: only `master` and `develop` on the remote.

## 7. Plans and commitments

None at the time of handover.

## Tests

| What | How |
|---|---|
| `src/smoke.test.js` — 20 tests: format table → button routes and convert targets, Create menu names, every REST request sent to the backend (contract with `onlyoffice.plone`), all reducers | `bash scripts/test-standalone.sh` |
| Backend side of the same endpoints, incl. an end-to-end run against Docs | `onlyoffice-plone`: `tests/test_smoke.py`, `tests/stand_smoke.py` |

### Manual checklist (UI is not automated)

On a Volto site with `onlyoffice.plone` installed, as a Manager and as users with Editor / Reviewer / Reader roles:

1. Site Setup → ONLYOFFICE Configuration: wrong Docs URL / wrong secret → error toast; correct → "Settings successfully saved".
   Demo checkbox disables the URL and secret fields and saves.
2. Contents → "Create with ONLYOFFICE" → each of the 4 types → file created and the editor opens.
3. File page → "Open in ONLYOFFICE": Manager sees View/Edit (+Fill for PDF), Reader sees View only, Reviewer sees Review.
4. Edit a DOCX, close, wait ~10 s → reopen: changes saved. Co-editing from two browsers works.
5. Review mode forces track changes; Fill mode on a PDF form saves filled values.
6. "Convert with ONLYOFFICE" → choose PDF → file downloads; a broken conversion shows the error in the modal.
7. Back button in the editor returns to the file page.
8. Demo mode → editor shows the demo warning toast.
9. Switch the site language (e.g. ru, de) → add-on strings translated.
10. After a Volto upgrade: toolbar buttons still open their menus (section 5).
