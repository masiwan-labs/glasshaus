## ✅ Real Home Assistant 2026.12.4

| | Check | Details |
|---|---|---|
| ✅ | Button with an empty or "unknown" field: main version | field "unknown" → Glasshaus downloaded: Version 0.19.0+723f1d8. Restart Home Assistant to use it (Settings › System › ⏻ › Restart Home Assistant), then reload the page. If Glasshaus is not yet in Settings › Devices & services, add it there after the restart (Add integration › Glasshaus): only needed the first time. |
| ✅ | "Install version" button downloads the integration | 0.19.0+723f1d8 unpacked into custom_components/glasshaus |
| ✅ | Earlier test files removed by the button | themes/glasshaus-themes.yaml |
| ✅ | Glasshaus integration added | create_entry, loaded |
| ✅ | Glasshaus can only be added once | single_instance_allowed |
| ✅ | Glasshaus themes installed by the integration | 12 themes, in themes/glasshaus/ |
| ✅ | One dashboard resource, set by the integration | /glasshaus-files/590c315778f3/glasshaus.js |
| ✅ | No Glasshaus repair to make | none |
| ✅ | Glasshaus panel in the sidebar | 6 tabs |
| ✅ | A house setting applies at once | #e46fa8, 12px |
| ✅ | Home Assistant's interface in glass with a Glasshaus theme | styled: ha-drawer, ha-dropdown, ha-sidebar, ha-tab, hass-tabs-subpage, home-assistant-main; all parts on |
| ✅ | The theme is there even when Home Assistant answers in the wrong order | configuration held back: true; theme applied: true |
| ✅ | Sidebar scroll bar: thin, shown while scrolling, then hidden | while scrolling: shown; at rest: hidden; browser bar: none |
| ✅ | Sidebar and settings clear of the phone's status bar | status bar 68 px; title 90 to 109 in a header ending at 133; settings bar at 68 |
| ✅ | Same title bar, gap and fade on every page | settings, tools, to-do lists and the Glasshaus panel |
| ✅ | Bottom bar of an update's dialog hides the text under it | background: rgb(238, 241, 246) |
| ✅ | A part of the interface can be turned off | styled: ha-dropdown, ha-tab, hass-tabs-subpage |
| ✅ | Home Assistant's own interface with its default theme | styled: nothing |
| ✅ | Cards loaded by the integration's resource | glasshaus.js 0.19.0 |
| ✅ | Test dashboard (14 cards) without card errors | 11 kinds of Glasshaus cards shown |
| ✅ | Graph card draws the real history | 3%, 3%, 3%, 3%, 3%, 3%, 3%, 3%, 3%, 3%, 75%, 100% |
| ✅ | View tabs: "auto" | icon, icon, icon, icon |
| ✅ | View tabs: "icons" | icon, icon, icon, icon |
| ✅ | View tabs: "text" | "Home", "Living room", "Lights", "Rooms" |
| ✅ | View tabs: "both" | icon+"Home", icon+"Living room", icon+"Lights", icon+"Rooms" |
| ✅ | View tabs: a person's choice wins over the house's | Home, Living room, Lights, Rooms |
| ✅ | View tabs: "text" still applies after a while on a page without tabs | 0 tabs on the sub-view, then Home, Living room, Lights, Rooms |
| ✅ | Density: "compact" | gap 6px, card padding 11.2px |
| ✅ | Density: "normal" | gap 8px, card padding 14px |
| ✅ | Density: "airy" | gap 14px, card padding 16.1px |
| ✅ | Wall tablet: dashboard without header and sidebar | sidebar hidden, header hidden |
| ✅ | Wall tablet: the settings keep the header and sidebar | sidebar shown |
| ✅ | Wall tablet: clock screen, a touch brings the dashboard back and does nothing else | clock "14:00", gone after a touch, light on → on |
| ✅ | Wall tablet: ?glasshaus_tablet=off brings everything back | sidebar shown, header shown |
| ✅ | Report a problem: the form gets the real versions | bug.yml · 0.19.0 · 2026.12.4 · Glasshaus Midnight (dark) · Linux, Chrome 161 |
| ✅ | Appliances found by themselves (plug and connected) | Appliances 2 running Washing machine Running Dishwasher 42 min left ends at 09:57 |
| ✅ | "Notify me when it's done": sent once when the appliance finishes | bell on, Dishwasher Done · just now; notification: Dishwasher: Dishwasher: it's done. |
| ✅ | Smart plug: finished once its power stayed low | Washing machine: Washing machine: it's done. |
| ✅ | Robot vacuum: the way to link its rooms is shown while none is | Demo vacuum 0 ground floor Docked Clean everywhere To clean one room at a time, link the robot's rooms to your areas in its settings. |
| ✅ | Robot vacuum: rooms linked in its settings show up by themselves | Demo vacuum 0 ground floor Docked Clean everywhere Tap a room to clean it Several Vacuum lounge Vacuum kitchen |
| ✅ | Robot vacuum: a tap on a room cleans it | Demo vacuum 0 ground floor Cleaning · Vacuum kitchen Pause Tap a room to clean it Several Vacuum lounge Vacuum kitchen |
| ✅ | Robot vacuum: back to its dock | Demo vacuum 0 ground floor Returning to dock Clean everywhere Tap a room to clean it Several Vacuum lounge Vacuum kitchen |
| ✅ | Robot vacuum: several rooms cleaned together | Demo vacuum 0 ground floor Cleaning · Vacuum lounge, Vacuum kitchen Pause Tap a room to clean it Several Vacuum lounge Vacuum kitchen |
| ✅ | Robot vacuum: a second robot, with its sensors on one device | 8 helpers |
| ✅ | Robot vacuum: surface, time and progress of the run, care due | Basement Floor Wet Dusty Cleaning 18 m² · 24 min Dirty water tank full Filter to replace Pause |
| ✅ | Robot vacuum: its map unfolds in the card | 192 px |
| ✅ | Robot vacuum: suction and wear in its details panel | Cleaning Basement Floor Wet Dusty Pause Return to dock Suction Quiet Turbo Care Filter Due Main brush 120 h left Changed just now More options |
| ✅ | Live pill: not there when nothing is going on | no pill |
| ✅ | Live pill: in the header when there is room | Pasta 5:00, pill 19-69 in header 14-74, cards moved 0 px |
| ✅ | Live pill: below the header on a phone, nothing covered | header ends at 74, pill 80-130, cards from 168 |
| ✅ | Live pill: never over the header while a page opens | 0 of 16 looks over the header |
| ✅ | Live pill: a tap opens it, +1 min and Pause act | Pasta 5:53 , then Pasta 5:53 · Paused  |
| ✅ | Live pill: a green tick when a timer ends, then gone | Pasta Time's up, then gone |
| ✅ | Live pill: a leak after its notification, "Remind me in 10 min" puts it aside | with the notification: Pasta 4:59; closed: Water leak detected Under the sink · just now +1; then Pasta 4:58 |
| ✅ | Live pill: no alert on a page with an Alerts card, back on the others | with the card: Pasta 4:56; without: Water leak detected Under the sink · just now +1 |
| ✅ | Live pill: turned off in the panel's settings | no pill |
| ✅ | Voice command: the microphone beside the bar, nothing covered | home: bar ends at 252, microphone 260-324, bottoms 828 and 828; floating: bar ends at 252, microphone 260-324, bottoms 844 and 844 |
| ✅ | Voice command: without a bar, at the bottom right | 332, 780 |
| ✅ | Voice command: a spoken sentence acts, the card lights up | I'm listening… → Turned off the light Ceiling Lights off Undo OK; 48000 bytes of sound, peak 29478; light off; lit: light.ceiling_lights |
| ✅ | Voice command: "Undo" gives the light its brightness back | on, brightness 120 |
| ✅ | Voice command: a question gets its answer and its action | No, open Kitchen Window open Leave it Close → closed, Done Kitchen Window closed Undo OK |
| ✅ | Voice command: a sentence it does not understand changes nothing, and can be written | Sorry, I couldn't understand that “purple bicycle seventeen” Nothing has changed. Write Try again → Turned off the light Kitchen Lights off Undo OK, light off |
| ✅ | Voice command: a script named in a longer sentence, its devices listed and undone | Started Ceiling Lights 20% · Kitchen Lights off Undo OK; then on and 200 |
| ✅ | Voice command: in French, "le rideau du salon est-il fermé ?" | Non Rideau du salon open Leave it Close / Éteint 5 devices changed Undo OK |
| ✅ | Voice command: without speech-to-text or without a secure address, it says why and can be written | Home Assistant has no speech-to-text yet: add it in Settings › Voice assistants. You can write instead. / The browser only opens the microphone on a secure address (https). You can write instead. |
| ✅ | Voice command: gone in edit mode and when turned off in the panel | editing: false, turned off: false, bar centred on 206 |
| ✅ | Notifications: glasshaus.notify on every open page | Bins They go out tonight / Bins They go out tonight |
| ✅ | Notifications: same tag replaces, glasshaus.dismiss removes | 1 on screen (Bins are out), then none |
| ✅ | Notifications: refused without a message | invalid_format |
| ✅ | Notifications: the doorbell, over the wall tablet's clock | Someone is at the door Front door, on top: glasshaus-toasts |
| ✅ | Notifications: a leak stays until it is over | Water leak detected Under the sink · 2 d ago, then gone |
| ✅ | Notifications: off on one device only | Hello / nothing |
| ✅ | Heating: Eco for every thermostat, by preset or by temperature | ecobee heat_cool 21–24 eco, heatpump heat 19, hvac cool 21 |
| ✅ | Heating: two quick taps on + for one room | ecobee heat_cool 21–24 eco, heatpump heat 20, hvac cool 21 |
| ✅ | Heating: everything off, then back on as it was | ecobee off 21–24 eco, heatpump off 20, hvac off 21; then ecobee heat_cool 21–24 eco, heatpump heat 20, hvac cool 21 |
| ✅ | Security: an unlocked door is locked from the card | lock.kitchen_door: locked |
| ✅ | Security: the alarm is turned on, then off with its code | arming, then disarmed |
| ✅ | Sensitive actions: unlocking asks first, "Cancel" changes nothing | cancelled: locked; confirmed: unlocked; locked again without a question: locked |
| ✅ | Sensitive actions: the "confirmation" option of an action | off, cancelled: off, confirmed: on |
| ✅ | Sensitive actions: turned off for the house, a tap unlocks at once | unlocked |
| ✅ | Security: in the language of Home Assistant (de) | Sicherheit |
| ✅ | Security: in the language of Home Assistant (es) | Seguridad |
| ✅ | House check-up: the Alerts card tells it and opens the tab | 1 device no longer answers Hall Window → /glasshaus?tab=checkup |
| ✅ | House check-up: a low battery, a silent device, a device without a room | battery 1, silent 1, no room 1 |
| ✅ | House check-up: one tap gives the room, Undo takes it back | room given, taken back |
| ✅ | House check-up: a silent device ignored, then watched again | ignored, watched again |
| ✅ | Air quality: good air asks for nothing | Air quality Study · Good CO₂ 650 ppm · Good PM2.5 5 µg/m³ · Good |
| ✅ | Air quality: stale air, open the window | Air quality Study · Poor Open the window Study · CO₂ 1,320 ppm · 10 minutes are enough CO₂ 1,320 ppm · Poor PM2.5 5 µg/m³ · Good |
| ✅ | Air quality: the notification, only where the card is not | Study CO2: open the window CO₂ 1,320 ppm · 10 minutes are enough |
| ✅ | Air quality: window open, the advice follows | Air quality Study · Poor Window open, the air is clearing Study · CO₂ 1,320 ppm CO₂ 1,320 ppm · Poor PM2.5 5 µg/m³ · Good |
| ✅ | Air quality: particles, the button turns the purifier on | Air quality Study · Poor The purifier is cleaning the air Study · PM2.5 60 µg/m³ CO₂ 650 ppm · Good PM2.5 60 µg/m³ · Poor |
| ✅ | Alerts on the phone: without a phone, the panel says how to add one | Alerts on your phone Sent by Home Assistant itself, even when nothing is open. Only for you, saved at once. No phone found for your account. Install the Home Assistant app on it, sign in with this account, allow notifications, then reload this page. Get the app Send me the important alerts |
| ✅ | Alerts on the phone: turned on in the panel, a test arrives | phone registered: 201; 5 switches on; received: It works |
| ✅ | Alerts on the phone: told of every machine, the bell leaves its card | offered: false with the machines on, true without |
| ✅ | Alerts on the phone: a leak, with no page of this person needed | [{"message":"Under the sink","title":"Water leak detected","data":{"tag":"glasshaus-danger:binary_sensor.sink_leak","url":"/?more-info-entity-id=binary_sensor.sink_leak","clickAction":"/?more-info-entity-id=binary_sensor.sink_leak","priority":"high","channel":"alarm_stream","push":{"sound":{"name":"default","critical":1,"volume":1},"interruption-level":"critical"}},"push_token":"x","registration_info":{"app_id":"test","app_version":"1","webhook_id":"b60d4e62bf799e07c16482f9b46f538201d2484b81246d496edaa7bd79de2595","os_version":"16"}}] |
| ✅ | Phone: nobody asked, nothing sent | nothing sent |
| ✅ | Phone: turned on during a leak: said | Water leak detected / Sink |
| ✅ | Phone: a detector that flickers: one danger | nothing sent |
| ✅ | Phone: a new leak: said again | Water leak detected / Sink |
| ✅ | Phone: a door closed in time | nothing sent |
| ✅ | Phone: a door left open | Back door is open / for 0.01 min |
| ✅ | Phone: closed: the message leaves the phone | clear glasshaus-open:binary_sensor.door |
| ✅ | Phone: bad air for a moment | nothing sent |
| ✅ | Phone: bad air that lasts | Bedroom: open the window / CO₂ 1,300 ppm · 10 minutes are enough |
| ✅ | Phone: around the limit: not said again | nothing sent |
| ✅ | Phone: good again: the message leaves | clear glasshaus-air:sensor.co2 |
| ✅ | Phone: at night: nobody is woken up | nothing sent |
| ✅ | Phone: in the morning, if it is still needed | Bedroom: open the window / CO₂ 1,300 ppm · 10 minutes are enough |
| ✅ | Phone: carbon monoxide at night: at once | Carbon monoxide, open the windows and get out / Boiler · CO 60 ppm |
| ✅ | Phone: told of every machine: the bell is not offered | True |
| ✅ | Phone: a pause in the cycle: not done yet | nothing sent |
| ✅ | Phone: a machine on a smart plug is done | Washing machine / Washing machine: it's done. |
| ✅ | Phone: a short spike is not a cycle | nothing sent |
| ✅ | Phone: asked with the bell too: one message | Bell / done |
| ✅ | Phone: a connected machine is done | Dryer / Dryer: it's done. |
| ✅ | Phone: only to those who may see the detector | me |
| ✅ | Phone: each in their language | Fumée détectée / Cuisine / Smoke detected / Cuisine |
| ✅ | Phone: the doorbell, once per ring | Quelqu'un sonne à la porte / Porte / Someone is at the door / Porte |
| ✅ | Phone: after a restart: what was said is not said again | nothing sent |
| ✅ | Phone: turned off: nothing any more | nothing sent |
| ✅ | No card with errors, in every theme and format | 26 looks, 12 themes |
| ✅ | Calendar card: events, bin day and list | Calendar Saturday 2 January Bins out tonight: Recycling 3 Sun Recycling All day 4 Mon Dentist 09:15 – 09:45 · Dr Martin Groceries 2 Milk Bread |
| ✅ | To-do list: tick an item, add another | Milk completed, Bread needs_action, Coffee needs_action; card: Groceries 2 Bread Coffee 1 ticked item |
| ✅ | Summary of the day: bins and task of the day, opened with +, one sentence opens the list | Bins to take out tonight To do today: water the plants Show less; opened |
| ✅ | Summary and Alerts card: rain with a window open is told once, by the alert | alert: Trial window is open It is raining · for 0 min; header: Good morning, Alex My home Future Event in 22 min To do today: water the plants High of 22° today 5 updates available |
| ✅ | The capsule at the top: a tap unfolds the alerts, with their reason; an icon unfolds its list, a line opens the device | summary: 22° outside rainy Future Event in 22 min To do today: water the plants High of 22° today +1; lamp opened |
| ✅ | Tile: a tap turns the light on/off | off → on |
| ✅ | Tile: dragging sets the brightness | brightness — → 191 |
| ✅ | Tile: + raises the thermostat setpoint | 21 °C → 21.5 °C |
| ✅ | Room: a quick button turns on/off | off → on |
| ✅ | Media: play/pause | playing → paused |
| ✅ | Long press: opens the details panel | Glasshaus panel opened |
| ✅ | Navigation: a button changes page | /config/dashboard |
| ✅ | Automatic dashboard: created from the panel in one tap | {"strategy":{"type":"custom:glasshaus"}}; rooms: Kitchen, Living Room, Other devices; pages: Home page, Rooms, Lights, Climate, Energy |
| ✅ | Automatic dashboard: Rooms, Lights, Climate, Energy and a room | rooms: 3 rooms, 0 tiles, 0 graphs; lights: 0 rooms, 6 tiles, 0 graphs; climate: 0 rooms, 20 tiles, 0 graphs; energy: 0 rooms, 1 tiles, 1 graphs; kitchen: 0 rooms, 1 tiles, 0 graphs |
| ✅ | Automatic dashboard: a device given a room appears by itself, page left open | light.office_rgbw_lights: not there, then there |
| ✅ | Automatic dashboard: pages, rooms and entities can be left out | pages: Home page, Rooms, Lights; 3 lights |
| ✅ | Rearrange: a scattered dashboard sorted by theme and lined up in one tap, then undone | gap between two cards: -357 px, then 32 px; header: 361 px, then 1032 px; three compact lights on a row: true; undone: true |
| ✅ | Mushroom dashboard: a Glasshaus copy in one tap, the original untouched | original untouched: true; 2 rooms, 4 tiles, 0 broken cards on the first page |
| ✅ | Dashboard with Home Assistant's own cards: a Glasshaus copy in one tap, the original untouched | original untouched: true; 0 rooms, 9 tiles, 0 broken cards on the first page |
| ✅ | Automatic dashboard: its options in Home Assistant's editor | 4 fields drawn |
| ✅ | "Add card": search "Glasshaus" | all 21 Glasshaus cards are offered |
| ✅ | Editor layouts: a thumbnail sets the card's layout | 15 cards with layouts, last layout picked in each |
| ✅ | Visual editor of each card: opens, previews, saves | 21 cards added through the editor |
| ✅ | Setup wizard: no theme on the views, theme for everyone offered | 0 themed views; theme for everyone "default": button opens the tab "Home Assistant" |
| ✅ | Setup wizard: steps, creation, opening | "My home" (/my-home): 3 views, 12 kinds of Glasshaus cards shown |
| ✅ | Readability: no unreadable text | 2346 texts measured on 95 screens |
| ✅ | Browser console has no Glasshaus-related error |  |

**Readability**: contrast of each text against what is really behind it (1 to 21; below 1.5: unreadable, the check fails; below 3: weak, to watch).

| Theme | Texts measured | Unreadable | Weak |
|---|---|---|---|
| Midnight (dark) | 196 | 0 | 2 |
| Midnight (light) | 228 | 0 | 6 |
| Graphite (dark) | 69 | 0 | 1 |
| Graphite (light) | 69 | 0 | 2 |
| Aurora (dark) | 69 | 0 | 1 |
| Aurora (light) | 69 | 0 | 2 |
| Dune (dark) | 69 | 0 | 1 |
| Dune (light) | 69 | 0 | 2 |
| Sage (dark) | 69 | 0 | 1 |
| Sage (light) | 69 | 0 | 2 |
| Pastel (dark) | 69 | 0 | 1 |
| Pastel (light) | 69 | 0 | 2 |
| Blossom (dark) | 69 | 0 | 1 |
| Blossom (light) | 69 | 0 | 2 |
| Sky (dark) | 69 | 0 | 1 |
| Sky (light) | 69 | 0 | 2 |
| Mint (dark) | 69 | 0 | 1 |
| Mint (light) | 69 | 0 | 2 |
| Coral (dark) | 69 | 0 | 1 |
| Coral (light) | 69 | 0 | 2 |
| Electric (dark) | 69 | 0 | 1 |
| Electric (light) | 69 | 0 | 2 |
| Citrus (dark) | 69 | 0 | 1 |
| Citrus (light) | 69 | 0 | 2 |
| HA theme (light) | 202 | 0 | 5 |
| HA theme (dark) | 202 | 0 | 3 |

<details><summary>Weak texts, to watch (48)</summary>

- "Mon" (2.51) in glasshaus-weather-card › span, Midnight (dark)
- "Mon" (2.32) in glasshaus-weather-card › span, Midnight (dark)
- "Mon" (2.51) in glasshaus-weather-card › span, Midnight (light)
- "Cooling" (2.63) in ha-state-control-climate-temperature › p.label, Midnight (light)
- "Mon" (2.32) in glasshaus-weather-card › span, Midnight (light)
- "Cooling" (2.54) in ha-state-control-climate-temperature › p.label, Midnight (light)
- "Mon" (2.51) in glasshaus-weather-card › span, Graphite (dark)
- "Mon" (2.51) in glasshaus-weather-card › span, Graphite (light)
- "Cooling" (2.65) in ha-state-control-climate-temperature › p.label, Graphite (light)
- "Mon" (2.51) in glasshaus-weather-card › span, Aurora (dark)
- "Mon" (2.52) in glasshaus-weather-card › span, Aurora (light)
- "Cooling" (2.64) in ha-state-control-climate-temperature › p.label, Aurora (light)
- "Mon" (2.51) in glasshaus-weather-card › span, Dune (dark)
- "Mon" (2.52) in glasshaus-weather-card › span, Dune (light)
- "Cooling" (2.52) in ha-state-control-climate-temperature › p.label, Dune (light)
- "Mon" (2.51) in glasshaus-weather-card › span, Sage (dark)
- "Mon" (2.51) in glasshaus-weather-card › span, Sage (light)
- "Cooling" (2.47) in ha-state-control-climate-temperature › p.label, Sage (light)
- "Mon" (2.51) in glasshaus-weather-card › span, Pastel (dark)
- "Mon" (2.51) in glasshaus-weather-card › span, Pastel (light)
- "Cooling" (2.16) in ha-state-control-climate-temperature › p.label, Pastel (light)
- "Mon" (2.51) in glasshaus-weather-card › span, Blossom (dark)
- "Mon" (2.52) in glasshaus-weather-card › span, Blossom (light)
- "Cooling" (2.59) in ha-state-control-climate-temperature › p.label, Blossom (light)
- "Mon" (2.51) in glasshaus-weather-card › span, Sky (dark)
- "Mon" (2.51) in glasshaus-weather-card › span, Sky (light)
- "Cooling" (2.63) in ha-state-control-climate-temperature › p.label, Sky (light)
- "Mon" (2.51) in glasshaus-weather-card › span, Mint (dark)
- "Mon" (2.52) in glasshaus-weather-card › span, Mint (light)
- "Cooling" (2.65) in ha-state-control-climate-temperature › p.label, Mint (light)
- "Mon" (2.51) in glasshaus-weather-card › span, Coral (dark)
- "Mon" (2.51) in glasshaus-weather-card › span, Coral (light)
- "Cooling" (2.51) in ha-state-control-climate-temperature › p.label, Coral (light)
- "Mon" (2.51) in glasshaus-weather-card › span, Electric (dark)
- "Mon" (2.51) in glasshaus-weather-card › span, Electric (light)
- "Cooling" (2.5) in ha-state-control-climate-temperature › p.label, Electric (light)
- "Mon" (2.51) in glasshaus-weather-card › span, Citrus (dark)
- "Mon" (2.51) in glasshaus-weather-card › span, Citrus (light)
- "Cooling" (2.64) in ha-state-control-climate-temperature › p.label, Citrus (light)
- "Mon" (2.52) in glasshaus-weather-card › span, HA theme (light)
- "Cooling" (2.77) in ha-state-control-climate-temperature › p.label, HA theme (light)
- "Add" (2.85) in ha-selector-object › ha-button, HA theme (light)
- "Mon" (2.39) in glasshaus-weather-card › span, HA theme (light)
- "Mon" (2.51) in glasshaus-weather-card › span, HA theme (dark)
- "Mon" (2.39) in glasshaus-weather-card › span, HA theme (dark)
- "now 22°" (2.91) in glasshaus-tile-card › div.lbl, HA theme (dark)
- "-28" (2.82) in glasshaus-weather-card › span, Midnight (light)
- "-26" (2.73) in glasshaus-weather-card › span, Midnight (light)

</details>
