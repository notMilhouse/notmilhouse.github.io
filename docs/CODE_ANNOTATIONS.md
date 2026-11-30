# Syntax Highlighting & Visual Code Annotations

`build.py` supports build-time syntax highlighting (via **Pygments**) on all fenced code blocks, plus a lightweight inline annotation DSL for drawing **circles, boxes, curly braces, wavy underlines, callout notes, and curved SVG arrows** directly over syntax-highlighted code—so you can explain code visually without exporting screenshots.

---

## 1. Syntax Highlighting (All Code Blocks)

Any standard fenced code block is highlighted at build time into static HTML `<span class="tok-*">` tokens:

````markdown
```kotlin
fun greet(name: String) = "Hello, $name!"
```
````

- **Build dependency:** [Pygments](https://pygments.org/) (`pip install pygments`). If Pygments is not installed, `build.py` automatically falls back to plain escaped HTML without failing.
- **Zero runtime overhead:** Syntax highlighting produces static HTML at build time; no highlight.js or Prism JS is shipped to the browser.
- **Optional caption:** Add a quoted string on the fence line:
  ````markdown
  ```bash "Creating and entering a directory"
  mkdir demo && cd demo
  ```
  ````
- **Colors:** Customize token colors under `/* Syntax Highlighting Tokens */` in `css/style.css` (`.tok-k`, `.tok-f`, `.tok-s`, `.tok-m`, `.tok-v`, `.tok-c`, `.tok-p`, etc.).

---

## 2. Visual Code Annotations (`annotate`)

Add the `annotate` keyword to any fenced code block header to enable inline visual annotations:

````markdown
```<lang> annotate "Optional caption"
...
```
````

> **Note:** Normal code blocks without `annotate` never parse annotation syntax, so literal `[[...]]{...}` in regular code is always untouched. Inside an `annotate` block, write `\[[` if you ever need a literal `[[`.

`build.py` strips the annotation syntax before running Pygments so **syntax highlighting stays 100% accurate**, then wraps the annotated slices and injects `js/code-annotate.js` **only on pages that contain an annotated block**.

### Inline Syntax

Wrap any slice of code in `[[...]]` followed immediately by `{...}` attributes:

```text
[[code slice]]{id=my_id circle color=coral top note="explanation" to=other_id label="arrow text"}
```

### Attribute Reference

| Attribute | Values | Description |
| --- | --- | --- |
| `id=<name>` | any identifier | Names this span so other spans can draw arrows pointing to it (`to=<name>`). |
| `circle` | flag (or `shape=circle`) | Draws a hand-annotated-style SVG ellipse around the code slice. |
| `box` | flag (or `shape=box`) | Draws a crisp rectangle outline around the code slice. |
| `brace` | flag (or `shape=brace`) | Draws a curly under-brace underneath the code slice. |
| `underline` | flag (or `shape=underline`) | Draws a wavy SVG underline beneath the code slice. |
| `highlight` | flag (or `shape=highlight`) | Applies a translucent color-tinted background highlight. |
| `color=<name>` | `purple` (default), `pink`/`magenta`, `coral`/`red`, `cyan`/`blue`, `amber`/`yellow`, `green`/`mint` | Sets the color of the shape, callout note, and outgoing arrows. Can also be written as a bare flag (e.g. `{circle coral}`). |
| `note="..."` | quoted string | Adds a callout note chip connected to this span with a curved arrow. Single or double quotes both work. |
| `top` / `bottom` | flag (or `pos=top\|bottom`) | Places the `note` chip in the lane above or below the code block (defaults to `bottom`). |
| `to=<id>` | target span `id` (or comma-separated `id1,id2`) | Draws a curved SVG arrow from this span to the span with `id=<id>`. Prefix with `note:` (`to=note:<id>`) to point directly to that span's callout note chip instead. |
| `label="..."` | quoted string | Draws a small dark-backed monospace label at the midpoint of the `to=` arrow. |
| `curve=<dir>` | `auto` (default), `up`, `down` | Controls whether a same-line arrow arcs above (`up`) or below (`down`), or flips lateral bow on vertical arrows. |

---

## 3. Examples

### Example A — Shell Prompt Anatomy (Circles, Curly Brace, Notes & Span-to-Span Arrow)

````markdown
```console annotate "Anatomia do prompt do shell"
[[umgabrielcarvalho]]{id=user circle color=pink bottom note="nome do usuário"}@mobile-ws [[~/Documents]]{id=dir1 circle color=coral top note="diretório (pasta) atual"} $

umgabrielcarvalho@[[mobile-ws]]{id=host brace color=cyan bottom note="nome do pc"} [[~]]{id=dir2 circle color=coral to=dir1 label="também é o diretório"} $
```
````

### Example B — Explaining Code Data Flow with Arrows Between IDs

````markdown
```kotlin annotate "How an event flows through the handler"
fun handle([[event: BookingCancelled]]{id=evt circle color=cyan top note="incoming SQS message"}) {
    val [[policy]]{id=pol box color=amber} = policyRepo.findFor([[event.venueId]]{circle color=cyan to=evt curve=up label="extracts key"})
    refundService.apply([[policy]]{circle color=amber to=pol curve=down label="reuses loaded policy"})
}
```
````

### Example C — Pointing Multiple Spans to One Shared Note (`to=note:<id>`)

````markdown
```bash annotate "Flags vs positional arguments"
grep [[-i]]{id=flag1 circle color=purple top note="flags start with -"} [[-n]]{circle color=purple to=note:flag1} "pattern" [[app.log]]{brace color=green bottom note="target file"}
```
````

---

## 4. Customizing Annotation Colors & Layout

All annotation colors live in `:root` inside `css/style.css` and are read dynamically by `js/code-annotate.js`:

```css
--ann-purple: #c57ad3;
--ann-pink: #f472b6;
--ann-coral: #fb7185;
--ann-cyan: #67e8f9;
--ann-amber: #fbbf24;
--ann-green: #6ee7b7;
```

Geometry and arrow styling (stroke width, ellipse tilt, curve bow, marker size) can be tweaked directly in `js/code-annotate.js`.
