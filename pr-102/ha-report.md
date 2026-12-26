## ✅ Real Home Assistant 2026.12.3

| | Check | Details |
|---|---|---|
| ✅ | Button with an empty or "unknown" field: main version | field "unknown" → Glasshaus downloaded: Version 0.7.0+5c21fe5. Restart Home Assistant to use it (Settings › System › ⏻ › Restart Home Assistant), then reload the page. If Glasshaus is not yet in Settings › Devices & services, add it there after the restart (Add integration › Glasshaus): only needed the first time. |
| ✅ | "Install version" button downloads the integration | 0.7.0+4eccc6a unpacked into custom_components/glasshaus |
| ✅ | Earlier test files removed by the button | themes/glasshaus-themes.yaml |
| ✅ | Glasshaus integration added | create_entry, loaded |
| ✅ | Glasshaus can only be added once | single_instance_allowed |
| ✅ | Glasshaus themes installed by the integration | 4 themes, in themes/glasshaus/ |
| ✅ | One dashboard resource, set by the integration | /glasshaus-files/4a254ab661ff/glasshaus.js |
| ✅ | No Glasshaus repair to make | none |
| ✅ | Glasshaus panel in the sidebar | 5 tabs |
| ✅ | A house setting applies at once | #e46fa8, 12px |
| ✅ | Home Assistant's interface in glass with a Glasshaus theme | styled: ha-drawer, ha-dropdown, ha-sidebar, ha-tab, hass-tabs-subpage, home-assistant-main; all parts on |
| ✅ | A part of the interface can be turned off | styled: ha-dropdown, ha-tab, hass-tabs-subpage |
| ✅ | Home Assistant's own interface with its default theme | styled: nothing |
| ✅ | Cards loaded by the integration's resource | glasshaus.js 0.7.0 |
| ✅ | Test dashboard (14 cards) without card errors | 11 kinds of Glasshaus cards shown |
| ✅ | No card with errors, in every theme and format | 7 themes × 2 formats |
| ✅ | Tile: a tap turns the light on/off | on → off |
| ✅ | Tile: dragging sets the brightness | brightness 180 → 255 |
| ✅ | Tile: + raises the thermostat setpoint | 21 °C → 21.5 °C |
| ✅ | Room: a quick button turns on/off | on → off |
| ✅ | Media: play/pause | playing → paused |
| ✅ | Long press: opens the details panel | Glasshaus panel opened |
| ✅ | Navigation: a button changes page | /config/dashboard |
| ✅ | "Add card": search "Glasshaus" | all 14 Glasshaus cards are offered |
| ✅ | Editor layouts: a thumbnail sets the card's layout | 6 cards with layouts, last layout picked in each |
| ✅ | Visual editor of each card: opens, previews, saves | 14 cards added through the editor |
| ✅ | Setup wizard: no theme on the views, theme for everyone offered | 0 themed views; theme for everyone "default": button opens the tab "Home Assistant" |
| ✅ | Setup wizard: steps, creation, opening | "My home" (/my-home): 2 views, 8 kinds of Glasshaus cards shown |
| ✅ | Readability: no unreadable text | 1400 texts measured on 50 screens |
| ✅ | Browser console has no Glasshaus-related error |  |

**Readability**: contrast of each text against what is really behind it (1 to 21; below 1.5: unreadable, the check fails; below 3: weak, to watch).

| Theme | Texts measured | Unreadable | Weak |
|---|---|---|---|
| Midnight | 194 | 0 | 0 |
| Frost | 224 | 0 | 5 |
| Pastel | 194 | 0 | 4 |
| Auto (light) | 194 | 0 | 2 |
| Auto (dark) | 194 | 0 | 0 |
| HA theme (light) | 200 | 0 | 3 |
| HA theme (dark) | 200 | 0 | 0 |

<details><summary>Weak texts, to watch (13)</summary>

- "Cooling" (2.62) in ha-state-control-climate-temperature › p.label, Frost
- "Cooling" (2.53) in ha-state-control-climate-temperature › p.label, Frost
- "Cooling" (2.05) in ha-state-control-climate-temperature › p.label, Pastel
- "15.6° · 54%" (2.78) in glasshaus-room-card › div.lbl, Pastel
- "Outside Temperature Battery" (2.99) in glasshaus-alerts-card › div.lbl, Pastel
- "Cooling" (2.06) in ha-state-control-climate-temperature › p.label, Pastel
- "Cooling" (2.62) in ha-state-control-climate-temperature › p.label, Auto (light)
- "Cooling" (2.53) in ha-state-control-climate-temperature › p.label, Auto (light)
- "Cooling" (2.77) in ha-state-control-climate-temperature › p.label, HA theme (light)
- "Add" (2.85) in ha-selector-object › ha-button, HA theme (light)
- "· -23° / -26°" (2.42) in glasshaus-weather-card › div.cond, Frost
- "-23" (2.84) in glasshaus-weather-card › span, Frost
- "-28" (2.84) in glasshaus-weather-card › span, Frost

</details>
