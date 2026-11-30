# Blog Authoring & AI Draft Workflow

This guide documents how raw drafts in `drafts/` become published static blog posts in `blog/`, using the workspace skill **`.agents/skills/blog-draft-to-post/`** and `build.py`.

---

## 1. Directory Structure (Per-Post Bundles)

Every post is self-contained inside its own folder so images and diagrams stay co-located with the post text—and relative paths (`assets/photo.jpg`) work identically in Obsidian, GitHub, and the live site:

```text
drafts/                              # Your raw notes & staging (ignored by build.py)
└── my-post-slug/
    ├── draft.md                     # Natural-language writing + {{ ... }} directives (or .txt)
    └── assets/                      # Images / screenshots for this post
        └── photo.jpg

content/posts/                       # Published Markdown source bundles
└── my-post-slug/
    ├── index.md                     # Final Markdown with frontmatter, Mermaid, annotated code
    └── assets/                      # Copied from drafts/<slug>/assets/
        └── photo.jpg

blog/                                # Generated static output (served by GitHub Pages)
└── my-post-slug/
    ├── index.html                   # URL: https://umgabrielcarvalho.me/blog/my-post-slug/
    └── assets/
        └── photo.jpg
```

- **Loose drafts** (`drafts/idea.txt` or `drafts/idea.md`) also work when a post has no assets.
- **`build.py`** supports both `content/posts/<slug>/index.md` bundles (automatically copying `assets/` into `blog/<slug>/assets/`) and flat `content/posts/<slug>.md` files.

---

## 2. Writing Drafts with `{{ ... }}` Directives

Write freely in natural language inside `drafts/<slug>/draft.md` (or `.txt`), and drop editing, formatting, or visual directions anywhere inside double curly braces **`{{ ... }}`**:

| Directive | Purpose | Example |
| --- | --- | --- |
| `{{ meta: ... }}` | Frontmatter hints (`lang`, `tags`, `toc`, `slug`, `draft`, `date`, `title`, `summary`). `draft` defaults to `false`. | `{{ meta: lang=pt, tags=intercambio, usp, toc=true }}` |
| `{{ voice: ... }}` | Global or local tone guidance. | `{{ voice: candid, casual, no corporate fluff }}` |
| `{{ edit: ... }}` | Editing intensity for the whole post or next block. | `{{ edit: light — fix typos only, keep my phrasing }}` |
| `{{ expand: ... }}` | Turn bullet points into smooth prose without inventing facts. | `{{ expand: turn these bullets into 2 practical paragraphs }}` |
| `{{ section: ... }}` | Explicit heading or structural instruction. | `{{ section: Documentação e visto }}` |
| `{{ diagram: ... }}` | Generate a ```` ```mermaid "Caption" ```` diagram. | `{{ diagram: mermaid flowchart Edge -> Fog -> Cloud }}` |
| `{{ code: ... }}` | Generate a syntax-highlighted or `annotate` code block (see [CODE_ANNOTATIONS.md](CODE_ANNOTATIONS.md)). | `{{ code: bash annotate — circle the pipe, arrow from wc to grep }}` |
| `{{ image: ... }}` | Embed & copy an image from `drafts/<slug>/assets/`. | `{{ image: assets/photo.jpg caption="Chegada em Frankfurt" }}` |
| `{{ bilingual: ... }}` | Generate a paired EN/PT post bundle with cross-links. | `{{ bilingual: also generate EN version at exchange-guide-en }}` |
| `{{ todo: ... }}` | Keep a `<!-- TODO: ... -->` placeholder instead of guessing. | `{{ todo: add exact cost breakdown later }}` |
| `{{ ignore: ... }}` | Personal note omitted from the published post. | `{{ ignore: remind myself to double check dates }}` |

See [.agents/skills/blog-draft-to-post/examples/sample-draft.md](../.agents/skills/blog-draft-to-post/examples/sample-draft.md) for a complete before/after example.

---

## 3. Running the Workflow with Antigravity

The workspace skill lives at [`.agents/skills/blog-draft-to-post/SKILL.md`](../.agents/skills/blog-draft-to-post/SKILL.md) and is auto-discovered by Antigravity whenever you work in this repo.

1. Write your draft in `drafts/<slug>/draft.md` (and drop any images in `drafts/<slug>/assets/`).
2. Ask the agent in plain language, e.g.:
   > *"Turn `drafts/guia-intercambio` into a blog post."*
3. The agent will:
   - Load the `blog-draft-to-post` skill automatically.
   - Follow all `{{ ... }}` directives while preserving your voice and never fabricating facts.
   - Generate `content/posts/<slug>/index.md` (`draft: false` by default) and copy referenced `assets/`.
   - Run `python3 build.py` to generate `blog/<slug>/index.html`, update `blog.html` and `rss.xml`, and verify all links/assets resolve.
4. Preview locally:
   ```bash
   python3 build.py --serve
   ```
5. Review any `<!-- TODO -->` items, then commit and push to `main` for GitHub Pages to publish.

---

## 4. Writing a Post Manually (Without the Agent)

You can still write Markdown directly anytime:

1. Create `content/posts/<slug>/index.md` (and optional `content/posts/<slug>/assets/`).
2. Add frontmatter (`title`, `date`, `lang`, `tags`, `toc`, `draft`, `summary`).
3. Run `python3 build.py`.
