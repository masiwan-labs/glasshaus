"""Adding Glasshaus: nothing to ask, one entry per Home Assistant."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from .const import DOMAIN


class GlasshausConfigFlow(ConfigFlow, domain=DOMAIN):
    """Create the single Glasshaus entry."""

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Show a confirmation, then create the entry."""
        if user_input is None:
            return self.async_show_form(step_id="user")
        return self.async_create_entry(title="Glasshaus", data={})
