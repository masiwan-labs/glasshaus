"""What Glasshaus cannot fix by itself, told in Settings › Repairs."""

from __future__ import annotations

from pathlib import Path

from homeassistant.core import HomeAssistant
from homeassistant.helpers import issue_registry as ir

from .const import (
    DOMAIN,
    ISSUE_OLD_PLUGIN,
    ISSUE_OLD_THEME_FILE,
    ISSUE_RESOURCES_YAML,
    ISSUE_THEMES_NOT_LOADED,
    OLD_PLUGIN_DIR,
    OLD_THEME_FILES,
)

ALL_ISSUES = (ISSUE_RESOURCES_YAML, ISSUE_THEMES_NOT_LOADED, ISSUE_OLD_PLUGIN, ISSUE_OLD_THEME_FILE)


def _set(hass: HomeAssistant, issue_id: str, active: bool, placeholders: dict[str, str] | None = None) -> None:
    if active:
        ir.async_create_issue(
            hass,
            DOMAIN,
            issue_id,
            is_fixable=False,
            severity=ir.IssueSeverity.WARNING,
            translation_key=issue_id,
            translation_placeholders=placeholders,
            learn_more_url="https://github.com/masiwan-labs/glasshaus/blob/main/docs/INSTALLATION.md",
        )
    else:
        ir.async_delete_issue(hass, DOMAIN, issue_id)


def find_leftovers(config_dir: str) -> tuple[bool, list[str]]:
    """The plugin folder of the previous HACS install, and theme files from before the integration."""
    root = Path(config_dir)
    return (root / OLD_PLUGIN_DIR).is_dir(), [name for name in OLD_THEME_FILES if (root / name).is_file()]


async def async_check(hass: HomeAssistant, *, resources_yaml: bool, bundle_url: str, themes_loaded: bool) -> None:
    """Create or clear each issue from what the setup found."""
    _set(hass, ISSUE_RESOURCES_YAML, resources_yaml, {"url": bundle_url})
    _set(hass, ISSUE_THEMES_NOT_LOADED, not themes_loaded)
    old_plugin, old_themes = await hass.async_add_executor_job(find_leftovers, hass.config.config_dir)
    _set(hass, ISSUE_OLD_PLUGIN, old_plugin, {"folder": OLD_PLUGIN_DIR})
    _set(hass, ISSUE_OLD_THEME_FILE, bool(old_themes), {"files": ", ".join(old_themes)})


def async_clear(hass: HomeAssistant) -> None:
    """Forget every issue (the integration was removed)."""
    for issue_id in ALL_ISSUES:
        ir.async_delete_issue(hass, DOMAIN, issue_id)
