# umgabrielcarvalho.me

Personal website built with vanilla HTML, CSS, JS, and a lightweight Python static site generator (`build.py`). Published as 100% static files on GitHub Pages.

## Writing & Building

1. **Edit static pages** in `content/pages/*.md` (`index.md`, `about.md`, `contact.md`, `outreach.md`).
2. **Edit the interactive resume** in `templates/resume.html` and `js/resume.js` (LaTeX/PDF CV lives in `resources/resume/`).
3. **Write blog posts** using either:
   - **AI Draft Workflow (recommended):** Write natural-language notes + `{{ ... }}` directives under `drafts/<slug>/draft.md` (with optional `drafts/<slug>/assets/`) and ask Antigravity to convert it using the workspace skill `.agents/skills/blog-draft-to-post/`. See [docs/BLOG_WORKFLOW.md](docs/BLOG_WORKFLOW.md).
   - **Direct Markdown:** Create a per-post bundle at `content/posts/<slug>/index.md` (with optional `assets/` folder):

```markdown
---
title: My Post Title
date: 2026-11-30
lang: en
tags: architecture, systems
toc: false
draft: false
summary: One-line summary shown on the blog index and RSS feed.
---

Write your post in Markdown here.
```

4. **Syntax-highlighted & annotated code blocks:**
   - Standard fenced blocks (` ```kotlin `, ` ```bash `, etc.) are syntax-highlighted at build time with **Pygments** (graceful plain fallback if Pygments is unavailable).
   - Add `annotate` (` ```bash annotate "Caption" `) to wrap slices in `[[code]]{id=a circle color=coral top note="explanation" to=b label="points to"}` for circles, boxes, curly braces, callout notes, and curved SVG arrows. See [docs/CODE_ANNOTATIONS.md](docs/CODE_ANNOTATIONS.md).

5. **Add Mermaid diagrams** inside any `.md` page or post (renders the diagram only, never the Mermaid source code; Mermaid JS is only injected on pages that include a diagram):

````markdown
```mermaid "Optional diagram caption"
flowchart LR
    A[Client] --> B[Service]
    B --> C[(Database)]
```
````

   To customize diagram colors, borders, or corners, edit the `--diagram-*` CSS variables and `.diagram-figure` rules in `css/style.css` (or layout options in `js/mermaid-render.js`).

6. **Build & preview:**

```bash
python3 build.py          # generates all HTML pages, blog/<slug>/, blog.html, and rss.xml
python3 build.py --drafts # also build posts with draft: true
python3 build.py --serve  # build and preview locally at http://127.0.0.1:8000
```
