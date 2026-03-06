#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.10"
# dependencies = [
#     "click",
#     "requests",
#     "types-requests",
#     "beautifulsoup4",
#     "lxml",
# ]
# ///

import json
import re
import time
from pathlib import Path
from typing import Any, cast

import click  # type: ignore[import-not-found]
import requests  # type: ignore[import-untyped]
from bs4 import BeautifulSoup  # type: ignore[import-not-found]


API_BASE = "https://www.gregariousfrog.com/svengali/servers"

API_HEADERS = {
    "Accept": "text/javascript, application/javascript, */*; q=0.01",
    "X-Requested-With": "XMLHttpRequest",
    "Referer": "https://www.gregariousfrog.com/svengali/svengali.html",
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) Gecko/20100101 Firefox/146.0",
}


def parse_jsonp(text: str) -> Any:
    match = re.search(r"^[a-zA-Z0-9_]+\((.*)\)$", text.strip(), re.DOTALL)
    if match:
        return json.loads(match.group(1))
    return json.loads(text)


def fetch_api(endpoint: str, params: dict[str, Any], verbose: bool = False) -> dict[str, Any] | None:
    url = f"{API_BASE}/{endpoint}"
    params = {**params, "callback": "jsonp"}
    
    for attempt in range(3):
        try:
            if verbose:
                click.echo(f"  Fetching {endpoint} with params: {params}")
            resp = requests.get(url, params=params, headers=API_HEADERS, timeout=30)
            resp.raise_for_status()
            result = parse_jsonp(resp.text)
            if isinstance(result, dict):
                return result
            return None
        except requests.RequestException as e:
            if attempt < 2:
                wait = (attempt + 1) * 2
                if verbose:
                    click.echo(f"  Request failed, retrying in {wait}s: {e}")
                time.sleep(wait)
            else:
                click.echo(f"  Error fetching {endpoint}: {e}", err=True)
                return None
    return None


def build_tag_lookup(
    tag_data: dict[str, Any],
    lookup: dict[str, dict[str, Any]] | None = None,
    path: list[Any] | None = None,
) -> dict[str, dict[str, Any]]:
    if lookup is None:
        lookup = {}
    if path is None:
        path = []
    
    if "children" in tag_data and "tag" in tag_data["children"]:
        for tag in tag_data["children"]["tag"]:
            tag_id = tag.get("id")
            if tag_id is not None:
                lookup[str(tag_id)] = {
                    "name": tag.get("name", ""),
                    "description": tag.get("description", ""),
                    "path": path.copy(),
                }
                build_tag_lookup(tag, lookup, path + [tag_id])
    
    return lookup


def get_tag_hierarchy(mirror_path: Path, force: bool, verbose: bool) -> dict[str, Any]:
    tags_file = mirror_path / "tags.json"
    
    if tags_file.exists() and not force:
        if verbose:
            click.echo("Loading existing tag hierarchy from tags.json")
        with open(tags_file) as f:
            return cast(dict[str, Any], json.load(f))
    
    if verbose:
        click.echo("Fetching tag hierarchy from API...")
    
    data = fetch_api("GetTagList.php", {}, verbose)
    if data is None:
        raise click.ClickException("Failed to fetch tag hierarchy")
    
    with open(tags_file, "w") as f:
        json.dump(data, f, indent=2)
    
    if verbose:
        click.echo(f"Saved tag hierarchy to {tags_file}")
    
    return data


def parse_titles_index(titles_path: Path) -> dict[str, str]:
    from bs4 import Tag
    
    stories = {}
    
    for html_file in sorted(titles_path.glob("*.html")):
        if html_file.name == "index.html":
            continue
        
        with open(html_file) as f:
            soup = BeautifulSoup(f, "lxml")
        
        for story_div in soup.find_all("div", class_="story"):
            if not isinstance(story_div, Tag):
                continue
            link = story_div.find("a")
            if isinstance(link, Tag) and link.get("href"):
                href = link["href"]
                if not isinstance(href, str):
                    continue
                match = re.match(r"^\.\./([^/]+)/index\.html$", href)
                if match:
                    title_url = match.group(1)
                    cite = link.find("cite")
                    title_name = cite.get_text(strip=True) if isinstance(cite, Tag) else link.get_text(strip=True)
                    stories[title_url] = title_name
    
    return stories


def parse_story_index(index_path: Path) -> tuple[str, str, list[str], list[str]]:
    from bs4 import Tag
    
    with open(index_path) as f:
        soup = BeautifulSoup(f, "lxml")
    
    title_elem = soup.find("h3", class_="title")
    title_name = title_elem.get_text(strip=True) if isinstance(title_elem, Tag) else ""
    
    author = ""
    byline = soup.find("h3", class_="byline")
    if isinstance(byline, Tag):
        author_link = byline.find("a")
        if isinstance(author_link, Tag):
            author = author_link.get_text(strip=True)
    
    codes = []
    codes_div = soup.find("div", class_="storyCodes")
    if isinstance(codes_div, Tag):
        for link in codes_div.find_all("a"):
            code = link.get_text(strip=True)
            if code:
                codes.append(code)
    
    chapters = []
    
    index_table = soup.find("table", class_="index", id="index")
    if isinstance(index_table, Tag):
        for row in index_table.find_all("tr"):
            link = row.find("a")
            if isinstance(link, Tag) and link.get("href"):
                href = link["href"]
                if isinstance(href, str):
                    chapters.append(href.replace(".html", ""))
    
    if not chapters:
        chapter_div = soup.find("div", class_="chapter")
        if isinstance(chapter_div, Tag):
            link = chapter_div.find("a")
            if isinstance(link, Tag) and link.get("href"):
                href = link["href"]
                if isinstance(href, str):
                    chapters.append(href.replace(".html", ""))
    
    return title_name, author, chapters, codes


def ids_to_tags(tag_ids: list[Any], tag_lookup: dict[str, dict[str, Any]]) -> list[str]:
    tags = []
    for tid in tag_ids:
        tag_info = tag_lookup.get(str(tid))
        if tag_info:
            tags.append(tag_info["name"])
    return tags


@click.group()  # type: ignore[untyped-decorator]
def cli() -> None:
    pass


@cli.command()  # type: ignore[untyped-decorator]
@click.argument("mirror_path", type=click.Path(exists=True, file_okay=False, path_type=Path))  # type: ignore[untyped-decorator]
@click.option("--delay", default=1.0, show_default=True, help="Seconds between API requests")  # type: ignore[untyped-decorator]
@click.option("--force", is_flag=True, help="Re-fetch even if tags.json exists")  # type: ignore[untyped-decorator]
@click.option("--dry-run", is_flag=True, help="Show what would be done without fetching")  # type: ignore[untyped-decorator]
@click.option("-v", "--verbose", is_flag=True, help="Show progress details")  # type: ignore[untyped-decorator]
def fetch(mirror_path: Path, delay: float, force: bool, dry_run: bool, verbose: bool) -> None:
    """Fetch tags for all stories in a local MCStories mirror."""
    
    titles_path = mirror_path / "Titles"
    if not titles_path.exists():
        raise click.ClickException(f"Titles directory not found: {titles_path}")
    
    if dry_run:
        click.echo("Dry run mode - no changes will be made")
    
    tag_hierarchy = get_tag_hierarchy(mirror_path, force, dry_run or verbose)
    tag_lookup = build_tag_lookup(tag_hierarchy)
    
    if verbose:
        click.echo(f"Loaded {len(tag_lookup)} tags")
    
    stories = parse_titles_index(titles_path)
    total_stories = len(stories)
    if verbose:
        click.echo(f"Found {total_stories} stories in Titles index")
    
    processed = 0
    skipped = 0
    errors = 0
    current = 0
    
    for title_url, expected_title in stories.items():
        current += 1
        
        if not verbose and not dry_run:
            url_string = f"{title_url:70s}"
            click.echo(f"\r\033[KFetching: {url_string} [{current}/{total_stories}]", nl=False)
        
        story_dir = mirror_path / title_url
        tags_file = story_dir / "tags.json"
        
        if not story_dir.exists():
            click.echo(f"Warning: Story directory not found: {story_dir}", err=True)
            errors += 1
            continue
        
        index_file = story_dir / "index.html"
        if not index_file.exists():
            click.echo(f"Warning: index.html not found in {story_dir}", err=True)
            errors += 1
            continue
        
        if tags_file.exists() and not force:
            skipped += 1
            if verbose:
                click.echo(f"Skipping {title_url} (tags.json exists)")
            continue
        
        title_name, author, chapters, codes = parse_story_index(index_file)
        
        if not chapters:
            if verbose:
                click.echo(f"Skipping {title_url} (no chapters found)")
            skipped += 1
            continue
        
        if dry_run:
            click.echo(f"Would fetch tags for: {title_url}")
            processed += 1
            continue
        
        if verbose:
            click.echo(f"Fetching tags for {title_url}...")
        
        title_data = fetch_api("GetTitleTags.php", {
            "titlename": title_name,
            "titleurl": title_url,
        }, verbose)
        
        if title_data is None:
            click.echo(f"Warning: Failed to fetch title tags for {title_url}", err=True)
            errors += 1
            continue
        
        title_tag_ids = title_data.get("TitleTags", [])
        if not title_tag_ids:
            if verbose:
                click.echo(f"Skipping {title_url} (no tags in database)")
            skipped += 1
            continue
        
        output = {
            "title_url": title_url,
            "title_name": title_name,
            "author": author,
            "mcstories_codes": codes,
            "title_tag_ids": title_tag_ids,
            "title_tags": ids_to_tags(title_tag_ids, tag_lookup),
            "chapters": {},
        }
        
        for chapter_url in chapters:
            if verbose:
                click.echo(f"  Fetching chapter: {chapter_url}")
            
            chapter_data = fetch_api("GetChapterTags.php", {
                "titlename": title_name,
                "titleurl": title_url,
                "chapterurl": chapter_url,
            }, verbose)
            
            if chapter_data is None:
                click.echo(f"Warning: Failed to fetch chapter tags for {chapter_url}", err=True)
                continue
            
            chapter_tag_ids = chapter_data.get("ChapterTags", [])
            chapter_tag_ids = [int(t) if isinstance(t, str) else t for t in chapter_tag_ids]
            
            output["chapters"][chapter_url] = {
                "tag_ids": chapter_tag_ids,
                "tags": ids_to_tags(chapter_tag_ids, tag_lookup),
                "locked": chapter_data.get("ChapterLocked", "0") == "1",
            }
            
            time.sleep(delay)
        
        with open(tags_file, "w") as f:
            json.dump(output, f, indent=2)
        
        if verbose:
            click.echo(f"  Saved to {tags_file}")
        
        processed += 1
        time.sleep(delay)
    
    if not verbose and not dry_run and current > 0:
        click.echo("")
    
    click.echo(f"Done: {processed} processed, {skipped} skipped, {errors} errors")


if __name__ == "__main__":
    cli()
