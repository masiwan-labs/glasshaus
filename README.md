<div align="center">

<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/brand/logo-180.png" alt="" width="96">

# Glasshaus

**The complete glass interface for Home Assistant.**<br>
Cards, themes, automatic dashboards and settings, in one install.

**English** · [Français](https://github.com/masiwan-labs/glasshaus/blob/main/README.fr.md)

[![Latest release](https://img.shields.io/github/v/release/masiwan-labs/glasshaus?label=release&color=7cc4ff)](https://github.com/masiwan-labs/glasshaus/releases/latest)
[![Checks](https://github.com/masiwan-labs/glasshaus/actions/workflows/checks.yml/badge.svg)](https://github.com/masiwan-labs/glasshaus/actions/workflows/checks.yml)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.9%2B-41bdf5?logo=homeassistant&logoColor=white)
![No dependencies](https://img.shields.io/badge/dependencies-none-success)
![Languages](https://img.shields.io/badge/languages-English%20%C2%B7%20Deutsch%20%C2%B7%20Espa%C3%B1ol%20%C2%B7%20Fran%C3%A7ais-7cc4ff)

<a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=masiwan-labs&amp;repository=glasshaus&amp;category=integration"><img align="absmiddle" alt="Install Glasshaus" src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/brand/button-install.png" height="46"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev"><img align="absmiddle" alt="Visit the website" src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/brand/button-website.png" height="46"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/demo/"><img align="absmiddle" alt="Try the live demo" src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/brand/button-demo.png" height="46"></a>

<a href="https://glasshaus.masiwan-labs.workers.dev/#day-night"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/showcase/day-night.webp" alt="The same dashboard from a sunny morning to the evening: the lamps come on in the drawn rooms and the battery takes over from the sun" width="100%"></a>
<sub>One dashboard, morning and evening. <a href="https://glasshaus.masiwan-labs.workers.dev/#day-night">Drag the line yourself on the website</a>.</sub>

</div>

## One install, the whole interface

- **[Cards](#the-cards)** for the lights, the heating, the music, the energy, the calendar… all set in a visual editor.
- **[Dashboards](#dashboards)** made from your rooms and devices, by a wizard or automatically.
- **[Themes](#themes):** twelve palettes, light and dark.
- **[Home Assistant itself](#home-assistant-in-glass)** in glass: sidebar, tabs, dialogs, notifications, and a mode for wall tablets.
- **One panel** in the sidebar to set it all, for the whole house or just for you.

Take it all, or only the cards: they also work with your current theme and dashboards.

## In action

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/demo-interactions.webp" alt="A tour of the home view, the header unfolded by a tap on its button, with the alerts, the day and the lights that are on, the living room opened from its card, a tap on the floor lamp in its picture, off then on again, a slide on its tile, a long press that opens its details panel where the brightness is fine-tuned, then back home" width="28.16%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/preview-desktop.png" alt="The dashboard on a computer" width="68.84%"></p>
<p align="center"><sub>The phone animation, and the same view on a large screen, in four columns.</sub></p>

The animation starts with a look around the home view and opens the living room from its card. Then, with a finger, right on the cards:

1. **Tap:** turns on or off (here the ceiling light). It also locks a lock, starts media…
2. **Slide** on a tile: sets the brightness, a shutter's position, the speed or the volume.
   `slider: false` turns this gesture off.
3. **Long press:** opens the glass details panel, made for the device: the weather hour by hour on a curve you slide along, the brightness of a lamp under your finger, a shutter you pull, the heating of the last 24 hours, today's places of a person, a list to tick…
   `hold_action: { action: native-more-info }` opens Home Assistant's own dialog instead.
4. **In the panel:** fine-tune the brightness, then close it.

Micro-animations stay subtle: a glow on what is on, a spinning fan, animated weather, humidity that ripples like water, a sun that turns with the solar production, warmth that rises in a thermostat while it heats.
They switch off when the device asks for reduced motion, or in *Glasshaus › Appearance* (for everyone) and *For me*.

## The cards

Tap a card to open its page: YAML example, every option and a configurator.

<!-- gallery:start -->
<!-- Generated from the card info files by "npm run gallery" (and by the "README images" workflow): do not edit by hand. -->
<h3 align="center">Home</h3>
<p align="center">
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/header/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/header.webp" alt="Header: The top of your home page in one low card: the greeting, the most important thing now and the day in two sentences; a tap unfolds the alerts, the whole day and the house in figures" title="Header" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/chips/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/chips.webp" alt="Chips: Summary chips (lights on, presence, temperatures…)" title="Chips" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/people/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/people.webp" alt="People: Who is home: presence, zone, time since arriving and phone battery" title="People" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/calendar/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/calendar.webp" alt="Calendar and tasks: Upcoming events as a list, a week or a month, bin day, and to-do lists you tick with a tap" title="Calendar and tasks" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/weather/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/weather.webp" alt="Weather: Illustrated weather (six backgrounds that change with the weather and the time of day), forecasts" title="Weather" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/heating/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/heating.webp" alt="Home heating: Every thermostat of the house on one card: comfort, eco or away for all of them, each room's temperature, and everything off in one tap" title="Home heating" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/air-quality/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/air-quality.webp" alt="Air quality: The air of each room, and what to do about it: open the window, close it, turn on the purifier" title="Air quality" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/security/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/security.webp" alt="Security: The alarm and its modes, and what is still open: doors, windows, locks and garage" title="Security" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/energy-flow/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/energy-flow.webp" alt="Energy flow: Live power between solar panels, grid, battery and home, with slowly flowing dots and self-sufficiency" title="Energy flow" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/appliances/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/appliances.webp" alt="Appliances: Washing machine, dryer and dishwasher: time left, program, and a notification when it is done" title="Appliances" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/alerts/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/alerts.webp" alt="Alerts: Alert banner: leaks, smoke, doors left open, unlocked locks, low batteries, devices that no longer answer, your own rules" title="Alerts" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/transport/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/transport.webp" alt="Transport: Next metro, RER, train, tram and bus departures (Île-de-France Mobilités), disruptions, walking time" title="Transport" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/nav/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/nav.webp" alt="Navigation: Floating navigation bar between views" title="Navigation" width="32%"></a>
</p>

<h3 align="center">Devices</h3>
<p align="center">
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/media/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/media.webp" alt="Media: Media player: title, artwork, position, controls, volume. Only the buttons the player knows are shown" title="Media" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/tile/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/tile.webp" alt="Tile: Tile for a light, lock, thermostat, shutter, outlet, sensor… A light that is on lights up its tile with its own colour (`light_glow: false` turns it off). A humidity, battery or solar power sensor shows its level on the glass: rippling water, a battery that fills up, a sun that turns with the production (`gauge: none` turns it off). The edge of a thermostat glows softly while it heats or cools." title="Tile" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/vacuum/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/vacuum.webp" alt="Robot vacuum: Robot vacuum: what it is doing, its battery, and a tap on a room to clean only that one" title="Robot vacuum" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/room-scene/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/room-scene.webp" alt="Drawn room: Drawn room: pick an area, and its lamps, shutters and television take their place in a picture that lights up with the real ones" title="Drawn room" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/room/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/room.webp" alt="Room: Room: temperature, humidity and quick buttons, on a glass that takes the colour of the lights that are on" title="Room" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/graph/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/graph.webp" alt="Graph: Value and history: bars for what is used up (power, energy, water), a curve for what goes up and down (temperature, humidity…), green, orange and red for the air (CO₂, particles…), or today over yesterday. Slide a finger on a curve to read any moment of it" title="Graph" width="32%"></a>
</p>

<h3 align="center">Setup</h3>
<p align="center">
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/setup/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/setup.webp" alt="Setup wizard: Setup wizard: detects rooms and devices, then creates a complete dashboard (home page + one page per room)" title="Setup wizard" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/cards/layout/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/layout.webp" alt="Layout: Responsive grid: 2 columns on mobile, 4 on a large screen" title="Layout" width="32%"></a>
</p>
<!-- gallery:end -->

And also:

- **Visual editor:** *Add card › Glasshaus · …* sets every option, lists included, offers layouts as thumbnails, and fills in what it can: picking the area of a Room card fills in its sensors and buttons
- **Glass lit by your lights:** a Room card takes the real colour of the lights that are on in the room, as strongly as they are bright; a light's tile takes its own colour too
- **Animated gauges:** the tile of a humidity, battery or solar power sensor shows its level on the glass: water, a battery that fills up, a sun
- **Actions:** `tap_action` and `hold_action` accept Home Assistant's actions: `toggle`, `more-info`, `navigate`, `perform-action`, `url`, `none`, and its `confirmation` option
- **No door opened by mistake:** unlocking a door, opening the garage or turning the alarm off without a code [asks first](docs/INSTALLATION.md#sensitive-actions)

**Your rooms, drawn:** pick an area, and the [Drawn room card](https://glasshaus.masiwan-labs.workers.dev/cards/room-scene/) puts its lamps, shutters and television in a picture, lit by the real colour of your lamps. Tap the floor lamp, and it lights up, in the picture and in the room. What your home does not have is not drawn, and a list in the editor corrects the rest.

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/showcase/drawn-rooms.webp" alt="Four drawn rooms in the evening: a living room with its floor lamp and the blue strip behind the television, a kitchen lit by the lamps of its island, a bedroom with its bedside lamp, and a bathroom with its mirror light and a warm towel rail" width="80%"></p>

**Graphs you can read with a finger:** a curve for the temperature, green, orange and red for the air, today over yesterday, or bars for the electricity. The [Graph card](https://glasshaus.masiwan-labs.workers.dev/cards/graph/) picks the drawing that suits the sensor, or you choose. Slide a finger along a curve: a glass bead gives the time and the value.

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/showcase/graphs.webp" alt="Four drawings of the Graph card: a temperature curve with a glass bead under the finger, the CO₂ in orange and red, today's consumption over yesterday's, and the electricity in bars" width="80%"></p>

## Dashboards

A complete dashboard without writing YAML:

- **Setup wizard:** it finds your rooms and devices, then creates a home page and one page per room, with its devices and its temperature curve. The result is yours to edit.
- **Automatic dashboard:** Home, Rooms, Lights, Climate and Energy, built from your house each time it opens. A new device appears by itself.

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/wizard.webp" alt="The setup wizard lists the rooms it found, each with a switch; beside it, the home page it creates: weather, calendar, rooms, heating, locks, media and vacuum" width="99%"></p>

**Rearrange:** a dashboard full of holes? *Glasshaus › Dashboards › **Rearrange*** sorts it by theme and lines it up in one tap, with Undo.

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/rearrange.webp" alt="Animation: a dashboard full of holes; a tap on Rearrange and the cards glide into three columns, sorted by theme" width="80%"></p>

**Already have a dashboard?** Made with Home Assistant's own cards, with Mushroom, or with both: *Glasshaus › Dashboards › **Convert*** makes a Glasshaus copy of it, with the same pages, groups and actions. The original stays as it is, beside it. [What each card becomes](docs/INSTALLATION.md#converting-a-dashboard)

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/mushroom.webp" alt="The same dashboard twice: in Mushroom cards, then in Glasshaus cards, with the same rooms, lights, comfort, family and media groups" width="99%"></p>

The wizard's dashboards are Home Assistant sections views: drag a card to move it, the *Layout* tab sets its width.
Prefer YAML? `glasshaus-dashboard.yaml`, attached to every [release](https://github.com/masiwan-labs/glasshaus/releases/latest), has 7 views ready to connect to your devices.

## Themes

Twelve palettes, each with a light and a dark look that follows the device's mode.

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/preview-themes.png" alt="A computer, a wall tablet and a phone, each with its own dashboard, in the Midnight, Sage and Dune themes" width="99%"></p>

<p align="center">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-midnight.png" alt="Glasshaus Midnight: blue and amber: bright day, deep night" width="49%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-graphite.png" alt="Glasshaus Graphite: black, white and nothing else" width="49%">
</p>
<p align="center">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-aurora.png" alt="Glasshaus Aurora: northern lights, green and violet" width="49%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-dune.png" alt="Glasshaus Dune: warm sand, late afternoon light" width="49%">
</p>
<p align="center">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-sage.png" alt="Glasshaus Sage: calm plant green" width="49%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-pastel.png" alt="Glasshaus Pastel: soft lavender" width="49%">
</p>
<p align="center">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-blossom.png" alt="Glasshaus Blossom: powder pink" width="49%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-sky.png" alt="Glasshaus Sky: powder blue" width="49%">
</p>
<p align="center">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-mint.png" alt="Glasshaus Mint: fresh mint green" width="49%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-coral.png" alt="Glasshaus Coral: vivid coral and pink" width="49%">
</p>
<p align="center">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-electric.png" alt="Glasshaus Electric: vivid blue and violet" width="49%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-citrus.png" alt="Glasshaus Citrus: vivid lemon and lime" width="49%">
</p>

Pick one for every device in *Glasshaus › Home Assistant › Theme for everyone*, or for one device in its profile.

## Home Assistant in glass

With a Glasshaus theme on, Home Assistant itself takes the same look: a floating glass sidebar, a header with no band and underlined tabs, glass dialogs and menus, rounder fields and buttons.
The **Glasshaus** panel, in the sidebar, sets it all for the whole house: accent colour, corners, blur, density, animations, the theme for everyone, the dashboard tabs as icons or text, and which parts of Home Assistant take the glass look.
In *For me*, each person picks their own language, animations, density and tabs, and a wall tablet gets a full-screen mode with a clock screen and a darker screen at night.

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/showcase/wall.webp" alt="A tablet on a sage green wall, above a bedside lamp and a cup of coffee: the weather, four rooms, the music and a few controls" width="80%"></p>

At the top of the dashboards, a small **live pill** shows what is going on: the washing machine and its time left, a timer, the music, a door left open. A tap opens it with its buttons, a swipe goes to the next thing, and it goes away when nothing is.

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/pill.webp" alt="The live pill at the top of a dashboard, open on the dishwasher: 42 minutes left, a progress bar and a button to be told when it is done" width="99%"></p>

**Talk to your home**: touch the microphone beside the navigation bar and say "turn off all the lights" or "is the garage closed?". The bar opens, writes what it heard, shows what changed and offers to undo it. It uses Home Assistant's own voice assistant, and nothing listens until you touch it. [What it needs](docs/INSTALLATION.md#the-voice-command)

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/voice-film.webp" alt="The voice command on a phone: a touch on the microphone, the bar listens and writes “Turn off all the lights”, the lights go out, then Undo brings them back" width="460"></p>

**Glass notifications** slide in at the top of every open screen, wall tablets included: a machine has finished, someone rings, a leak, a room to air. Your automations can show their own with the action `glasshaus.notify`.

**The top of your home in one card**: a greeting, the most important thing now, and the day in two sentences. A tap unfolds the rest: the alerts with their buttons, the **summary of the day**, and the house in figures (the lights on, who is home). The summary says "It is raining, and the bedroom window is open", "Bins to take out tonight", "All is quiet at home". Fixed rules, no artificial intelligence, nothing leaves your home. It tells the day; the alerts tell what is wrong, the live pill what is going on. [Who says what](docs/INSTALLATION.md#who-says-what)

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/home.webp" alt="The home page on a phone, in three steps: the header closed, with an alert and two sentences of the day, the header unfolded with the alerts, the day and the house in figures, then the weather window with its curve and its hours" width="99%"></p>

**A house check-up** in the panel: the batteries to change, the devices that no longer answer, and those without a room, which one tap puts in the right place. On your dashboards, the Alerts card tells you when there is something to look at. [How it works](docs/INSTALLATION.md#the-house-check-up)

**Alerts on your phone**, even when Home Assistant is open nowhere: a leak, smoke or gas, a room to air, the doorbell, a machine that has finished, a door left open. Each person [picks theirs](docs/INSTALLATION.md#alerts-on-your-phone) in the Glasshaus panel.

<p align="center">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/panel.webp" alt="The Glasshaus panel, Appearance tab: accent colour, corners, blur, density, animations and a live preview, beside Home Assistant's sidebar in glass" width="49%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/panel-interface.webp" alt="The Glasshaus panel, Home Assistant tab: the theme for everyone, the dashboard tabs and what the live pill shows" width="49%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/tablet.webp" alt="The clock screen of a wall tablet: the time, the date and the weather outside" width="49%">
</p>

## Installation

The button opens Glasshaus in the Marketplace of your Home Assistant: one download brings the whole interface.

<p><a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=masiwan-labs&amp;repository=glasshaus&amp;category=integration"><img align="absmiddle" alt="Install Glasshaus" src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/brand/button-install.png" height="46"></a></p>

1. **Download:** click **Install Glasshaus** above, pick your Home Assistant, then **Download** and restart Home Assistant. Or by hand: in *Settings › Marketplace*, **Add from link**: `masiwan-labs/glasshaus` (type **Integration**).
2. **Add it:** *Settings › Devices & services › Add integration › **Glasshaus***. Nothing to configure: it adds the cards to your dashboards and installs the themes.
3. Add the **Glasshaus · Setup wizard** card: it creates a complete dashboard from your rooms and devices, without YAML.
   Or, in the Glasshaus panel, create the **automatic dashboard**: Home, Rooms, Lights, Climate and Energy, always up to date with your house.

The [installation guide](https://github.com/masiwan-labs/glasshaus/blob/main/docs/INSTALLATION.md) covers each step, the example dashboard and updates.

## Languages

The cards, the settings panel and the alerts on your phone follow Home Assistant's language: **English**, **French**, **German** or **Spanish** (English for any other).
That covers the cards, their visual editor, the details panel and the setup wizard.
Each person can also pick the cards' language for themselves in *Glasshaus › For me*.
Want another language? See [Adding a language](https://github.com/masiwan-labs/glasshaus/blob/main/CONTRIBUTING.md#languages).

## Demo without Home Assistant

- **Online:** [the demo](https://glasshaus.masiwan-labs.workers.dev/demo/): made-up data, twelve themes, mobile or desktop, everything reacts to touch
- **Setup wizard:** [try it on a made-up home](https://glasshaus.masiwan-labs.workers.dev/demo/?assistant)
- **Offline:** `glasshaus-demo.html`, attached to every release, opens in any browser

## FAQ

- **Do I need to write YAML?** No. The setup wizard or the automatic dashboard builds it and the visual editor sets every option.
- **Does it work with the default Home Assistant theme?** Yes. The cards stay readable with any theme; the Glasshaus themes add the glass background.
- **Mobile, tablet, computer?** All three. Views go from one column on a phone to four on a large screen.
- **Is my data sent anywhere?** No. The cards only talk to your Home Assistant, in your browser. They make no other request: even the Manrope font is included in the file, so they look the same without internet.

## Contributing

- A bug: **Report a problem**, in the Glasshaus panel (*About* tab), opens the form with your versions already filled in.
- An idea, or a bug without the panel: [open an issue](https://github.com/masiwan-labs/glasshaus/issues/new/choose).
- Changing the code, adding a card or a language: [CONTRIBUTING.md](https://github.com/masiwan-labs/glasshaus/blob/main/CONTRIBUTING.md).
- Automatic checks and tasks: [docs/AUTOMATION.md](https://github.com/masiwan-labs/glasshaus/blob/main/docs/AUTOMATION.md).

## License

[MIT](https://github.com/masiwan-labs/glasshaus/blob/main/LICENSE): free to use, change and share, as long as the copyright notice stays.

Made with care by [masiwan-labs](https://github.com/masiwan-labs). If Glasshaus makes your home nicer, a ⭐ on the repository helps others find it.
