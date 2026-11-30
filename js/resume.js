(() => {
    const SVG_NS = "http://www.w3.org/2000/svg";

    // Qualitative profile shapes (weights render geometry only; no numeric scores are displayed).
    const RADAR_DATASETS = {
        domains: [
            {
                label: "DISTRIBUTED SYS",
                weight: 0.92,
                context: "ClassPass · iFood · IoMT Research",
                skillKey: "event-driven",
                desc: "Event-driven microservices, dead-letter queues, high-throughput Kafka and AWS SQS/SNS workflows, and Edge-Fog-Cloud IoT/IoMT messaging over MQTTS.",
                tags: ["Kafka", "AWS SQS/SNS", "MQTTS / IoMT", "Event-Driven", "Microservices"],
            },
            {
                label: "BACKEND SYSTEMS",
                weight: 0.95,
                context: "ClassPass · iFood · Foretellix",
                skillKey: "kotlin",
                desc: "Production backend services in Kotlin, Java, and Go across Dropwizard and Spring Boot, plus Python for APIs, edge simulators, and workflow automation.",
                tags: ["Kotlin", "Java", "Go", "Spring Boot", "Dropwizard", "FastAPI"],
            },
            {
                label: "ARCH & DDD",
                weight: 0.91,
                context: "ClassPass · IoMT Research",
                skillKey: "ddd",
                desc: "Domain-Driven Design, Hexagonal Architecture, multi-tenant legacy modernization, Protobuf service contracts, and privacy-by-design Edge-Fog-Cloud systems.",
                tags: ["DDD", "Hexagonal", "Protobuf", "Edge-Fog-Cloud", "Legacy Modernization"],
            },
            {
                label: "DATABASES",
                weight: 0.86,
                context: "ClassPass · iFood · IEA-USP",
                skillKey: "postgresql",
                desc: "Relational and NoSQL schema modeling, zero-downtime Flyway migrations, query optimization, and low-latency caching layers.",
                tags: ["PostgreSQL", "ScyllaDB", "Redis", "MySQL", "Flyway"],
            },
            {
                label: "CLOUD & OBS",
                weight: 0.84,
                context: "ClassPass · Foretellix · iFood",
                skillKey: "aws",
                desc: "AWS execution environments, Docker/Kubernetes containers, CI/CD pipelines, and Datadog/Grafana alerting and observability.",
                tags: ["AWS", "Docker", "Kubernetes", "Datadog", "Grafana", "CI/CD"],
            },
            {
                label: "PLATFORM & AI DEV",
                weight: 0.89,
                context: "ClassPass · Foretellix · iFood",
                skillKey: "agentic-ai",
                desc: "Developer experience, platform engineering libraries, custom DSLs, and spec-driven / agentic AI-assisted software development workflows.",
                tags: ["Platform Eng & DX", "Agentic Dev", "Spec-Driven Dev", "Custom DSLs", "Automation"],
            },
        ],
        tools: [
            {
                label: "KOTLIN & JAVA",
                weight: 0.95,
                context: "Primary JVM Ecosystem",
                skillKey: "kotlin",
                desc: "Core production stack across ClassPass, iFood, and IoT Thesis using Dropwizard, Spring Boot, Hibernate/JPA, JUnit, and Mockito.",
                tags: ["Kotlin", "Java", "Dropwizard", "Spring Boot", "JUnit / Mockito"],
            },
            {
                label: "PYTHON & GO",
                weight: 0.86,
                context: "Services · APIs · Automation",
                skillKey: "python",
                desc: "Go for high-performance services; Python for simulation map APIs, researcher DSLs, FastAPI backends, and data engineering pipelines.",
                tags: ["Python", "Go", "FastAPI", "Pandas", "Shell Scripting"],
            },
            {
                label: "KAFKA & AWS",
                weight: 0.90,
                context: "Messaging & Cloud Infra",
                skillKey: "aws",
                desc: "Asynchronous messaging with Kafka and AWS SQS/SNS, dead-letter queues, scalable AWS simulation hosts, and MQTT IoT brokers.",
                tags: ["Kafka", "AWS SQS/SNS", "Protobuf", "MQTT", "CI/CD"],
            },
            {
                label: "POSTGRES & REDIS",
                weight: 0.87,
                context: "Persistence & Migrations",
                skillKey: "postgresql",
                desc: "Transactional PostgreSQL and MySQL, high-throughput ScyllaDB, Redis caching, Flyway migrations, and analytical BI data integration.",
                tags: ["PostgreSQL", "ScyllaDB", "Redis", "MySQL", "Flyway"],
            },
            {
                label: "DOCKER & OBS",
                weight: 0.83,
                context: "Containers & Reliability",
                skillKey: "observability",
                desc: "Containerized services with Docker and Kubernetes, Linux server provisioning, and production monitoring via Datadog and Grafana.",
                tags: ["Docker", "Kubernetes", "Datadog", "Grafana", "Linux"],
            },
            {
                label: "AGENTIC / AI DEV",
                weight: 0.88,
                context: "Spec-Driven Workflows",
                skillKey: "agentic-ai",
                desc: "Structured spec-driven engineering, agentic coding workflows, AI-assisted refactoring, and developer experience automation.",
                tags: ["Agentic Development", "Spec-Driven Dev", "AI Workflows", "Developer Experience"],
            },
        ],
    };

    const svg = document.getElementById("radar-svg");
    const radarChips = document.getElementById("radar-chips");
    const statTitle = document.getElementById("stat-title");
    const statContext = document.getElementById("stat-context");
    const statDesc = document.getElementById("stat-desc");
    const statTags = document.getElementById("stat-tags");

    let currentMode = "domains";
    let activeAxisIndex = 0;

    function createSvgEl(tag, attrs = {}) {
        const el = document.createElementNS(SVG_NS, tag);
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
        return el;
    }

    function updateInspector(item) {
        if (!item || !statTitle) return;
        statTitle.textContent = item.label;
        if (statContext) statContext.textContent = item.context || "";
        statDesc.textContent = item.desc;
        statTags.innerHTML = "";
        item.tags.forEach((tag) => {
            const chip = document.createElement("span");
            chip.className = "stat-chip";
            chip.textContent = tag;
            statTags.appendChild(chip);
        });
    }

    function renderRadar(mode) {
        if (!svg) return;
        const data = RADAR_DATASETS[mode] || RADAR_DATASETS.domains;
        const count = data.length;
        const cx = 215;
        const cy = 150;
        const maxR = 94;
        const levels = [0.25, 0.5, 0.75, 1.0];

        svg.innerHTML = "";
        if (radarChips) radarChips.innerHTML = "";

        const pointAt = (index, ratio) => {
            const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
            return {
                x: cx + Math.cos(angle) * maxR * ratio,
                y: cy + Math.sin(angle) * maxR * ratio,
                angle,
            };
        };

        // Concentric polygon grid rings
        levels.forEach((lvl) => {
            const pts = data
                .map((_, idx) => {
                    const p = pointAt(idx, lvl);
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                })
                .join(" ");
            svg.appendChild(createSvgEl("polygon", { class: "radar-web", points: pts }));
        });

        // Axis spokes
        data.forEach((_, idx) => {
            const p = pointAt(idx, 1);
            svg.appendChild(
                createSvgEl("line", {
                    class: "radar-axis",
                    x1: cx,
                    y1: cy,
                    x2: p.x.toFixed(1),
                    y2: p.y.toFixed(1),
                })
            );
        });

        // Qualitative area polygon
        const polyPoints = data
            .map((item, idx) => {
                const p = pointAt(idx, item.weight);
                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(" ");
        svg.appendChild(createSvgEl("polygon", { class: "radar-area", points: polyPoints }));

        const dotEls = [];
        const labelEls = [];
        const chipEls = [];

        const selectAxis = (idx, triggerFilter = false) => {
            activeAxisIndex = idx;
            dotEls.forEach((d, i) => d.classList.toggle("is-active", i === idx));
            labelEls.forEach((l, i) => l.classList.toggle("is-active", i === idx));
            chipEls.forEach((c, i) => {
                c.classList.toggle("is-active", i === idx);
                c.setAttribute("aria-selected", i === idx ? "true" : "false");
            });
            updateInspector(data[idx]);
            if (triggerFilter && data[idx].skillKey) {
                applySkillFilter(data[idx].skillKey, true);
            }
        };

        data.forEach((item, idx) => {
            const dotPos = pointAt(idx, item.weight);
            const dot = createSvgEl("circle", {
                class: "radar-dot",
                cx: dotPos.x.toFixed(1),
                cy: dotPos.y.toFixed(1),
                r: 4.5,
                tabindex: "0",
                role: "button",
                "aria-label": `Inspect ${item.label}`,
            });
            dot.addEventListener("mouseenter", () => selectAxis(idx, false));
            dot.addEventListener("focus", () => selectAxis(idx, false));
            dot.addEventListener("click", () => selectAxis(idx, true));
            svg.appendChild(dot);
            dotEls.push(dot);

            // Place axis labels outside the outer ring
            const labelPos = pointAt(idx, 1.22);
            let anchor = "middle";
            if (Math.cos(labelPos.angle) > 0.25) anchor = "start";
            else if (Math.cos(labelPos.angle) < -0.25) anchor = "end";

            let dy = 3;
            if (Math.sin(labelPos.angle) < -0.7) dy = -3;
            else if (Math.sin(labelPos.angle) > 0.7) dy = 10;

            const label = createSvgEl("text", {
                class: "radar-label",
                x: labelPos.x.toFixed(1),
                y: (labelPos.y + dy).toFixed(1),
                "text-anchor": anchor,
            });
            label.textContent = item.label;
            label.addEventListener("mouseenter", () => selectAxis(idx, false));
            label.addEventListener("click", () => selectAxis(idx, true));
            svg.appendChild(label);
            labelEls.push(label);

            if (radarChips) {
                const chipBtn = document.createElement("button");
                chipBtn.type = "button";
                chipBtn.className = "radar-chip-btn";
                chipBtn.setAttribute("role", "tab");
                chipBtn.setAttribute("aria-selected", "false");
                chipBtn.textContent = item.label;
                chipBtn.addEventListener("click", () => selectAxis(idx, false));
                radarChips.appendChild(chipBtn);
                chipEls.push(chipBtn);
            }
        });

        selectAxis(Math.min(activeAxisIndex, data.length - 1), false);
    }

    // Radar dataset toggle buttons
    document.querySelectorAll("[data-radar-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
            currentMode = btn.dataset.radarMode;
            activeAxisIndex = 0;
            document.querySelectorAll("[data-radar-mode]").forEach((b) => {
                b.classList.toggle("is-active", b === btn);
            });
            renderRadar(currentMode);
        });
    });

    // -----------------------------------------------------------------------
    // Equipment & Stack Filter + History Mode + Expand/Collapse Timeline
    // -----------------------------------------------------------------------

    const skillButtons = document.querySelectorAll(".skill-btn");
    const clearBtn = document.getElementById("clear-skill-filter");
    const filterStatus = document.getElementById("filter-status");
    const questNodes = document.querySelectorAll("#quest-timeline .quest-node");
    const loreButtons = document.querySelectorAll("[data-lore-mode]");
    const toggleAllBtn = document.getElementById("toggle-all-quests");

    let activeSkill = null;

    function applySkillFilter(skill, forceSet = false) {
        if (!forceSet && activeSkill === skill) {
            activeSkill = null;
        } else {
            activeSkill = skill;
        }

        skillButtons.forEach((btn) => {
            btn.classList.toggle("is-active", btn.dataset.skill === activeSkill);
        });

        if (clearBtn) clearBtn.hidden = !activeSkill;

        let matchCount = 0;
        let hiddenMatches = 0;

        questNodes.forEach((node) => {
            const skills = (node.dataset.skills || "").split(/\s+/).filter(Boolean);
            const isMatch = !activeSkill || skills.includes(activeSkill);

            node.classList.toggle("is-dimmed", Boolean(activeSkill && !isMatch));
            node.classList.toggle("is-highlighted", Boolean(activeSkill && isMatch));

            if (activeSkill && isMatch) {
                if (node.hidden) {
                    hiddenMatches += 1;
                } else {
                    matchCount += 1;
                }
            }

            node.querySelectorAll(".quest-stack span[data-tag]").forEach((chip) => {
                chip.classList.toggle("is-match", Boolean(activeSkill && chip.dataset.tag === activeSkill));
            });
        });

        if (filterStatus) {
            if (!activeSkill) {
                filterStatus.textContent = "";
            } else {
                const activeBtn = document.querySelector(`.skill-btn[data-skill="${activeSkill}"]`);
                const label = activeBtn ? activeBtn.textContent : activeSkill;
                const extraNote = hiddenMatches > 0 ? ` (+${hiddenMatches} in full history)` : "";
                filterStatus.textContent = `> filtering timeline by [${label}]: ${matchCount} visible entr${matchCount === 1 ? "y" : "ies"} highlighted${extraNote}`;
            }
        }
    }

    skillButtons.forEach((btn) => {
        btn.addEventListener("click", () => applySkillFilter(btn.dataset.skill));
    });

    if (clearBtn) {
        clearBtn.addEventListener("click", () => applySkillFilter(null, true));
    }

    function applyLoreMode(mode) {
        loreButtons.forEach((b) => b.classList.toggle("is-active", b.dataset.loreMode === mode));
        questNodes.forEach((node) => {
            if (node.dataset.lore === "extra") {
                node.hidden = mode !== "full";
            }
        });
        if (activeSkill) {
            applySkillFilter(activeSkill, true);
        }
    }

    loreButtons.forEach((btn) => {
        btn.addEventListener("click", () => applyLoreMode(btn.dataset.loreMode));
    });

    if (toggleAllBtn) {
        let allExpanded = false;
        toggleAllBtn.addEventListener("click", () => {
            allExpanded = !allExpanded;
            questNodes.forEach((node) => {
                const details = node.querySelector("details");
                if (details && !node.hidden) details.open = allExpanded;
            });
            toggleAllBtn.textContent = allExpanded ? "[ collapse all ]" : "[ expand all ]";
        });
    }

    renderRadar(currentMode);
})();
