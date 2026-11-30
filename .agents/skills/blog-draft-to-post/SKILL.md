---
name: blog-draft-to-post
description: >-
  Converts a raw natural-language draft from `drafts/` (with inline `{{ ... }}`
  editing, formatting, diagram, and code-annotation directives) into a published
  per-post Markdown bundle under `content/posts/<slug>/` and rebuilds the static
  site with `python3 build.py`. Use this skill whenever the user asks to turn a
  draft into a blog post, publish/process a file in `drafts/`, or update a blog
  post from draft notes.
---

# Blog Draft → Post Workflow

Transform a raw draft in `drafts/` into a clean, voice-faithful Markdown post bundle in `content/posts/<slug>/` and build the static HTML with `build.py`.

## Core Principles

1. **Preserve the author's voice.** Keep Gabriel's tone—direct, honest, conversational, slightly dry humor, anti-corporate, grounded in real experience. Never inject generic AI filler, clichés, or LinkedIn-style phrasing.
2. **Never invent facts.** Do not fabricate dates, metrics, anecdotes, or personal details absent from the draft. When details are missing or ambiguous, leave an explicit `<!-- TODO: ... -->` comment or ask the user.
3. **Execute and strip every `{{ ... }}` directive.** Zero `{{ ... }}` markers may remain in the generated `content/posts/<slug>/index.md`.
4. **Default to `draft: false`.** Only set `draft: true` in frontmatter if the draft explicitly requests it (e.g. `{{ meta: draft=true }}`) or the user asks.
5. **Keep raw drafts untouched.** Never delete or overwrite the source file in `drafts/` unless the user explicitly asks.

## Procedure

### 1. Inspect the Draft & Assets

- Locate the target draft: either a folder bundle `drafts/<slug>/draft.md` (or `.txt`) with optional `drafts/<slug>/assets/`, or a standalone file `drafts/<name>.md` / `.txt`.
- Read the full draft and list any sibling files in its `assets/` directory.
- Read [directives.md](./references/directives.md) for the complete `{{ ... }}` directive specification if the draft contains complex or unfamiliar directives.

### 2. Plan Structure & Metadata

Determine frontmatter fields from `{{ meta: ... }}` directives and the draft content:
- `title`: concise, natural title in the post's language.
- `date`: `YYYY-MM-DD` (default to today's local date if omitted).
- `lang`: `en` or `pt` (infer from draft language if omitted).
- `tags`: 2–5 lowercase comma-separated tags.
- `toc`: `true` if the post has 3 or more `##` sections (or requested via `meta`); otherwise `false`.
- `draft`: `false` by default (unless overridden by `{{ meta: draft=true }}`).
- `summary`: 1 crisp sentence matching the post's language (used on `blog.html` and `rss.xml`).
- `slug`: lowercase hyphenated ASCII slug (from folder name, `meta`, or slugified title).

### 3. Transform Content & Directives

- Apply global/local editing directives (`{{ voice: ... }}`, `{{ edit: ... }}`, `{{ expand: ... }}`, `{{ cut: ... }}`). When no intensity is specified, default to **light editing**: fix typos/grammar, smooth structure and headings, and keep wording faithful to the draft.
- Render visual directives using this repo's native site features:
  - `{{ diagram: ... }}` → fenced ```` ```mermaid "Caption" ```` block (Mermaid renders diagram-only via `js/mermaid-render.js`).
  - `{{ code: ... }}` → syntax-highlighted fenced block, or ```` ```<lang> annotate "Caption" ```` using `[[slice]]{attrs}` per [CODE_ANNOTATIONS.md](../../../docs/CODE_ANNOTATIONS.md).
  - `{{ image: assets/<file> caption="..." }}` → `![alt](assets/<file> "caption")` and copy the referenced file from `drafts/<slug>/assets/` into `content/posts/<slug>/assets/`.
  - `{{ todo: ... }}` → keep as an HTML comment `<!-- TODO: ... -->` and list it in your final summary.
  - `{{ bilingual: ... }}` → generate the paired EN/PT post bundle and cross-link the two posts near the top (`Also available in ...`).
- Use plain `&`, `<`, `>` in Markdown prose (never write `&amp;` in Markdown text—`build.py` escapes HTML automatically).

### 4. Write the Post Bundle

- Create `content/posts/<slug>/index.md` with YAML frontmatter and transformed body.
- If the post uses local assets, copy only the referenced files into `content/posts/<slug>/assets/`.
- See [sample-draft.md](./examples/sample-draft.md) for a reference input/output pair.

### 5. Build & Validate

1. Run the static site generator:
   ```bash
   python3 build.py
   ```
2. Verify the generated bundle at `blog/<slug>/index.html` (and `blog/<slug>/assets/` if applicable):
   - Confirm no leftover `{{ ... }}` directives appear in `content/posts/<slug>/index.md` or `blog/<slug>/index.html`.
   - Confirm every `assets/...` image referenced in the post exists in `blog/<slug>/assets/`.
   - Confirm `blog.html` and `rss.xml` include the new post.
3. Report to the user with:
   - Clickable links to the generated `content/posts/<slug>/index.md` and `blog/<slug>/index.html`.
   - Any `<!-- TODO: ... -->` placeholders or decisions that need review.
   - Reminder that they can preview locally with `python3 build.py --serve` before committing/pushing.
