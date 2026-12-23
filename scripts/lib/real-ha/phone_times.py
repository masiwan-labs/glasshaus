"""The timed rules of the phone alerts (custom_components/glasshaus/phone.py), on Home Assistant's own core with short delays:
left open, bad air that lasts, the night, the end of a machine, a flickering detector, a restart, who may see what. Run in Home Assistant's image by
scripts/lib/real-ha/phone.ts; prints one JSON line per check: [name, ok, detail]."""

import asyncio
import json
import sys
import tempfile
from datetime import datetime
from types import SimpleNamespace

sys.path.insert(0, sys.argv[1])

from custom_components.glasshaus import phone, reminders
from homeassistant.config_entries import ConfigEntries
from homeassistant.core import CoreState, HomeAssistant
from homeassistant.helpers import area_registry, device_registry, entity_registry

phone.AIR_DELAY, phone.AIR_LASTS, phone.OPEN_MINUTES, phone.SAME_DANGER = 0.02, 1.2, 0.01, 0.3
phone.STATE_DONE, phone.PLUG_DONE, phone.SHORTEST_CYCLE = 0.2, 0.6, 0.3
SENT: list[tuple[str, str]] = []
HOUR = {"now": 12}
MAY_SEE = {"me": lambda _id: True, "child": lambda id_: "secret" not in id_}


async def user(user_id):
    return SimpleNamespace(
        name=user_id, is_active=True, permissions=SimpleNamespace(check_entity=lambda id_, _policy: MAY_SEE[user_id](id_))
    )


async def start(folder):
    hass = HomeAssistant(folder)
    hass.auth = SimpleNamespace(async_get_user=user)
    hass.config_entries = ConfigEntries(hass, {})
    await hass.config_entries.async_initialize()
    for registry in (area_registry, device_registry, entity_registry):
        if hasattr(registry, "async_setup"):
            registry.async_setup(hass)
        await registry.async_load(hass)
    hass.set_state(CoreState.running)

    async def take(call):
        title = call.data.get("title")
        SENT.append((call.service, f"{title} | {call.data['message']}" if title else f"clear {call.data['data']['tag']}"))

    for name in ("me", "child"):
        hass.services.async_register("notify", name, take)
    alerts = phone.PhoneAlerts(hass)
    await alerts.async_load()
    return hass, alerts


def check(name, wanted, detail=None):
    got = [text for _who, text in SENT] if detail is None else detail
    print(json.dumps([f"Phone: {name}", got == wanted, " / ".join(map(str, got)) or "nothing sent"], ensure_ascii=False))
    SENT.clear()


async def main():
    phone.phones_of = reminders.phones_of = lambda _hass, user_id: {user_id: user_id}
    phone.dt_util = SimpleNamespace(utcnow=phone.dt_util.utcnow, now=lambda: datetime(2026, 1, 1, HOUR["now"]))
    folder = tempfile.mkdtemp()
    hass, alerts = await start(folder)

    async def put(entity_id, state, wait=0.1, **attributes):
        hass.states.async_set(entity_id, state, attributes)
        await asyncio.sleep(wait)

    def co2(value, wait=0.1):
        return put("sensor.co2", value, wait, device_class="carbon_dioxide", unit_of_measurement="ppm", friendly_name="Bedroom")

    window = {"device_class": "door", "friendly_name": "Back door"}
    leak = {"device_class": "moisture", "friendly_name": "Sink"}

    await put("binary_sensor.leak", "on", **leak)
    check("nobody asked, nothing sent", [])
    await alerts.async_set("me", {"open": True}, "en")
    await asyncio.sleep(0.1)
    check("turned on during a leak: said", ["Water leak detected | Sink"])

    await put("binary_sensor.leak", "unavailable", **leak)
    await put("binary_sensor.leak", "on", **leak)
    await put("binary_sensor.leak", "off", **leak)
    await put("binary_sensor.leak", "on", **leak)
    check("a detector that flickers: one danger", [])
    await put("binary_sensor.leak", "off", 0.4, **leak)
    await put("binary_sensor.leak", "on", **leak)
    check("a new leak: said again", ["Water leak detected | Sink"])

    await put("binary_sensor.door", "on", 0.2, **window)
    await put("binary_sensor.door", "off", 0.7, **window)
    check("a door closed in time", [])
    await put("binary_sensor.door", "on", 0.9, **window)
    check("a door left open", ["Back door is open | for 0.01 min"])
    await put("binary_sensor.door", "off", **window)
    check("closed: the message leaves the phone", ["clear glasshaus-open:binary_sensor.door"])

    await co2(1300, 0.4)
    await co2(700, 1.4)
    check("bad air for a moment", [])
    await co2(1300, 1.6)
    check("bad air that lasts", ["Bedroom: open the window | CO₂ 1,300 ppm · 10 minutes are enough"])
    await co2(950)
    await co2(1100, 1.6)
    check("around the limit: not said again", [])
    await co2(600)
    check("good again: the message leaves", ["clear glasshaus-air:sensor.co2"])
    HOUR["now"] = 3
    await co2(1300, 1.6)
    check("at night: nobody is woken up", [])
    HOUR["now"] = 7
    alerts._look_at_air()
    await asyncio.sleep(0.1)
    check("in the morning, if it is still needed", ["Bedroom: open the window | CO₂ 1,300 ppm · 10 minutes are enough"])
    HOUR["now"] = 3
    await put("sensor.co", 60, device_class="carbon_monoxide", unit_of_measurement="ppm", friendly_name="Boiler")
    check("carbon monoxide at night: at once", ["Carbon monoxide, open the windows and get out | Boiler · CO 60 ppm"])
    HOUR["now"] = 12

    bell = hass.data[phone.REMINDERS] = reminders.Reminders(hass)
    await alerts.async_set("me", {"appliances": True}, "en")

    def plug(watts, wait=0.1):
        return put("sensor.washing_machine_power", watts, wait, device_class="power", unit_of_measurement="W", friendly_name="Washing machine power")

    done = "Washing machine | Washing machine: it's done."
    check("told of every machine: the bell is not offered", [True], [bell.tells_all("me")])
    await plug(1800, 0.4)
    await plug(2, 0.3)
    await plug(900, 0.4)
    check("a pause in the cycle: not done yet", [])
    await plug(2, 0.8)
    check("a machine on a smart plug is done", [done])
    await plug(1, 0.8)
    await plug(50, 0.1)
    await plug(1, 0.8)
    check("a short spike is not a cycle", [])
    await bell.async_set("me", "sensor.washing_machine_power", {"title": "Bell", "message": "done", "threshold": 5, "off_minutes": 0.002})
    await plug(1800, 0.4)
    await plug(2, 0.9)
    check("asked with the bell too: one message", ["Bell | done"])
    await put("sensor.dryer_state", "Drying", 0.4, friendly_name="Dryer")
    await put("sensor.dryer_state", "unavailable", 0.4)
    await put("sensor.dryer_state", "Finished", 0.4, friendly_name="Dryer")
    check("a connected machine is done", ["Dryer | Dryer: it's done."])

    await alerts.async_set("child", {"appliances": False}, "fr")
    await asyncio.sleep(0.1)
    SENT.clear()
    await put("binary_sensor.secret_smoke", "on", device_class="smoke", friendly_name="Attic")
    check("only to those who may see the detector", ["me"], [who for who, _t in SENT])
    await put("binary_sensor.kitchen_smoke", "on", device_class="smoke", friendly_name="Cuisine")
    check("each in their language", ["Fumée détectée | Cuisine", "Smoke detected | Cuisine"], sorted(t for _w, t in SENT))
    await put("event.doorbell", "a", device_class="doorbell", friendly_name="Porte")
    await put("event.doorbell", "b", device_class="doorbell", friendly_name="Porte")
    check("the doorbell, once per ring", ["Quelqu'un sonne à la porte | Porte", "Someone is at the door | Porte"], sorted(t for _w, t in SENT))
    await alerts.async_set("child", None, "fr")

    states = hass.states.async_all()
    await alerts.async_stop()
    hass, alerts = await start(folder)
    for state in states:
        hass.states.async_set(state.entity_id, state.state, state.attributes)
    alerts._follow()
    await asyncio.sleep(0.2)
    check("after a restart: what was said is not said again", [])
    await alerts.async_set("me", None, "en")
    await put("binary_sensor.kitchen_smoke", "off", 0.4, device_class="smoke")
    await put("binary_sensor.kitchen_smoke", "on", device_class="smoke")
    check("turned off: nothing any more", [])


asyncio.run(main())
