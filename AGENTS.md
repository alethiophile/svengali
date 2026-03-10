# AGENTS.md - Development Guide for Svengali

This document provides essential information for AI coding agents working in this repository.

## Project Overview

Svengali is a set of tools that fetches and manages tags for stories from a
local MCStories mirror using the gregariousfrog.com API. It includes a
single-file Python script and a browser user-script, which can be used either
from a webextension or from Tampermonkey.

## Build/Run Commands

The Python script uses `uv` for dependency management with inline script metadata.

### Progress Reporting

In the Python CLI, use `\r` for in-place progress updates. Use `\033[K` to clear
the line before updating. Set `nl=False` to prevent newline.

```python
if not verbose:
    url_string = f"{title_url:70s}"
    click.echo(f"\r\033[KFetching: {url_string} [{current}/{total_stories}]", nl=False)
```

## Project Structure

```
svengali/
├── svengali.py          # Python CLI script (single file)
├── webextension         # webextension framework directory
│   └── content
│       └── mcstories-tags.user.js   # main browser extension script
├── mirror-tree         # Example mirror directory listing
├── API.md              # gregariousfrog API documentation (reverse-engineered)
└── AGENTS.md           # This file
```

## Dependencies

Declared in inline script metadata (PEP 723): `click`, `requests`, `beautifulsoup4`, `lxml`

## Python Version

- **Minimum**: Python 3.10
- **Recommended**: Python 3.12+
- Uses modern type hint syntax (union operator `|`)
