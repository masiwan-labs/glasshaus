# Contributing to Glasshaus

Thanks for helping! Bugs, ideas, translations and new cards are all welcome.
What runs on its own (checks, releases, scheduled tasks): [docs/AUTOMATION.md](docs/AUTOMATION.md).

## The flow

| Step | Who | What |
|---|---|---|
| 1. Change | contributor | a branch from `main`, the sources, `npm test` |
| 2. Propose | contributor | a pull request to `main`, with a [well-formed title](#the-pull-request-title) |
| 3. Check | automatic | title, build and tests, real Home Assistant, Cloudflare preview |
| 4. Review | maintainer | looks at the preview and the before/after, then *Squash and merge* |
| 5. Prepare the version | automatic | "release x.y.z" PR: number, CHANGELOG, ✅ / ❌ comment |
| 6. Publish | maintainer | merges the release PR: tag, GitHub release and attached files |

Nobody pushes straight to `main`.

## Getting started

You need [Node.js](https://nodejs.org) 22.18 or later (it runs the TypeScript scripts directly) and Git.

```bash
git clone https://github.com/masiwan-labs/glasshaus.git
cd glasshaus
npm install
npx playwright install chromium   # browser for the tests
git switch -c feat/my-change      # or fix/…, docs/…
```

`npm run build` builds everything; then open `demo/index.html` in a browser. `npm run site` also builds the website in `_site/`.

## Where to change things

| To change… | Edit |
|---|---|
| a card | `src/cards/<card>/`: its code (`.ts`), its info (`info.ts`), its tests (`test.ts`) |
| its description, example, screenshot, place in the configurator | `src/cards/<card>/info.ts` |
| its options | its visual editor (`static get editor`): their documentation is generated from it |
| a details panel | `src/details/popup.ts` (the window, its sliders), `weather.ts`, `devices.ts`, `media.ts`, `daily.ts`, `readings.ts` and `vacuum.ts` beside it (what each kind of device shows), `parts.ts` (the pieces they share: curve, ribbon of the day, capsule to choose, buttons) |
| shared styles, animations | `src/core/styles.ts` |
| the glass menu of a choice in the Glasshaus panel | `src/core/choice.ts` |
| the shared visual editor | `src/core/editor.ts` (layouts offered as thumbnails: `presets` of a card's editor, drawings in `src/core/thumbs.ts`) |
| the card texts in French, German, Spanish | `src/core/i18n-fr.ts`, `i18n-de.ts`, `i18n-es.ts` |
| the Glasshaus panel (sidebar) and its settings | `src/panel/panel.ts`, `src/core/settings.ts` |
| the restyle of Home Assistant's own interface (sidebar, header, dialogs…) | `src/shell/shell.ts` (loaded on every page by `custom_components/glasshaus/shell.py`) |
| the live pill at the top of the dashboards | `src/shell/pill.ts` (how it looks), `src/core/ongoing.ts` (what it shows) |
| the voice command (the microphone and the bar that opens) | `src/shell/voice.ts` (how it looks), `src/core/assist.ts` (the microphone and Assist), `src/core/undo.ts` (what changed, and undoing it) |
| the wall tablet mode | `src/shell/tablet.ts` |
| the automatic dashboard | `src/strategy/automatic.ts` (its pages), `src/strategy/strategy.ts` (its options) |
| how the dashboards sort the cards by theme and share them out in columns; *Rearrange* | `src/cards/setup/arrange.ts`, `src/cards/setup/rearrange.ts` |
| what each card becomes, in *Convert a dashboard* | `src/cards/setup/standard.ts` (Home Assistant's own cards), `mushroom.ts` (Mushroom's) and `convert.ts` (the pages) in the same folder; their situations are tested in `scripts/test-convert.ts` |
| how a device's name is shortened on the page of its room, and which icon a lamp takes from its name | `src/core/device-names.ts` (tested in `scripts/test-names.ts`) |
| the drawings of the Graph card | `src/cards/graph/graph.ts` (how they look), `src/cards/graph/curve.ts` (the readings and the curve, tested in `scripts/test-graph.ts`) |
| how appliances are found and followed | `src/core/appliances.ts`; the "Notify me when it's done" reminders: `custom_components/glasshaus/reminders.py` |
| which thermostats the Home heating card shows, and what comfort, eco and away mean for each | `src/core/heating.ts` |
| what the Air quality card advises, and from which values | `src/core/air.ts` (its situations are tested in `scripts/test-air.ts`) |
| the rules of the summary of the day, under the greeting | `src/core/summary.ts` (tested in `scripts/test-summary.ts`, one made-up house for each rule); the forecast, calendars and to-do lists it reads: `src/cards/header/facts.ts` |
| who says what when the Alerts card, the live pill and the summary could say the same thing | `src/core/alerts.ts` ("One thing is said in one place") and `beside()` in `src/core/summary.ts`; the roles, for users: *Who says what* in `docs/INSTALLATION.md` |
| which batteries, silent devices and devices without a room the check-up and the Alerts card tell | `src/core/checkup.ts` (tested in `scripts/test-checkup.ts`); the *Check-up* tab: `src/panel/checkup.ts` |
| which actions ask a question first, and the question itself | `src/core/confirm.ts` (tested in `scripts/test-confirm.ts`), `src/details/confirm.ts` |
| how a robot vacuum's battery, map, progress and wear are found | `src/core/vacuum.ts` |
| what a TV plays, when another of its players knows the title | `src/core/media.ts`; the names of its apps: `src/core/media-apps.ts` |
| the Home Assistant integration (installs the cards and the themes, Repairs messages) | `custom_components/glasshaus/` (Python; its texts in `strings.json` and `translations/`) |
| the info texts in French (README, website) | `scripts/lib/docs-fr.ts` |
| the glass notifications | `src/shell/toasts.ts` (how they look, what is notified), `custom_components/glasshaus/notifications.py` (the `glasshaus.notify` action) |
| the alerts sent to phones | `custom_components/glasshaus/phone.py` (who receives what, and when), `house.py` and `machines.py` (the rules, the same as the pages': `scripts/test-phone.ts` compares them; its French sentences are those of `src/core/i18n-fr.ts`) |
| theme colours | `scripts/build-themes.ts` |
| the "My home" example dashboard, also the demo's | `dashboard/home.ts` (its home page), `dashboard/rooms.ts` (the others), `dashboard/parts.ts` (what they share); `dashboard/dashboard.ts` is the same house with the old Layout card, for the wizard demo |
| what a drawn room shows | `src/cards/room-scene/devices.ts` (which device becomes which object, tested in `scripts/test-room-scene.ts`), `rooms.ts` (the rooms), `draw.ts` (the pieces they share) |
| the demo's made-up data | `demo/demo.js`, or the `demo` field of an info file (`?test`: the busier house of the tests and images) |
| the website | `site/` in English, `site/fr/` in French (`card.html`: template of the card pages) |

**Built files are never committed** (`dist/`, themes, YAML dashboard, one-file demo, card pages):
git ignores them, and they are built locally, in CI, at release time and by Cloudflare. So pull requests never get in each other's way.

## Adding a card

```bash
npm run new-card                     # asks a few questions
npm run new-card -- people --name "People" --description "Who is home" --domain person
```

It creates `src/cards/people/` with a card that already works (`people.ts`, visual editor included), its info (`info.ts`)
and its tests (`test.ts`). No shared file changes: every folder in `src/cards/` is found at build time
and gets its place in "Add card", its page and thumbnail on the website, the configurator,
and its spot in the README gallery (added after the merge by the *README images* workflow).

Then:

1. draw the card (places marked "TODO");
2. fill in its info (description, example, screenshot, `order`) and its test cases;
3. add the French version of its texts (`npm test` lists the missing ones);
4. if useful, add it to `dashboard/home.ts` or `dashboard/rooms.ts`.

| Option | Effect |
|---|---|
| `--trial` | shows what would be done, without writing anything |
| `--no-build` | doesn't rebuild after creating |
| `--remove people` | deletes the card's folder |

A card can span several `.ts` files in its folder (see `src/cards/setup/`): all of them, except `info.ts` and `test.ts`, end up in `glasshaus.js`.

A test case (entities from `demo/demo.js` and from the `demo` field of the info file):

```ts
export default [
  { name: 'at home', config: { entity: 'person.alex' }, contains: ['Alex'] },
  { name: 'no entity', config: {}, error: 'entity' },   // configuration rejected
];
```

`draws` and `hides` check what is drawn, with CSS selectors (`draws: ['.gone']`: the icon struck through of a device that no longer answers).

## Writing a card

TypeScript + [Lit](https://lit.dev), extending `GlassBase` (`src/core/base.ts`). esbuild bundles everything into `glasshaus.js` (Lit included); `tsc` checks the types.

- `template()` returns `` html`…` ``: text coming from Home Assistant is escaped automatically.
- `css()`: the card's own style; shared styles live in `src/core/styles.ts`.
- Text sizes come from one scale (11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 30 px, then the big drawings from 34 px): `npm test` refuses the others.
- A card that lists things starts with `<div class="head">`: its `.name` on the left, a short `.lbl` on the right. A card of one device or one room starts with its icon.
- Paddings are written `calc(14px * var(--ghs-pad, 1))`, so that the density chosen in the Glasshaus panel applies.
- `watched()`: the entities the card follows; it only redraws when one of them changes.
- `${this.press(entity, tap_action, hold_action)}` handles tap and long press; other events are written `@click=${…}`.
- Shared directives (press, slide-to-adjust…) live in `src/core/lit.ts`.

### Languages

The cards speak English, French, German and Spanish, like Home Assistant.

- Every text is written in English in the code, through `t('…')` (and `plural(n, '…', '…')` for a count) from `src/core/i18n.ts`.
- Its translations go into `src/core/i18n-fr.ts`, `i18n-de.ts` and `i18n-es.ts`. `npm test` reports any text without one.
- When an English word has two translations, the key carries a context: `'door|Open'` shows "Open" in English and "Ouverte" in French.
- To try it: the demo in English by default, in another language with `?lang=fr`, `?lang=de` or `?lang=es` (names of its rooms and devices: `demo/names.js`).
- **Adding a language:** create `src/core/i18n-<code>.ts` modelled on the French one, then add it to `LANGUAGES`, `DICTIONARIES` and `LOCALES` in `src/core/i18n.ts`, to the choices of the panel (`src/panel/panel.ts`), to `TEXTS` in `custom_components/glasshaus/house.py` and to `custom_components/glasshaus/translations/`.
  The French README and website also use `scripts/lib/docs-fr.ts`; a new language for the docs is welcome too, but optional.
- **README, guide and website** exist in English and French: `README.md` / `README.fr.md`, `docs/INSTALLATION.md` / `docs/INSTALLATION.fr.md`,
  `site/` / `site/fr/` (served at `/fr/`). Change both versions together; `npm run consistency` checks that both site pages have the same sections.
- `npm run new-card` adds the new card's texts to `scripts/lib/docs-fr.ts`, still in English and marked "TODO": write their French version there.

## Checking

```bash
npm run consistency   # a few seconds: docs, website and code agree
npm run types         # TypeScript types
npm test              # everything: build, syntax, types, consistency, demo in Chrome, each card, details panel, "new-card"
npm run site && npm run real-ha   # real Home Assistant (Docker); QUICK=1 for a single theme
```

The README images and card mosaic are generated: don't edit them by hand.
After each merge, an automatic PR updates them. Locally: `npm run gallery` (gallery only, instant)
or `npm run images` (screenshots, animations and gallery, needs `ffmpeg`).
In a card's info file, `group` picks its group in the mosaic (Home, Devices, Setup),
and the `gesture` of its screenshot (a drag or a tap, see `src/cards/tile/info.ts`) animates its thumbnail. Without a gesture, the thumbnail is still.

The logo has one source, `docs/brand/logo.svg`, used by the website, the demo and the READMEs.
After changing it, `npm run brand` remakes its PNGs and the GitHub social preview (`docs/brand/social-preview.png`, to upload in *Settings › General*).

## The pull request title

[Conventional Commits](https://www.conventionalcommits.org/) format, in English, written for a user: it becomes the commit
on `main` and a line in the CHANGELOG, and decides the version number.

| Prefix | When | Version |
|---|---|---|
| `feat:` | new card, new option | minor (0.1.0 → 0.2.0) |
| `fix:` | bug fix | patch (0.1.0 → 0.1.1) |
| `perf:` `docs:` | performance, documentation | patch |
| `refactor:` `style:` `test:` `ci:` `chore:` | internal | none |

Breaking change (renamed option…): `feat!:` (minor version while we're on 0.x).

## When `main` has moved on

Usually nothing to do: no generated file is committed, one folder per card. If two PRs touch the same lines,
the PR's **Update branch** button brings `main` in; only a real conflict needs fixing by hand.

## Trying a PR on your own Home Assistant

A button in Home Assistant downloads the integration of a PR (or of `main`) from its Cloudflare preview, without copying any file.

**Once:**

1. With *File editor*, create `/homeassistant/packages/glasshaus.yaml` with the content of [ha/glasshaus.yaml](ha/glasshaus.yaml).
   **No hyphen in the file name**: Home Assistant would reject it ("invalid slug").
2. In `/homeassistant/configuration.yaml`:
   ```yaml
   homeassistant:
     packages: !include_dir_named packages
   ```
3. **Full restart**: *Settings › System › ⏻ › Restart Home Assistant* ("Quick reload" is not enough).
4. Add an *Entities* card:
   ```yaml
   type: entities
   title: Glasshaus
   entities:
     - input_text.glasshaus_address
     - script.glasshaus_install
     - script.glasshaus_main_version
   ```
5. Press **Glasshaus · back to main version** (a notification confirms the version), then restart Home Assistant.
6. *Settings › Devices & services › Add integration › Glasshaus*. It sets the dashboard resource and the themes by itself,
   and replaces a resource from the earlier way of testing (`/local/glasshaus-loader.js`).

If Glasshaus was installed from the Marketplace, remove that download first: the button and the Marketplace would
overwrite each other's files.

**Trying a PR:** paste the *Preview* address from the Cloudflare comment into **Glasshaus · version address**,
press **Glasshaus · install version**, restart Home Assistant, then reload the page.

**Back to `main`:** press **Glasshaus · back to main version**, restart Home Assistant, then reload the page.

## Versions

[Release Please](https://github.com/googleapis/release-please) keeps the "chore(main): release x.y.z" PR up to date after each merge:
number worked out from the PR titles, `CHANGELOG.md`, and the number in `package.json`, `src/version.ts`
(`x-release-please-version` line) and `custom_components/glasshaus/manifest.json`. The README's release badge reads the latest GitHub release by itself. A ✅ / ❌ comment on it says whether the version is ready.

**Merging the release PR publishes the version**: tag `vx.y.z`, GitHub release, and the files to install attached
(`glasshaus.zip`, `glasshaus.js`, `glasshaus-themes.yaml`, `glasshaus-dashboard.yaml`, `entities.txt`, `glasshaus-demo.html`). Only merge it on a ✅.

**Release notes:** the release first goes out with the automatic list of PR titles. The *Release* workflow then starts a Claude scheduled task,
which writes `docs/releases/x.y.z.md` and opens a `chore:` PR to read. Merging that PR replaces the list on the GitHub release. By hand, the steps are the same. `CHANGELOG.md` is always automatic. Follow [0.8.0](docs/releases/0.8.0.md):

- one or two sentences on what the version brings, then **On upgrade**: what to do, and what changes without being asked;
- one section per new feature: an image, what it does for the person using it, where to set it or turn it off, a link to the guide, the PR number;
- **Also in this release** for the fixes. A fix that can be seen gets a before / after image.

Images and links are relative (`../images/…`), so they show on GitHub; when published, links are pinned to the version's tag
and images to the commit that brings the notes. An image made for the notes goes in `docs/images/releases/`, in the same PR. In the notes, show each screenshot with `width="60%"` (never `100%`: a full-width image is far too big on a release page); a grid of small images can use `32%`.
Correcting the file later corrects the published release too.

## Documentation

Generated, not copied: each card's info file and visual editor produce "Add card", its page on the website
and the configurator. `npm run consistency` blocks the PR at the slightest mismatch. To reread by hand when a behaviour changes:
the READMEs (English and French), `docs/INSTALLATION.md` and its French version, the website texts and this guide.

## The Glasshaus style

- **Minimal and elegant above all**: when in doubt, take it out.
- **Subtle animations**, on a state change, never a showy loop; switched off by `prefers-reduced-motion`.
- **All the themes**: check every theme in its light and dark looks (`src/core/theme-list.ts`); `--gh-*` variables, never a hard-coded colour. Inside a card, lines take `--_line`, tracks `--_track`, and what is filled with `--_chip` also gets `box-shadow:var(--_ring)` or a border: the white edge of the glass (`--_stroke`) would not show on a light look.
- **Mobile first**: readable and usable with a finger.
- **Every text translated**: English in the code, French, German and Spanish in the dictionaries.
- **Nothing extra to install**: `glasshaus.js` stays one standalone file.
- **No camera card.**
