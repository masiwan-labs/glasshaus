"""Glasshaus on every page of Home Assistant, so a Glasshaus theme can restyle its own interface (src/shell/shell.ts)."""

from __future__ import annotations

from homeassistant.components import frontend
from homeassistant.core import HomeAssistant

from .const import DOMAIN

_KEY = f"{DOMAIN}_extra_module"


def async_register(hass: HomeAssistant, url: str) -> None:
    """Load the cards' file on every page (it is the same file as the dashboard resource, so the browser loads it once)."""
    async_remove(hass)
    frontend.add_extra_js_url(hass, url)
    hass.data[_KEY] = url


def async_remove(hass: HomeAssistant) -> None:
    """Stop loading it (pages opened from now on)."""
    url = hass.data.pop(_KEY, None)
    if url is not None:
        try:
            frontend.remove_extra_js_url(hass, url)
        except KeyError:
            pass
