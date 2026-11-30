# Draft Directive Reference (`{{ ... }}`)

Directives are natural-language instructions wrapped in double curly braces `{{ ... }}` anywhere inside a draft file under `drafts/`. They tell the agent *how* to edit, structure, or illustrate the post, and are always removed from the final Markdown.

## Directive Types

### 1. Metadata — `{{ meta: ... }}`
Usually placed at the top of the draft. Supports freeform `key=value` pairs or natural phrasing:
- `slug=<url-slug>`
- `title="<Post Title>"`
- `date=YYYY-MM-DD`
- `lang=en | pt`
- `tags=tag1, tag2, tag3`
- `toc=true | false`
- `draft=true | false` (default: `false`)
- `summary="<one-line summary>"`

Example:
```markdown
{{ meta: lang=pt, tags=intercambio, usp, alemanha, toc=true, slug=guia-intercambio }}
```

### 2. Voice & Editing Intensity — `{{ voice: ... }}` / `{{ edit: ... }}`
Controls how heavily the agent rewrites text:
- **Global** (near top of draft): applies to the whole post.
- **Local** (above a paragraph or section): applies to the immediately following block.

Examples:
- `{{ voice: candid, casual, first-person, keep my slang/humor }}`
- `{{ edit: light — only fix spelling and punctuation, keep my exact phrasing }}`
- `{{ edit: tighten this section, it rambles a bit }}`

### 3. Expanding Bullet Points — `{{ expand: ... }}`
Signals that the following bullet list or rough notes should be turned into full paragraphs (or a structured checklist/guide) without inventing personal facts:
```markdown
{{ expand: turn these bullets into 2-3 practical paragraphs, keep it honest and direct }}
- documentação USP
- permissão de residência
- perrengues que passei
```

### 4. Sections & Structure — `{{ section: ... }}`
Explicit heading or structural guidance:
- `{{ section: Documentação e visto }}`
- `{{ split this into subsections if it gets long }}`

### 5. Diagrams — `{{ diagram: ... }}`
Asks the agent to generate a fenced Mermaid diagram (` ```mermaid "Caption" `):
```markdown
{{ diagram: mermaid flowchart showing Edge (ESP32) -> Fog (Mosquitto MQTTS) -> Cloud (Kotlin HubService + pgvector) }}
```
Guidelines:
- Keep node labels short and readable in monospace.
- Always include a concise quoted caption on the fence line.
- Only use Mermaid types that render cleanly with `js/mermaid-render.js` (`flowchart`, `sequenceDiagram`, `stateDiagram-v2`, `classDiagram`, `erDiagram`).

### 6. Code & Annotated Code Blocks — `{{ code: ... }}`
Asks the agent to write or format a code block, optionally using the visual annotation DSL (` ```<lang> annotate "Caption" `):
```markdown
{{ code: console annotate — show a git rebase flow, circle HEAD, arrow from feature branch to main }}
```
Always follow `docs/CODE_ANNOTATIONS.md`:
- Prefer `circle`, `box`, `brace`, `underline`, `highlight` + `top`/`bottom` `note="..."` + `to=<id>`.
- Keep blocks compact (≤ 8 lines, ≤ 70–80 chars/line) so arrows and notes stay readable on desktop and mobile.

### 7. Images & Assets — `{{ image: ... }}`
References a file in `drafts/<slug>/assets/` (or `drafts/assets/`):
```markdown
{{ image: assets/frankfurt.jpg caption="Chegada em Frankfurt" alt="Vista do aeroporto de Frankfurt" }}
```
The agent copies the file into `content/posts/<slug>/assets/<file>` and emits `![alt](assets/<file> "caption")`.

### 8. Bilingual Paired Posts — `{{ bilingual: ... }}`
Requests both Portuguese and English versions:
```markdown
{{ bilingual: also generate an English version with slug=exchange-guide-en }}
```
The agent generates both bundles (`content/posts/<slug-pt>/` and `content/posts/<slug-en>/`), translates faithfully preserving tone, and adds a small cross-link at the top of each post (`[Read in English](../exchange-guide-en/)` / `[Ler em Português](../guia-intercambio/)`).

### 9. Placeholders & Skipped Notes — `{{ todo: ... }}` / `{{ ignore: ... }}`
- `{{ todo: add exact cost breakdown later }}` → emits `<!-- TODO: add exact cost breakdown later -->` and highlights it in the agent's summary.
- `{{ ignore: personal reminder not for the post }}` → silently omitted from the output.

## Author Voice Guide (Gabriel Carvalho Silva)

Derived from existing published posts (`pilot`, `why-you-could-contribute`, `tutorial-de-shell`):
- Direct, personal, reflective, unpretentious ("don't assume people want to know what I think, just sharing perspectives that might help").
- Occasional dry humor and parenthetical asides.
- Practical and concrete when writing technical tutorials; explains the *why* before commands.
- Zero corporate buzzwords, zero hype ("game-changer", "delve into", "in today's fast-paced world").
