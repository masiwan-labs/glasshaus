"""Glass notifications: the `glasshaus.notify` action shows a message at the top of every open Home Assistant page.

Each page subscribes when it opens; a message goes to the pages open at that moment and is not kept.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any, Final

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, ServiceCall, callback
from homeassistant.helpers import config_validation as cv
from homeassistant.util.ulid import ulid_now

from .const import DOMAIN

DATA: Final = f"{DOMAIN}_notifications"
LEVELS: Final = ("info", "success", "warning", "critical")

type Listener = Callable[[dict[str, Any]], None]

NOTIFY_SCHEMA: Final = vol.Schema(
    {
        vol.Required("message"): vol.All(cv.string, vol.Length(min=1, max=500)),
        vol.Optional("title"): vol.All(cv.string, vol.Length(max=200)),
        vol.Optional("icon"): cv.icon,
        vol.Optional("level", default="info"): vol.In(LEVELS),
        # Seconds on screen; 0: until someone touches it. Without it, the level decides.
        vol.Optional("duration"): vol.All(vol.Coerce(float), vol.Range(min=0, max=3600)),
        # Its details open when the notification is touched
        vol.Optional("entity_id"): cv.entity_id,
        # A notification with the same tag takes the place of the one on screen
        vol.Optional("tag"): vol.All(cv.string, vol.Length(min=1, max=100)),
    }
)
DISMISS_SCHEMA: Final = vol.Schema({vol.Optional("tag"): cv.string})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/notifications/subscribe"})
@callback
def ws_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send this page the notifications, as they come."""
    listeners: list[Listener] = hass.data[DATA]

    @callback
    def forward(payload: dict[str, Any]) -> None:
        connection.send_message(websocket_api.event_message(msg["id"], payload))

    listeners.append(forward)
    connection.subscriptions[msg["id"]] = lambda: listeners.remove(forward)
    connection.send_result(msg["id"])


@callback
def async_setup(hass: HomeAssistant) -> None:
    """Register the actions and the pages' subscription."""
    listeners: list[Listener] = hass.data.setdefault(DATA, [])

    @callback
    def tell(payload: dict[str, Any]) -> None:
        for listener in list(listeners):
            listener(payload)

    @callback
    def notify(call: ServiceCall) -> None:
        tell({"show": {**call.data, "id": call.data.get("tag") or ulid_now()}})

    @callback
    def dismiss(call: ServiceCall) -> None:
        tell({"dismiss": call.data.get("tag")})

    hass.services.async_register(DOMAIN, "notify", notify, schema=NOTIFY_SCHEMA)
    hass.services.async_register(DOMAIN, "dismiss", dismiss, schema=DISMISS_SCHEMA)
    websocket_api.async_register_command(hass, ws_subscribe)
