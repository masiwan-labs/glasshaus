"""Names shared by the Glasshaus integration."""

from __future__ import annotations

from typing import Final

DOMAIN: Final = "glasshaus"

# What the release puts next to the Python files (built by `npm run build`, never committed).
BUNDLE_FILE: Final = "glasshaus.js"
FRONTEND_DIR: Final = "frontend"
THEMES_SOURCE: Final = "themes/glasshaus-themes.yaml"

# Where the files are served: the folder name changes with the bundle's content, so browsers never
# keep an old version in their cache.
URL_BASE: Final = "/glasshaus-files"

# Where the themes are written in the configuration folder (read by `frontend: themes: !include_dir_merge_named themes`).
THEMES_DIR: Final = "themes"
THEME_SUBDIR: Final = "glasshaus"
THEME_FILE: Final = "glasshaus.yaml"
# One theme name is enough to know Home Assistant read the file.
THEME_PROBE: Final = "Glasshaus Midnight"

# Older ways of installing Glasshaus, found and reported in Repairs.
OLD_PLUGIN_DIR: Final = "www/community/glasshaus"
OLD_THEME_FILES: Final = ("themes/glasshaus-themes.yaml", "themes/glasshaus.yaml")

# The settings panel (sidebar › Glasshaus), drawn by the cards' module
PANEL_URL_PATH: Final = "glasshaus"
PANEL_ELEMENT: Final = "glasshaus-panel"
PANEL_ICON: Final = "mdi:home-variant-outline"

# Repairs
ISSUE_RESOURCES_YAML: Final = "resources_yaml"
ISSUE_THEMES_NOT_LOADED: Final = "themes_not_loaded"
ISSUE_OLD_PLUGIN: Final = "old_plugin"
ISSUE_OLD_THEME_FILE: Final = "old_theme_file"
