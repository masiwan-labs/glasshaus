"""Important alerts on the phone, even when Home Assistant is open nowhere.

Each person asks for them in the Glasshaus panel (For me) and picks what matters; the messages go to their phones, by
the Companion app. Home Assistant watches the house itself, with the rules of house.py. Each thing is said once, until
it is over; what was said survives a restart.
"""

from __future__ import annotations

import asyncio
import logging
from datetime import datetime
from typing import Any, Final

import voluptuous as vol
from homeassistant.auth.permissions.const import POLICY_READ
from homeassistant.components import websocket_api
from homeassistant.const import EVENT_STATE_CHANGED
from homeassistant.core import (
    CALLBACK_TYPE,
    Event,
    EventStateChangedData,
    HomeAssistant,
    State,
    callback,
)
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_call_later, async_track_time_change
from homeassistant.helpers.start import async_at_started
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from . import house, machines
from .const import DOMAIN
from .reminders import DATA as REMINDERS
from .reminders import phones_of

_LOGGER = logging.getLogger(__name__)

DATA: Final = f"{DOMAIN}_phone"
STORE_KEY: Final = f"{DOMAIN}.phone"
STORE_VERSION: Final = 1
SAVE_DELAY: Final = 2

# What a person can ask for, and what is on when they turn the alerts on
PARTS: Final = {"danger": True, "air": True, "doorbell": True, "appliances": True, "open": False}
# Minutes before a door left open is worth a message
OPEN_MINUTES: Final = 10
# Seconds: a detector that flickers is one danger, not ten
SAME_DANGER: Final = 60
# Seconds: the air is looked at a moment after its sensors change, and must stay bad for a while
AIR_DELAY: Final = 10
AIR_LASTS: Final = 120
# Seconds: a machine is done once it stayed so for a while; a smart plug, a few minutes (pauses are part of the cycle)
STATE_DONE: Final = 60
PLUG_DONE: Final = 300
# Seconds: shorter than this was not a cycle; not seen running for this long, its end is old news
SHORTEST_CYCLE: Final = 300
OLD_NEWS: Final = 3 * 3600
# Nobody is woken up to air a room, unless carbon monoxide is in it
NIGHT_FROM: Final = 22
NIGHT_TO: Final = 7

AIR_DOMAINS: Final = frozenset({"sensor", "binary_sensor", "fan", "switch"})


class PhoneAlerts:
    """Who wants what, and what was already said."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Nothing is watched before async_load."""
        self.hass = hass
        self._store: Store[dict[str, Any]] = Store(hass, STORE_VERSION, STORE_KEY)
        self._people: dict[str, dict[str, Any]] = {}
        # Said and not over yet: "danger:<entity>", "open:<entity>", "air:<room>" (and what was advised)
        self._told: dict[str, str] = {}
        # When a danger ended
        self._ended: dict[str, float] = {}
        # Rooms whose air is bad, not said yet: the advice, and since when
        self._bad_air: dict[str, tuple[str, float]] = {}
        self._open_timers: dict[str, CALLBACK_TYPE] = {}
        self._air_timer: CALLBACK_TYPE | None = None
        # Machines that run: since when, and when they were last seen running (timestamps)
        self._running: dict[str, list[float]] = {}
        self._machine_timers: dict[str, CALLBACK_TYPE] = {}
        # Machines known by their end time only: when to look again
        self._end_timers: dict[str, CALLBACK_TYPE] = {}
        # The machine each entity belongs to; None: to be found again
        self._machines: dict[str, machines.Machine] | None = None
        self._stops: list[CALLBACK_TYPE] = []
        self._stop_waiting: CALLBACK_TYPE | None = None
        self._started = False

    async def async_load(self) -> None:
        """Read who wants what, then watch once Home Assistant has started."""
        data = await self._store.async_load() or {}
        self._people = data.get("people", {})
        self._told = data.get("told", {})
        self._running = data.get("running", {})
        self._tell_reminders()

        @callback
        def started(_hass: HomeAssistant) -> None:
            self._started = True
            self._follow()

        self._stop_waiting = async_at_started(self.hass, started)

    async def async_stop(self) -> None:
        """Stop watching (the integration is unloaded); the choices stay on disk."""
        if self._stop_waiting:
            self._stop_waiting()
        self._unfollow()
        await self._store.async_save(self._data())

    def parts_of(self, user_id: str) -> dict[str, bool] | None:
        """What a person asked for; None: nothing is sent to them."""
        person = self._people.get(user_id)
        return {part: person["parts"].get(part, on) for part, on in PARTS.items()} if person else None

    def language_of(self, user_id: str) -> str | None:
        """The language a person gets the alerts in."""
        return self._people.get(user_id, {}).get("language")

    async def async_set(self, user_id: str, parts: dict[str, bool] | None, language: str) -> None:
        """Keep a person's choices, or stop sending them anything (None)."""
        if parts is None:
            self._people.pop(user_id, None)
        else:
            self._people[user_id] = {"parts": {**PARTS, **parts}, "language": language}
        await self._store.async_save(self._data())
        self._tell_reminders()
        if self._started:
            self._follow()

    async def async_try(self, user_id: str, language: str) -> int:
        """Send a test to a person's phones; how many took it."""
        return await self._send(
            user_id,
            house.say("It works", language),
            house.say("Important alerts from your home will arrive here.", language),
            {"tag": f"{DOMAIN}-try", "priority": "high"},
        )

    def _data(self) -> dict[str, Any]:
        return {"people": self._people, "told": self._told, "running": self._running}

    @callback
    def _tell_reminders(self) -> None:
        """Whoever is told of every machine has no reminder to ask for."""
        if reminders := self.hass.data.get(REMINDERS):
            reminders.async_tell_all({id_ for id_, x in self._people.items() if x["parts"].get("appliances")})

    def _wanted(self, part: str) -> bool:
        return any(person["parts"].get(part) for person in self._people.values())

    # ---------------- What happens in the house ----------------

    @callback
    def _follow(self) -> None:
        """Watch the house if someone wants to know, and look at what is already going on."""
        self._unfollow()
        # What nobody asks for any more is forgotten: asked again, it is said again
        for key in [k for k in self._told if not self._wanted(k.split(":")[0])]:
            del self._told[key]
        if not self._wanted("appliances"):
            self._running = {}
        self._machines = None
        if any(self._wanted(part) for part in PARTS):

            @callback
            def morning(_now: datetime) -> None:
                self._look_at_air()

            @callback
            def names_changed(_event: Event[Any]) -> None:
                self._machines = None

            self._stops = [
                self.hass.bus.async_listen(er.EVENT_ENTITY_REGISTRY_UPDATED, names_changed),
                self.hass.bus.async_listen(dr.EVENT_DEVICE_REGISTRY_UPDATED, names_changed),
                self.hass.bus.async_listen(EVENT_STATE_CHANGED, self._changed),
                async_track_time_change(self.hass, morning, hour=NIGHT_TO, minute=0, second=0),
            ]
            for state in self.hass.states.async_all(("binary_sensor", "lock", "cover")):
                self._look_at(state)
            self._look_at_air()
            if self._wanted("appliances"):
                for machine in set(self._find_machines().values()):
                    self._look_at_machine(machine)
        self._save()

    @callback
    def _unfollow(self) -> None:
        for stop in (*self._stops, *self._open_timers.values(), *self._machine_timers.values(), *self._end_timers.values()):
            stop()
        self._stops = []
        self._open_timers = {}
        self._machine_timers = {}
        self._end_timers = {}
        self._bad_air = {}
        if self._air_timer:
            self._air_timer()
            self._air_timer = None

    @callback
    def _save(self) -> None:
        self._store.async_delay_save(self._data, SAVE_DELAY)

    @callback
    def _changed(self, event: Event[EventStateChangedData]) -> None:
        state, before = event.data["new_state"], event.data["old_state"]
        if state is None:
            if timer := self._open_timers.pop(event.data["entity_id"], None):
                timer()
            return
        if state.domain in ("binary_sensor", "lock", "cover"):
            self._look_at(state)
        if state.domain in ("sensor", "binary_sensor") and self._wanted("appliances"):
            if before is None:
                self._machines = None
            if machine := self._find_machines().get(state.entity_id):
                self._look_at_machine(machine)
        if state.domain in ("binary_sensor", "event"):
            self._listen_to_bell(state, before)
        if state.domain in AIR_DOMAINS and self._air_timer is None:
            thing = _thing(state)
            if state.domain in ("fan", "switch") or thing.kind == "window" or house.is_air(thing):
                self._look_at_air_in(AIR_DELAY)

    def _is_hidden(self, entity_id: str) -> bool:
        entry = er.async_get(self.hass).async_get(entity_id)
        return entry is not None and entry.hidden_by is not None

    @callback
    def _look_at(self, state: State) -> None:
        """A danger that starts or ends, something that opens or closes."""
        thing = _thing(state)
        # Unavailable: neither better nor worse
        if not thing.known or not (house.can_be_danger(thing) or house.can_stay_open(thing)):
            return
        if self._is_hidden(thing.id):
            return
        if house.can_be_danger(thing) and self._wanted("danger"):
            self._danger(f"danger:{thing.id}", thing.id, house.danger_of(thing), thing.name)
        if house.can_stay_open(thing) and self._wanted("open"):
            self._opening(thing, state)

    @callback
    def _danger(self, key: str, entity_id: str, text: str | None, name: str, message: str | None = None) -> None:
        now = self.hass.loop.time()
        if text is None:
            if self._told.pop(key, None):
                self._ended[key] = now
                self._save()
            return
        if key in self._told:
            return
        self._told[key] = "on"
        self._save()
        if now - self._ended.get(key, -SAME_DANGER) >= SAME_DANGER:
            self._tell("danger", key, entity_id, lambda lang: (house.say(text, lang, name=name), message or name))

    @callback
    def _opening(self, thing: house.Thing, state: State) -> None:
        key = f"open:{thing.id}"
        if house.opening_of(thing) is None:
            if timer := self._open_timers.pop(thing.id, None):
                timer()
            if self._told.pop(key, None):
                self._take_back("open", key, thing.id)
                self._save()
            return
        if key in self._told or thing.id in self._open_timers:
            return

        @callback
        def still_open(_now: datetime) -> None:
            self._open_timers.pop(thing.id, None)
            current = self.hass.states.get(thing.id)
            text = house.opening_of(_thing(current)) if current else None
            if current is None or text is None:
                return
            self._told[key] = "on"
            self._save()
            minutes = max(OPEN_MINUTES, round((dt_util.utcnow() - current.last_changed).total_seconds() / 60))
            self._tell(
                "open",
                key,
                thing.id,
                lambda lang: (house.say(text, lang, name=thing.name), house.say("for {n} min", lang, n=minutes)),
            )

        age = (dt_util.utcnow() - state.last_changed).total_seconds()
        self._open_timers[thing.id] = async_call_later(self.hass, max(0, OPEN_MINUTES * 60 - age), still_open)

    @callback
    def _listen_to_bell(self, state: State, before: State | None) -> None:
        if not self._wanted("doorbell"):
            return
        thing = _thing(state)
        if house.rings(thing, before.state if before else None) and not self._is_hidden(thing.id):
            self._tell(
                "doorbell",
                f"doorbell:{thing.id}",
                thing.id,
                lambda lang: (house.say("Someone is at the door", lang), thing.name),
            )

    # ---------------- Air ----------------

    @callback
    def _look_at_air_in(self, seconds: float) -> None:
        if self._air_timer is None:

            @callback
            def later(_now: datetime) -> None:
                self._air_timer = None
                self._look_at_air()

            self._air_timer = async_call_later(self.hass, seconds, later)

    @callback
    def _look_at_air(self) -> None:
        if not (self._wanted("air") or self._wanted("danger")):
            return
        rooms, how_long = house.air_of(*self._house())
        now = self.hass.loop.time()
        night = _is_night()
        for room in rooms:
            if self._wanted("danger"):
                self._gas(room)
            if self._wanted("air"):
                self._air(room, how_long, now, night)

    @callback
    def _gas(self, room: house.RoomAir) -> None:
        """Enough carbon monoxide to get out: a danger, said at once."""
        key = f"danger:air:{room.id}"
        if room.advice != "leave" or room.because is None:
            self._danger(key, "", None, room.name)
            return
        because = room.because
        if key not in self._told:
            self._told[key] = "on"
            self._save()
            self._tell(
                "danger",
                key,
                because.entity,
                lambda lang: (
                    house.say(house.ADVICE["leave"], lang),
                    f"{room.name} · {house.measure_text(because, lang)}",
                ),
            )

    @callback
    def _air(self, room: house.RoomAir, how_long: str, now: float, night: bool) -> None:
        key = f"air:{room.id}"
        because = room.because
        if room.advice not in ("open", "brief", "shut", "purify") or because is None:
            self._bad_air.pop(key, None)
            # Being dealt with, or good again. Only a little better: not said again
            if key in self._told and (room.advice in ("opened", "purifying") or room.open or room.level == 0):
                del self._told[key]
                self._take_back("air", key, "")
                self._save()
            return
        # A few minutes or longer: the same request
        asked = "open" if room.advice == "brief" else room.advice
        if self._told.get(key) == asked:
            return
        before = self._bad_air.get(key)
        if before is None or before[0] != asked:
            self._bad_air[key] = (asked, now)
            self._look_at_air_in(AIR_LASTS)
            return
        if now - before[1] < AIR_LASTS - 1:
            self._look_at_air_in(AIR_LASTS - (now - before[1]))
            return
        if night and because.kind != "co":
            return
        del self._bad_air[key]
        self._told[key] = asked
        self._save()
        hint = {"open": how_long, "brief": "the air outside is polluted too"}.get(room.advice)
        advice = house.ADVICE[room.advice]

        def words(lang: str) -> tuple[str, str]:
            title = house.say(advice, lang)
            colon = " : " if lang == "fr" else ": "
            details = [house.measure_text(because, lang), *([house.say(hint, lang)] if hint else [])]
            return f"{room.name}{colon}{title[0].lower()}{title[1:]}", " · ".join(details)

        self._tell("air", key, room.device or because.entity, words)

    def _house(self) -> tuple[dict[str, house.Thing], dict[str, house.Area], str]:
        """The house as house.py reads it."""
        things = {}
        for state in self.hass.states.async_all(("sensor", "binary_sensor", "fan", "switch", "weather")):
            kind = state.attributes.get("device_class")
            if (state.domain == "sensor" and kind not in house.CLASSES) or (
                state.domain == "binary_sensor" and kind != "window"
            ):
                continue
            things[state.entity_id] = self._known_thing(state)
        areas = {area.id: house.Area(area.id, area.name) for area in ar.async_get(self.hass).async_list_areas()}
        return things, areas, self.hass.config.units.temperature_unit

    def _known_thing(self, state: State) -> house.Thing:
        """An entity, with what the registries say of it."""
        entry = er.async_get(self.hass).async_get(state.entity_id)
        if entry is None:
            return _thing(state)
        device = dr.async_get(self.hass).async_get(entry.device_id) if entry.device_id else None
        return _thing(
            state,
            area=entry.area_id or (device.area_id if device else None),
            device=entry.device_id,
            device_name=(device.name_by_user or device.name or "") if device else "",
            platform=entry.platform,
            hidden=entry.hidden_by is not None,
            category=entry.entity_category or "",
        )

    # ---------------- Machines ----------------

    def _find_machines(self) -> dict[str, machines.Machine]:
        if self._machines is None:
            states = self.hass.states.async_all(("sensor", "binary_sensor"))
            found = machines.find_machines(self._known_thing(state) for state in states)
            self._machines = {id_: machine for machine in found for id_ in machine.entities}
        return self._machines

    @callback
    def _look_at_machine(self, machine: machines.Machine) -> None:
        """A cycle that starts, goes on or ends."""
        key, now = machine.main, dt_util.utcnow()
        states = [self.hass.states.get(id_) for id_ in machine.entities]
        busy = machines.runs(machine, {x.entity_id: _thing(x) for x in states if x}, now)
        if busy is None:
            return
        if again := self._end_timers.pop(key, None):
            again()
        if busy:
            if timer := self._machine_timers.pop(key, None):
                timer()
            if key not in self._running:
                state = self.hass.states.get(key)
                self._running[key] = [(state.last_changed if state else now).timestamp(), 0]
                self._save()
            self._running[key][1] = now.timestamp()
            # An end time does not change when it comes: look again then
            if key == machine.remaining:
                left = machines.minutes_left(_thing(self.hass.states.get(key)), now) or 0

                @callback
                def look_again(_now: datetime) -> None:
                    self._end_timers.pop(key, None)
                    self._look_at_machine(machine)

                self._end_timers[key] = async_call_later(self.hass, left * 60 + 1, look_again)
            return
        if key not in self._running or key in self._machine_timers:
            return

        @callback
        def done(_now: datetime) -> None:
            self._machine_timers.pop(key, None)
            start, last = self._running.pop(key, (0, 0))
            self._save()
            if now.timestamp() - start < SHORTEST_CYCLE or now.timestamp() - last > OLD_NEWS:
                return
            self._tell(
                "appliances",
                f"appliances:{key}",
                key,
                lambda lang: (machine.name, house.say("{name}: it's done.", lang, name=machine.name)),
            )

        wait = PLUG_DONE if key == machine.power else STATE_DONE
        self._machine_timers[key] = async_call_later(self.hass, wait, done)

    # ---------------- Messages ----------------

    @callback
    def _tell(self, part: str, key: str, entity_id: str, words: Any) -> None:
        """Say it to everyone who asked for this part."""
        page = f"/?more-info-entity-id={entity_id}"
        data: dict[str, Any] = {"tag": f"{DOMAIN}-{key}", "url": page, "clickAction": page, "priority": "high"}
        if part == "danger":
            # Heard even on silent. No "ttl: 0": a phone without network for a minute would never get it
            data["channel"] = "alarm_stream"
            data["push"] = {
                "sound": {"name": "default", "critical": 1, "volume": 1.0},
                "interruption-level": "critical",
            }
        elif part == "doorbell":
            # Now or never: nobody is at the door an hour later
            data["ttl"] = 0
            data["push"] = {"interruption-level": "time-sensitive"}
        elif part == "appliances" and _is_night():
            data |= {"channel": "Glasshaus, night", "importance": "low", "push": {"interruption-level": "passive"}}
        reminders = self.hass.data.get(REMINDERS)
        for user_id, person in self._people.items():
            if part == "appliances" and reminders and reminders.covers(user_id, entity_id):
                continue
            if person["parts"].get(part):
                title, message = words(person["language"])
                self._start(self._send_allowed(user_id, entity_id, title, message, data))

    @callback
    def _take_back(self, part: str, key: str, entity_id: str) -> None:
        """No longer true: the message leaves the phones."""
        for user_id, person in self._people.items():
            if person["parts"].get(part):
                self._start(self._send(user_id, None, "clear_notification", {"tag": f"{DOMAIN}-{key}"}))

    @callback
    def _start(self, job: Any) -> None:
        self.hass.async_create_task(job, f"{DOMAIN} phone alert")

    async def _send_allowed(
        self, user_id: str, entity_id: str, title: str, message: str, data: dict[str, Any]
    ) -> None:
        """Send, unless this person may not see the entity, or is gone."""
        user = await self.hass.auth.async_get_user(user_id)
        if user is None or not user.is_active or not user.permissions.check_entity(entity_id, POLICY_READ):
            return
        if not await self._send(user_id, title, message, data):
            _LOGGER.warning("The alert “%s” reached no phone of %s", title, user.name)

    async def _send(self, user_id: str, title: str | None, message: str, data: dict[str, Any]) -> int:
        """Send to all the phones of a person at once; how many took it."""

        async def one(service: str) -> bool:
            content = {"message": message, "data": data, **({"title": title} if title else {})}
            try:
                await self.hass.services.async_call("notify", service, content, blocking=True)
            except HomeAssistantError as err:
                _LOGGER.warning("Not sent to %s: %s", service, err)
                return False
            return True

        return sum(await asyncio.gather(*(one(service) for service in phones_of(self.hass, user_id))))


def _is_night() -> bool:
    return not NIGHT_TO <= dt_util.now().hour < NIGHT_FROM


def _thing(state: State, **registries: Any) -> house.Thing:
    return house.Thing(state.entity_id, state.state, {"friendly_name": state.name, **state.attributes}, **registries)


LANGUAGE: Final = vol.In(house.LANGUAGES)


def _alerts(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> PhoneAlerts | None:
    if (alerts := hass.data.get(DATA)) is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Glasshaus is not loaded")
    return alerts


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/phone/get"})
@callback
def ws_get(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """This person's phones, and what they asked for."""
    if alerts := _alerts(hass, connection, msg):
        user_id = connection.user.id
        connection.send_result(
            msg["id"],
            {
                "phones": list(phones_of(hass, user_id).values()),
                "parts": alerts.parts_of(user_id),
                "language": alerts.language_of(user_id),
            },
        )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/phone/set",
        # None: nothing any more
        vol.Required("parts"): vol.Any(None, {vol.In(tuple(PARTS)): bool}),
        vol.Optional("language", default="en"): LANGUAGE,
    }
)
@websocket_api.async_response
async def ws_set(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Keep what this person asks for."""
    if alerts := _alerts(hass, connection, msg):
        await alerts.async_set(connection.user.id, msg["parts"], msg["language"])
        connection.send_result(msg["id"], {"parts": alerts.parts_of(connection.user.id)})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/phone/try", vol.Optional("language", default="en"): LANGUAGE}
)
@websocket_api.async_response
async def ws_try(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send a test to this person's phones."""
    if alerts := _alerts(hass, connection, msg):
        connection.send_result(msg["id"], {"sent": await alerts.async_try(connection.user.id, msg["language"])})


async def async_setup(hass: HomeAssistant) -> None:
    """Watch the house for the phones, and answer the panel."""
    for command in (ws_get, ws_set, ws_try):
        websocket_api.async_register_command(hass, command)
    alerts = PhoneAlerts(hass)
    await alerts.async_load()
    hass.data[DATA] = alerts


async def async_unload(hass: HomeAssistant) -> None:
    """Stop watching; the choices stay on disk."""
    if alerts := hass.data.pop(DATA, None):
        await alerts.async_stop()


async def async_forget(hass: HomeAssistant) -> None:
    """Glasshaus was deleted: delete who wanted what."""
    await Store(hass, STORE_VERSION, STORE_KEY).async_remove()
