(() => {
    const buttons = document.querySelectorAll("[data-lang-filter]");
    const items = document.querySelectorAll("#post-list .post-item");
    const countEl = document.getElementById("post-count");

    if (!buttons.length || !items.length) return;

    buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const lang = btn.dataset.langFilter;
            buttons.forEach((b) => b.classList.toggle("is-active", b === btn));

            let visible = 0;
            items.forEach((item) => {
                const match = lang === "all" || item.dataset.lang === lang;
                item.hidden = !match;
                if (match) visible += 1;
            });

            if (countEl) countEl.textContent = String(visible);
        });
    });
})();
