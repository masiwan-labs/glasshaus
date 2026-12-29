"""What deserves a message on a phone: dangers, the doorbell, something left open, a room to air.

The same rules as the pages (src/core/alerts.ts, src/core/air.ts, src/shell/toasts.ts), for when no page is open.
Nothing of Home Assistant is imported here, so that `npm test` can compare both on the same made-up houses
(scripts/test-phone.ts).
"""

from __future__ import annotations

import math
import re
import unicodedata
from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field
from typing import Any, Final

# Every sentence sent, in English and in French: the same as on the pages (src/core/i18n-fr.ts)
TEXTS: Final[dict[str, dict[str, str]]] = {
    "fr": {
        "Water leak detected": "Fuite d'eau détectée",
        "Smoke detected": "Fumée détectée",
        "Gas detected": "Gaz détecté",
        "Carbon monoxide detected": "Monoxyde de carbone détecté",
        "Safety problem": "Problème de sécurité",
        "{name} is jammed": "{name} bloquée",
        "{name} is open": "{name} ouverte",
        "garage|{name} is open": "{name} ouvert",
        "{name} is unlocked": "{name} déverrouillée",
        "for {n} min": "depuis {n} min",
        "Someone is at the door": "Quelqu'un sonne à la porte",
        "Carbon monoxide, open the windows and get out": "Monoxyde de carbone, ouvrez les fenêtres et sortez",
        "Open the window": "Ouvrez la fenêtre",
        "Open the window, 5 minutes at most": "Ouvrez la fenêtre, 5 minutes au plus",
        "Close the window, the air outside is polluted": "Fermez la fenêtre, l'air dehors est pollué",
        "Turn on the air purifier": "Allumez le purificateur d'air",
        "the air outside is polluted too": "l'air dehors est pollué aussi",
        "5 minutes are enough in this cold": "5 minutes suffisent par ce froid",
        "10 minutes are enough": "10 minutes suffisent",
        "{name}: it's done.": "{name} : c'est fini.",
        # The message of the panel's "Send a test"
        "It works": "Ça marche",
        "Important alerts from your home will arrive here.": "Les alertes importantes de la maison arriveront ici.",
    },
    "de": {
        "Water leak detected": "Wasserleck erkannt",
        "Smoke detected": "Rauch erkannt",
        "Gas detected": "Gas erkannt",
        "Carbon monoxide detected": "Kohlenmonoxid erkannt",
        "Safety problem": "Sicherheitsproblem",
        "{name} is jammed": "{name} ist blockiert",
        "{name} is open": "{name} ist offen",
        "garage|{name} is open": "{name} ist offen",
        "{name} is unlocked": "{name} ist entriegelt",
        "for {n} min": "seit {n} min",
        "Someone is at the door": "Jemand ist an der Tür",
        "Carbon monoxide, open the windows and get out": "Kohlenmonoxid: Fenster öffnen und nach draußen gehen",
        "Open the window": "Fenster öffnen",
        "Open the window, 5 minutes at most": "Fenster öffnen, höchstens 5 Minuten",
        "Close the window, the air outside is polluted": "Fenster schließen, die Luft draußen ist belastet",
        "Turn on the air purifier": "Luftreiniger einschalten",
        "the air outside is polluted too": "auch die Luft draußen ist belastet",
        "5 minutes are enough in this cold": "bei dieser Kälte reichen 5 Minuten",
        "10 minutes are enough": "10 Minuten reichen",
        "{name}: it's done.": "{name}: fertig.",
        "It works": "Es funktioniert",
        "Important alerts from your home will arrive here.": "Wichtige Warnungen aus deinem Zuhause kommen hier an.",
    },
    "es": {
        "Water leak detected": "Fuga de agua detectada",
        "Smoke detected": "Humo detectado",
        "Gas detected": "Gas detectado",
        "Carbon monoxide detected": "Monóxido de carbono detectado",
        "Safety problem": "Problema de seguridad",
        "{name} is jammed": "Cerradura atascada: {name}",
        "{name} is open": "Abierto: {name}",
        "garage|{name} is open": "Abierto: {name}",
        "{name} is unlocked": "Sin bloquear: {name}",
        "for {n} min": "desde hace {n} min",
        "Someone is at the door": "Hay alguien en la puerta",
        "Carbon monoxide, open the windows and get out": "Monóxido de carbono: abre las ventanas y sal",
        "Open the window": "Abre la ventana",
        "Open the window, 5 minutes at most": "Abre la ventana, 5 minutos como máximo",
        "Close the window, the air outside is polluted": "Cierra la ventana, el aire de fuera está contaminado",
        "Turn on the air purifier": "Enciende el purificador",
        "the air outside is polluted too": "el aire de fuera también está contaminado",
        "5 minutes are enough in this cold": "con este frío bastan 5 minutos",
        "10 minutes are enough": "bastan 10 minutos",
        "{name}: it's done.": "{name}: ha terminado.",
        "It works": "Funciona",
        "Important alerts from your home will arrive here.": "Las alertas importantes de tu casa llegarán aquí.",
    },
}
LANGUAGES: Final = ("en", *TEXTS)


@dataclass(frozen=True, slots=True)
class Thing:
    """An entity, with what the registries say of it."""

    id: str
    state: str
    attributes: Mapping[str, Any] = field(default_factory=dict)
    area: str | None = None
    device: str | None = None
    platform: str = ""
    # Hidden by someone
    hidden: bool = False
    # "config" or "diagnostic": a setting or a diagnosis of its device
    category: str = ""
    device_name: str = ""

    @property
    def domain(self) -> str:
        """What comes before the dot."""
        return self.id.split(".")[0]

    @property
    def kind(self) -> str:
        """Its device class, or nothing."""
        return str(self.attributes.get("device_class") or "")

    @property
    def own_name(self) -> str:
        """Its name, or nothing."""
        return str(self.attributes.get("friendly_name") or "")

    @property
    def name(self) -> str:
        """Its name on screen."""
        return self.own_name or self.id

    @property
    def known(self) -> bool:
        """Does Home Assistant know its state?"""
        return self.state not in ("unavailable", "unknown", "")


@dataclass(frozen=True, slots=True)
class Area:
    """A room."""

    id: str
    name: str


def plain(text: str) -> str:
    """Lower case, no accents, words separated by single spaces."""
    ascii_only = "".join(c for c in unicodedata.normalize("NFD", text) if not "\u0300" <= c <= "\u036f")
    return re.sub(r"[^a-z0-9%]+", " ", ascii_only.lower()).strip()


# ---------------- Dangers, openings, doorbell ----------------

DANGERS: Final = {
    "moisture": "Water leak detected",
    "smoke": "Smoke detected",
    "gas": "Gas detected",
    "carbon_monoxide": "Carbon monoxide detected",
    "safety": "Safety problem",
}
OPENINGS: Final = frozenset({"door", "window", "garage_door", "opening"})

_DOORBELL: Final = re.compile(r"\b(door ?bell|sonnette|turklingel|deurbel|timbre)\b")
_NOT_A_BELL: Final = re.compile(
    r"\b(motion|person|battery|connect|connected|connectivity|update|problem|tamper)\b"
)


def can_be_danger(thing: Thing) -> bool:
    """A leak, smoke or gas detector, or a lock."""
    return thing.domain == "lock" or (thing.domain == "binary_sensor" and thing.kind in DANGERS)


def danger_of(thing: Thing) -> str | None:
    """What is wrong, now."""
    if thing.domain == "lock":
        return "{name} is jammed" if thing.state == "jammed" else None
    return DANGERS.get(thing.kind) if thing.domain == "binary_sensor" and thing.state == "on" else None


def can_stay_open(thing: Thing) -> bool:
    """A door, a window, a garage, a gate or a lock."""
    return (
        thing.domain == "lock"
        or (thing.domain == "binary_sensor" and thing.kind in OPENINGS and not is_doorbell(thing))
        or (thing.domain == "cover" and thing.kind in ("garage", "gate"))
    )


def opening_of(thing: Thing) -> str | None:
    """Is it open, or unlocked, now?"""
    if not can_stay_open(thing):
        return None
    if thing.domain == "lock":
        return "{name} is unlocked" if thing.state == "unlocked" else None
    if thing.domain == "cover":
        return "garage|{name} is open" if thing.state == "open" else None
    return "{name} is open" if thing.state == "on" else None


def is_doorbell(thing: Thing) -> bool:
    """An event entity of that class, or a binary sensor or event named so."""
    words = plain(thing.id.split(".")[1])
    if thing.domain == "event":
        return thing.kind == "doorbell" or (thing.kind != "motion" and bool(_DOORBELL.search(words)))
    return (
        thing.domain == "binary_sensor"
        and thing.kind in ("", "occupancy", "sound", "opening")
        and bool(_DOORBELL.search(words))
        and not _NOT_A_BELL.search(words)
    )


def rings(thing: Thing, before: str | None) -> bool:
    """Does this change of state mean that someone rang?"""
    return (
        before not in (None, "unavailable", thing.state)
        and thing.known
        and thing.state != "off"
        and not re.search(r"motion|person", str(thing.attributes.get("event_type") or ""))
        and is_doorbell(thing)
    )


# ---------------- Air ----------------

# Where fair, poor and bad start, as in AIR (src/core/air.ts). Humidity is left out: it never alerts.
AIR: Final[dict[str, tuple[str, tuple[float, float, float], str]]] = {
    "co": ("CO", (4, 9, 30), "ppm"),
    "co2": ("CO₂", (800, 1000, 1500), "ppm"),
    "pm25": ("PM2.5", (15, 37.5, 75), "µg/m³"),
    "pm10": ("PM10", (45, 75, 150), "µg/m³"),
    "voc": ("VOC", (300, 1000, 3000), "µg/m³"),
    "no2": ("NO₂", (25, 50, 120), "µg/m³"),
    "radon": ("Radon", (100, 300, 1000), "Bq/m³"),
}
NAMES: Final = {"fr": {"VOC": "COV"}, "de": {"PM2.5": "PM2,5"}, "es": {"VOC": "COV", "PM2.5": "PM2,5", "Radon": "Radón"}}
CLASSES: Final = {
    "carbon_monoxide": "co",
    "carbon_dioxide": "co2",
    "co2": "co2",
    "pm25": "pm25",
    "pm10": "pm10",
    "volatile_organic_compounds": "voc",
    "volatile_organic_compounds_parts": "voc",
    "nitrogen_dioxide": "no2",
    "radon": "radon",
}
FACTORS: Final = {
    "co": {"ppb": 0.001, "mg/m³": 0.87, "µg/m³": 0.00087},
    "voc": {"mg/m³": 1000, "ppb": 4.5, "ppm": 4500},
    "no2": {"ppb": 1.91, "ppm": 1910},
    "radon": {"pCi/L": 37},
}
_OUTSIDE: Final = re.compile(
    r"\b(outdoors?|outside|exterieure?|dehors|jardin|garden|terrasse|terrace|balcon|balcony|patio|aussen|buiten)\b"
)
STATIONS: Final = frozenset(
    {
        "waqi", "airnow", "openaq", "airly", "gios", "luftdaten", "nam", "accuweather", "openweathermap",
        "google_air_quality", "aqicn", "atmofrance", "atmo_france",
    }
)
_PURIFIER: Final = re.compile(r"\b(purifi\w*|air cleaner|luftreiniger|luchtreiniger)\b")


@dataclass(frozen=True, slots=True)
class Measure:
    """One measure of the air."""

    kind: str
    entity: str
    value: float
    unit: str
    level: int
    # 0 to 1 on the scale of the levels, a quarter each
    at: float


@dataclass(frozen=True, slots=True)
class RoomAir:
    """The air of a room, and what to do about it (nothing: advice is None)."""

    id: str
    name: str
    level: int
    open: bool
    advice: str | None = None
    because: Measure | None = None
    # The purifier to turn on
    device: str | None = None


ADVICE: Final = {
    "leave": "Carbon monoxide, open the windows and get out",
    "open": "Open the window",
    "brief": "Open the window, 5 minutes at most",
    "shut": "Close the window, the air outside is polluted",
    "purify": "Turn on the air purifier",
}


def is_air(thing: Thing) -> bool:
    """A sensor that says something of the air (other than its humidity)."""
    return thing.domain == "sensor" and thing.kind in CLASSES


def measure(thing: Thing) -> Measure | None:
    """What an air sensor says, on the scale of its kind."""
    if not is_air(thing):
        return None
    try:
        value = float(thing.state)
    except ValueError:
        return None
    if not math.isfinite(value):
        return None
    kind = CLASSES[thing.kind]
    _, steps, own_unit = AIR[kind]
    unit = str(thing.attributes.get("unit_of_measurement") or own_unit)
    scaled = value * FACTORS.get(kind, {}).get(unit.replace("\u03bc", "\u00b5"), 1)
    level = sum(scaled >= step for step in steps)
    start = steps[level - 1] if level else 0
    end = steps[level] if level < 3 else steps[2] * 2
    at = (level + min(1, max(0, (scaled - start) / (end - start)))) / 4
    return Measure(kind, thing.id, value, unit, level, at)


def _words(thing: Thing) -> str:
    return plain(f"{thing.id.split('.')[1]} {thing.name}")


def _outside(thing: Thing, areas: Mapping[str, Area]) -> bool:
    if thing.platform in STATIONS or _OUTSIDE.search(_words(thing)):
        return True
    if not thing.area:
        return False
    area = areas.get(thing.area)
    return bool(_OUTSIDE.search(plain(f"{thing.area} {area.name if area else ''}")))


def _worst_of_each(things: Iterable[Thing]) -> list[Measure]:
    worst: dict[str, Measure] = {}
    for found in filter(None, map(measure, things)):
        if found.kind not in worst or found.at > worst[found.kind].at:
            worst[found.kind] = found
    return list(worst.values())


def _celsius(things: Iterable[Thing], unit: str) -> float | None:
    """The temperature outside, from the weather."""
    weather = next((x for x in things if x.domain == "weather" and x.known), None)
    degrees = weather.attributes.get("temperature") if weather else None
    if weather is None or not isinstance(degrees, int | float):
        return None
    return (degrees - 32) / 1.8 if (weather.attributes.get("temperature_unit") or unit) == "°F" else degrees


def _advice(
    measures: list[Measure], is_open: bool, outside: list[Measure], purifier: Thing | None
) -> tuple[str | None, Measure | None, str | None]:
    """The same decisions as adviceFor (src/core/air.ts), without what is only told on a page."""

    def worst(*kinds: str) -> Measure | None:
        return max((m for m in measures if m.kind in kinds and m.level >= 2), key=lambda m: m.at, default=None)

    if danger := next((m for m in measures if m.kind == "co" and m.level >= 3), None):
        return "leave", danger, None
    dirty = max(outside, key=lambda m: m.at, default=None)
    polluted = dirty is not None and dirty.level >= 2
    if stale := worst("co", "co2", "voc", "no2", "radon"):
        if is_open:
            return "opened", stale, None
        return ("brief" if polluted and stale.kind != "co" else "open"), stale, None
    if dust := worst("pm25", "pm10"):
        same = next((m for m in outside if m.kind == dust.kind), None)
        no_cleaner = same is not None and same.at >= dust.at * 0.8
        if is_open:
            if polluted:
                return "shut", dirty, None
            return ("shut", dirty, None) if no_cleaner else ("opened", dust, None)
        if purifier:
            return ("purifying", dust, None) if purifier.state == "on" else ("purify", dust, purifier.id)
        return (None, None, None) if no_cleaner or polluted else ("open", dust, None)
    if is_open and polluted:
        return "shut", dirty, None
    return None, None, None


def air_of(
    things: Mapping[str, Thing], areas: Mapping[str, Area], temperature_unit: str = "°C"
) -> tuple[list[RoomAir], str]:
    """The air of each room, and what goes with "open the window"."""
    shown = sorted((x for x in things.values() if not x.hidden and not x.category), key=lambda x: x.id)
    sensors = [x for x in shown if is_air(x)]
    outside = _worst_of_each(x for x in sensors if _outside(x, areas) and CLASSES[x.kind] != "co2")
    rooms: dict[tuple[str, str], list[Thing]] = {}
    for sensor in sensors:
        if not _outside(sensor, areas):
            place = ("area", sensor.area) if sensor.area else ("device", sensor.device or sensor.id)
            rooms.setdefault(place, []).append(sensor)
    result = []
    for (where, place), inside in rooms.items():
        measures = _worst_of_each(inside)
        if not measures:
            continue
        here = [x for x in shown if (x.area == place if where == "area" else x.device == place)]
        dusty = {x.device for x in inside if x.device and x.kind in ("pm25", "pm10")}
        purifier = next(
            (x for x in here if x.domain == "fan" and (x.device in dusty or _PURIFIER.search(_words(x)))), None
        ) or next((x for x in here if x.domain == "switch" and _PURIFIER.search(_words(x))), None)
        if purifier and not purifier.known:
            purifier = None
        is_open = any(x.domain == "binary_sensor" and x.kind == "window" and x.state == "on" for x in here)
        advice, because, device = _advice(measures, is_open, outside, purifier)
        name = areas[place].name if where == "area" and place in areas else inside[0].device_name or inside[0].name
        result.append(RoomAir(place, name, max(m.level for m in measures), is_open, advice, because, device))
    celsius = _celsius(things.values(), temperature_unit)
    cold = celsius is not None and celsius < 10
    return result, "5 minutes are enough in this cold" if cold else "10 minutes are enough"


# ---------------- Words ----------------


def say(text: str, language: str, **values: Any) -> str:
    """A sentence in the person's language."""
    return (TEXTS[language][text] if language in TEXTS else text.split("|")[-1]).format(**values)


def measure_text(found: Measure, language: str) -> str:
    """"CO₂ 1,240 ppm"."""
    name = AIR[found.kind][0]
    number = f"{found.value:,.0f}" if abs(found.value) >= 20 else f"{found.value:,.1f}".removesuffix(".0")
    if language in TEXTS:
        name = NAMES.get(language, {}).get(name, name)
        # Thousands: a thin space in French, a point in German, nothing below 10,000 in Spanish
        thousands = {"fr": "\u202f", "de": ".", "es": "." if abs(found.value) >= 10000 else ""}[language]
        number = thousands.join(part.replace(".", ",") for part in number.split(","))
    return f"{name} {number} {found.unit}"
