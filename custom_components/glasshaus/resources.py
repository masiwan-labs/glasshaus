"""Keep exactly one dashboard resource for Glasshaus, pointing at the served build."""

from __future__ import annotations

import re
from enum import StrEnum

from homeassistant.components.lovelace.const import LOVELACE_DATA
from homeassistant.components.lovelace.resources import ResourceStorageCollection
from homeassistant.core import HomeAssistant

from .const import URL_BASE

# Ours, and the ones of earlier installs: HACS's plugin (/hacsfiles/glasshaus/glasshaus.js),
# a manual copy (/local/glasshaus.js?v=…) and the testers' loader (/local/glasshaus-loader.js).
_OURS = re.compile(r"(^|/)glasshaus(-loader)?\.js($|\?)")


class ResourceResult(StrEnum):
    """What happened to the resource."""

    ADDED = "added"
    UPDATED = "updated"
    UNCHANGED = "unchanged"
    YAML = "yaml"  # resources are written in YAML: Home Assistant cannot change them


def is_glasshaus(url: str) -> bool:
    """Whether a resource loads Glasshaus, whichever way it was installed."""
    return url.startswith(f"{URL_BASE}/") or bool(_OURS.search(url.split("#")[0]))


async def _collection(hass: HomeAssistant) -> ResourceStorageCollection | None:
    data = hass.data.get(LOVELACE_DATA)
    if data is None or not isinstance(data.resources, ResourceStorageCollection):
        return None
    await data.resources.async_get_info()  # loads the stored list before it is read
    return data.resources


async def async_ensure(hass: HomeAssistant, url: str) -> ResourceResult:
    """Point the first Glasshaus resource at `url`, add one if there is none, delete the others."""
    resources = await _collection(hass)
    if resources is None:
        return ResourceResult.YAML
    ours = [item for item in resources.async_items() if is_glasshaus(str(item.get("url", "")))]
    if not ours:
        await resources.async_create_item({"res_type": "module", "url": url})
        return ResourceResult.ADDED
    first, *others = ours
    for item in others:
        await resources.async_delete_item(item["id"])
    if first.get("url") == url and first.get("type") == "module" and not others:
        return ResourceResult.UNCHANGED
    await resources.async_update_item(first["id"], {"res_type": "module", "url": url})
    return ResourceResult.UPDATED


async def async_remove(hass: HomeAssistant) -> int:
    """Delete every Glasshaus resource; returns how many there were."""
    resources = await _collection(hass)
    if resources is None:
        return 0
    ours = [item for item in resources.async_items() if is_glasshaus(str(item.get("url", "")))]
    for item in ours:
        await resources.async_delete_item(item["id"])
    return len(ours)
