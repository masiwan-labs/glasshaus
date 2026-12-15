## ✅ Real Home Assistant 2026.12.2

| | Check | Details |
|---|---|---|
| ✅ | Button with an empty or "unknown" field: main version | field "unknown" → Glasshaus installed: Version 0.6.0+882b6da. Reload the page (on mobile: pull down) to see it. |
| ✅ | "Install version" button | 0.6.0+6b2e1be downloaded from the preview |
| ✅ | Glasshaus themes installed and reloaded | 8 themes |
| ✅ | Cards loaded by the loader (resource /local/glasshaus-loader.js) | glasshaus.js 0.6.0 |
| ✅ | Test dashboard (14 cards) without card errors | 11 kinds of Glasshaus cards shown |
| ✅ | No card with errors, in every theme and format | 11 themes × 2 formats |
| ✅ | Tile: a tap turns the light on/off | on → off |
| ✅ | Tile: dragging sets the brightness | brightness 180 → 255 |
| ✅ | Tile: + raises the thermostat setpoint | 21 °C → 21.5 °C |
| ✅ | Room: a quick button turns on/off | on → off |
| ✅ | Media: play/pause | playing → paused |
| ✅ | Long press: opens the details panel | Glasshaus panel opened |
| ✅ | Navigation: a button changes page | /config/dashboard |
| ✅ | "Add card": search "Glasshaus" | all 14 Glasshaus cards are offered |
| ✅ | Visual editor of each card: opens, previews, saves | 14 cards added through the editor |
| ✅ | Setup wizard: steps, creation, opening | "My home" (/my-home): 2 views, 8 kinds of Glasshaus cards shown |
| ✅ | Readability: no unreadable text | 2123 texts measured on 78 screens |
| ✅ | Browser console has no Glasshaus-related error |  |

**Readability**: contrast of each text against what is really behind it (1 to 21; below 1.5: unreadable, the check fails; below 3: weak, to watch).

| Theme | Texts measured | Unreadable | Weak |
|---|---|---|---|
| Midnight | 190 | 0 | 4 |
| Frost | 223 | 0 | 7 |
| Pastel | 190 | 0 | 12 |
| Aurora | 190 | 0 | 9 |
| Dune | 190 | 0 | 6 |
| Graphite | 190 | 0 | 3 |
| Sage | 190 | 0 | 6 |
| Auto (light) | 190 | 0 | 6 |
| Auto (dark) | 190 | 0 | 4 |
| HA theme (light) | 190 | 0 | 6 |
| HA theme (dark) | 190 | 0 | 4 |

<details><summary>Weak texts, to watch (39)</summary>

- "22" (2.87) in glasshaus-weather-card › div.temp, Midnight
- "· 22° / 15°" (2.75) in glasshaus-weather-card › div.cond, Midnight
- "22" (1.95) in glasshaus-weather-card › div.temp, Frost
- "· 22° / 15°" (1.86) in glasshaus-weather-card › div.cond, Frost
- "Cooling" (2.7) in ha-state-control-climate-temperature › p.label, Frost
- "22" (1.89) in glasshaus-weather-card › div.temp, Pastel
- "Sunny" (2.86) in glasshaus-weather-card › div.cond, Pastel
- "· 22° / 15°" (1.8) in glasshaus-weather-card › div.cond, Pastel
- "15.6° · 54%" (2.75) in glasshaus-room-card › div.lbl, Pastel
- "14:00" (2.75) in glasshaus-transport-card › div.clock, Pastel
- "Cooling" (2.43) in ha-state-control-climate-temperature › p.label, Pastel
- "15.6° · 54%" (2.78) in glasshaus-room-card › div.lbl, Pastel
- "Outside Temperature Battery" (2.99) in glasshaus-alerts-card › div.lbl, Pastel
- "15.6°" (2.86) in glasshaus-chips-card › div.v, Aurora
- "100 W" (2.89) in glasshaus-chips-card › div.v, Aurora
- "22" (2.87) in glasshaus-weather-card › div.temp, Aurora
- "· 22° / 15°" (2.75) in glasshaus-weather-card › div.cond, Aurora
- "Light" (2.6) in glasshaus-tile-card › div.lbl, Aurora
- "Good afternoon, Alex" (2.92) in glasshaus-header-card › div.lbl, Aurora
- "Light" (2.73) in glasshaus-tile-card › div.lbl, Aurora
- "22" (1.95) in glasshaus-weather-card › div.temp, Dune
- "· 22° / 15°" (1.86) in glasshaus-weather-card › div.cond, Dune
- "Cooling" (2.6) in ha-state-control-climate-temperature › p.label, Dune
- "· 22° / 15°" (2.97) in glasshaus-weather-card › div.cond, Graphite
- "Save" (2.99) in hui-dialog-edit-card › ha-button, Graphite
- "22" (1.95) in glasshaus-weather-card › div.temp, Sage
- "· 22° / 15°" (1.86) in glasshaus-weather-card › div.cond, Sage
- "Cooling" (2.58) in ha-state-control-climate-temperature › p.label, Sage
- "22" (1.95) in glasshaus-weather-card › div.temp, Auto (light)
- "· 22° / 15°" (1.86) in glasshaus-weather-card › div.cond, Auto (light)
- "Cooling" (2.7) in ha-state-control-climate-temperature › p.label, Auto (light)
- "22" (2.87) in glasshaus-weather-card › div.temp, Auto (dark)
- "· 22° / 15°" (2.75) in glasshaus-weather-card › div.cond, Auto (dark)
- "22" (2.55) in glasshaus-weather-card › div.temp, HA theme (light)
- "· 22° / 15°" (2.45) in glasshaus-weather-card › div.cond, HA theme (light)
- "Cooling" (2.77) in ha-state-control-climate-temperature › p.label, HA theme (light)
- "22" (2.55) in glasshaus-weather-card › div.temp, HA theme (dark)
- "· 22° / 15°" (2.45) in glasshaus-weather-card › div.cond, HA theme (dark)
- "-24" (1.78) in glasshaus-weather-card › div.temp, Frost

</details>
