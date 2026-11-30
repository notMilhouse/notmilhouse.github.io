# umgabrielcarvalho.me

Personal website built with vanilla HTML, CSS, JS, and a zero-dependency Python static site generator (`build.py`).

## Writing & Building

1. **Edit static pages** in `content/pages/*.md` (`index.md`, `about.md`, `contact.md`, `outreach.md`).
2. **Edit the gamified resume** in `templates/resume.html` and `js/resume.js` (PDF lives at `resources/resume/main.pdf`).
3. **Add a new blog post** by creating a `.md` file in `content/posts/`:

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

4. **Add Mermaid diagrams** inside any `.md` page or post (renders the diagram only, never the Mermaid source code; Mermaid JS is only injected on pages that include a diagram):

````markdown
```mermaid "Optional diagram caption"
flowchart LR
    A[Client] --> B[Service]
    B --> C[(Database)]
```
````

   To customize diagram colors, borders, or corners, edit the `--diagram-*` CSS variables and `.diagram-figure` rules in `css/style.css` (or layout options in `js/mermaid-render.js`).

5. **Build the site:**

```bash
python3 build.py          # generates all HTML pages, blog/*, blog.html, and rss.xml
python3 build.py --drafts # also build posts with draft: true
python3 build.py --serve  # build and preview locally at http://127.0.0.1:8000
```
