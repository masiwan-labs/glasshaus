"""Glasshaus: frosted-glass cards and themes for Home Assistant, installed in one download.

Once added, the integration serves the cards from its own folder, keeps the dashboard resource
pointing at them, writes the themes into `themes/glasshaus/` and reloads them, and adds the Glasshaus
panel to the sidebar (its settings live in Home Assistant's frontend data) and loads the cards' file on
every page, so that a Glasshaus theme also restyles Home Assistant's own interface. It also keeps the
"Notify me when it's done" reminders asked from the cards, sends the important alerts to the phones of those who asked
for them, and shows glass notifications on every open page
(`glasshaus.notify`). Anything it cannot do itself (resources in YAML, a themes folder Home Assistant does not
read, an earlier install left behind) is reported in Settings › Repairs.
"""

from __future__ import annotations

import logging
from pathlib import Path

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType

from . import notifications, panel, phone, reminders, repairs, resources, shell, themes
from .const import DOMAIN
from .files import Build, async_serve, read_build

_LOGGER = logging.getLogger(__name__)

type GlasshausConfigEntry = ConfigEntry[Build]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register the actions: automations can name them before the integration is ready."""
    notifications.async_setup(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: GlasshausConfigEntry) -> bool:
    """Serve the cards, point the dashboards at them, install the themes."""
    build = await hass.async_add_executor_job(read_build, Path(__file__).parent)
    if build is None:
        _LOGGER.error("The built files are missing: install Glasshaus from a release (HACS), not from the source code")
        return False
    entry.runtime_data = build

    await async_serve(hass, build)
    await panel.async_register(hass, build)
    shell.async_register(hass, build.bundle_url)
    await reminders.async_setup(hass)
    await phone.async_setup(hass)
    result = await resources.async_ensure(hass, build.bundle_url)
    _LOGGER.debug("Dashboard resource %s: %s", build.bundle_url, result)
    themes_loaded = await themes.async_install(hass, build.themes_source)
    await repairs.async_check(
        hass,
        resources_yaml=result is resources.ResourceResult.YAML,
        bundle_url=build.bundle_url,
        themes_loaded=themes_loaded,
    )
    return True


async def async_unload_entry(hass: HomeAssistant, entry: GlasshausConfigEntry) -> bool:
    """Take the panel away; the served files stay until Home Assistant restarts."""
    panel.async_remove(hass)
    shell.async_remove(hass)
    reminders.async_unload(hass)
    await phone.async_unload(hass)
    return True


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Glasshaus was deleted: take the resource and the themes away."""
    removed = await resources.async_remove(hass)
    _LOGGER.debug("Removed %d dashboard resource(s)", removed)
    await themes.async_uninstall(hass)
    await reminders.async_forget(hass)
    await phone.async_forget(hass)
    repairs.async_clear(hass)
