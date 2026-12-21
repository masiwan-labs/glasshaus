"""One-shot reminders: "Notify me when it's done", asked from an appliance card.

The browser may be closed when the machine stops, so Home Assistant itself watches it. A reminder belongs to the
person who asked for it and is sent to their phones (the Companion app); without a phone, it becomes a Home
Assistant notification. Pending reminders survive a restart.
"""

from __future__ import annotations

import logging
import re
import unicodedata
from collections.abc import Callable
from datetime import datetime, timedelta
from typing import Any, Final

import voluptuous as vol
from homeassistant.components import persistent_notification, websocket_api
from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import (
    CALLBACK_TYPE,
    Event,
    EventStateChangedData,
    HomeAssistant,
    State,
    callback,
)
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import async_call_later, async_track_state_change_event
from homeassistant.helpers.start import async_at_started
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

DATA: Final = f"{DOMAIN}_reminders"
STORE_KEY: Final = f"{DOMAIN}.reminders"
STORE_VERSION: Final = 1
# A reminder nobody was ever told about (the appliance is gone…) is forgotten after this long.
KEEP_FOR: Final = timedelta(days=3)
MAX_PER_PERSON: Final = 20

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
# Phases in which the machine still has something to do
BUSY: Final = frozenset({"attention", "paused", "waiting", "running", "unknown"})


def plain(state: str) -> str:
    """Lower case, no accents, words separated by single spaces."""
    ascii_only = "".join(c for c in unicodedata.normalize("NFD", state) if not "\u0300" <= c <= "\u036f")
    return re.sub(r"[^a-z0-9%]+", " ", ascii_only.lower()).strip()


def phase_of(state: str) -> str:
    """What the appliance is doing, from the words of its state."""
    words = plain(state)
    for phase, pattern in STATE_WORDS:
        if re.search(pattern, words):
            return phase
    return "unknown"


class Reminders:
    """The pending reminders, and what they watch."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Nothing is watched before async_load."""
        self.hass = hass
        self._store: Store[list[dict[str, Any]]] = Store(hass, STORE_VERSION, STORE_KEY)
        self._items: list[dict[str, Any]] = []
        self._watching: dict[int, list[CALLBACK_TYPE]] = {}
        self._timers: dict[int, CALLBACK_TYPE] = {}
        self._listeners: list[tuple[str, Callable[[list[str]], None]]] = []

    async def async_load(self) -> None:
        """Read the reminders left by the last run."""
        limit = (dt_util.utcnow() - KEEP_FOR).timestamp()
        self._items = [item for item in await self._store.async_load() or [] if item.get("created", 0) > limit]
        for item in self._items:
            self._watch(item)

    @callback
    def async_stop(self) -> None:
        """Stop watching (the integration is unloaded); the reminders stay on disk."""
        for item in self._items:
            self._unwatch(item)

    def entities_of(self, user_id: str) -> list[str]:
        """The entities a person waits for."""
        return [item["entity_id"] for item in self._items if item["user_id"] == user_id]

    @callback
    def async_listen(self, user_id: str, listener: Callable[[list[str]], None]) -> CALLBACK_TYPE:
        """Tell this listener the person's list, now and each time it changes."""
        entry = (user_id, listener)
        self._listeners.append(entry)
        listener(self.entities_of(user_id))
        return lambda: self._listeners.remove(entry)

    async def async_set(self, user_id: str, entity_id: str, item: dict[str, Any] | None) -> None:
        """Ask for a reminder (replacing the one already there), or drop it (None)."""
        for old in [i for i in self._items if i["user_id"] == user_id and i["entity_id"] == entity_id]:
            self._drop(old)
        if item is not None:
            if len(self.entities_of(user_id)) >= MAX_PER_PERSON:
                raise HomeAssistantError("Too many pending reminders")
            new = {**item, "user_id": user_id, "entity_id": entity_id, "created": dt_util.utcnow().timestamp()}
            self._items.append(new)
            self._watch(new)
        await self._changed(user_id)

    async def _changed(self, user_id: str) -> None:
        await self._store.async_save(self._items)
        for listener_user, listener in list(self._listeners):
            if listener_user == user_id:
                listener(self.entities_of(user_id))

    def _watch(self, item: dict[str, Any]) -> None:
        @callback
        def changed(event: Event[EventStateChangedData]) -> None:
            self._check(item, event.data["new_state"])

        @callback
        def started(hass: HomeAssistant) -> None:
            # The machine may have finished while Home Assistant was restarting
            self._check(item, hass.states.get(item["entity_id"]))

        stops = self._watching[id(item)] = [async_track_state_change_event(self.hass, item["entity_id"], changed)]
        stop_waiting = async_at_started(self.hass, started)
        if item in self._items:  # not already finished
            stops.append(stop_waiting)

    def _unwatch(self, item: dict[str, Any]) -> None:
        for stop in self._watching.pop(id(item), []):
            stop()
        if timer := self._timers.pop(id(item), None):
            timer()

    def _drop(self, item: dict[str, Any]) -> None:
        self._unwatch(item)
        if item in self._items:
            self._items.remove(item)

    @callback
    def _check(self, item: dict[str, Any], state: State | None) -> None:
        """Is it finished? By its words, or for a smart plug, once its power stayed low long enough."""
        if state is None or state.state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
            return
        if item.get("threshold") is None:
            busy = state.state == "on" if state.domain == "binary_sensor" else phase_of(state.state) in BUSY
            if not busy:
                self._finish(item)
            return
        try:
            watts = float(state.state) * (1000 if state.attributes.get("unit_of_measurement") == "kW" else 1)
        except ValueError:
            return
        timer = self._timers.get(id(item))
        if watts > item["threshold"]:
            if timer:
                self._timers.pop(id(item))()
        elif not timer:

            @callback
            def low_long_enough(_now: datetime) -> None:
                self._timers.pop(id(item), None)
                self._finish(item)

            self._timers[id(item)] = async_call_later(self.hass, item["off_minutes"] * 60, low_long_enough)

    @callback
    def _finish(self, item: dict[str, Any]) -> None:
        self._drop(item)
        self.hass.async_create_task(self._send(item), f"{DOMAIN} reminder")

    async def _send(self, item: dict[str, Any]) -> None:
        await self._changed(item["user_id"])
        sent = False
        for service in phones_of(self.hass, item["user_id"]):
            try:
                await self.hass.services.async_call(
                    "notify", service, {"title": item["title"], "message": item["message"]}, blocking=True
                )
                sent = True
            except HomeAssistantError as err:
                _LOGGER.warning("Reminder not sent to %s: %s", service, err)
        if not sent:
            persistent_notification.async_create(
                self.hass, item["message"], item["title"], f"{DOMAIN}_{item['entity_id']}"
            )


@callback
def phones_of(hass: HomeAssistant, user_id: str) -> list[str]:
    """The notify services of a person's phones (Companion app)."""
    if not (entries := hass.config_entries.async_loaded_entries("mobile_app")):
        return []
    from homeassistant.components.mobile_app.util import (
        get_notify_service,
        supports_push,
    )

    services = []
    for entry in entries:
        webhook_id = entry.data.get("webhook_id")
        if entry.data.get("user_id") != user_id or not webhook_id:
            continue
        try:
            if supports_push(hass, webhook_id) and (service := get_notify_service(hass, webhook_id)):
                services.append(service)
        except KeyError:
            continue
    return services


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/reminders/subscribe"})
@callback
def ws_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The entities this person waits for, now and at each change."""
    if (reminders := hass.data.get(DATA)) is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Glasshaus is not loaded")
        return

    @callback
    def forward(entities: list[str]) -> None:
        connection.send_message(websocket_api.event_message(msg["id"], {"entities": entities}))

    connection.send_result(msg["id"])
    connection.subscriptions[msg["id"]] = reminders.async_listen(connection.user.id, forward)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/reminders/set",
        vol.Required("entity_id"): vol.All(str, vol.Match(r"^[a-z0-9_]+\.[a-z0-9_]+$")),
        vol.Required("on"): bool,
        vol.Optional("title"): vol.All(str, vol.Length(min=1, max=200)),
        vol.Optional("message"): vol.All(str, vol.Length(min=1, max=500)),
        # A smart plug: finished once its power stayed under the threshold this long
        vol.Optional("threshold"): vol.All(vol.Coerce(float), vol.Range(min=0)),
        vol.Optional("off_minutes", default=5): vol.All(vol.Coerce(float), vol.Range(min=0, max=120)),
    }
)
@websocket_api.async_response
async def ws_set(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Ask for a reminder, or drop it."""
    if (reminders := hass.data.get(DATA)) is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Glasshaus is not loaded")
        return
    entity_id = msg["entity_id"]
    if not connection.user.permissions.check_entity(entity_id, "read"):
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "Not allowed to read this entity")
        return
    item = None
    if msg["on"]:
        item = {
            "title": msg.get("title", "Glasshaus"),
            "message": msg.get("message", entity_id),
            "threshold": msg.get("threshold"),
            "off_minutes": msg["off_minutes"],
        }
    try:
        await reminders.async_set(connection.user.id, entity_id, item)
    except HomeAssistantError as err:
        connection.send_error(msg["id"], websocket_api.ERR_HOME_ASSISTANT_ERROR, str(err))
        return
    connection.send_result(msg["id"])


async def async_setup(hass: HomeAssistant) -> None:
    """Watch the pending reminders and answer the cards."""
    websocket_api.async_register_command(hass, ws_subscribe)
    websocket_api.async_register_command(hass, ws_set)
    reminders = Reminders(hass)
    await reminders.async_load()
    hass.data[DATA] = reminders


@callback
def async_unload(hass: HomeAssistant) -> None:
    """Stop watching; the pending reminders stay on disk."""
    if reminders := hass.data.pop(DATA, None):
        reminders.async_stop()


async def async_forget(hass: HomeAssistant) -> None:
    """Glasshaus was deleted: delete its reminders."""
    await Store(hass, STORE_VERSION, STORE_KEY).async_remove()
