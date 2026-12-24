"""Reads made-up houses (JSON, from scripts/test-phone.ts) and says what each would send to a phone."""

import importlib
import json
import sys
import types
from datetime import UTC, datetime
from pathlib import Path

# As a package, without its __init__.py: that one needs Home Assistant
folder = Path(__file__).parents[2] / "custom_components/glasshaus"
package = types.ModuleType("glasshaus")
package.__path__ = [str(folder)]
sys.modules["glasshaus"] = package
house = importlib.import_module("glasshaus.house")
machines = importlib.import_module("glasshaus.machines")


def read(made_up: dict) -> dict:
    things = {
        id_: house.Thing(
            id_,
            state["state"],
            state["attributes"],
            made_up["entities"][id_].get("area_id"),
            made_up["entities"][id_].get("device_id"),
            made_up["entities"][id_].get("platform", ""),
            category=made_up["entities"][id_].get("entity_category", ""),
            device_name=made_up["devices"].get(made_up["entities"][id_].get("device_id"), {}).get("name", ""),
        )
        for id_, state in made_up["states"].items()
    }
    areas = {id_: house.Area(id_, area["name"]) for id_, area in made_up["areas"].items()}
    rooms, how_long = house.air_of(things, areas)
    asked = [r for r in rooms if r.advice in house.ADVICE]
    return {
        "air": sorted([r.id, r.advice, r.because.entity, r.device, {lang: house.measure_text(r.because, lang) for lang in house.LANGUAGES}] for r in asked),
        "how_long": how_long if any(r.advice == "open" for r in asked) else None,
        "dangers": sorted(id_ for id_, x in things.items() if x.known and house.can_be_danger(x) and house.danger_of(x)),
        "open": sorted(id_ for id_, x in things.items() if house.opening_of(x)),
        "machines": sorted(
            ([m.kind, m.name, m.main, machines.runs(m, things, datetime.now(UTC))] for m in machines.find_machines(things.values())),
            key=lambda found: found[2],
        ),
        "bells": sorted(id_ for id_, x in things.items() if house.is_doorbell(x)),
    }


json.dump({"houses": [read(x) for x in json.load(sys.stdin)], "texts": house.TEXTS}, sys.stdout)
