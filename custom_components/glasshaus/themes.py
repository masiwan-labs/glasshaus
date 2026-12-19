"""Write the Glasshaus themes into the configuration folder and have Home Assistant read them."""

from __future__ import annotations

import logging
import shutil
from pathlib import Path

from homeassistant.components.frontend import async_get_theme_names
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError

from .const import THEME_FILE, THEME_PROBE, THEME_SUBDIR, THEMES_DIR

_LOGGER = logging.getLogger(__name__)


def target(hass: HomeAssistant) -> Path:
    """`<config>/themes/glasshaus/glasshaus.yaml`."""
    return Path(hass.config.path(THEMES_DIR, THEME_SUBDIR, THEME_FILE))


def copy_if_changed(source: Path, dest: Path) -> bool:
    """Copy the themes file when its content differs; True when something was written."""
    if dest.is_file() and dest.read_bytes() == source.read_bytes():
        return False
    dest.parent.mkdir(parents=True, exist_ok=True)
    temporary = dest.with_suffix(".tmp")
    shutil.copyfile(source, temporary)
    temporary.replace(dest)
    return True


def delete(dest: Path) -> None:
    """Remove our themes file and its folder when it is left empty."""
    dest.unlink(missing_ok=True)
    try:
        dest.parent.rmdir()
    except OSError:
        pass  # not empty: someone keeps their own files there


async def async_reload(hass: HomeAssistant) -> None:
    """Ask the frontend to read the themes again."""
    try:
        await hass.services.async_call("frontend", "reload_themes", blocking=True)
    except HomeAssistantError as err:
        _LOGGER.warning("Could not reload the themes: %s", err)


def loaded(hass: HomeAssistant) -> bool:
    """Whether Home Assistant lists the Glasshaus themes."""
    return THEME_PROBE in async_get_theme_names(hass)


async def async_install(hass: HomeAssistant, source: Path) -> bool:
    """Write the themes, reload them when they changed (or are not listed yet); returns whether they are listed."""
    written = await hass.async_add_executor_job(copy_if_changed, source, target(hass))
    if written or not loaded(hass):
        await async_reload(hass)
    return loaded(hass)


async def async_uninstall(hass: HomeAssistant) -> None:
    """Remove the themes file and reload."""
    await hass.async_add_executor_job(delete, target(hass))
    await async_reload(hass)
