"""Serve the cards to the browser, under an address that changes with each build."""

from __future__ import annotations

import hashlib
from dataclasses import dataclass
from pathlib import Path

from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant

from .const import BUNDLE_FILE, DOMAIN, FRONTEND_DIR, THEMES_SOURCE, URL_BASE

_REGISTERED = f"{DOMAIN}_static_registered"


@dataclass(frozen=True)
class Build:
    """The files that came with this version of the integration."""

    frontend_dir: Path
    themes_source: Path
    fingerprint: str

    @property
    def base_url(self) -> str:
        """Folder the browser loads from."""
        return f"{URL_BASE}/{self.fingerprint}"

    @property
    def bundle_url(self) -> str:
        """Address of the cards' module, as the dashboard resource points to it."""
        return f"{self.base_url}/{BUNDLE_FILE}"


def read_build(root: Path) -> Build | None:
    """Find the built files next to the integration; None when they are missing (a source checkout)."""
    frontend_dir = root / FRONTEND_DIR
    bundle = frontend_dir / BUNDLE_FILE
    themes = root / THEMES_SOURCE
    if not bundle.is_file() or not themes.is_file():
        return None
    fingerprint = hashlib.sha256(bundle.read_bytes()).hexdigest()[:12]
    return Build(frontend_dir, themes, fingerprint)


async def async_serve(hass: HomeAssistant, build: Build) -> None:
    """Serve the frontend folder once per Home Assistant run (a static path cannot be removed)."""
    served: set[str] = hass.data.setdefault(_REGISTERED, set())
    if build.base_url in served:
        return
    await hass.http.async_register_static_paths(
        [StaticPathConfig(build.base_url, str(build.frontend_dir), cache_headers=True)]
    )
    served.add(build.base_url)
