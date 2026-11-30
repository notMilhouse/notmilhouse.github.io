#!/usr/bin/env python3
"""
Minimal zero-dependency static site & blog generator for umgabrielcarvalho.me.

Uses only the Python standard library. Converts Markdown files in `content/pages/`
and `content/posts/` plus custom HTML pages (`templates/resume.html`) into static
HTML files wrapped in `templates/base.html`.

Usage:
    python3 build.py            # build the site
    python3 build.py --drafts   # include posts marked `draft: true`
    python3 build.py --serve    # build and start local preview server on :8000
"""

from __future__ import annotations

import argparse
import html
import http.server
import re
import socketserver
import unicodedata
from dataclasses import dataclass, field
from datetime import date, datetime
from pathlib import Path
from xml.sax.saxutils import escape as xml_escape

ROOT = Path(__file__).resolve().parent
TEMPLATES_DIR = ROOT / "templates"
CONTENT_DIR = ROOT / "content"
PAGES_DIR = CONTENT_DIR / "pages"
POSTS_DIR = CONTENT_DIR / "posts"
BLOG_OUT_DIR = ROOT / "blog"

SITE_URL = "https://umgabrielcarvalho.me"
SITE_TITLE = "Gabriel Carvalho Silva"
SITE_AUTHOR = "Gabriel Carvalho Silva"
SITE_DESCRIPTION = "Personal website, notes on software architecture, systems, and life."


# ---------------------------------------------------------------------------
# Data structures
# ---------------------------------------------------------------------------

@dataclass
class TocEntry:
    level: int
    text: str
    slug: str


@dataclass
class Post:
    slug: str
    title: str
    date_str: str
    date_obj: date
    lang: str
    tags: list[str]
    summary: str
    draft: bool
    toc_enabled: bool
    body_md: str
    body_html: str = ""
    toc: list[TocEntry] = field(default_factory=list)
    has_mermaid: bool = False
    reading_minutes: int = 1
    url: str = ""


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def slugify(text: str) -> str:
    """Turn heading text (including Portuguese accents) into a clean URL anchor."""
    # Strip any inline markdown/HTML tags first
    plain = re.sub(r"<[^>]+>", "", text)
    plain = re.sub(r"[`*_~]", "", plain)
    normalized = unicodedata.normalize("NFKD", plain)
    ascii_str = normalized.encode("ascii", "ignore").decode("ascii").lower()
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_str).strip("-")
    return slug or "section"


def parse_frontmatter(raw: str) -> tuple[dict[str, str], str]:
    """Parse minimal YAML-style frontmatter delimited by `---`."""
    lines = raw.splitlines()
    if not lines or lines[0].strip() != "---":
        return {}, raw

    meta: dict[str, str] = {}
    end_idx = None
    for idx in range(1, len(lines)):
        if lines[idx].strip() == "---":
            end_idx = idx
            break
        line = lines[idx]
        if ":" in line:
            key, val = line.split(":", 1)
            meta[key.strip().lower()] = val.strip().strip('"').strip("'")

    if end_idx is None:
        return {}, raw

    body = "\n".join(lines[end_idx + 1 :]).lstrip("\n")
    return meta, body


def estimate_reading_time(markdown_text: str) -> int:
    words = len(re.findall(r"\b\w+\b", markdown_text))
    return max(1, round(words / 210))


def resolve_asset_url(url: str, root_prefix: str) -> str:
    """Prefix relative local URLs (like `resources/img.png`) with `root_prefix`."""
    if not url or url.startswith(("http://", "https://", "mailto:", "#", "/", "data:")):
        return url
    return f"{root_prefix}{url}"


# ---------------------------------------------------------------------------
# Native Markdown Parser (Python stdlib only)
# ---------------------------------------------------------------------------

class MarkdownParser:
    """Small, readable Markdown-to-HTML converter with zero external dependencies."""

    def __init__(self, root_prefix: str = "") -> None:
        self.root_prefix = root_prefix
        self.toc: list[TocEntry] = []
        self.has_mermaid: bool = False
        self._slug_counts: dict[str, int] = {}

    def _unique_slug(self, text: str) -> str:
        base = slugify(text)
        count = self._slug_counts.get(base, 0)
        self._slug_counts[base] = count + 1
        return base if count == 0 else f"{base}-{count + 1}"

    def parse(self, text: str) -> tuple[str, list[TocEntry]]:
        self.toc = []
        self.has_mermaid = False
        self._slug_counts = {}
        lines = text.replace("\r\n", "\n").split("\n")
        html_blocks: list[str] = []
        i = 0
        n = len(lines)

        while i < n:
            line = lines[i]
            stripped = line.strip()

            # Blank line
            if not stripped:
                i += 1
                continue

            # Fenced code block ```lang (and Mermaid diagrams ```mermaid "optional caption")
            fence_match = re.match(r'^```(\w[\w+-]*)?(?:\s+"([^"]*)")?\s*$', stripped)
            if fence_match:
                lang = (fence_match.group(1) or "").lower()
                caption = fence_match.group(2) or ""
                code_lines: list[str] = []
                i += 1
                while i < n and not lines[i].strip().startswith("```"):
                    code_lines.append(lines[i])
                    i += 1
                if i < n:
                    i += 1  # consume closing fence
                raw_code = "\n".join(code_lines)

                if lang == "mermaid":
                    self.has_mermaid = True
                    safe_src = raw_code.replace("</script", "<\\/script")
                    aria = html.escape(caption or "Mermaid diagram")
                    cap_html = f"<figcaption>{html.escape(caption)}</figcaption>" if caption else ""
                    html_blocks.append(
                        f'<figure class="diagram-figure" data-diagram="mermaid">'
                        f'<div class="diagram-canvas" role="img" aria-label="{aria}"></div>'
                        f'<script type="text/plain" class="diagram-source">\n{safe_src}\n</script>'
                        f"{cap_html}</figure>"
                    )
                    continue

                code_html = html.escape(raw_code)
                lang_attr = f' class="language-{html.escape(lang)}"' if lang else ""
                lang_label = f'<span class="code-lang">{html.escape(lang)}</span>' if lang else ""
                html_blocks.append(
                    f'<div class="code-block">{lang_label}<pre><code{lang_attr}>{code_html}</code></pre></div>'
                )
                continue

            # Raw HTML block passthrough (lines starting with <tag)
            if re.match(r"^<(div|figure|section|details|summary|table|aside|nav|ul|ol|p|hr|img|blockquote)\b", stripped):
                raw_lines = [line]
                # Check if self-closing or single-line complete tag
                tag_match = re.match(r"^<([a-zA-Z0-9]+)\b", stripped)
                tag_name = tag_match.group(1) if tag_match else ""
                if (
                    stripped.endswith("/>")
                    or tag_name in ("hr", "img", "br")
                    or (tag_name and f"</{tag_name}>" in stripped)
                ):
                    i += 1
                    html_blocks.append(self._rewrite_raw_html_paths("\n".join(raw_lines)))
                    continue
                i += 1
                while i < n:
                    raw_lines.append(lines[i])
                    if tag_name and f"</{tag_name}>" in lines[i]:
                        i += 1
                        break
                    i += 1
                html_blocks.append(self._rewrite_raw_html_paths("\n".join(raw_lines)))
                continue

            # Horizontal rule / ASCII divider (---, ***, ===)
            if re.match(r"^([-*=])\1{2,}\s*$", stripped):
                html_blocks.append('<hr class="ascii-divider" aria-hidden="true">')
                i += 1
                continue

            # ATX Headings (# to ######)
            heading_match = re.match(r"^(#{1,6})\s+(.+?)\s*#*$", stripped)
            if heading_match:
                level = len(heading_match.group(1))
                raw_heading = heading_match.group(2)
                slug = self._unique_slug(raw_heading)
                if 2 <= level <= 4:
                    self.toc.append(TocEntry(level=level, text=re.sub(r"[`*_~]", "", raw_heading), slug=slug))
                inner = self.parse_inline(raw_heading)
                anchor = f'<a class="heading-anchor" href="#{slug}" aria-label="Link to section">#</a>'
                html_blocks.append(f'<h{level} id="{slug}">{inner} {anchor}</h{level}>')
                i += 1
                continue

            # Blockquote (> ...)
            if stripped.startswith(">"):
                quote_lines: list[str] = []
                while i < n and lines[i].strip().startswith(">"):
                    quote_lines.append(re.sub(r"^>\s?", "", lines[i].lstrip()))
                    i += 1
                sub_parser = MarkdownParser(root_prefix=self.root_prefix)
                inner_html, _ = sub_parser.parse("\n".join(quote_lines))
                html_blocks.append(f"<blockquote>{inner_html}</blockquote>")
                continue

            # Markdown Table
            if "|" in stripped and i + 1 < n and re.match(r"^\|?[\s:-]+\|[\s|:-]*$", lines[i + 1].strip()):
                table_lines = [stripped]
                i += 2  # skip separator row
                while i < n and "|" in lines[i].strip() and lines[i].strip():
                    table_lines.append(lines[i].strip())
                    i += 1
                html_blocks.append(self._render_table(table_lines))
                continue

            # Unordered or Ordered List
            if re.match(r"^\s*([-*+]|\d+\.)\s+", line):
                list_html, i = self._parse_list(lines, i)
                html_blocks.append(list_html)
                continue

            # Standalone image on its own line -> figure with optional caption
            standalone_img = re.match(r"^!\[([^\]]*)\]\(([^)\s]+)(?:\s+\"([^\"]*)\")?\)\s*$", stripped)
            if standalone_img:
                alt, src, caption = standalone_img.groups()
                resolved = html.escape(resolve_asset_url(src, self.root_prefix))
                alt_esc = html.escape(alt)
                cap_html = f"<figcaption>{html.escape(caption)}</figcaption>" if caption else ""
                html_blocks.append(
                    f'<figure class="media-figure"><img src="{resolved}" alt="{alt_esc}" loading="lazy">{cap_html}</figure>'
                )
                i += 1
                continue

            # Paragraph (collect consecutive text lines)
            para_lines: list[str] = []
            while i < n:
                curr = lines[i]
                curr_s = curr.strip()
                if not curr_s:
                    break
                if (
                    curr_s.startswith(("```", ">", "#"))
                    or re.match(r"^([-*=])\1{2,}\s*$", curr_s)
                    or re.match(r"^\s*([-*+]|\d+\.)\s+", curr)
                    or re.match(r"^<(div|figure|section|details|table)\b", curr_s)
                ):
                    break
                para_lines.append(curr_s)
                i += 1
            para_html = self.parse_inline(" ".join(para_lines))
            html_blocks.append(f"<p>{para_html}</p>")

        return "\n".join(html_blocks), self.toc

    def _rewrite_raw_html_paths(self, block: str) -> str:
        if not self.root_prefix:
            return block

        def repl(match: re.Match[str]) -> str:
            attr, quote, url = match.group(1), match.group(2), match.group(3)
            return f'{attr}={quote}{resolve_asset_url(url, self.root_prefix)}{quote}'

        return re.sub(r'\b(src|href)=(["\'])([^"\']+)\2', repl, block)

    def _render_table(self, rows: list[str]) -> str:
        def split_row(row: str) -> list[str]:
            trimmed = row.strip().strip("|")
            return [cell.strip() for cell in trimmed.split("|")]

        headers = split_row(rows[0])
        thead = "<thead><tr>" + "".join(f"<th>{self.parse_inline(c)}</th>" for c in headers) + "</tr></thead>"
        body_rows: list[str] = []
        for row in rows[1:]:
            cells = split_row(row)
            body_rows.append("<tr>" + "".join(f"<td>{self.parse_inline(c)}</td>" for c in cells) + "</tr>")
        tbody = "<tbody>" + "".join(body_rows) + "</tbody>"
        return f'<div class="table-wrap"><table>{thead}{tbody}</table></div>'

    def _parse_list(self, lines: list[str], start: int) -> tuple[str, int]:
        n = len(lines)
        first = lines[start]
        base_indent = len(first) - len(first.lstrip(" "))
        is_ordered = bool(re.match(r"^\s*\d+\.\s+", first))
        tag = "ol" if is_ordered else "ul"
        item_re = re.compile(r"^(\s*)(\d+\.|[-*+])\s+(.*)$")

        items: list[str] = []
        i = start
        while i < n:
            line = lines[i]
            if not line.strip():
                # Peek ahead: if next non-empty line continues the same list indent, skip blank
                j = i + 1
                while j < n and not lines[j].strip():
                    j += 1
                if j < n:
                    m_next = item_re.match(lines[j])
                    if m_next and len(m_next.group(1)) >= base_indent:
                        i = j
                        continue
                break

            m = item_re.match(line)
            if not m:
                # Continuation line of previous list item
                if items and (len(line) - len(line.lstrip(" "))) > base_indent:
                    items[-1] += " " + self.parse_inline(line.strip())
                    i += 1
                    continue
                break

            indent = len(m.group(1))
            marker = m.group(2)
            content = m.group(3)

            if indent < base_indent:
                break

            if indent > base_indent:
                nested_html, i = self._parse_list(lines, i)
                if items:
                    items[-1] += nested_html
                else:
                    items.append(nested_html)
                continue

            item_is_ordered = marker.endswith(".")
            if item_is_ordered != is_ordered:
                break

            items.append(self.parse_inline(content))
            i += 1

        inner = "".join(f"<li>{item}</li>" for item in items)
        return f"<{tag}>{inner}</{tag}>", i

    def parse_inline(self, text: str) -> str:
        """Convert inline Markdown syntax while preserving code spans safely."""
        placeholders: list[str] = []

        def store(snippet: str) -> str:
            token = f"\x00PH{len(placeholders)}\x00"
            placeholders.append(snippet)
            return token

        # 1. Inline code spans `code`
        def repl_code(m: re.Match[str]) -> str:
            return store(f"<code>{html.escape(m.group(1))}</code>")

        text = re.sub(r"`([^`]+)`", repl_code, text)

        # 2. Inline images ![alt](src)
        def repl_img(m: re.Match[str]) -> str:
            alt = html.escape(m.group(1))
            src = html.escape(resolve_asset_url(m.group(2), self.root_prefix))
            return store(f'<img src="{src}" alt="{alt}" loading="lazy">')

        text = re.sub(r"!\[([^\]]*)\]\(([^)\s]+)\)", repl_img, text)

        # 3. Links [label](url)
        def repl_link(m: re.Match[str]) -> str:
            label_raw, url_raw = m.group(1), m.group(2)
            label_html = self._format_emphasis(html.escape(label_raw))
            resolved_url = resolve_asset_url(url_raw, self.root_prefix)
            escaped_url = html.escape(resolved_url)
            is_external = url_raw.startswith(("http://", "https://"))
            if is_external:
                return store(
                    f'<a href="{escaped_url}" target="_blank" rel="noopener noreferrer">{label_html}<span class="ext-arrow" aria-hidden="true">↗</span></a>'
                )
            return store(f'<a href="{escaped_url}">{label_html}</a>')

        text = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", repl_link, text)

        # 4. Escape raw HTML in remaining plain text
        text = html.escape(text)

        # 5. Bold, italic, strikethrough
        text = self._format_emphasis(text)

        # 6. Restore placeholders
        for idx, snippet in enumerate(placeholders):
            text = text.replace(f"\x00PH{idx}\x00", snippet)
        return text

    @staticmethod
    def _format_emphasis(text: str) -> str:
        text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
        text = re.sub(r"__(.+?)__", r"<strong>\1</strong>", text)
        text = re.sub(r"~~(.+?)~~", r"<del>\1</del>", text)
        text = re.sub(r"(?<!\*)\*([^*]+?)\*(?!\*)", r"<em>\1</em>", text)
        text = re.sub(r"(?<!\w)_([^_]+?)_(?!\w)", r"<em>\1</em>", text)
        return text


# ---------------------------------------------------------------------------
# Template & Page Rendering
# ---------------------------------------------------------------------------

def render_template(template_str: str, context: dict[str, str]) -> str:
    output = template_str
    for key, val in context.items():
        output = output.replace(f"{{{{{key}}}}}", val)
    return output


def build_nav_html(active_key: str, root_prefix: str) -> str:
    items = [
        ("home", "home", f"{root_prefix}index.html", False),
        ("about", "whoami", f"{root_prefix}about.html", False),
        ("resume", "resume", f"{root_prefix}resume.html", False),
        ("blog", "blog", f"{root_prefix}blog.html", False),
        ("outreach", "outreach", f"{root_prefix}outreach.html", False),
        ("contact", "contact", f"{root_prefix}contact.html", False),
        ("youtube", "youtube", "https://www.youtube.com/@umgabrielcarvalho", True),
    ]
    rows: list[str] = []
    for key, label, href, external in items:
        is_active = key == active_key
        active_cls = ' class="is-active"' if is_active else ""
        prefix = '<span class="nav-prompt" aria-hidden="true">&gt;</span>' if is_active else '<span class="nav-prompt" aria-hidden="true"> </span>'
        if external:
            rows.append(
                f'<li>{prefix}<a href="{href}" target="_blank" rel="noopener noreferrer">{label}<span class="ext-arrow" aria-hidden="true">↗</span></a></li>'
            )
        else:
            aria = ' aria-current="page"' if is_active else ""
            rows.append(f'<li{active_cls}>{prefix}<a href="{href}"{aria}>{label}</a></li>')
    return "\n".join(rows)


def render_toc_html(entries: list[TocEntry]) -> str:
    if not entries:
        return ""
    lines = ['<nav class="post-toc" aria-label="Table of contents">', '<p class="toc-title">:: index</p>', "<ol>"]
    for entry in entries:
        cls = f' class="toc-l{entry.level}"'
        lines.append(f'<li{cls}><a href="#{entry.slug}">{html.escape(entry.text)}</a></li>')
    lines.append("</ol>")
    lines.append("</nav>")
    return "\n".join(lines)


def load_posts(include_drafts: bool) -> list[Post]:
    posts: list[Post] = []
    if not POSTS_DIR.exists():
        return posts

    for md_file in sorted(POSTS_DIR.glob("*.md")):
        raw = md_file.read_text(encoding="utf-8")
        meta, body_md = parse_frontmatter(raw)
        is_draft = meta.get("draft", "false").lower() in ("true", "1", "yes")
        if is_draft and not include_drafts:
            continue

        slug = meta.get("slug") or slugify(md_file.stem)
        date_str = meta.get("date", "2025-01-01")
        try:
            date_obj = datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            date_obj = date(2025, 1, 1)

        tags = [t.strip().lower() for t in meta.get("tags", "").split(",") if t.strip()]
        parser = MarkdownParser(root_prefix="../")
        body_html, toc = parser.parse(body_md)

        posts.append(
            Post(
                slug=slug,
                title=meta.get("title", md_file.stem.replace("-", " ").title()),
                date_str=date_str,
                date_obj=date_obj,
                lang=meta.get("lang", "en").lower(),
                tags=tags,
                summary=meta.get("summary", ""),
                draft=is_draft,
                toc_enabled=meta.get("toc", "false").lower() in ("true", "1", "yes"),
                body_md=body_md,
                body_html=body_html,
                toc=toc,
                has_mermaid=parser.has_mermaid,
                reading_minutes=estimate_reading_time(body_md),
                url=f"blog/{slug}.html",
            )
        )

    posts.sort(key=lambda p: (p.date_obj, p.slug), reverse=True)
    return posts


def build_rss(posts: list[Post]) -> str:
    items_xml: list[str] = []
    for post in posts:
        pub_date = post.date_obj.strftime("%a, %d %b %Y 00:00:00 +0000")
        link = f"{SITE_URL}/{post.url}"
        desc = xml_escape(post.summary or post.title)
        items_xml.append(
            f"""    <item>
      <title>{xml_escape(post.title)}</title>
      <link>{link}</link>
      <guid>{link}</guid>
      <pubDate>{pub_date}</pubDate>
      <description>{desc}</description>
    </item>"""
        )

    return f"""<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
  <channel>
    <title>{xml_escape(SITE_TITLE)} - Blog</title>
    <link>{SITE_URL}/blog.html</link>
    <description>{xml_escape(SITE_DESCRIPTION)}</description>
    <language>en</language>
{chr(10).join(items_xml)}
  </channel>
</rss>
"""


def build_site(include_drafts: bool = False) -> None:
    base_tpl = (TEMPLATES_DIR / "base.html").read_text(encoding="utf-8")
    post_tpl = (TEMPLATES_DIR / "post.html").read_text(encoding="utf-8")
    blog_index_tpl = (TEMPLATES_DIR / "blog_index.html").read_text(encoding="utf-8")
    year = str(datetime.now().year)

    def wrap_base(
        *,
        page_title: str,
        active_nav: str,
        content_html: str,
        root_prefix: str = "",
        lang: str = "en",
        extra_head: str = "",
        extra_scripts: str = "",
        body_class: str = "",
        description: str = SITE_DESCRIPTION,
    ) -> str:
        full_title = SITE_TITLE if page_title == SITE_TITLE else f"{page_title} · {SITE_TITLE}"
        return render_template(
            base_tpl,
            {
                "lang": html.escape(lang),
                "page_title": html.escape(full_title),
                "description": html.escape(description),
                "root_prefix": root_prefix,
                "nav_items": build_nav_html(active_nav, root_prefix),
                "content": content_html,
                "year": year,
                "extra_head": extra_head,
                "extra_scripts": extra_scripts,
                "body_class": body_class,
            },
        )

    # 1. Build static Markdown pages (content/pages/*.md -> <stem>.html)
    built_pages: list[str] = []
    if PAGES_DIR.exists():
        for md_file in sorted(PAGES_DIR.glob("*.md")):
            raw = md_file.read_text(encoding="utf-8")
            meta, body_md = parse_frontmatter(raw)
            parser = MarkdownParser(root_prefix="")
            body_html, _ = parser.parse(body_md)

            out_name = meta.get("output", f"{md_file.stem}.html")
            nav_key = meta.get("nav", "home" if md_file.stem == "index" else md_file.stem)
            title = meta.get("title", SITE_TITLE)
            lang = meta.get("lang", "en")
            desc = meta.get("description", SITE_DESCRIPTION)
            body_cls = meta.get("body_class", f"page-{md_file.stem}")

            article_html = f'<article class="prose">\n{body_html}\n</article>'
            extra_scripts = (
                '<script type="module" src="js/mermaid-render.js"></script>'
                if parser.has_mermaid
                else ""
            )
            rendered = wrap_base(
                page_title=title,
                active_nav=nav_key,
                content_html=article_html,
                root_prefix="",
                lang=lang,
                extra_scripts=extra_scripts,
                body_class=body_cls,
                description=desc,
            )
            (ROOT / out_name).write_text(rendered, encoding="utf-8")
            built_pages.append(out_name)

    # 2. Build gamified resume page (templates/resume.html -> resume.html)
    resume_tpl_path = TEMPLATES_DIR / "resume.html"
    if resume_tpl_path.exists():
        resume_body = resume_tpl_path.read_text(encoding="utf-8")
        rendered_resume = wrap_base(
            page_title="Resume",
            active_nav="resume",
            content_html=resume_body,
            root_prefix="",
            lang="en",
            extra_scripts='<script src="js/resume.js" defer></script>',
            body_class="page-resume",
            description="Interactive character sheet & resume of Gabriel Carvalho Silva — Backend & Distributed Systems Engineer.",
        )
        (ROOT / "resume.html").write_text(rendered_resume, encoding="utf-8")
        built_pages.append("resume.html")

    # 3. Build blog posts (content/posts/*.md -> blog/<slug>.html)
    posts = load_posts(include_drafts=include_drafts)
    BLOG_OUT_DIR.mkdir(exist_ok=True)

    # Clean stale generated post HTML files in blog/
    expected_files = {f"{p.slug}.html" for p in posts}
    for existing in BLOG_OUT_DIR.glob("*.html"):
        if existing.name not in expected_files:
            existing.unlink()

    for idx, post in enumerate(posts):
        lang_badge = "pt-br" if post.lang.startswith("pt") else post.lang
        tags_html = " ".join(f'<span class="tag">#{html.escape(t)}</span>' for t in post.tags)
        toc_html = render_toc_html(post.toc) if post.toc_enabled else ""

        # Adjacent posts navigation
        nav_parts: list[str] = []
        if idx + 1 < len(posts):
            older = posts[idx + 1]
            nav_parts.append(f'<a href="{older.slug}.html">&lt;- older: {html.escape(older.title)}</a>')
        if idx > 0:
            newer = posts[idx - 1]
            nav_parts.append(f'<a href="{newer.slug}.html">newer: {html.escape(newer.title)} -&gt;</a>')
        post_nav_html = (
            '<nav class="post-pager" aria-label="Post navigation">' + "".join(nav_parts) + "</nav>"
            if nav_parts
            else ""
        )

        post_inner = render_template(
            post_tpl,
            {
                "title": html.escape(post.title),
                "date": html.escape(post.date_str),
                "lang_badge": html.escape(lang_badge),
                "reading_time": f"{post.reading_minutes} min read",
                "tags": tags_html,
                "toc": toc_html,
                "content": post.body_html,
                "post_nav": post_nav_html,
            },
        )

        post_scripts = (
            '<script type="module" src="../js/mermaid-render.js"></script>'
            if post.has_mermaid
            else ""
        )
        rendered_post = wrap_base(
            page_title=post.title,
            active_nav="blog",
            content_html=post_inner,
            root_prefix="../",
            lang=post.lang,
            extra_scripts=post_scripts,
            body_class="page-post",
            description=post.summary or post.title,
        )
        (BLOG_OUT_DIR / f"{post.slug}.html").write_text(rendered_post, encoding="utf-8")

    # 4. Build blog index (blog.html) + RSS feed (rss.xml)
    post_rows: list[str] = []
    for post in posts:
        lang_key = "pt" if post.lang.startswith("pt") else "en"
        lang_label = "pt" if lang_key == "pt" else "en"
        tags_attr = " ".join(post.tags)
        tags_inline = " ".join(f'<span class="tag">#{html.escape(t)}</span>' for t in post.tags)
        summary_html = f'<p class="post-summary">{html.escape(post.summary)}</p>' if post.summary else ""
        draft_badge = ' <span class="badge-draft">[draft]</span>' if post.draft else ""
        post_rows.append(
            f"""<li class="post-item" data-lang="{lang_key}" data-tags="{html.escape(tags_attr)}">
  <div class="post-item-head">
    <time datetime="{html.escape(post.date_str)}">{html.escape(post.date_str)}</time>
    <span class="lang-badge">[{lang_label}]</span>
    <a class="post-link" href="{post.url}">{html.escape(post.title)}</a>{draft_badge}
  </div>
  {summary_html}
  <div class="post-item-meta">{post.reading_minutes} min read {tags_inline}</div>
</li>"""
        )

    blog_index_html = render_template(
        blog_index_tpl,
        {
            "post_count": str(len(posts)),
            "post_list": "\n".join(post_rows) if post_rows else '<li class="muted">No posts published yet.</li>',
        },
    )
    rendered_blog_index = wrap_base(
        page_title="Blog",
        active_nav="blog",
        content_html=blog_index_html,
        root_prefix="",
        lang="en",
        extra_scripts='<script src="js/blog.js" defer></script>',
        body_class="page-blog",
        description="Essays, technical notes, and tutorials by Gabriel Carvalho Silva.",
    )
    (ROOT / "blog.html").write_text(rendered_blog_index, encoding="utf-8")
    (ROOT / "rss.xml").write_text(build_rss(posts), encoding="utf-8")

    print(f"Built {len(built_pages)} pages ({', '.join(built_pages)}), {len(posts)} blog posts, blog.html, and rss.xml.")


def serve_local(port: int) -> None:
    handler = http.server.SimpleHTTPRequestHandler
    with socketserver.TCPServer(("127.0.0.1", port), handler) as httpd:
        print(f"Serving {ROOT} at http://127.0.0.1:{port} (Ctrl+C to stop)")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Build umgabrielcarvalho.me static site.")
    parser.add_argument("--drafts", action="store_true", help="Include posts with `draft: true`.")
    parser.add_argument("--serve", action="store_true", help="Serve the built site locally after building.")
    parser.add_argument("--port", type=int, default=8000, help="Port for --serve (default: 8000).")
    args = parser.parse_args()

    build_site(include_drafts=args.drafts)
    if args.serve:
        serve_local(args.port)


if __name__ == "__main__":
    main()
