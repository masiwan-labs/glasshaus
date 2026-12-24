"""Washing machines, dryers and dishwashers: which ones there are, and whether they run.

The same rules as the Appliances card (src/core/appliances.ts). Nothing of Home Assistant is imported here, so that
`npm test` can compare both on the same made-up houses (scripts/test-phone.ts).
"""

from __future__ import annotations

import math
import re
from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field
from datetime import datetime
from typing import Final

from .house import Thing, plain

# What a state says, tried in this order: the same words as STATE_WORDS in src/core/appliances.ts
# (`npm run consistency` checks that both lists agree).
STATE_WORDS: Final = (
    ("idle", r"^(off|idle|inactive|not running|power off|poweroff|stop|stopped|none|standby|aborted|aborting|cancelled|canceled|ready|available|on|eteint|arrete|inactif|pret)$"),
    ("done", r"\b(done|finish|finished|end|ended|complete|completed|termine|fini|fertig)\b"),
    ("attention", r"\b(error|fault|failure|action ?required|erreur|defaut)\b"),
    ("paused", r"\b(pause|paused|en pause)\b"),
    ("waiting", r"\b(delay|delayed|delayedstart|delayed start|waiting|wait|programmed|scheduled|reserved|differe|attente)\b"),
    ("running", r"\b(run|running|in use|busy|active|working|in progress|operating|main wash|pre ?wash|wash|washing|rinse|rinsing|spin|spinning|dry|drying|clean|cleaning|soak|soaking|steam|heat|heating|cool|cooling|cooldown|weigh|weighing|weightsensing|sensing|detecting|wrinkle ?prevent|anti ?crease|refreshing|en cours|marche|lavage|rincage|essorage|sechage)\b"),
)

# Running above this power (W), as DEFAULT_THRESHOLD in src/core/appliances.ts
THRESHOLD: Final = 5

_KINDS: Final = (
    ("dishwasher", r"\b(dish ?washer|lave ?vaisselle|geschirrspuler|spulmaschine|vaatwasser|lavavajillas|lavaplatos)", None),
    (
        "washer",
        r"\b(washing machine|washer|lave ?linge|machine a laver|waschmaschine|wasmachine|lavadora)",
        r"pressure|window|car washer",
    ),
    (
        "dryer",
        r"\b(tumble dryer|clothes dryer|dryer|seche ?linge|trockner|waschetrockner|wasdroger|secadora)",
        r"hair|towel|hand|cheveux|serviette|haar|pelo",
    ),
)
_ROLE_WORDS: Final = re.compile(
    r"\b(operation|machine state|current|run|status|state|etat|statut|remaining|time|left|finish|end|completion|restant"
    r"|program|programme|course|cycle|active|progress|percent|percentage|power|puissance|consumption|plug|prise"
    r"|electric)\b"
)
_NAME_END: Final = re.compile(
    r"[\s:·-]+(operation state|machine state|current status|status|state|[ée]tat|statut|power|puissance|remaining time"
    r"|remaining|program|progress|smart plug|plug|prise)$",
    re.IGNORECASE,
)
_NAME_START: Final = re.compile(r"^prise (connect[ée]e )?(du |de la |de l['’])?", re.IGNORECASE)


@dataclass(frozen=True, slots=True)
class Machine:
    """A machine and the entities that tell when it runs."""

    kind: str
    name: str
    state: str | None = None
    power: str | None = None
    remaining: str | None = None
    progress: str | None = None

    @property
    def main(self) -> str:
        """The entity that says when the cycle ends."""
        return self.state or self.power or self.remaining or self.progress or ""

    @property
    def entities(self) -> tuple[str, ...]:
        """All of them."""
        return tuple(filter(None, (self.state, self.power, self.remaining, self.progress)))


@dataclass(slots=True)
class _Group:
    kind: str
    name: str
    stem: str
    roles: dict[str, tuple[str, int]] = field(default_factory=dict)


def phase_of(state: str) -> str:
    """What the appliance is doing, from the words of its state."""
    words = plain(state)
    for phase, pattern in STATE_WORDS:
        if re.search(pattern, words):
            return phase
    return "unknown"


def kind_of(text: str) -> str | None:
    """The kind of machine a name speaks of."""
    words = plain(text)
    return next((k for k, yes, no in _KINDS if re.search(yes, words) and not (no and re.search(no, words))), None)


def _has(words: str, pattern: str) -> bool:
    return re.search(rf"\b({pattern})\b", words) is not None


def _sensor_role(words: str, kind: str, unit: str) -> tuple[str, int] | None:
    if kind == "power":
        return "power", 1
    if _has(words, "start|elapsed|total|delay|started"):
        return None
    if unit == "%":
        return ("progress", 1) if _has(words, "progress|completion|percent|percentage|avancement") else None
    if kind == "timestamp":
        return ("remaining", 3) if _has(words, "finish|end|completion|remaining|ready|fin") else None
    if kind == "duration" or unit in ("s", "min", "h", "ms", "d"):
        left = "remain|remaining|left|finish|restant|reste|rest|time to end"
        return ("remaining", 2) if _has(words, left) else None
    if unit or kind not in ("", "enum"):
        return None
    if _has(words, "remaining|time left|restant"):
        return "remaining", 1
    if _has(words, "phase|step|program|programme|course|cycle"):
        return None
    if _has(words, "operation state|machine state|operating state"):
        return "state", 5
    if _has(words, "current status|run state|status|state|etat|statut"):
        return "state", 1 if _has(words, "job|door|child|remote|power|sub|connect|connection|wifi") else 4
    # The appliance's own sensor (Miele, templates): its id is just its name
    return ("state", 3) if kind_of(words) and len(words.split(" ")) <= 4 else None


def _role_of(thing: Thing) -> tuple[str, int] | None:
    """The role of an entity in its machine, and how sure it is. The program is left out: it says nothing of the end."""
    if thing.domain == "binary_sensor":
        return ("state", 2) if thing.kind == "running" else None
    if thing.domain != "sensor":
        return None
    unit = str(thing.attributes.get("unit_of_measurement") or "")
    return _sensor_role(plain(thing.id.split(".")[1]), thing.kind, unit)


def _stem_of(entity_id: str) -> str:
    """What the id says besides its role."""
    words = re.sub(r"\bwashing machine\b", "washingmachine", plain(entity_id.split(".")[1]), count=1)
    return re.sub(r"\s+", " ", _ROLE_WORDS.sub("", words)).strip()


def _short_name(full: str) -> str:
    short = _NAME_START.sub("", _NAME_END.sub("", full)).strip()
    return short[:1].upper() + short[1:]


def find_machines(things: Iterable[Thing]) -> list[Machine]:
    """The machines of the house, found from the names of entities and devices."""
    known = {x.id: x for x in things}
    groups: dict[str, _Group] = {}
    for id_ in sorted(known):
        thing = known[id_]
        if thing.hidden or thing.category == "config":
            continue
        kind = kind_of(thing.device_name) or kind_of(id_.split(".")[1]) or kind_of(thing.own_name)
        role = _role_of(thing) if kind else None
        if kind is None or role is None:
            continue
        stem = _stem_of(id_)
        name = thing.device_name if kind_of(thing.device_name) else ""
        group = groups.setdefault(thing.device or f"{kind}:{stem}", _Group(kind, name, stem))
        if role[0] not in group.roles or role[1] > group.roles[role[0]][1]:
            group.roles[role[0]] = (id_, role[1])
    # The same machine spread over several devices: put together when the ids say the same thing and nothing overlaps
    merged: list[_Group] = []
    for group in groups.values():
        same = next(
            (o for o in merged if (o.kind, o.stem) == (group.kind, group.stem) and not o.roles.keys() & group.roles.keys()),
            None,
        )
        if same:
            same.roles.update(group.roles)
            same.name = same.name or group.name
        else:
            merged.append(group)
    found = []
    for group in merged:
        ids = {role: id_ for role, (id_, _rank) in group.roles.items()}
        named = known[ids.get("state") or ids.get("power") or ids.get("remaining") or ids["progress"]]
        name = _short_name(group.name) or _short_name(named.own_name or named.id.split(".")[1].replace("_", " "))
        found.append(Machine(group.kind, name, **ids))
    return found


def _number(thing: Thing | None) -> float | None:
    try:
        value = float(thing.state) if thing else math.nan
    except ValueError:
        return None
    return value if math.isfinite(value) else None


def minutes_left(thing: Thing | None, now: datetime) -> float | None:
    """ "1:23", "1h20", 5040 s or an end time: minutes left."""
    if thing is None or not thing.known:
        return None
    text = thing.state.strip()
    if re.match(r"\d{4}-\d\d-\d\d", text):
        try:
            end = datetime.fromisoformat(text)
        except ValueError:
            return None
        return max(0.0, (end - (now if end.tzinfo else now.replace(tzinfo=None))).total_seconds() / 60)
    if clock := re.fullmatch(r"(\d+):(\d\d)(?::(\d\d))?", text):
        return int(clock[1]) * 60 + int(clock[2]) + int(clock[3] or 0) / 60
    if (value := _number(thing)) is not None:
        unit = str(thing.attributes.get("unit_of_measurement") or "min").lower()
        return value * {"h": 60, "s": 1 / 60, "ms": 1 / 60000, "d": 1440}.get(unit, 1)
    if hours := re.search(r"(\d+)\s*h\D*(\d+)?", text, re.IGNORECASE):
        return int(hours[1]) * 60 + int(hours[2] or 0)
    minutes = re.search(r"(\d+)\s*m(?:in)?\b", text, re.IGNORECASE)
    return int(minutes[1]) if minutes else None


def runs(machine: Machine, things: Mapping[str, Thing], now: datetime) -> bool | None:
    """Is it running? None: it does not say, or waits for its delayed start."""
    main = things.get(machine.main)
    if main is None or not main.known:
        return None
    if machine.state:
        if main.domain == "binary_sensor":
            return main.state == "on"
        phase = phase_of(main.state)
        if phase == "unknown":
            return True if machine.remaining and minutes_left(things.get(machine.remaining), now) else None
        return None if phase == "waiting" else phase in ("running", "paused", "attention")
    if machine.power:
        watts = _number(main)
        if watts is None:
            return None
        return watts * (1000 if main.attributes.get("unit_of_measurement") == "kW" else 1) > THRESHOLD
    if machine.remaining:
        left = minutes_left(main, now)
        return None if left is None else left > 0
    done = _number(main)
    return None if done is None else 0 < done < 100
