(() => {
    const SVG_NS = "http://www.w3.org/2000/svg";

    const DEFAULT_COLORS = {
        purple: "#c57ad3",
        pink: "#f472b6",
        coral: "#fb7185",
        cyan: "#67e8f9",
        amber: "#fbbf24",
        green: "#6ee7b7",
    };

    function getPalette() {
        const styles = getComputedStyle(document.documentElement);
        const palette = {};
        Object.entries(DEFAULT_COLORS).forEach(([name, fallback]) => {
            palette[name] = styles.getPropertyValue(`--ann-${name}`).trim() || fallback;
        });
        return palette;
    }

    function svgEl(tag, attrs = {}) {
        const el = document.createElementNS(SVG_NS, tag);
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
        return el;
    }

    function relRect(el, origin) {
        const r = el.getBoundingClientRect();
        return {
            left: r.left - origin.left,
            right: r.right - origin.left,
            top: r.top - origin.top,
            bottom: r.bottom - origin.top,
            width: r.width,
            height: r.height,
            cx: r.left - origin.left + r.width / 2,
            cy: r.top - origin.top + r.height / 2,
        };
    }

    function ensureMarkers(svg, palette, prefix) {
        const defs = svgEl("defs");
        Object.entries(palette).forEach(([name, hex]) => {
            const marker = svgEl("marker", {
                id: `${prefix}-arrow-${name}`,
                viewBox: "0 0 10 10",
                refX: "8.2",
                refY: "5",
                markerWidth: "6.5",
                markerHeight: "6.5",
                orient: "auto-start-reverse",
            });
            marker.appendChild(
                svgEl("path", {
                    d: "M 1.2 1.8 L 8.5 5 L 1.2 8.2",
                    fill: "none",
                    stroke: hex,
                    "stroke-width": "1.7",
                    "stroke-linecap": "round",
                    "stroke-linejoin": "round",
                })
            );
            defs.appendChild(marker);
        });
        svg.appendChild(defs);
    }

    function drawShape(group, rect, shape, colorHex) {
        if (shape === "circle") {
            const rx = Math.max(rect.width / 2 + 7, 11);
            const ry = Math.max(rect.height / 2 + 4, 10);
            group.appendChild(
                svgEl("ellipse", {
                    cx: rect.cx.toFixed(1),
                    cy: rect.cy.toFixed(1),
                    rx: rx.toFixed(1),
                    ry: ry.toFixed(1),
                    transform: `rotate(-1.8 ${rect.cx.toFixed(1)} ${rect.cy.toFixed(1)})`,
                    fill: "none",
                    stroke: colorHex,
                    "stroke-width": "1.6",
                    class: "ann-svg-shape",
                })
            );
        } else if (shape === "box") {
            group.appendChild(
                svgEl("rect", {
                    x: (rect.left - 3).toFixed(1),
                    y: (rect.top - 2).toFixed(1),
                    width: (rect.width + 6).toFixed(1),
                    height: (rect.height + 4).toFixed(1),
                    rx: "2",
                    fill: "none",
                    stroke: colorHex,
                    "stroke-width": "1.5",
                    class: "ann-svg-shape",
                })
            );
        } else if (shape === "brace") {
            const x1 = rect.left - 1;
            const x2 = rect.right + 1;
            const mid = (x1 + x2) / 2;
            const y = rect.bottom + 2;
            const r = Math.min(6, Math.max(2.5, (x2 - x1) / 6));
            const yMid = y + 4.5;
            const yTip = y + 9.5;
            const d = [
                `M ${x1.toFixed(1)} ${y.toFixed(1)}`,
                `Q ${x1.toFixed(1)} ${yMid.toFixed(1)} ${(x1 + r).toFixed(1)} ${yMid.toFixed(1)}`,
                `L ${(mid - r).toFixed(1)} ${yMid.toFixed(1)}`,
                `Q ${mid.toFixed(1)} ${yMid.toFixed(1)} ${mid.toFixed(1)} ${yTip.toFixed(1)}`,
                `Q ${mid.toFixed(1)} ${yMid.toFixed(1)} ${(mid + r).toFixed(1)} ${yMid.toFixed(1)}`,
                `L ${(x2 - r).toFixed(1)} ${yMid.toFixed(1)}`,
                `Q ${x2.toFixed(1)} ${yMid.toFixed(1)} ${x2.toFixed(1)} ${y.toFixed(1)}`,
            ].join(" ");
            group.appendChild(
                svgEl("path", {
                    d,
                    fill: "none",
                    stroke: colorHex,
                    "stroke-width": "1.5",
                    "stroke-linecap": "round",
                    class: "ann-svg-shape",
                })
            );
        } else if (shape === "underline") {
            const x1 = rect.left;
            const x2 = rect.right;
            const y = rect.bottom + 3;
            const step = 6;
            let d = `M ${x1.toFixed(1)} ${y.toFixed(1)}`;
            let cur = x1;
            let up = true;
            while (cur < x2) {
                const next = Math.min(cur + step, x2);
                const mid = (cur + next) / 2;
                const cy = up ? y - 2 : y + 2;
                d += ` Q ${mid.toFixed(1)} ${cy.toFixed(1)} ${next.toFixed(1)} ${y.toFixed(1)}`;
                cur = next;
                up = !up;
            }
            group.appendChild(
                svgEl("path", {
                    d,
                    fill: "none",
                    stroke: colorHex,
                    "stroke-width": "1.5",
                    "stroke-linecap": "round",
                    class: "ann-svg-shape",
                })
            );
        }
    }

    function clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    }

    function drawArrowLabel(group, x, y, text, colorHex, stageW, stageH) {
        if (!text) return;
        const padX = 6;
        const estW = text.length * 6.4 + padX * 2;
        const estH = 17;
        const cx = clamp(x, estW / 2 + 8, stageW - estW / 2 - 8);
        const cy = clamp(y, estH / 2 + 6, stageH - estH / 2 - 6);
        group.appendChild(
            svgEl("rect", {
                x: (cx - estW / 2).toFixed(1),
                y: (cy - estH / 2).toFixed(1),
                width: estW.toFixed(1),
                height: estH.toFixed(1),
                rx: "2",
                fill: "#0b0b0b",
                stroke: colorHex,
                "stroke-width": "1",
            })
        );
        const label = svgEl("text", {
            x: cx.toFixed(1),
            y: (cy + 3.5).toFixed(1),
            "text-anchor": "middle",
            fill: colorHex,
            class: "ann-svg-label",
        });
        label.textContent = text;
        group.appendChild(label);
    }

    function drawSpanToNoteArrow(group, spanRect, noteRect, spanShape, isTop, colorName, colorHex, prefix) {
        const topPad = spanShape === "circle" ? 5 : 3;
        const botPad = spanShape === "brace" ? 11 : spanShape === "circle" ? 5 : 4;

        const sx = spanRect.cx;
        const sy = isTop ? spanRect.top - topPad : spanRect.bottom + botPad;
        const ex = noteRect.cx;
        const ey = isTop ? noteRect.bottom + 3 : noteRect.top - 3;

        const dy = ey - sy;
        const c1x = sx;
        const c1y = sy + dy * 0.55;
        const c2x = ex;
        const c2y = ey - dy * 0.45;

        group.appendChild(
            svgEl("path", {
                d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`,
                fill: "none",
                stroke: colorHex,
                "stroke-width": "1.45",
                "stroke-linecap": "round",
                "marker-end": `url(#${prefix}-arrow-${colorName})`,
                class: "ann-svg-arrow",
            })
        );
    }

    function drawSpanToSpanArrow(
        group,
        srcRect,
        dstRect,
        srcShape,
        dstShape,
        curve,
        labelText,
        colorName,
        colorHex,
        prefix,
        stageW,
        stageH
    ) {
        const sameLine = Math.abs(srcRect.cy - dstRect.cy) < 18;
        const srcTopPad = srcShape === "circle" ? 6 : 4;
        const srcBotPad = srcShape === "brace" ? 12 : srcShape === "circle" ? 6 : 5;
        const dstTopPad = dstShape === "circle" ? 7 : 5;
        const dstBotPad = dstShape === "brace" ? 12 : dstShape === "circle" ? 7 : 5;

        let sx, sy, ex, ey, qx, qy;

        if (sameLine) {
            const goUp = curve === "up" || curve === "auto";
            sx = srcRect.cx;
            ex = dstRect.cx;
            sy = goUp ? srcRect.top - srcTopPad : srcRect.bottom + srcBotPad;
            ey = goUp ? dstRect.top - dstTopPad : dstRect.bottom + dstBotPad;
            const span = Math.abs(ex - sx);
            const bow = Math.min(34, Math.max(18, span * 0.2));
            qx = clamp((sx + ex) / 2, 12, stageW - 12);
            qy = clamp(goUp ? Math.min(sy, ey) - bow : Math.max(sy, ey) + bow, 12, stageH - 12);
        } else {
            const srcIsBelow = srcRect.cy > dstRect.cy;
            sx = srcRect.cx;
            ex = dstRect.cx;
            sy = srcIsBelow ? srcRect.top - srcTopPad : srcRect.bottom + srcBotPad;
            ey = srcIsBelow ? dstRect.bottom + dstBotPad : dstRect.top - dstTopPad;

            const dx = ex - sx;
            const bowX = Math.abs(dx) < 24 ? (curve === "down" ? -26 : 26) : dx * 0.12;
            qx = clamp((sx + ex) / 2 + bowX, 12, stageW - 12);
            qy = clamp((sy + ey) / 2, 12, stageH - 12);
        }

        group.appendChild(
            svgEl("path", {
                d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
                fill: "none",
                stroke: colorHex,
                "stroke-width": "1.5",
                "stroke-linecap": "round",
                "marker-end": `url(#${prefix}-arrow-${colorName})`,
                class: "ann-svg-arrow",
            })
        );

        if (labelText) {
            // Point at t = 0.5 on quadratic Bezier
            const mx = 0.25 * sx + 0.5 * qx + 0.25 * ex;
            const my = 0.25 * sy + 0.5 * qy + 0.25 * ey;
            drawArrowLabel(group, mx, my, labelText, colorHex, stageW, stageH);
        }
    }

    function renderBlock(block, blockIdx) {
        const stage = block.querySelector(".code-ann-stage");
        const scrollWrap = block.querySelector(".code-scroll");
        const svg = block.querySelector(".code-ann-svg");
        if (!stage || !scrollWrap || !svg) return;

        const stageRect = stage.getBoundingClientRect();
        if (stageRect.width === 0 || stageRect.height === 0) return;

        const scrollRect = relRect(scrollWrap, stageRect);
        const palette = getPalette();
        const prefix = `ann-b${blockIdx}`;

        svg.innerHTML = "";
        svg.setAttribute("viewBox", `0 0 ${stageRect.width.toFixed(1)} ${stageRect.height.toFixed(1)}`);
        ensureMarkers(svg, palette, prefix);

        // Clip code-level shapes to the scrollable code area so scrolled spans never bleed outside
        const clipId = `${prefix}-code-clip`;
        const clipPath = svgEl("clipPath", { id: clipId });
        clipPath.appendChild(
            svgEl("rect", {
                x: (scrollRect.left - 2).toFixed(1),
                y: (scrollRect.top - 12).toFixed(1),
                width: (scrollRect.width + 4).toFixed(1),
                height: (scrollRect.height + 24).toFixed(1),
            })
        );
        svg.querySelector("defs").appendChild(clipPath);

        const shapesGroup = svgEl("g", { "clip-path": `url(#${clipId})` });
        const arrowsGroup = svgEl("g");
        svg.appendChild(shapesGroup);
        svg.appendChild(arrowsGroup);

        const spans = Array.from(stage.querySelectorAll(".code-ann"));
        const byId = new Map();
        const spanByIdx = new Map();
        const spanRects = new Map();

        spans.forEach((span) => {
            const rect = relRect(span, stageRect);
            spanRects.set(span, rect);
            if (span.dataset.annId) {
                byId.set(span.dataset.annId, span);
            }
            if (span.dataset.annIdx) {
                spanByIdx.set(span.dataset.annIdx, span);
            }
        });

        // Sort callout note chips left-to-right by their anchor span's horizontal center
        // so span-to-note arrows don't cross each other.
        stage.querySelectorAll(".code-lane").forEach((lane) => {
            const notes = Array.from(lane.querySelectorAll(".code-note"));
            if (notes.length < 2) return;
            notes.sort((a, b) => {
                const sa = spanByIdx.get(a.dataset.forIdx);
                const sb = spanByIdx.get(b.dataset.forIdx);
                const xa = sa ? spanRects.get(sa).cx : 0;
                const xb = sb ? spanRects.get(sb).cx : 0;
                return xa - xb;
            });
            notes.forEach((note) => lane.appendChild(note));
        });

        // Re-measure stage/spans in case lane chip reordering adjusted vertical height
        const updatedStageRect = stage.getBoundingClientRect();
        const updatedScrollRect = relRect(scrollWrap, updatedStageRect);
        svg.setAttribute("viewBox", `0 0 ${updatedStageRect.width.toFixed(1)} ${updatedStageRect.height.toFixed(1)}`);
        spans.forEach((span) => spanRects.set(span, relRect(span, updatedStageRect)));

        // 1. Draw shapes around spans & arrows to their callout notes
        spans.forEach((span) => {
            const rect = spanRects.get(span);
            const shape = span.dataset.annShape || "";
            const colorName = span.dataset.annColor || "purple";
            const colorHex = palette[colorName] || palette.purple;
            const idx = span.dataset.annIdx;

            // Skip shapes completely scrolled out of view
            const inView = rect.right >= updatedScrollRect.left && rect.left <= updatedScrollRect.right;
            if (shape && shape !== "highlight" && inView) {
                drawShape(shapesGroup, rect, shape, colorHex);
            }

            const noteEl = stage.querySelector(`.code-note[data-for-idx="${idx}"]`);
            if (noteEl && inView) {
                const noteRect = relRect(noteEl, updatedStageRect);
                const isTop = span.dataset.annNotePos === "top";
                drawSpanToNoteArrow(arrowsGroup, rect, noteRect, shape, isTop, colorName, colorHex, prefix);
            }
        });

        // 2. Draw span-to-span (and span-to-note) arrows via `to=<id>`
        spans.forEach((span) => {
            const toAttr = span.dataset.annTo;
            if (!toAttr) return;

            const srcRect = spanRects.get(span);
            const srcShape = span.dataset.annShape || "";
            const colorName = span.dataset.annColor || "purple";
            const colorHex = palette[colorName] || palette.purple;
            const curve = span.dataset.annCurve || "auto";
            const labelText = span.dataset.annLabel || "";

            const srcInView = srcRect.right >= updatedScrollRect.left && srcRect.left <= updatedScrollRect.right;
            if (!srcInView) return;

            toAttr
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean)
                .forEach((targetSpec) => {
                    if (targetSpec.startsWith("note:")) {
                        const targetNoteId = targetSpec.slice(5);
                        const noteEl = stage.querySelector(`.code-note[data-note-id="${CSS.escape(targetNoteId)}"]`);
                        if (!noteEl) return;
                        const noteRect = relRect(noteEl, updatedStageRect);
                        const isTop = noteRect.cy < srcRect.cy;
                        drawSpanToNoteArrow(arrowsGroup, srcRect, noteRect, srcShape, isTop, colorName, colorHex, prefix);
                        return;
                    }

                    const dstSpan = byId.get(targetSpec);
                    if (!dstSpan) return;
                    const dstRect = spanRects.get(dstSpan);
                    const dstInView = dstRect.right >= updatedScrollRect.left && dstRect.left <= updatedScrollRect.right;
                    if (!dstInView) return;

                    const dstShape = dstSpan.dataset.annShape || "";
                    drawSpanToSpanArrow(
                        arrowsGroup,
                        srcRect,
                        dstRect,
                        srcShape,
                        dstShape,
                        curve,
                        labelText,
                        colorName,
                        colorHex,
                        prefix,
                        updatedStageRect.width,
                        updatedStageRect.height
                    );
                });
        });
    }

    function initAnnotatedBlocks() {
        const blocks = Array.from(document.querySelectorAll('[data-annotated-code="true"]'));
        if (!blocks.length) return;

        const renderAll = () => {
            blocks.forEach((block, idx) => renderBlock(block, idx + 1));
        };

        renderAll();

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(renderAll);
        }

        const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(renderAll) : null;
        blocks.forEach((block, idx) => {
            if (ro) ro.observe(block);
            const scrollWrap = block.querySelector(".code-scroll");
            if (scrollWrap) {
                scrollWrap.addEventListener("scroll", () => renderBlock(block, idx + 1), { passive: true });
            }
        });

        window.addEventListener("resize", renderAll, { passive: true });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initAnnotatedBlocks);
    } else {
        initAnnotatedBlocks();
    }
})();
