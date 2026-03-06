# AGENTS.md - Development Guide for Svengali

This document provides essential information for AI coding agents working in this repository.

## Project Overview

Svengali is a set of tools that fetches and manages tags for stories from a local MCStories mirror using the gregariousfrog.com API. It's a single-file utility script with no test suite.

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
├── svengali.py          # Main CLI script (single file)
├── mirror-tree          # Example mirror directory listing
├── old/                 # Legacy webextension code (deprecated)
│   └── webextension/
└── AGENTS.md           # This file
```

## Dependencies

Declared in inline script metadata (PEP 723): `click`, `requests`, `beautifulsoup4`, `lxml`

## Python Version

- **Minimum**: Python 3.10
- **Recommended**: Python 3.12+
- Uses modern type hint syntax (union operator `|`)
