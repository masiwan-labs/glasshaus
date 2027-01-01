# Everything that runs on its own

Every check and automatic task of the project: when it starts, what it does, where to see its result
and what to do when it's red. To propose a change step by step, see [CONTRIBUTING.md](../CONTRIBUTING.md).

## At a glance

| Automation | When | Where to see the result | Blocking? |
|---|---|---|---|
| [PR title](#pr-title) | PR opened or edited | at the bottom of the PR | yes |
| [Build and tests](#build-and-tests) | every PR, every merge, the release PR | at the bottom of the PR, and the summary | yes |
| [Real Home Assistant](#real-home-assistant) | every PR, every merge | "Real Home Assistant" comment | yes |
| [HACS rules](#hacs-rules) | every PR, every merge, every Monday (public repository only) | at the bottom of the PR | yes |
| [Integration](#integration) | every PR, every merge, every Monday | at the bottom of the PR | yes |
| [Cloudflare preview](#cloudflare-preview) | every push | *Preview URL* comment | yes |
| [Release](#release) | every merge | "chore(main): release x.y.z" PR and its ✅ / ❌ comment | read it before publishing |
| [README images](#readme-images) | a merge that changes the rendering or an info file | "chore: update README images" PR (screenshots and gallery), which merges by itself | — |
| [Home Assistant beta](#home-assistant-beta) | every Monday, 6:17 am (Paris, winter time) | an issue, only when something breaks | — |
| [Documentation review](#daily-documentation-review) | every day, 7:43 am (Paris) | a "docs: …" PR when something differs, and a message in the maintainer's Claude project | — |
| [Dependency updates](#dependency-updates) | every Monday, and right away for a security advisory | "chore(deps): …" PRs | — |

### Common rules

- **Blocking:** it's a rule, not a lock. We don't merge while a check is red.
- **Summary:** each workflow writes what it did and its result at the top of its run page (*Actions* tab).
- **Release notes only:** a PR that changes only `docs/releases` and `docs/images/releases` runs no test: *Build and tests* and *Real Home Assistant* are skipped, and the HACS and Integration checks don't start.
- **New push on a PR:** the running check is cancelled and started again on the new code (never on `main`).
- **Running by hand:** *Actions › (the workflow) › Run workflow*: available for *Checks*, *HACS rules*, *Integration*, *README images*, *Release notes* and *Home Assistant beta*.
- **Files:** workflows in [.github/workflows](../.github/workflows), shared setup (Node, dependencies, browser) in [.github/actions/setup](../.github/actions/setup/action.yml), long scripts in [.github/scripts](../.github/scripts).

## On every pull request

### PR title

**What it's for:** after the merge, a PR's title becomes the commit message on `main` and a line in the CHANGELOG.
Release Please reads its prefix (`feat:`, `fix:`…) to work out the next version number. So this workflow rejects
a badly formed title before it reaches `main`.

**What it does:** it reads the PR title, checks its format with a short script (no third-party action), then writes
"✅ Valid title" or "❌ Title rejected" in the summary, with the expected format. It doesn't look at the code.

- **File:** [pr-title.yml](../.github/workflows/pr-title.yml)
- **When:** when a PR is opened, on every title change and on every push; also started by *README images* on its own PR
- **Checks:** that the title starts with `feat:`, `fix:`, `perf:`, `docs:`, `style:`, `refactor:`, `test:`, `ci:` or `chore:`, followed by a description ([effect on the version](../CONTRIBUTING.md#the-pull-request-title))
- **When it's red:** fix the PR title: the check runs again on its own

### Build and tests

**What it's for:** making sure a PR breaks nothing, without Home Assistant: the code builds, the types are right,
the documentation matches the code, and every card renders without error in a real browser. It's the fastest
check (a few minutes); it runs before everything else.

**What it does:**

1. sets up a fresh machine (Node, dependencies, Chrome);
2. builds everything, the way the release will;
3. runs the checks in the table below, one by one;
4. writes the ✅ / ❌ table of the steps in the summary and keeps the screenshots and the demo;
5. on the release PR only, writes the ✅ / ❌ comment.

- **File:** [checks.yml](../.github/workflows/checks.yml), *Build and tests* job
- **When:** on every PR and every push to it, after every merge into `main`, and on the release PR
- **Result:** at the bottom of the PR; a ✅ / ❌ table of the steps in the summary; screenshots and demo in *Artifacts* (`preview-screenshots-and-demo`, 30 days)
- **When it's red:** open the details: the ❌ step says what to fix. Locally, `npm test` does the same.

One step per check. They all run, even when one fails, to show every problem at once:

| Step | What it checks |
|---|---|
| Build | `glasshaus.js`, the themes, the integration (`glasshaus.zip`), the dashboard, the demo and the website build |
| Syntax, modules and version | the bundle and the website and demo scripts are valid; the bundle carries the right version number; every card text has its French, German and Spanish version, and none is written without going through the translations |
| TypeScript types | `tsc` finds no type error |
| Docs ↔ code consistency | every card has its info file and editor; examples and configurator only use options that exist; every info text has its French version; screenshots and links are valid; card and view counts are right; the words that say what an appliance is doing are the same in the cards and in the integration. Locally: `npm run consistency`. |
| Demo in Chrome | every view on mobile and desktop in Midnight dark, without JavaScript errors or empty cards; a quick check of every other theme, light and dark (its colours are applied, the home view renders); a details panel, the wizard and every visual editor open |
| Each card on its own | its default configuration and the cases of `src/cards/<card>/test.ts`, in Midnight dark |
| Details panel and refused actions | the panel of each kind of device: what it shows, in English and in German, and what its buttons and sliders ask of Home Assistant; the hour chosen in the weather, on the curve and in the strip; a list ticked; a slider or a tile goes back to the real value when Home Assistant refuses |
| Names of the devices | a device's name without its room on the page of that room, the icon of a lamp guessed from its name, in four languages |
| Graph | the maths of the curves and of the meters, and the glass bead that a finger or the arrow keys move along a curve |
| Advice on the air | what the Air quality card and its alerts advise, in made-up houses |
| House check-up | low batteries, silent devices and devices without a room, in made-up houses |
| Summary of the day | each rule of the summary, in a made-up house of its own |
| Sensitive actions | which actions ask a question first |
| Alerts on the phone | the integration says the same as the pages |
| Dashboard conversion | what each Mushroom or Home Assistant card becomes |
| Report a problem | what the form receives, and that nothing personal goes in |
| "new-card" command | tried on a copy of the project |

### Real Home Assistant

**What it's for:** the *Build and tests* demo imitates Home Assistant; this one uses the real thing. It catches what the demo
can't see: a card that doesn't load in Home Assistant, unreadable text on a real background, an action with no effect,
an editor that doesn't save. It also produces the before / after screenshots.

**What it does** (about twenty minutes):

1. downloads Home Assistant (Docker) and builds the website, like the Cloudflare preview;
2. starts a fresh Home Assistant with made-up devices and runs the checks in the table below;
3. writes the report in the summary;
4. publishes the screenshots on the `ha-screenshots` branch and compares them with those of `main`;
5. updates the PR's "Real Home Assistant" comment.

- **Files:** [checks.yml](../.github/workflows/checks.yml), *Real Home Assistant* job; [scripts/real-ha.ts](../scripts/real-ha.ts); [publish-real-ha.sh](../.github/scripts/publish-real-ha.sh)
- **When:** on every PR opened from this repository (not from a fork: it has to write the `ha-screenshots` branch) and after every merge into `main`
- **Result:** the log has one line per step and per check; the PR's "Real Home Assistant" comment, updated on every push, has the full table, the [before / after](#before--after-screenshots), every screenshot and how to try the version at home
- **When it's red:** the comment lists the failed tests and the unreadable texts, with where they are
- **Locally:** `npm run site && npm run real-ha` (needs Docker); `QUICK=1 npm run real-ha` tests a single theme, without the editor or the wizard

The checks run in this Home Assistant (Docker image `stable`, in English):

| Check | Details |
|---|---|
| Installation | the "Install version" button downloads the integration; after a restart it is added like a user would: it installs the themes and the dashboard resource, cleans up an older install, and leaves nothing in *Repairs* |
| Loading | the 4 Glasshaus themes and every card load, without any card in error |
| Panel and interface | the Glasshaus panel shows in the sidebar with its 6 tabs and a house setting applies at once; with a Glasshaus theme for everyone, Home Assistant's own interface takes the glass look, a part can be turned off, and nothing changes with the default theme |
| History | the Graph card draws the recorded history of a sensor |
| Dashboard settings | view tabs in each mode (like each view, icons, text, both) and a person's choice over the house's; the three densities (gaps and card padding); wall tablet: no header or sidebar on a dashboard but kept in Settings, clock screen whose waking touch does nothing else, `?glasshaus_tablet=off` |
| Appliances and reminders | a washing machine on a smart plug and a connected dishwasher found by themselves; "Notify me when it's done" sent once, for both |
| Heating | one tap puts every thermostat in eco (by its preset, or by its temperature), except the air conditioner that is cooling; + changes one room; everything off, then back on as it was |
| Air quality | the advice for a room follows its sensor and its window; the notification to open, then to close; its button turns the purifier on |
| House check-up | a low battery and a device without a room in the *Check-up* tab; one tap gives the room, *Undo* takes it back; a silent device ignored; the Alerts card tells it and opens the tab |
| Robot vacuum | rooms linked to areas in the robot's settings show up by themselves; a tap cleans one, and several can be cleaned together |
| Summary of the day | the bins and a task of the day read from a real calendar and a real list; *+* opens the rest; a tap on a sentence opens its device; beside an Alerts card, the alert of an open window gives the reason and the summary leaves it out |
| One card at the top of the home page | alerts, summary and icons in the Header card; a tap on the lights icon unfolds the list, a tap on a line opens the light |
| Live pill | not there when nothing is going on; in the header when there is room, below it on a phone, nothing covered; its buttons act on a timer; a green tick when the timer ends; a leak comes first and can be put aside; turned off in the panel |
| Voice command | the microphone beside the bar (floating or in the footer) and without one; the browser's sound really reaches a made-up speech-to-text engine through Assist; an order and its "Undo" (brightness, a script's devices); a question and its action; not understood; written; two sentences in French; without speech-to-text or https; gone in edit mode and when turned off |
| Readability | contrast of each text (cards, dialogs, menus, settings, editor) against what is really behind it, in 7 themes (Glasshaus, plus Home Assistant's own light and dark), mobile and PC. Below 1.5: unreadable, the check fails. Below 3: "to watch". |
| Calendar and tasks | events, bin day and a to-do list from Home Assistant's own local calendar and list; an item ticked, another added |
| Real actions | tap, slide, +/−, play/pause, long press, navigation: their effect is checked in Home Assistant |
| Automatic dashboard | created from the panel in one tap; its Rooms, Lights, Climate, Energy and room pages; a device given a room appears by itself; pages, rooms and entities left out; its options drawn in the editor |
| Editor and wizard | every card found by searching "Glasshaus" in "Add card", each visual editor opened and saved, the setup wizard run to the end |
| Glass notifications | the `glasshaus.notify` action on every open page, replaced and removed by its tag, refused without a message; the doorbell, over the wall tablet's clock; a leak stays until it is over; turned off on one device only |
| Alerts on the phone | a made-up phone registered as the app does: the panel without a phone, then turned on; a test and a leak received. Beside, the timed rules on short delays: left open, bad air that lasts, the night, the end of a machine, a detector that flickers, a restart, who may see what |

#### Before / after screenshots

- **File:** [scripts/compare-screenshots.ts](../scripts/compare-screenshots.ts), run by *Real Home Assistant* on a PR
- **What it does:** compares each screenshot of the PR with the one from `main`. Those that changed by more than 0.4% are shown "before | after", with the changed areas veiled in red.
- **Blocking?** No: it's a reviewing aid. Check that only what the PR meant to change has changed.
- **Where the images are:** `ha-screenshots` branch: `main/` for the reference, `pr-<number>/` for each open PR. A single commit, replaced every time: don't edit it by hand.
- **Reproducible:** time, sun and animations are frozen: the same code gives the same images. A documentation PR shows "No screenshot changed".

### Cloudflare preview

**What it's for:** seeing and trying the PR for real before merging it: on a phone, or in your own Home Assistant.

**What it does:** on every push, Cloudflare fetches the branch, runs `npm run site` and publishes the result (website, demo,
files to install) at an address of its own.

- **File:** [wrangler.jsonc](../wrangler.jsonc). It's not a GitHub workflow: Cloudflare (*Workers Builds*) builds the website with `npm run site`.
- **When:** on every push to a branch, and after every merge into `main`
- **Result:** on a PR, a preview address (*Preview URL* comment, *Workers Builds* check); on `main`, the live website
- **What it's for:** judging the look on a phone, and [trying the PR in your Home Assistant](../CONTRIBUTING.md#trying-a-pr-on-your-own-home-assistant) (each preview serves the files of the `/ha/` folder)

### HACS rules

**What it's for:** making sure Glasshaus stays installable from Home Assistant's *Marketplace* (built-in HACS).

**What it does:** HACS's official action reads the repository the way the Marketplace would, and checks what it requires
for an integration: [hacs.json](../hacs.json), a release that contains `glasshaus.zip`, the license, the description,
the topics and the README images.

- **File:** [.github/workflows/hacs.yml](../.github/workflows/hacs.yml)
- **When:** every PR, every merge into `main`, and every Monday. Skipped while the repository is private, since HACS only reads public repositories.
- **When it's red:** the action's message names the rule that isn't met; most are fixed in the repository's *Settings* (description, topics, issues enabled).

### Integration

**What it's for:** making sure Home Assistant accepts the integration ([custom_components/glasshaus](../custom_components/glasshaus)),
which installs the cards and the themes.

**What it does:** *hassfest*, the tool Home Assistant runs on its own integrations, checks the manifest, the translations
and the setup screen; then the Python code is compiled and read by *ruff* (style and common mistakes).

- **File:** [.github/workflows/hassfest.yml](../.github/workflows/hassfest.yml)
- **When:** every PR, every merge into `main`, and every Monday (Home Assistant's rules change with its versions).
- **When it's red:** the message names the file and the rule; locally, `ruff check custom_components`.

## After a merge into `main`

*Build and tests* and *Real Home Assistant* run on `main` (the screenshots become the new reference),
Cloudflare updates the website, and the two workflows below start.

### Release

**What it's for:** publishing a new version without doing anything by hand. It keeps a "release" PR up to date that
gathers everything merged since the last version; merging that PR publishes the version.

**What it does:** on every merge into `main`, it runs the five jobs below. The first always runs;
the second only while the version isn't published; the third when there are notes to publish; the last two only right after a version is published.

- **Files:** [release.yml](../.github/workflows/release.yml), with [release-please-config.json](../release-please-config.json)
- **Result:** the "chore(main): release x.y.z" PR and its ✅ / ❌ comment; the summary says what was done
- **To do:** only merge the release PR on a ✅. Details: [Versions](../CONTRIBUTING.md#versions).

Five jobs:

| Job | What it does |
|---|---|
| Prepare the version | Release Please creates or updates the "chore(main): release x.y.z" PR: number worked out from the PR titles, `CHANGELOG.md`, number in `package.json`, `src/version.ts` and the integration's `manifest.json` (the README badge reads the latest release by itself) |
| Check the release PR | GitHub runs no check on a PR created by a workflow: this job starts *Build and tests* on it, which ends with the comment "✅ Version x.y.z checked: ready to publish" or "❌ do not publish", with the screenshots. *Real Home Assistant* doesn't run there: it already ran on `main`, which has the same code. |
| Publish the release notes | puts [docs/releases](releases)`/x.y.z.md` on the GitHub release in place of the automatic list, with its links pinned to the tag and its images to the commit. The file comes in a PR of its own, opened after the publication: until it is merged, the list stays. A later correction of the file updates the published release. How to write them: [Versions](../CONTRIBUTING.md#versions). |
| Start the release notes | calls [release-notes.yml](../.github/workflows/release-notes.yml), which starts the Claude scheduled task that writes the illustrated notes and opens their PR a few minutes later. It uses the task's own key, kept in the `RELEASE_NOTES_TOKEN` secret. When it's red: the summary says why; then run it again by hand (*Actions › Release notes › Run workflow*). |
| Attach the files to the release | when the release PR is merged: builds from the release commit and attaches `glasshaus.zip` (the integration, what the Marketplace downloads), `glasshaus.js`, `glasshaus-themes.yaml`, `glasshaus-dashboard.yaml`, `entities.txt` and `glasshaus-demo.html` |

### README images

**What it's for:** keeping the README images and card gallery true to the current code, without redoing anything by hand.
A new card shows up in the gallery, with its screenshot, right after its PR is merged.

**What it does:**

1. opens the demo in Chrome and retakes each screenshot, and each card's thumbnail in English and French (animated when it has a gesture),
   then the showcase images: a made-up house on every screen and from morning to evening ([showcase.ts](../scripts/lib/showcase.ts)),
   the drawings of the Graph card, the live pill, the notifications, the voice command, the question before a sensitive action and the theme cards;
2. regenerates the card mosaic of both READMEs from their info files (thumbnails grouped by use, links to the website pages);
3. compares with the repository image by image: one that only differs by rendering noise (font smoothing, compression, animation timing) is put back, so only visible changes remain; if none, it stops;
4. otherwise, opens a PR with the new images and gallery;
5. starts *PR title* and *Build and tests* on that PR (GitHub runs no check on a PR created by a workflow), writes their results on its commit, then merges it if both are green. *Real Home Assistant* doesn't run there: it already ran on `main`, which has the same code.

- **File:** [readme-images.yml](../.github/workflows/readme-images.yml)
- **When:** after a merge that touches `src/` (including the card info files, but not a release's version bump), `demo/`, `themes/`, `dashboard/` or the image and gallery scripts
- **To do:** nothing. This PR doesn't change the version number. An image came out wrong? Open the merged PR and click *Revert*.
- **Not covered:** the screenshots of a real Home Assistant (panel, tablet, Mushroom before and after, in `docs/images/ha/`) and the social preview (`npm run brand`): retake them by hand when what they show changes.
- **When it's red:** nothing was merged; if the PR is open, it stays open; the summary says why. Only this PR merges by itself, and only if it changes nothing but `docs/images/` and the two READMEs.

## On a schedule

### Home Assistant beta

**What it's for:** catching a breakage before it reaches you. Home Assistant ships a new version every
month, with a beta a week before: this workflow tries the cards on that beta.

**What it does:** the same steps as [Real Home Assistant](#real-home-assistant), with the `beta` image instead of `stable` (the stable one when no beta is running)
and without comparing screenshots; then it opens, updates or closes the issue depending on the result.

- **File:** [ha-beta.yml](../.github/workflows/ha-beta.yml)
- **When:** every Monday at 6:17 am, Paris winter time (7:17 am in summer: GitHub counts in UTC)
- **Result:** if something breaks, the issue "Home Assistant beta: Glasshaus needs checking" opens or updates with the report and screenshots. It closes on its own when everything passes again.
- **To do:** fix it before updating Home Assistant at home

### Daily documentation review

**What it's for:** spotting what scripts can't check, for example a README sentence describing
an old behaviour.

- **Where:** a scheduled Claude task, in the maintainer's Claude project (not in the *Actions* tab)
- **When:** every day at 7:43 am, Paris time
- **What it does:** builds the website, runs `npm run consistency`, then compares the READMEs, the website texts and the guides with the real features
- **Result:** a message in the project: "Nothing to report", or the differences and a "docs: …" PR that fixes them
- **To do:** read the PR, then merge it like any other: the review never merges anything itself

### Dependency updates

**What it's for:** keeping the tools the project is built with up to date, and closing security holes quickly
once the repository is public.

**What it does:** GitHub's Dependabot checks the GitHub Actions and the npm packages, and opens one grouped PR per kind
(actions, development packages, packages shipped in `glasshaus.js`). The PR runs every check like any other.

- **File:** [dependabot.yml](../.github/dependabot.yml)
- **When:** every Monday, and at once when a security advisory affects a package in use
- **Result:** a "chore(deps): …" PR; a "chore" title adds no line to the changelog
- **To do:** merge it when the checks are green; a major version that breaks something is fixed in the PR or closed

## Good to know

- **Before merging a PR:** everything is green at the bottom, the Cloudflare preview has been looked at, and the before / after in the "Real Home Assistant" comment makes sense
- **PR template:** [pull_request_template.md](../.github/pull_request_template.md): a checklist, a reminder that nothing checks
- **Retention:** screenshots and demos attached to the checks (*Artifacts*): 30 days
- **Changing a workflow:** the change only applies to the following runs
- **Adding an automation:** describe it here, in the table at the top and in its own section
