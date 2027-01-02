# Installing Glasshaus

**English** · [Français](INSTALLATION.fr.md)

- **Time:** about five minutes, from a fresh Home Assistant
- **You need:** Home Assistant 2026.9 or later, with the *Marketplace* (built in since 2026.11) or HACS
- **Steps:** 1 and 2 to install; 5 to update; 6 and 7 are optional

Glasshaus is **one integration**: a single download brings the whole interface. Adding it
puts the cards in your dashboards' resources and the themes in Home Assistant's theme list, by itself.

**The short way.** The button opens Glasshaus in your Home Assistant (*My Home Assistant*; the first time, it asks for your instance address):

<p><a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=masiwan-labs&amp;repository=glasshaus&amp;category=integration"><img align="absmiddle" alt="Install Glasshaus" src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/brand/button-install.png" height="46"></a></p>

1. Press **Install Glasshaus**, then **Download** in Home Assistant, and restart when it asks.
2. *Settings › Devices & services › Add integration*, search for **Glasshaus**, **Submit**. Nothing to configure.
3. Add the **Glasshaus · Setup wizard** card to any dashboard (step 4 below): it creates your dashboard, then offers to pick the theme for everyone.

The sections below give the detail of each step, and the manual way if the button doesn't work for you.

## 1. Download Glasshaus

### With the Marketplace (recommended)

1. Press the button above, or *Settings › Marketplace*, **Add from link** (top right): enter `masiwan-labs/glasshaus`, then **Add**
   (type **Integration** if asked). The first time, the Marketplace asks you to connect a GitHub account.
2. On the **Glasshaus** page, **Download**, check the version, **Download** again.
3. **Restart Home Assistant** (*Settings › System › ⏻ › Restart Home Assistant*): Home Assistant only reads a new integration when it starts.

The Marketplace tells you about each new version. Once Glasshaus is listed in the Marketplace catalog, step 1 goes away: just search for **Glasshaus**.

### By hand

1. Download `glasshaus.zip` (*Assets* of the [latest release](https://github.com/masiwan-labs/glasshaus/releases/latest)).
2. Unpack it into `/config/custom_components/glasshaus/` (create the folders if needed): `manifest.json` must end up directly in that folder.
3. Restart Home Assistant.

## 2. Add the integration

<a href="https://my.home-assistant.io/redirect/config_flow_start/?domain=glasshaus"><img align="absmiddle" alt="Add the Glasshaus integration" src="https://my.home-assistant.io/badges/config_flow_start.svg"></a>

*Settings › Devices & services › Add integration › **Glasshaus***, then **Submit**. Then reload the page (on a phone: pull down).

It does three things, and undoes them if you delete it:

- it serves the cards and adds them to your dashboards' **resources** (no address to type, and a new one at each version, so browsers never keep an old copy);
- it writes the **themes** into `/config/themes/glasshaus/` and reloads them: no restart;
- it tells you in *Settings › Repairs* about anything it can't do by itself (see below).

**Nothing in the theme list?** `configuration.yaml` must contain `frontend:` then `themes: !include_dir_merge_named themes`
(Home Assistant writes these lines on a new install). Add them back if they were removed, then restart once. *Repairs* says so too.

**Resources written in YAML** (`lovelace: resources:` in `configuration.yaml`): the integration can't add its own;
*Repairs* gives you the line to add.

### Coming from an earlier version (0.6 or before)

Before 0.7, the cards and the themes were two separate downloads. The integration replaces both; your dashboards don't change.

1. Download and add the integration (steps 1 and 2). It replaces the old cards' resource by itself.
2. In the Marketplace, remove the old **Glasshaus** download of type **Dashboard**, and **Glasshaus Themes**.
   If you had copied `glasshaus.js` or `glasshaus-themes.yaml` by hand, delete them from `/config/www/` and `/config/themes/`.
   *Repairs* lists the old Marketplace folder and the old themes file if they are still there; the message goes away at the next restart.

### The Glasshaus panel

Adding the integration also puts **Glasshaus** in the sidebar:

- **Appearance**: the accent colour, the corners of the cards, the blur behind them, the density (compact, normal or airy) and the animations, with a live preview;
- **Home Assistant**: the theme for everyone, the dashboard tabs (like each view, icons, text, or icon and text), what the live pill shows, the voice command, the question before a sensitive action and what is notified (below), and which parts of Home Assistant's own interface take the glass look;
- **Dashboards**: the automatic dashboard and the setup wizard (step 4), **Convert** for a dashboard made with Home Assistant's cards or Mushroom, and **Rearrange** for one you already have;
- **Check-up**: the batteries to change, the devices that no longer answer and those without a room (below);
- **For me**: the language of the cards (English, French, German or Spanish), the animations, the density and the tabs, for you only; the alerts on your phone (below); and *This device*, the wall tablet mode (below);
- **About**: what is installed, **Report a problem** (a GitHub form with the versions, the theme and the browser already filled in; nothing is sent until you submit it), and the settings saved to a file or read back.

The house's settings are an administrator's; they are kept by Home Assistant (so in its backups) and apply at once on every device.
The *Dashboards* tab also creates the automatic dashboard (step 4).

### The house check-up

*Glasshaus › Check-up* gathers what needs a hand:

- **Batteries to change**: those below 20%, the weakest first, then all the others on demand. Phones, robots, cars and home batteries are left out: they charge. So is a rechargeable device while it is charging;
- **No longer answering**: the devices that have been silent for an hour at least. TVs and speakers are left out: many stop answering when they are switched off. *Ignore* puts aside the ones you unplug on purpose. After a restart of Home Assistant, the time shown starts again;
- **Without a room**: Glasshaus suggests the room when the device's name contains it. One tap puts it there in Home Assistant, and *Undo* takes it back.

On a dashboard, the Alerts card tells the first two, on one line each; a tap opens the check-up.
Only an administrator can ignore a device or give it a room.

### Who says what

Four places tell you about the house, each with its own question, so that nothing is said twice:

| Where | The question it answers | Examples |
|---|---|---|
| **Alerts** | What is wrong? | a leak, a window open in the rain, a gate left open, with a button to act when there is something to do |
| **Live pill**, at the very top | What is going on right now? | a timer, a machine at work, the music |
| **Chips**, beside or under the title | How is the house? | lights on, open shutters, temperature, who is home |
| **Summary of the day**, under the greeting | What should I know today? | the weather, appointments, the bins, a machine that has finished |

On the home page of the automatic dashboards, the alerts, the summary and the chips share **one card**, the Header: a low capsule with a greeting, the most important thing now, then two sentences of the summary. *+3* says how many more wait inside, and its round button counts the alerts. Tap the capsule and it unfolds: the alerts with their buttons, the day, then the house in figures. The weather outside shows too when no Weather card is on the page. Tap an icon and its list unfolds: the lights on, who is home, the temperature of each room. On your own dashboard, pick *All in one card* in the Header card's editor, then remove the Alerts card and the Chips card it replaces. Prefer them apart? They still work on their own.

When two of them could say the same thing, only one does:

- the alert shows the window left open, and gives the reason (*It is raining*); the summary then leaves it out;
- the live pill shows the machine at work; the summary only tells it once it has finished;
- the summary never says *All is quiet at home* while there is an alert;
- without the alerts on the page, the summary tells the dangers and what is left open.

### The summary of the day

Under the greeting, the Header card can tell what matters now, a sentence per line: "It is raining, and the bedroom window is open", "The washing machine finished 20 min ago", "Bins to take out tonight".
The automatic dashboards show it on their home page. On yours, turn on *Summary of the day* in the Header card's editor, or write `summary: true`.

- **No artificial intelligence, no key, nothing sent anywhere**: some forty fixed rules look at your devices, the forecast, your calendars and your to-do lists;
- **The most important first**: dangers in red, what to do now in orange, then today's plans and what is good to know. Two sentences show, *+3* opens the others, and a tap on a sentence opens the device;
- **You choose** how many sentences show, the subjects and the calendars. Dangers are always told;
- **Names count**: ovens, fridges and freezers are recognised by the name of their entity. "Nobody is home" needs at least one person set up in Home Assistant. An entity hidden in Home Assistant is never told.

A washing machine can't say that it has been emptied: its sentence goes away after three hours.

### The live pill

A small glass capsule at the top of the dashboards shows what is going on in the house, the most important first:

- a leak, smoke, a jammed lock, or a door or garage left open for 5 minutes (put it aside for 10 minutes, or until next time);
- timers (one more minute, pause, stop);
- appliances, found like those of the Appliances card (time left, *Notify me when it's done*);
- music and video (previous, pause, next).

*+2* means two more things are going on: swipe to see them, tap to open. It sits in the header when there is room, just below it otherwise, and is not there when nothing is going on.
Choose what it shows in *Glasshaus › Home Assistant › Live pill*; turn everything off to remove it. An entity hidden in Home Assistant never shows.

An alert is told in one place at a time: the pill leaves it to the page's Alerts card when there is one, and to the notification of a leak or smoke while it is on screen.

### The voice command

A microphone sits beside the navigation bar of the dashboards (at the bottom right when a page has no bar). Touch it and speak; it stops by itself when you have finished.

- **An order** ("turn off the kitchen"): it shows what changed, the cards of these devices light up, and **Undo** puts everything back as it was. A door it has locked is the exception: it is never unlocked for you.
- **A question** ("is the garage closed?"): the answer, with the action that goes with it.
- **Not understood**: nothing changes, and you can try again or write the sentence.

Assist, Home Assistant's own voice assistant, does the work: Glasshaus adds no speech engine and no wake word. To speak to it, you need:

1. **Speech-to-text** in your preferred assistant, in *Settings › Voice assistants*: Home Assistant Cloud, or an app that runs at home such as Speech-to-Phrase or Whisper ([Home Assistant's guide](https://www.home-assistant.io/voice_control/)).
2. **A secure address (https)**: browsers keep the microphone closed on `http://`, except on `localhost`. In the Home Assistant app on a phone, a button opens the app's own voice window instead.
3. **Your devices shared with Assist**, in *Settings › Voice assistants › Expose*. A name you would say out loud works best.

Without 1 or 2, a touch on the microphone lets you write the sentence, and tells you what is missing. "Movie mode" needs a scene or a script with that name.
To remove the microphone: *Glasshaus › Home Assistant › Voice command*.

### Sensitive actions

What opens your home asks first, so that a tap by mistake does nothing: unlocking a door, opening a garage, a gate or a motorised door, turning the alarm off without a code.

<img src="images/ha/confirm.webp" alt="On a phone, the question &quot;Open Garage?&quot; at the bottom of the dashboard, with its state and the buttons Cancel and Open" width="320">

- Locking and closing stay immediate, and so does stopping an alarm that is ringing.
- The question comes from every Glasshaus card and details panel. Without an answer, it goes away after 30 seconds and nothing happens.
- A garage is recognised by its type in Home Assistant (the *Show as* setting of its entity: garage, gate or door).
- Home Assistant's own cards don't ask, and neither does a spoken order: Assist runs it at once. To keep it from opening something, stop sharing that device in *Settings › Voice assistants › Expose*.

To turn it off: *Glasshaus › Home Assistant › Sensitive actions*.

Any other action can ask too, with Home Assistant's `confirmation` option, in the card's code editor:

```yaml
type: custom:glasshaus-tile-card
entity: switch.server
tap_action:
  action: toggle
  confirmation: true          # or your own text, below
  # confirmation:
  #   text: The backups are on it.
```

`confirmation: false` does the opposite: this card never asks, even to open the garage.

### Glass notifications

A message slides in at the top of every open Home Assistant page, over the wall tablet's clock too:

- by itself: a machine or a timer that ends, the doorbell, a leak, smoke or gas, a room to air (choose in *Glasshaus › Home Assistant › Glass notifications*);
- from your automations, with the action **Show a glass notification**:

```yaml
action: glasshaus.notify
data:
  title: Bins
  message: They go out tonight
  icon: mdi:trash-can-outline
  level: info            # info, success, warning or critical (stays until someone touches it)
  duration: 20           # seconds; 0: until someone touches it
  entity_id: calendar.bins   # its details open when the notification is touched
  tag: bins              # a notification with the same tag takes its place
```

`glasshaus.dismiss` removes them from every screen (one `tag`, or all of them). Only the pages open at that moment show a notification; for a phone in a pocket, see just below.
To turn them off on one screen: *Glasshaus › For me › This device*.

### Alerts on your phone

Home Assistant itself writes to your phone, even when it is open nowhere, at home or away.

1. Install the [Home Assistant app](https://companion.home-assistant.io/) on the phone, sign in with your own account and allow notifications.
2. In that app or in a browser, open *Glasshaus › For me › Alerts on your phone* and turn on **Send me the important alerts**.
3. Press **Send a test**.

| You can receive | When |
|---|---|
| Leak, smoke, gas, carbon monoxide, a jammed lock | at once, day and night; it sounds even when the phone is silent |
| A room needs air | when the air stays bad for 2 minutes; not between 22:00 and 7:00, unless it is carbon monoxide |
| Someone rings the doorbell | at once |
| A machine has finished | washing machine, dryer or dishwasher, at each cycle; without sound between 22:00 and 7:00 |
| Something stays open (off at first) | a door, a window or a garage open, or a lock unlocked, for 10 minutes |

Each person chooses for themselves, and all their phones receive the message. Something is said once, until it is over; a door that closes or a room that is aired takes its message away.
An entity hidden in Home Assistant is never announced. The messages go through the notification service of the Home Assistant app (Google's on Android, Apple's on iPhone), so the house needs internet: this does not replace a real smoke or carbon monoxide alarm.
The machines are those the Appliances card finds by itself. While *A machine has finished* is on, the bell on that card leaves for you: there is nothing left to ask for. Turned off, the bell comes back, to be told of one cycle only.

### Wall tablet

For a screen that stays on the wall: *Glasshaus › For me › This device › Wall tablet*, on the tablet itself
(or open any page with `?glasshaus_tablet=on` at the end of the address, handy in a kiosk browser; `?glasshaus_tablet=off` turns it off).

- The dashboards show without Home Assistant's header and sidebar; the Glasshaus panel and Settings keep them.
- After a few minutes without a touch, a clock screen: time, date and the weather outside. The first touch only wakes it up.
- Darker at night, between two times you choose.
- Back to the dashboard's first view after a few minutes.
- The screen stays awake if Home Assistant is opened over https; otherwise, set it in the tablet or its kiosk browser.

## 3. Pick the theme

For every device at once: *Glasshaus › Home Assistant › Theme for everyone* (the setup wizard offers it on its last screen).
For one device only: *Profile › Theme* (a device's own choice wins over the one for everyone).
The themes: **Glasshaus Midnight**, **Glasshaus Graphite**, **Glasshaus Aurora**, **Glasshaus Dune**,
**Glasshaus Sage**, **Glasshaus Pastel**, **Glasshaus Blossom**, **Glasshaus Sky**,
**Glasshaus Mint**, **Glasshaus Coral**, **Glasshaus Electric**, **Glasshaus Citrus**.
Each has a light and a dark look and follows the device. To always keep one of them on a device, choose *Light* or *Dark* under the theme in its profile.
Without a Glasshaus theme, the cards keep Home Assistant's colours and stay readable.

### Home Assistant's own interface

While a Glasshaus theme is the theme of the whole page (in the profile, or for everyone), Home Assistant itself takes the same look:
a floating glass sidebar, a header with no band and underlined tabs, glass dialogs and menus, rounder fields and buttons,
and the same glass title bar at the top of every page (Settings, Calendar, History, the Glasshaus panel…), which stays in place while the content fades out under it. Your cards don't change, and a theme set on one dashboard view only changes that view.

Each part can be turned off in *Glasshaus › Home Assistant*. Home Assistant's interface changes with its updates:
if a part is no longer where Glasshaus expects it, that part keeps Home Assistant's own look (the panel says so) until Glasshaus is updated.

## 4. Create the dashboard

Two ways: a dashboard that builds itself and always follows your house, or one the wizard writes once and that you then arrange card by card.

### Automatic

*Glasshaus › Dashboards › Automatic dashboard › **Create it***. It has a home page, Rooms, Lights, Climate, Energy (from Home Assistant's energy dashboard when it is set up), and one page per room.

- It is built again each time it opens: a new device appears by itself, in the room you gave it; a removed one leaves.
- With several thermostats, the Climate page puts them on the Home heating card: one mode for the whole house (comfort, eco, away), everything off in one tap.
- A robot vacuum gets its own card on the home page. To clean one room at a time, link the rooms of its map to your areas: open the robot in Home Assistant, then its settings.
- With a CO₂, particle or VOC sensor, the Air quality card joins the home page and the Climate page. It says when to open the windows, when to close them, and when to run the purifier: give the sensors, the window contacts and the purifier the right area in Home Assistant, and it matches them. The Alerts card repeats its advice (*Say when a room needs air*, in its editor, turns that off).
- Its options (title, pages, rooms and entities to leave out) are behind the pencil, at the top right of the dashboard.
- Home Assistant can turn it into an ordinary dashboard (*Take control*) if one day you want to place each card yourself; it then stops following the house.
- By hand, in any empty dashboard's YAML editor, it is one line under `strategy`:

```yaml
strategy:
  type: custom:glasshaus
  # optional
  title: My home
  pages: [rooms, lights, climate, energy]
  hidden_areas: [garage]
  hidden_entities: [light.test_lamp]
```

### With the wizard

1. On any dashboard: *⋮ › Edit › Add card › **Glasshaus · Setup wizard***, then save.
2. Pick the rooms, name the dashboard, then **Create**.

It uses your areas and devices (*Settings › Areas*) to create a home page and one page per room, with the navigation bar.
To open a room on a picture of it, lit by its lamps, add the **Drawn room** card to its page and pick the area ([how it finds its objects](https://glasshaus.masiwan-labs.workers.dev/cards/room-scene/)).
On the page of a room, the devices leave out its name ("Living room motion" is "Motion") and its temperature is a curve.
A dashboard the wizard made before version 0.19 keeps its full names: create it again to get the short ones. The automatic dashboard changes by itself.
You need to be an administrator; otherwise the **YAML** button copies the configuration to paste by hand. Remove the card afterwards.

**Older dashboard** (all cards inside one "Layout" card): on the wizard's first screen, **Convert**
turns it into sections and keeps your cards and their settings.

### By hand, with the example dashboard

1. *Settings › Dashboards › Add › New dashboard from scratch*: title **My home**, icon `mdi:home`,
   **URL `my-home`** (required: the navigation bar uses `/my-home/...`).
2. In that dashboard: *⋮ › Edit › ⋮ › Raw configuration editor*, replace everything with `glasshaus-dashboard.yaml` (release), **Save**.

The 7 views show up: Home, Living room, Kitchen, Bedroom, Bathroom, Outside, Energy. All that's left is connecting your devices:
the example entity ids (`light.living_room_ceiling`…) are listed in `entities.txt` (release). For each one, rename your entity
(*Settings › Devices & services › Entities*) or replace the id in the raw configuration editor.
Each drawn room takes the id of an area (`area: living_room`): open it in the visual editor and pick yours.
A missing entity shows "Not found" without breaking anything; delete the block for what you don't have.

<a id="coming-from-mushroom"></a>

### Converting a dashboard

*Glasshaus › Dashboards › Convert a dashboard › **Convert*** creates a second dashboard beside yours, named "… · Glasshaus". It works for a dashboard made with Home Assistant's own cards, with Mushroom, or with both. Yours is only read, never changed. If the copy isn't for you, delete it in *Settings › Dashboards*.
You need to be an administrator. A dashboard written in a YAML file can be converted too.

**What is kept:** the pages and their addresses, the groups under your titles and their order, the names, the icons, the actions, and what shows or hides a card. Links between pages lead to the new dashboard. Cards that are under no title are sorted by theme. A page without a title gets a header, with its buttons beside it, and the lists are spread over columns of about the same height.

| Home Assistant | Becomes |
|---|---|
| Tile, button, light, entity, gauge, thermostat | Tile |
| Tile of a person | People, one card for all those of a group |
| Entities, glance | A heading and one tile per device; its links and buttons become chips |
| Sensor or history graph with a single curve | Graph, as a curve or as bars to suit the sensor |
| Button that opens the page of a room, area | Room |
| Button that does something else | Chips |
| Weather, media control, alarm panel | Weather, Media, Security |
| Calendar, to-do list | Calendar and tasks |
| Number, select, humidifier, update | Home Assistant's own tile, with its controls |
| Stacks, grids, conditional cards | Their cards, laid out by the page |

| Mushroom | Becomes |
|---|---|
| Light, cover, fan, climate, lock, entity | Tile |
| Person | People, one card for all those of a group |
| Media player | Media with its buttons, otherwise a tile |
| Vacuum, alarm | Robot vacuum, Security |
| Title | Header at the top of the page, otherwise a heading |
| Chips | Chips, in the header when it has room |
| Template that opens a page | Room, with the sensors its text reads |
| Template that shows an entity | Tile of that entity |
| Number, select, humidifier, update | Home Assistant's own tile, with its controls |

A *mini-graph-card* with a single sensor becomes a Graph too. Cards without an equivalent (map, markdown, picture, camera, several curves, other extensions…) are copied unchanged, with the glass of the theme. A page that has only these stays exactly as it is.

**What stays as it is**, and is listed after the conversion:

- an action Glasshaus doesn't have: another extension's pop-up, the voice assistant;
- a tile whose icon and card do two different things, or with controls Glasshaus doesn't have;
- in a list, the rows that only Home Assistant can show (an attribute, another extension's row): they stay together in a smaller list;
- a text worked out by a Mushroom template (`{% if … %}`), except the usual ones that show a state or count the lights;
- Mushroom's conditional and quick bar chips, and its cards written in the options of another card (*auto-entities*).

Keep Mushroom installed if some of its cards are in that list. **What is left out:** colours chosen by hand, a gauge's colour ranges included (the theme decides), the second line of a row, double taps, the switch above a list that turned everything on or off, and Mushroom's menu and back buttons, which Home Assistant has already.
A light or an outlet still turns on with one tap. A lock, a shutter, a script or a player that opened its details on a tap still does: nothing unlocks because the card changed.
A dashboard that builds itself (Home Assistant's own, *Mushroom Strategy*…) has no cards to convert: the automatic dashboard above does the same job.

### Rearranging

**In one tap:** *Glasshaus › Dashboards › Rearrange a dashboard › **Rearrange***. It sorts the cards by theme (Weather, My day, Rooms, Lights, Comfort, Security, Media, Household, Energy), each under its heading, and lines them up in even columns. Tiles without a height of their own take the *Compact* layout (thermostats and media players keep theirs), and the chips join the header, on its line when there is room. The other settings stay the same, and a group under a heading you wrote yourself stays together.
**Undo**, in the same place and on the same device, brings the layout before back, as long as the dashboard wasn't edited since. A page with something it can't carry over (a section with its own background, for instance) is left alone.

**By hand:** each page is a **sections view**. In edit mode (pencil):

- **move** a card: drag it, even into another section;
- **edit** it: tap it, the Glasshaus visual editor opens: thumbnails at the top pick a layout in one tap (Tile, Weather, Media, Navigation, Energy flow, People), the options are grouped in sections that fold, and lists are reordered by dragging their handle;
- **its width**: **Layout** tab;
- **a section**: handle at the top right;
- **the number of columns**: pencil next to the page name (one on a phone, up to four on a large screen).

The navigation bar sits in each view's footer.

## 5. Update

- **With the Marketplace:** it offers the update in *Settings*; accept it, **restart Home Assistant**, then reload the page.
  The cards and the themes are updated together.
- **By hand:** unpack the new `glasshaus.zip` over `/config/custom_components/glasshaus/`, then restart.

The notes of each [release](https://github.com/masiwan-labs/glasshaus/releases) list what's new.
In the mobile app, if nothing changes: *App settings › Troubleshooting › Reset frontend cache*.

## 6. Finishing touches (optional)

- **Full screen without the top bar**: built in, on one screen, with the [wall tablet mode](#wall-tablet). To choose it per dashboard instead: the *kiosk-mode* card (through HACS), with `kiosk_mode: { hide_header: true }` at the top of the configuration.
- **Weather background**: six drawings (sky, mountains, glass house, seaside, forest, city) that follow the weather and the sun,
  chosen in the weather card's editor (*Background*) or with `scene: house`.
- **Your own weather pictures**: photos in `/config/www/weather/`, then in the weather card
  `images: { sunny: /local/weather/sunny.jpg, sunny-night: /local/weather/night.jpg, rainy: /local/weather/rainy.jpg }`.
- **Device pictures** on tiles: `image: /local/devices/lamp.png` (PNG with a transparent background).
- **Animated gauges**: put a humidity, battery or solar power sensor in a *Tile* card, its level shows on the glass by itself.
  In the visual editor, *Gauge (sensors)* picks another one or none, and sets the value of a full gauge: for solar panels, their peak power in watts (`gauge_max: 6000`).
- **Home Assistant's own dialog**: "More options" link at the bottom of every details panel.
- **Blurred cards** (for a photo background): *Glasshaus › Appearance › Blur behind the cards*.
  By default only the floating bar, the live pill and the details panel are blurred: the blur is costly on old tablets.

## 7. Transit times (Île-de-France Mobilités)

The **Transport** card shows the next metros, RER, trains, trams or buses in the Paris region, in real time through the free **PRIM** portal.

### a. PRIM access key

1. Create an account on [prim.iledefrance-mobilites.fr](https://prim.iledefrance-mobilites.fr).
2. Generate a token in [Mon jeton API](https://prim.iledefrance-mobilites.fr/fr/mon-jeton-api), and keep it to yourself like a password.
3. If you are offered API subscriptions: "Prochains passages (requête unitaire)" and "Messages Info Trafic".

### b. "Ile de france Mobilite" integration

1. *Settings › Marketplace*, search for **Ile de france Mobilite** (author *droso-hass*), **Install**, restart.
2. *Settings › Devices & services › Add integration › Ile de france Mobilite*: paste the token,
   then pick the kind of transport, line, stop and direction.
3. Repeat for each line and direction.

Each line creates 4 departure sensors (`sensor.idfm_…_0` to `_3`) and a disruption sensor (`binary_sensor.idfm_…`),
updated every 3 minutes (except from 1:30 to 5:30 am); the card counts the minutes down in between.

### c. Set up the card

*Add card › Glasshaus · Transport*, or in the YAML of `glasshaus-transport-card`:

- the **first sensor** of each line (the one ending in `_0`) is enough, the next ones are found automatically;
- `line` (`"14"`, `"A"`, `"T3a"`, `"91"`…) picks the badge colour and shape;
- `walk_minutes` (walking time to the stop) shows "Leave in 3 min" and greys out departures you can no longer catch.

**One direction, several terminuses** (for example the RER C going south): pick the "any" direction in
the integration, then hide the other direction's terminuses with `exclude_destinations: [Pontoise, Montigny]`
("Hide these destinations" field of the form). The other way round, `destinations: […]` keeps only those.
Part of a name is enough, case and accents are ignored. Since the 4 sensors are shared between both directions,
pick a larger number of entities (8 for example) when adding the integration.

<details>
<summary>Without the integration: a REST sensor on PRIM</summary>

You need the stop id (*ZdA* column of [arrets-lignes](https://data.iledefrance-mobilites.fr/explore/dataset/arrets-lignes/table)).
In `/config/secrets.yaml`: `prim_api_key: your-token`, then in `configuration.yaml`:

```yaml
rest:
  # 43135: example, replace it with your stop's id
  - resource: https://prim.iledefrance-mobilites.fr/marketplace/stop-monitoring?MonitoringRef=STIF:StopArea:SP:43135:
    headers:
      apikey: !secret prim_api_key
    scan_interval: 120
    sensor:
      - name: PRIM Gare de Lyon
        value_template: "{{ value_json.Siri.ServiceDelivery.StopMonitoringDelivery[0].MonitoredStopVisit | count }}"
        json_attributes_path: "$.Siri.ServiceDelivery.StopMonitoringDelivery[0]"
        json_attributes: [MonitoredStopVisit]
recorder:
  exclude:
    entities: [sensor.prim_gare_de_lyon]   # too big for the history
```

In the card: `entity: sensor.prim_gare_de_lyon`, `line_ref: C01742` (*ID_Line* column of the
[line reference](https://data.iledefrance-mobilites.fr/explore/dataset/referentiel-des-lignes/table)) and
`destinations: [Marne-la-Vallée, Boissy]` to keep only one line and one direction.
</details>
