# Example: Raw Draft → Published Post Bundle

## Input: `drafts/example-shell-pipes/draft.md`

```markdown
{{ meta: lang=en, tags=linux, shell, cli, toc=false, slug=unix-pipes-intro }}
{{ voice: direct, practical, slightly dry humor, keep it short }}

a lot of people learn ls and cd and stop there, but pipes are where the shell actually gets fun.

{{ expand: turn this into a short paragraph explaining why small single-purpose tools compose well }}
- one tool does one thing
- stdout of one becomes stdin of the next
- no temporary files needed

{{ diagram: mermaid flowchart LR showing "cat access.log" -> "grep 500" -> "wc -l" with caption "Data flowing through a Unix pipeline" }}

{{ code: bash annotate — show `cat access.log | grep 500 | wc -l`, circle the pipe symbols with a top note "passes stdout to next stdin", brace `grep 500` with bottom note "filters error lines", and draw an arrow from `wc -l` pointing to `grep 500` labeled "counts matches" }}

{{ todo: add a real production debugging anecdote where grep + awk saved me }}
```

## Output: `content/posts/unix-pipes-intro/index.md`

```markdown
---
title: Why Unix Pipes Are Where the Shell Actually Gets Fun
date: 2026-11-30
lang: en
tags: linux, shell, cli
toc: false
draft: false
summary: How small single-purpose CLI tools compose through stdin/stdout pipelines without temporary files.
---

A lot of people learn `ls` and `cd` and stop there, which is fair—those get you around. Pipes are where the shell actually gets fun.

The whole trick is that Unix tools are deliberately small: each one does a single job well, reads from standard input, and writes to standard output. Instead of saving intermediate files at every step, you plug the output of one command straight into the input of the next and build ad-hoc data pipelines on the fly.

```mermaid "Data flowing through a Unix pipeline"
flowchart LR
    A["cat access.log"] --> B["grep 500"] --> C["wc -l"]
```

```bash annotate "Anatomy of a Unix pipeline"
cat access.log [[|]]{id=p1 circle color=coral top note="passes stdout to next stdin"} [[grep 500]]{id=filter brace color=pink bottom note="filters error lines"} [[|]]{circle color=coral to=note:p1} [[wc -l]]{box color=cyan to=filter label="counts matches"}
```

<!-- TODO: add a real production debugging anecdote where grep + awk saved me -->
```
