"""The Glasshaus panel in the sidebar: the house's look, Home Assistant's interface, dashboards, each person's preferences."""

from __future__ import annotations

from homeassistant.components import frontend, panel_custom
from homeassistant.core import HomeAssistant

from .const import DOMAIN, PANEL_ELEMENT, PANEL_ICON, PANEL_URL_PATH
from .files import Build


async def async_register(hass: HomeAssistant, build: Build) -> None:
    """Add the panel (replacing one left by an earlier setup of this run)."""
    frontend.async_remove_panel(hass, PANEL_URL_PATH, warn_if_unknown=False)
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL_PATH,
        webcomponent_name=PANEL_ELEMENT,
        sidebar_title="Glasshaus",
        sidebar_icon=PANEL_ICON,
        module_url=build.bundle_url,
        require_admin=False,
        config_panel_domain=DOMAIN,
    )


def async_remove(hass: HomeAssistant) -> None:
    """Take the panel out of the sidebar."""
    frontend.async_remove_panel(hass, PANEL_URL_PATH, warn_if_unknown=False)
