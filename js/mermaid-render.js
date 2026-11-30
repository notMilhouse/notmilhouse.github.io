import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs";

const rootStyles = getComputedStyle(document.documentElement);
const cssVar = (name, fallback) => rootStyles.getPropertyValue(name).trim() || fallback;

const fontMono = cssVar("--font-mono", "'Fira Mono', monospace");
const bg = cssVar("--diagram-bg", "#121017");
const nodeBg = cssVar("--diagram-node-bg", "#181422");
const nodeBorder = cssVar("--diagram-node-border", "#9f52ac");
const secondaryBg = cssVar("--diagram-secondary-bg", "#1f192d");
const clusterBg = cssVar("--diagram-cluster-bg", "#0f0d14");
const clusterBorder = cssVar("--diagram-cluster-border", "#533b6e");
const text = cssVar("--diagram-text", "#D1C8F1");
const muted = cssVar("--diagram-muted", "#9388b5");
const line = cssVar("--diagram-line", "#836eb8");
const accent = cssVar("--diagram-accent", "#c57ad3");
const edgeLabelBg = cssVar("--diagram-edge-label-bg", "#0b0b0b");

mermaid.initialize({
    startOnLoad: false,
    theme: "base",
    securityLevel: "loose",
    fontFamily: fontMono,
    flowchart: {
        curve: "linear",
        htmlLabels: true,
        padding: 14,
    },
    sequence: {
        mirrorActors: false,
        actorFontFamily: fontMono,
        noteFontFamily: fontMono,
        messageFontFamily: fontMono,
    },
    themeVariables: {
        darkMode: true,
        background: bg,
        fontFamily: fontMono,
        fontSize: "13px",

        primaryColor: nodeBg,
        primaryTextColor: text,
        primaryBorderColor: nodeBorder,

        secondaryColor: secondaryBg,
        secondaryTextColor: text,
        secondaryBorderColor: line,

        tertiaryColor: clusterBg,
        tertiaryTextColor: text,
        tertiaryBorderColor: clusterBorder,

        lineColor: line,
        textColor: text,
        mainBkg: nodeBg,
        nodeBorder: nodeBorder,
        clusterBkg: clusterBg,
        clusterBorder: clusterBorder,
        defaultLinkColor: line,
        titleColor: accent,
        edgeLabelBackground: edgeLabelBg,

        // Sequence diagrams
        actorBkg: nodeBg,
        actorBorder: nodeBorder,
        actorTextColor: text,
        actorLineColor: clusterBorder,
        signalColor: line,
        signalTextColor: text,
        labelBoxBkgColor: bg,
        labelBoxBorderColor: clusterBorder,
        labelTextColor: text,
        loopTextColor: accent,
        noteBkgColor: secondaryBg,
        noteBorderColor: accent,
        noteTextColor: text,
        activationBkgColor: secondaryBg,
        activationBorderColor: accent,

        // State / Class / ER diagrams
        labelColor: text,
        altBackground: clusterBg,
        attributeBackgroundColorOdd: nodeBg,
        attributeBackgroundColorEven: secondaryBg,

        // Pie / Git / Timeline accents
        cScale0: "#9f52ac",
        cScale1: "#836eb8",
        cScale2: "#c57ad3",
        cScale3: "#533b6e",
        cScale4: "#6c4680",
        cScale5: "#46355e",
        git0: "#9f52ac",
        git1: "#836eb8",
        git2: "#c57ad3",
        gitBranchLabel0: text,
        gitBranchLabel1: text,
        gitBranchLabel2: text,
    },
});

async function renderDiagrams() {
    const figures = document.querySelectorAll('figure[data-diagram="mermaid"]');
    let index = 0;

    for (const fig of figures) {
        const sourceEl = fig.querySelector(".diagram-source");
        const canvasEl = fig.querySelector(".diagram-canvas");
        if (!sourceEl || !canvasEl) continue;

        const code = sourceEl.textContent.trim();
        sourceEl.remove();
        if (!code) continue;

        index += 1;
        const renderId = `mermaid-diagram-${index}`;

        try {
            const { svg, bindFunctions } = await mermaid.render(renderId, code);
            canvasEl.innerHTML = svg;
            if (typeof bindFunctions === "function") {
                bindFunctions(canvasEl);
            }
            fig.classList.add("is-rendered");
        } catch (err) {
            fig.classList.add("is-error");
            canvasEl.innerHTML = `<p class="diagram-error">[diagram render error: ${String(err.message || err).replace(/</g, "&lt;")}]</p>`;
        }
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderDiagrams);
} else {
    renderDiagrams();
}
