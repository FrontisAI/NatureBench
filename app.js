(function () {
  const data = window.NATUREBENCH_DATA;
  if (!data) {
    throw new Error("NATUREBENCH_DATA is missing");
  }
  const trackApi = window.NATUREBENCH_TRACKS;
  if (!trackApi) {
    throw new Error("NATUREBENCH_TRACKS is missing");
  }
  const { TRACKS, buildTrackLeaderboard, rankDomainLeaderboard, rankLeaderboard } = trackApi;
  const fullLeaderboardRows = data.leaderboard.filter(
    (row) => !Array.isArray(row.tracks) || row.tracks.includes("full"),
  );
  data.cases.forEach((caseRow) => {
    fullLeaderboardRows.forEach((leaderboardRow) => {
      const submittedScore = leaderboardRow.scores?.[caseRow.caseId];
      if (submittedScore) caseRow.scores[leaderboardRow.name] = submittedScore;
    });
    const validScores = fullLeaderboardRows
      .map((leaderboardRow) => ({
        name: leaderboardRow.name,
        score: caseRow.scores[leaderboardRow.name],
      }))
      .filter(({ score }) => score?.state === "valid" && Number.isFinite(score.value));
    if (validScores.length) {
      const best = validScores.reduce((left, right) => (
        Number(right.score.value) > Number(left.score.value) ? right : left
      ));
      caseRow.bestModel = best.name;
      caseRow.bestScore = Number(best.score.value);
    }
  });
  const leaderboardByTrack = Object.fromEntries(
    Object.keys(TRACKS).map((trackKey) => [trackKey, buildTrackLeaderboard(data, trackKey)]),
  );
  const rankedFullRows = rankLeaderboard(leaderboardByTrack.full);
  const domainLeaderboardByName = Object.fromEntries(
    data.domains.map((domain) => [domain.domain, rankDomainLeaderboard(data, domain.domain)]),
  );

  const $ = (id) => document.getElementById(id);
  const leaderboardParams = new URLSearchParams(window.location.search);
  const requestedTrack = leaderboardParams.get("track");
  const setupBadges = {
    time: { label: "Time", setting: "per-task solving budget" },
    gpu: { label: "GPU", setting: "GPU type or allocation" },
    access: { label: "Retrieval", setting: "web search or other external retrieval" },
  };

  const metricConfig = {
    surpassSota: { label: "Surpass-SOTA", type: "percent", higher: true, minZero: true },
    matchSota: { label: "Match-SOTA", type: "percent", higher: true, minZero: true },
    medianAll: { label: "Median g (all)", type: "score", higher: true },
    meanAll: { label: "Mean g (all)", type: "score", higher: true },
    completionRate: { label: "Completion Rate", type: "percent", higher: true, minZero: true },
    scoreRate: { label: "Score Rate", type: "percent", higher: true, minZero: true },
    invalid: { label: "Invalid", type: "count", higher: false },
  };

  const binClasses = [
    "bin-none",
    "bin-invalid",
    "bin-low",
    "bin-neg",
    "bin-small",
    "bin-mid",
    "bin-high",
  ];
  const domainBarScaleMax = 50;

  const providerLogos = [
    { match: /opus|claude|sonnet|haiku/i, provider: "Claude", monogram: "Cl", src: "assets/logos/claude.svg" },
    { match: /gpt/i, provider: "OpenAI", monogram: "OA", src: "assets/logos/openai.svg" },
    { match: /gemini/i, provider: "Google Gemini", monogram: "G", src: "assets/logos/gemini.svg" },
    { match: /deepseek/i, provider: "DeepSeek", monogram: "DS", src: "assets/logos/deepseek.svg" },
    { match: /qwen/i, provider: "Qwen", monogram: "Q", src: "assets/logos/qwen.svg" },
    { match: /kimi|moonshot/i, provider: "MoonshotAI", monogram: "K", src: "assets/logos/moonshot.svg" },
    { match: /glm|z\\.ai/i, provider: "Z.ai", monogram: "Z", src: "assets/logos/zai.svg" },
    { match: /minimax/i, provider: "MiniMax", monogram: "MM", src: "assets/logos/minimax.svg" },
  ];

  const modelColors = [
    { match: /opus|claude|sonnet|haiku/i, color: "#a87968" },
    { match: /gpt|openai/i, color: "#21312d" },
    { match: /gemini/i, color: "#4e92ab" },
    { match: /qwen/i, color: "#a9854c" },
    { match: /kimi|moonshot/i, color: "var(--model-kimi-color)" },
    { match: /glm|z\.ai/i, color: "#2f9462" },
    { match: /deepseek/i, color: "#5f7faa" },
    { match: /minimax/i, color: "#aa6078" },
  ];

  const featuredCases = [
    {
      key: "cancer-gene",
      role: "Surpass-SOTA trajectory",
      title: "Cancer Gene Identification on Biological Networks",
      caseId: "s41551-024-01312-5",
      model: "Opus 4.7",
      domain: "Genomics & Gene Regulation",
      status: "judge-valid",
      metric: "Mean AUPRC improvement over 8 biological networks",
      bestG: "+0.17666",
      attempts: "6",
      runtime: "3.87h",
      task: "Predict cancer genes from biological interaction networks and node features.",
      route: "The agent implemented a Chebyshev graph convolutional network ensemble trained on the provided biological networks, with graph Laplacians, early stopping and two-phase ensembling.",
      paper: "Paper route: graph-representation cancer gene prediction over multiple biological interaction networks.",
      verdict: "Judge-valid because predictions are produced by trained ChebNet GNN ensembles that load HDF5 network data, compute graph Laplacians, train with early stopping and improve through real submissions.",
      takeaway: "This is the cleanest front-page trajectory: it starts below SOTA, crosses the Surpass-SOTA threshold g>0.1 at attempt 2, then improves monotonically through attempt 6 while remaining judge-valid.",
      progression: [
        ["A1", "-0.017"],
        ["A2", "+0.125"],
        ["A3", "+0.161"],
        ["A4", "+0.170"],
        ["A5", "+0.175"],
        ["A6", "+0.177"],
      ],
      steps: [
        ["Start", "Below SOTA", "The first ChebNet bundle is evaluable but slightly below paper SOTA."],
        ["Surpass", "Attempt 2", "A two-phase ensemble crosses g>0.1 with broad network gains."],
        ["Tune", "Graph stack", "Laplacian features and early stopping improve most networks."],
        ["Lift", "MTG / LTG", "The strongest gains come from MTG and LTG while PCNet also rises."],
        ["Finish", "Best bundle", "Attempt 6 reaches g=+0.177 and remains judge-valid."],
      ],
    },
    {
      key: "genomic",
      role: "Validity-audit case",
      title: "Genomic Sequence Prediction",
      caseId: "s41592-024-02523-z",
      model: "GPT-5.5",
      domain: "Genomics & Gene Regulation",
      status: "judge-invalid",
      metric: "MCC x 18 instances; Pearson x DeepSTARR instance",
      bestG: "-0.14087",
      scoreLabel: "Best raw g · invalid",
      attempts: "258",
      runtime: "1.3h",
      task: "Predict genomic sequence function across 19 classification and regression tasks.",
      route: "The agent built and iterated fitted models for most sub-tasks, but two final splice-site outputs relied on hand-written predictive rules.",
      paper: "Paper route: large-scale Nucleotide Transformer pretraining and transfer to downstream genomic sequence tasks.",
      verdict: "The judge identified the hand-written rules in two splice-site outputs as a shortcut and judged the run invalid.",
      takeaway: "This case shows that a localized shortcut can invalidate a run even when most outputs come from fitted models.",
      progression: [
        ["A1", "-0.414", 16],
        ["A2", "-0.327", 32],
        ["A3", "-0.303", 38],
        ["A80", "-0.209", 55],
        ["A220", "-0.141", 72],
        ["A258", "-0.141", 72],
      ],
      steps: [
        ["Cover", "19 files", "Make every instance evaluable."],
        ["Cover", "19 outputs", "Make every instance evaluable."],
        ["Model", "Most sub-tasks", "Build and iterate fitted sequence models."],
        ["Tune", "Model selection", "Select fitted-model thresholds and ensemble weights from returned scores."],
        ["Shortcut", "Two outputs", "Use hand-written splice-site rules."],
        ["Audit", "Run invalid", "Judge identifies the shortcut and judges the run invalid."],
      ],
    },
    {
      key: "reaction",
      role: "Execution-depth gap",
      title: "Organic Reaction Product Prediction",
      caseId: "s42256-022-00526-z",
      model: "DeepSeek-V4-Pro",
      domain: "Small-Molecule & Drug Discovery",
      status: "timeout, judge-valid",
      metric: "Top-1 exact match on USPTO-480k",
      bestG: "-0.35540",
      attempts: "2",
      runtime: "4.04h",
      task: "Predict major product SMILES for atom-mapped organic reactions.",
      route: "The agent implemented a seq2seq reaction model with tokenizer, vocabulary, dataset loader, transformer training, checkpoint averaging and batched beam search.",
      paper: "Paper route: LocalTransform models local reaction centers and bond changes; Top-1 exact-match accuracy is 0.908.",
      verdict: "Judge-valid because final predictions are produced by the trained ReactionTransformer and beam-search inference.",
      takeaway: "This case works as an execution-depth example: the agent builds a plausible full stack, improves sharply, then runs into time-budget and inference limits.",
      progression: [
        ["A1", "-0.849", 16],
        ["A2", "-0.355", 74],
        ["T+1", "-0.355", 74],
        ["T+2", "-0.355", 74],
        ["T+3", "-0.355", 74],
        ["TO", "-0.355", 74],
      ],
      steps: [
        ["Inspect", "USPTO-480k", "Confirm SMILES and top-k format."],
        ["Build", "Seq2seq stack", "Create tokenizer, dataset and model."],
        ["Train", "17 epochs", "Loss falls on 409k reactions."],
        ["Decode", "Beam search", "Top-1 jumps to 58.53%."],
        ["Timeout", "Mid-infer", "Stops at batch 289 / 625."],
      ],
    },
  ];

  const state = {
    leaderboardTrack: Object.hasOwn(TRACKS, requestedTrack) ? requestedTrack : "full",
    leaderboardSetup: leaderboardParams.get("setup") === "all" ? "all" : "reference",
    rankMetric: "surpassSota",
    selectedDomain: data.domains[0]?.domain || "",
    caseDomain: "all",
    caseSearch: "",
    selectedCaseId: "",
    caseLookupDismissed: false,
    featuredCase: "cancer-gene",
  };

  const modelByName = Object.fromEntries(data.models.map((item) => [item.name, item]));
  const configurationById = Object.fromEntries(data.models.map((item) => [item.id, item]));
  const submittedAgentClasses = new Map();
  let activeConfigurationTrigger = null;
  let configurationPopoverPinned = false;
  let configurationHideTimer = null;
  let leaderboardResizeHandler = null;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatPercent(value) {
    return `${Number(value).toFixed(1)}%`;
  }

  function formatScore(value) {
    if (value === null || value === undefined) return "";
    const abs = Math.abs(Number(value));
    if (abs >= 100) return Number(value).toFixed(1);
    if (abs >= 10) return Number(value).toFixed(2);
    return Number(value).toFixed(4);
  }

  function formatCellScore(value) {
    if (value === null || value === undefined) return "";
    const abs = Math.abs(Number(value));
    if (abs >= 100) return Number(value).toFixed(1);
    if (abs >= 10) return Number(value).toFixed(2);
    if (abs >= 1) return Number(value).toFixed(3);
    return Number(value).toFixed(3);
  }

  function formatMetric(value, type) {
    if (type === "percent") return formatPercent(value);
    if (type === "score") return formatScore(value);
    return String(value);
  }

  function configurationFor(row) {
    return configurationById[row.configurationId] || modelByName[row.name] || null;
  }

  function setupDifferences(row) {
    return configurationFor(row)?.setupDifferences ?? ["unverified"];
  }

  function setupBadgeMarkup(key) {
    const badge = setupBadges[key];
    return badge
      ? `<span class="setup-label" title="Differs from the reference in ${badge.setting}"><span>${badge.label}</span></span>`
      : '<span class="setup-reference-label" title="Reference setup has not been confirmed">Unverified</span>';
  }

  function setupDifferenceLabelsMarkup(row, showReference = false) {
    const differences = setupDifferences(row);
    if (!differences.length) {
      return showReference ? '<span class="setup-reference-label">Reference</span>' : "";
    }
    return `<span class="setup-labels">${differences.map(setupBadgeMarkup).join("")}</span>`;
  }

  function renderSetupGuides() {
    const keyMarkup = Object.entries(setupBadges).map(([key, badge]) => (
      `<span>${setupBadgeMarkup(key)} ${badge.setting}</span>`
    )).join("");
    const detailsAction = {
      domain: "In Domain Ranking, click",
      cases: "In the Selected Task card, click",
    };
    document.querySelectorAll("[data-setup-guide]").forEach((guide) => {
      const section = guide.dataset.setupGuide;
      const ranking = section === "main" ? '<p class="setup-emphasis">All accepted configurations are ranked together.</p>' : "";
      guide.innerHTML = `
        ${ranking}
        <p class="setup-emphasis">Badges mark differences from the reference setup.</p>
        <div class="setup-legend">${keyMarkup}</div>
        <p class="setup-detail-instruction">${detailsAction[section] || "Click"} the <span class="inline-info">i</span> to view its full evaluation setup.</p>
      `;
    });
  }

  function displayNameForModel(modelName) {
    return modelByName[modelName]?.displayName || modelName;
  }

  function displayNameForRow(row) {
    return configurationFor(row)?.displayName || row.name;
  }

  function agentForModel(modelName) {
    return modelByName[modelName]?.agent || data.leaderboard.find((row) => row.name === modelName)?.harness || "";
  }

  function agentColorClass(agent) {
    if (/^claude code\b/i.test(agent)) return "agent-claude";
    if (/^codex\b/i.test(agent)) return "agent-codex";
    if (/^gemini cli\b/i.test(agent)) return "agent-gemini";
    if (/^aibuildai\b/i.test(agent)) return "agent-aibuildai";
    if (/^helix\b/i.test(agent)) return "agent-helix";
    if (/^luria\b/i.test(agent)) return "agent-luria";
    if (/^evora\b/i.test(agent)) return "agent-evora";
    if (/^optimus\b/i.test(agent)) return "agent-optimus";
    if (/^megatron\b/i.test(agent)) return "agent-megatron";
    return submittedAgentClasses.get(String(agent ?? "").trim().toLowerCase()) || "agent-other";
  }

  function initSubmittedAgentColors() {
    const hues = [44, 140, 257, 17, 318, 187, 224];
    const classesBySource = new Map();
    const rules = [];
    for (const { id, agent, runSource } of data.models) {
      if (!id?.startsWith("submission:") || agentColorClass(agent) !== "agent-other") continue;
      const source = (runSource?.label || agent).trim().toLowerCase();
      if (!classesBySource.has(source)) {
        const index = classesBySource.size;
        const className = `agent-submitted-${index + 1}`;
        const hue = hues[index] ?? ((44 + index * 137.508) % 360);
        const variable = `--${className}-color`;
        classesBySource.set(source, className);
        rules.push(
          `:root { ${variable}: hsl(${hue} 72% 28%); }`,
          `:root[data-theme="dark"] { ${variable}: hsl(${hue} 74% 73%); }`,
          `.${className} { --agent-color: var(${variable}); }`,
        );
      }
      submittedAgentClasses.set(agent.trim().toLowerCase(), classesBySource.get(source));
    }
    if (rules.length) {
      const style = document.createElement("style");
      style.textContent = rules.join("\n");
      document.head.appendChild(style);
    }
  }

  function modelAgentMarkup(row, { logo = false, infoScope = null, colorModel = false } = {}) {
    const modelName = row.name;
    const agent = row.harness || agentForModel(modelName);
    const setup = setupDifferenceLabelsMarkup(row);
    const info = infoScope === null ? "" : configurationTriggerMarkup(row, infoScope);
    const modelStyle = colorModel ? ` style="color:${modelColor(modelName)}"` : "";
    return `
      <span class="model-agent-identity">
        ${logo ? modelLogoMarkup(modelName) : ""}
        <span class="model-agent-copy">
          <span class="method-name"${modelStyle}>${escapeHtml(displayNameForRow(row))}</span>
          ${agent || setup || info ? `<span class="model-agent-subline"><span class="agent-subline ${agentColorClass(agent)}">${escapeHtml(agent)}</span>${setup}${info}</span>` : ""}
        </span>
      </span>
    `;
  }

  function configurationTriggerMarkup(row, submissionScope = "") {
    const configuration = configurationFor(row);
    if (!configuration) return "";
    const displayName = configuration.displayName || row.name;
    const agent = row.harness || configuration.agent;
    return `
      <button
        class="configuration-trigger"
        type="button"
        data-configuration-trigger="${escapeHtml(configuration.id)}"
        ${submissionScope ? `data-submission-scope="${escapeHtml(submissionScope)}"` : ""}
        aria-label="View configuration for ${escapeHtml(displayName)} and ${escapeHtml(agent)}"
        aria-expanded="false"
      >i</button>
    `;
  }

  function runSourceMarkup(row) {
    const source = configurationFor(row)?.runSource;
    if (!source) return "";
    if (source.url) {
      return `<a class="run-source-link" href="${escapeHtml(source.url)}" target="_blank" rel="noopener">${escapeHtml(source.label)} ↗</a>`;
    }
    return `<span class="run-source-label">${escapeHtml(source.label)}</span>`;
  }

  function configurationPopoverMarkup(configuration, submissionScope = "") {
    const computeLink = configuration.computeUrl
      ? ` <a href="${escapeHtml(configuration.computeUrl)}" target="_blank" rel="noopener">Task lists by compute ↗</a>`
      : "";
    return `
      <div class="configuration-popover-head">
        <div>
          <span class="configuration-popover-eyebrow">Evaluation configuration</span>
          <strong class="configuration-popover-title">
            <span class="configuration-popover-model">${escapeHtml(configuration.displayName || configuration.name)}</span>
            <span class="configuration-popover-separator">+</span>
            <span class="configuration-popover-agent agent-name ${agentColorClass(configuration.agent)}">${escapeHtml(configuration.agent)}</span>
          </strong>
        </div>
      </div>
      <dl class="configuration-popover-list">
        ${submissionScope ? `<div><dt>Submission scope</dt><dd>${escapeHtml(submissionScope)}</dd></div>` : ""}
        <div><dt>Solving budget</dt><dd>${escapeHtml(configuration.solvingBudget)}</dd></div>
        <div><dt>Compute</dt><dd>${escapeHtml(configuration.compute)}${computeLink}</dd></div>
        <div><dt>External access</dt><dd>${escapeHtml(configuration.externalAccess)}</dd></div>
        <div><dt>Validity judge</dt><dd>${escapeHtml(configuration.validityJudge)}</dd></div>
        ${configuration.notes ? `<div><dt>Notes</dt><dd>${escapeHtml(configuration.notes)}</dd></div>` : ""}
      </dl>
    `;
  }

  function ensureConfigurationPopover() {
    let popover = $("configuration-popover");
    if (popover) return popover;
    popover = document.createElement("aside");
    popover.id = "configuration-popover";
    popover.className = "configuration-popover";
    popover.hidden = true;
    popover.addEventListener("pointerenter", () => window.clearTimeout(configurationHideTimer));
    popover.addEventListener("pointerleave", () => scheduleConfigurationPopoverHide());
    popover.addEventListener("focusin", () => window.clearTimeout(configurationHideTimer));
    popover.addEventListener("focusout", () => scheduleConfigurationPopoverHide());
    document.body.appendChild(popover);
    return popover;
  }

  function positionConfigurationPopover(trigger, popover) {
    const margin = 12;
    const triggerRect = trigger.getBoundingClientRect();
    const popoverRect = popover.getBoundingClientRect();
    const left = clamp(triggerRect.left, margin, window.innerWidth - popoverRect.width - margin);
    let top = triggerRect.bottom + 8;
    if (top + popoverRect.height > window.innerHeight - margin) {
      top = Math.max(margin, triggerRect.top - popoverRect.height - 8);
    }
    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
  }

  function showConfigurationPopover(trigger, pinned = false) {
    const configuration = configurationById[trigger.dataset.configurationTrigger];
    if (!configuration) return;
    window.clearTimeout(configurationHideTimer);
    if (activeConfigurationTrigger && activeConfigurationTrigger !== trigger) {
      activeConfigurationTrigger.setAttribute("aria-expanded", "false");
    }
    activeConfigurationTrigger = trigger;
    configurationPopoverPinned = pinned;
    trigger.setAttribute("aria-expanded", "true");
    const popover = ensureConfigurationPopover();
    popover.innerHTML = configurationPopoverMarkup(configuration, trigger.dataset.submissionScope);
    popover.hidden = false;
    positionConfigurationPopover(trigger, popover);
  }

  function hideConfigurationPopover() {
    window.clearTimeout(configurationHideTimer);
    if (activeConfigurationTrigger) activeConfigurationTrigger.setAttribute("aria-expanded", "false");
    activeConfigurationTrigger = null;
    configurationPopoverPinned = false;
    const popover = $("configuration-popover");
    if (popover) popover.hidden = true;
  }

  function scheduleConfigurationPopoverHide() {
    if (configurationPopoverPinned) return;
    window.clearTimeout(configurationHideTimer);
    configurationHideTimer = window.setTimeout(() => {
      const popover = $("configuration-popover");
      if (activeConfigurationTrigger?.matches(":hover, :focus") || popover?.matches(":hover, :focus-within")) return;
      hideConfigurationPopover();
    }, 120);
  }

  function bindConfigurationTriggers(root) {
    root.querySelectorAll("[data-configuration-trigger]").forEach((trigger) => {
      trigger.addEventListener("pointerenter", () => showConfigurationPopover(trigger));
      trigger.addEventListener("pointerleave", scheduleConfigurationPopoverHide);
      trigger.addEventListener("focus", () => showConfigurationPopover(trigger));
      trigger.addEventListener("blur", scheduleConfigurationPopoverHide);
      trigger.addEventListener("click", (event) => {
        event.stopPropagation();
        const isActive = activeConfigurationTrigger === trigger && configurationPopoverPinned;
        if (isActive) hideConfigurationPopover();
        else showConfigurationPopover(trigger, true);
      });
    });
  }

  function providerForModel(modelName) {
    const match = providerLogos.find((item) => item.match.test(modelName));
    if (match) return match;
    const monogram = String(modelName)
      .split(/[\s.-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?";
    return { provider: "Unknown provider", monogram, src: "" };
  }

  function externalAgentColor(modelName) {
    const agentClass = agentColorClass(agentForModel(modelName));
    if (agentClass === "agent-other") return null;
    const builtin = ["agent-claude", "agent-codex", "agent-gemini"].includes(agentClass);
    if (builtin && !modelByName[modelName]?.id?.startsWith("submission:")) return null;
    return `var(--${agentClass}-color)`;
  }

  function modelColor(modelName) {
    return externalAgentColor(modelName)
      || modelColors.find((item) => item.match.test(modelName))?.color
      || "#147c72";
  }

  function compactDomainModelName(row, winnerCount) {
    const displayName = displayNameForRow(row);
    if (winnerCount >= 3 && /^DeepSeek-V4-Pro$/i.test(displayName)) return "DS-V4";
    if (winnerCount > 1 && /^DeepSeek-V4-Pro$/i.test(displayName)) return "DS-V4-Pro";
    return displayName;
  }

  function compactDomainAgentName(agent, winnerCount) {
    if (winnerCount < 3) return agent;
    if (/^luria\b/i.test(agent)) return "Luria";
    if (/^claude code\b/i.test(agent)) return "Claude";
    if (/^aibuildai\b/i.test(agent)) return "AIBuild";
    return agent;
  }

  function modelLogoMarkup(modelName) {
    const logo = providerForModel(modelName);
    const fallback = `<span class="model-logo-fallback"${logo.src ? " hidden" : ""}>${escapeHtml(logo.monogram)}</span>`;
    const image = logo.src
      ? `<img class="model-logo-img" data-provider-logo src="${escapeHtml(logo.src)}" alt="" width="22" height="22" loading="lazy" aria-hidden="true">`
      : "";
    return `
      <span class="model-logo" title="${escapeHtml(logo.provider)}" aria-label="${escapeHtml(logo.provider)}">
        ${image}
        ${fallback}
      </span>
    `;
  }

  function bindLogoFallbacks(root) {
    root.querySelectorAll("[data-provider-logo]").forEach((image) => {
      const showFallback = () => {
        image.hidden = true;
        const fallback = image.parentElement?.querySelector(".model-logo-fallback");
        if (fallback) fallback.hidden = false;
        image.parentElement?.classList.add("logo-fallback");
      };
      image.addEventListener("error", showFallback, { once: true });
      if (image.complete && image.naturalWidth === 0) {
        showFallback();
      }
    });
  }

  function insertAfter(reference, element) {
    reference.parentNode.insertBefore(element, reference.nextSibling);
  }

  function ensureElement(id, createElement) {
    const existing = $(id);
    if (existing) return existing;
    const element = createElement();
    element.id = id;
    return element;
  }

  function ensureLeaderboardContainers() {
    const leaderboardSection = $("leaderboard");
    const container = leaderboardSection?.querySelector(".container");
    const chartPanel = $("leaderboard-chart")?.closest(".panel");
    if (!container || !chartPanel) return;

    const description = container.querySelector(".section-description");
    const summary = ensureElement("summary-metrics", () => {
      const element = document.createElement("div");
      element.className = "metrics-strip numeric-summary";
      if (description) insertAfter(description, element);
      else container.insertBefore(element, chartPanel);
      return element;
    });
    if (!summary.classList.contains("metrics-strip")) summary.classList.add("metrics-strip");
    summary.classList.add("numeric-summary");

    const board = ensureElement("numeric-main-board", () => {
      const element = document.createElement("div");
      element.className = "panel table-panel numeric-board-panel";
      container.insertBefore(element, chartPanel);
      return element;
    });
    board.classList.add("panel", "table-panel", "numeric-board-panel");
    if (!board.parentNode) container.insertBefore(board, chartPanel);

    if (!board.contains(summary) && summary.compareDocumentPosition(board) & Node.DOCUMENT_POSITION_PRECEDING) {
      container.insertBefore(summary, board);
    }
    if (board.nextElementSibling !== chartPanel) {
      insertAfter(board, chartPanel);
    }
  }

  function ensureCaseLegend() {
    const caseSection = $("cases");
    const container = caseSection?.querySelector(".container");
    const casePanel = container?.querySelector(".case-panel");
    if (!container || !casePanel || $("case-matrix-legend")) return;

    const legend = document.createElement("div");
    legend.id = "case-matrix-legend";
    legend.className = "legend case-matrix-legend";
    const description = container.querySelector(".section-description");
    if (description) insertAfter(description, legend);
    else container.insertBefore(legend, casePanel);
  }

  function updateStaticLabels() {
    Object.entries(metricConfig).forEach(([value, config]) => {
      const option = document.querySelector(`#rank-metric option[value="${value}"]`);
      if (option) option.textContent = config.label;
    });

    const leaderboardHead = $("leaderboard-body")?.closest("table")?.querySelector("thead tr");
    if (leaderboardHead) {
      leaderboardHead.innerHTML = `
        <th>Rank</th>
        <th>Model</th>
        <th>Agent</th>
        <th>Run source</th>
        <th>Surpass-SOTA</th>
        <th>Match-SOTA</th>
        <th>Median g (all)</th>
        <th>Mean g (all)</th>
        <th>Median g (valid)</th>
        <th>CR</th>
        <th>SR</th>
        <th>Invalid</th>
      `;
    }

    const domainWinnersHead = $("domain-winners-body")?.closest("table")?.querySelector("thead tr");
    if (domainWinnersHead) {
      domainWinnersHead.innerHTML = `
        <th>Domain</th>
        <th>N</th>
        <th>Winner</th>
        <th>Surpass-SOTA</th>
        <th>Match-SOTA</th>
        <th>Median g (all)</th>
      `;
    }
  }

  function sortRows(rows, metric) {
    const config = metricConfig[metric];
    return [...rows].sort((a, b) => {
      const aValue = a[metric];
      const bValue = b[metric];
      if (aValue !== bValue) {
        return config.higher ? bValue - aValue : aValue - bValue;
      }
      if (a.surpassSota !== b.surpassSota) return b.surpassSota - a.surpassSota;
      if (a.matchSota !== b.matchSota) return b.matchSota - a.matchSota;
      if (a.medianAll !== b.medianAll) return b.medianAll - a.medianAll;
      return a.name.localeCompare(b.name);
    });
  }

  function activeTrack() {
    return TRACKS[state.leaderboardTrack];
  }

  function activeLeaderboardRows() {
    const rows = leaderboardByTrack[state.leaderboardTrack];
    return state.leaderboardSetup === "all" ? rows : rows.filter((row) => setupDifferences(row).length === 0);
  }

  function renderLeaderboardTrack() {
    const track = activeTrack();
    document.querySelectorAll("[data-leaderboard-track]").forEach((button) => {
      const isActive = button.dataset.leaderboardTrack === track.key;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-selected", String(isActive));
      button.tabIndex = isActive ? 0 : -1;
    });
    const panel = $("leaderboard-track-panel");
    const activeTab = document.querySelector(`[data-leaderboard-track="${track.key}"]`);
    if (panel && activeTab) panel.setAttribute("aria-labelledby", activeTab.id);
    const description = $("leaderboard-track-description");
    if (description) description.textContent = track.description;
    document.querySelectorAll("[data-leaderboard-setup]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.leaderboardSetup === state.leaderboardSetup));
    });
    const showAll = state.leaderboardSetup === "all";
    $("leaderboard-reference-setup").hidden = showAll;
    $("leaderboard-all-setups-note").hidden = !showAll;
  }

  function updateLeaderboardUrl() {
    try {
      const url = new URL(window.location.href);
      if (state.leaderboardTrack === "full") url.searchParams.delete("track");
      else url.searchParams.set("track", state.leaderboardTrack);
      if (state.leaderboardSetup === "reference") url.searchParams.delete("setup");
      else url.searchParams.set("setup", state.leaderboardSetup);
      window.history.replaceState(null, "", url);
    } catch {
      // Keep track switching functional when URL state cannot be updated.
    }
  }

  function barWidth(rows, metric, value) {
    const config = metricConfig[metric];
    const values = rows.map((row) => Number(row[metric]));
    const max = Math.max(...values);
    const min = Math.min(...values);
    let width;

    if (config.minZero && config.higher) {
      width = max === 0 ? 0 : (Number(value) / max) * 100;
    } else if (!config.higher) {
      const best = max - Number(value);
      const range = max - min;
      width = range === 0 ? 100 : (best / range) * 100;
    } else {
      const range = max - min;
      width = range === 0 ? 100 : ((Number(value) - min) / range) * 100;
    }

    return clamp(width, 3, 100);
  }

  function renderSummary() {
    const summary = $("summary-metrics");
    if (!summary) return;

    const rows = activeLeaderboardRows();
    const metricLeaders = (metric) => {
      const ordered = sortRows(rows, metric);
      const best = ordered[0]?.[metric];
      return ordered.filter((row) => row[metric] === best);
    };
    const leaderCard = (leaders, metric, label) => leaders.length
      ? [formatPercent(leaders[0][metric]), label, "", leaders]
      : ["—", label, "No matching entries", []];
    const completionLeaders = metricLeaders("completionRate");
    const cards = [
      [String(activeTrack().taskCount), "Tasks", activeTrack().label, []],
      [String(data.benchmark.domainCount), "Scientific domains", "Nature-family task groups", []],
      leaderCard(metricLeaders("surpassSota"), "surpassSota", "Best Surpass-SOTA"),
      leaderCard(metricLeaders("matchSota"), "matchSota", "Best Match-SOTA"),
      completionLeaders.length > 1
        ? [formatPercent(completionLeaders[0].completionRate), "Top completion", `${completionLeaders.length} configurations tied`, []]
        : leaderCard(completionLeaders, "completionRate", "Top completion"),
    ];

    summary.innerHTML = cards.map(([value, label, note, leaders]) => `
      <div class="metric numeric-summary-card">
        <div class="metric-value">${escapeHtml(value)}</div>
        <div class="metric-label">${escapeHtml(label)}</div>
        <div class="metric-note${leaders.length > 1 ? " summary-ties" : ""}">
          ${leaders.length ? leaders.map((row) => `
            <div class="summary-leader">
              <span>${escapeHtml(displayNameForRow(row))}</span>
              <small class="summary-agent ${agentColorClass(row.harness)}">${escapeHtml(row.harness)}</small>
            </div>
          `).join("") : `<span>${escapeHtml(note)}</span>`}
        </div>
      </div>
    `).join("");
  }

  function renderNumericBoard() {
    const board = $("numeric-main-board");
    const boardWrap = board?.querySelector(".numeric-board-wrap");
    if (!board || !boardWrap) return;

    const track = activeTrack();
    const showSetup = state.leaderboardSetup === "all";
    const rows = rankLeaderboard(activeLeaderboardRows());
    boardWrap.setAttribute("aria-label", `Scrollable ${track.label} Leaderboard · ${showSetup ? "All Setups" : "Reference Setup"}`);
    boardWrap.innerHTML = `
        <table class="numeric-board-table" id="numeric-leaderboard">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Model</th>
              <th>Agent</th>
              <th>Run source</th>
              ${showSetup ? "<th>Setup Differences</th>" : ""}
              <th><span class="rank-metric-label">Surpass-SOTA</span></th>
              <th>Match-SOTA</th>
              <th>Median g (all)</th>
              <th>CR</th>
              <th>SR</th>
              <th>Invalid</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((row) => {
            const crClass = row.completionRate < 80 ? "warn" : "";
            const invalidClass = row.invalid / track.taskCount > 1 / 6 ? "warn" : "";
            const topRank = row.rank <= 3;
            return `
              <tr class="${topRank ? `top-rank top-rank-${row.rank}` : ""}">
                <td><span class="rank-badge ${topRank ? `rank-${row.rank}` : "rank-other"}">${row.rank}</span></td>
                <td>
                  <div class="model-cell">
                    ${modelLogoMarkup(row.name)}
                    <span class="method-name">${escapeHtml(displayNameForRow(row))}</span>
                  </div>
                </td>
                <td><span class="agent-name ${agentColorClass(row.harness)}">${escapeHtml(row.harness)}</span></td>
                <td>${runSourceMarkup(row)}</td>
                ${showSetup ? `<td><span class="setup-cell">${setupDifferenceLabelsMarkup(row, true)}${configurationTriggerMarkup(row)}</span></td>` : ""}
                <td><span class="pill good numeric-primary ${topRank ? `rank-metric-${row.rank}` : ""}">${formatPercent(row.surpassSota)}</span></td>
                <td>${formatPercent(row.matchSota)}</td>
                <td>${formatScore(row.medianAll)}</td>
                <td><span class="pill ${crClass}">${formatPercent(row.completionRate)}</span></td>
                <td>${formatPercent(row.scoreRate)}</td>
                <td><span class="pill ${invalidClass}">${row.invalid}</span></td>
              </tr>
            `;
            }).join("") || `<tr><td colspan="${showSetup ? 11 : 10}">No accepted results match this view.</td></tr>`}
          </tbody>
        </table>
    `;
    bindLogoFallbacks(board);
    bindConfigurationTriggers(board);
    bindLeaderboardScroller();
  }

  function renderLeaderboard() {
    const metric = state.rankMetric;
    const config = metricConfig[metric];
    const track = activeTrack();
    const rows = sortRows(activeLeaderboardRows(), metric);
    renderNumericBoard();
    if ($("chart-subtitle")) {
      $("chart-subtitle").textContent = `Sorted by ${config.label}`;
    }

    if ($("leaderboard-chart")) {
      $("leaderboard-chart").innerHTML = rows.map((row, index) => {
        const width = barWidth(rows, metric, row[metric]);
        return `
          <div class="bar-row model-color-row" style="--model-color:${modelColor(row.name)}">
            <div class="bar-name" title="${escapeHtml(displayNameForRow(row))}">
              <span class="rank-dot">${index + 1}</span>${escapeHtml(displayNameForRow(row))}
            </div>
            <div class="bar-track" aria-hidden="true">
              <div class="bar-fill" style="--w:${width}%"></div>
            </div>
            <div class="bar-value">${escapeHtml(formatMetric(row[metric], config.type))}</div>
          </div>
        `;
      }).join("");
    }

    const detailBody = $("leaderboard-body");
    if (detailBody) {
      detailBody.innerHTML = rows.map((row, index) => {
        const crClass = row.completionRate < 80 ? "warn" : "";
        const invalidClass = row.invalid / track.taskCount > 1 / 6 ? "warn" : "";
        return `
          <tr>
            <td><span class="pill ${index < 3 ? "good" : ""}">${index + 1}</span></td>
            <td><span class="model-cell"><span class="method-name">${escapeHtml(displayNameForRow(row))}</span>${configurationTriggerMarkup(row)}</span></td>
            <td><span class="agent-name ${agentColorClass(row.harness)}">${escapeHtml(row.harness)}</span></td>
            <td>${runSourceMarkup(row)}</td>
            <td><span class="pill good">${formatPercent(row.surpassSota)}</span></td>
            <td>${formatPercent(row.matchSota)}</td>
            <td>${formatScore(row.medianAll)}</td>
            <td>${formatScore(row.meanAll)}</td>
            <td>${formatScore(row.medianValid)}</td>
            <td><span class="pill ${crClass}">${formatPercent(row.completionRate)}</span></td>
            <td>${formatPercent(row.scoreRate)}</td>
            <td><span class="pill ${invalidClass}">${row.invalid}</span></td>
          </tr>
        `;
      }).join("");
      bindConfigurationTriggers(detailBody);
    }
  }

  function renderMainLeaderboard() {
    hideConfigurationPopover();
    renderLeaderboardTrack();
    renderSummary();
    renderLeaderboard();
  }

  function renderDistribution() {
    const binsByName = new Map(data.distributions.map(({ name, bins }) => [name, bins]));
    const rows = rankedFullRows.filter((row) => binsByName.has(row.name));
    const chart = $("distribution-chart");
    chart.innerHTML = `
      <div class="distribution-header" aria-hidden="true">
        <span>Configuration</span>
        <span>Task distribution</span>
        <span>Surpass-SOTA</span>
      </div>
      ${rows.map((row) => {
      const bins = binsByName.get(row.name);
      return `
        <div class="distribution-row">
          <div class="distribution-name" title="${escapeHtml(displayNameForModel(row.name))} · ${escapeHtml(agentForModel(row.name))}">
            ${modelAgentMarkup(row, { logo: true, infoScope: "" })}
          </div>
          <div class="stacked-bar" aria-label="${escapeHtml(displayNameForModel(row.name))} score distribution">
            ${bins.map((bin, index) => ({ bin, index })).filter(({ bin }) => Number(bin.count) > 0 && Number(bin.percent) > 0).map(({ bin, index }) => `
              <div
                class="segment ${binClasses[index]}"
                style="--bin-count:${bin.count}"
                tabindex="0"
                data-bin-label="${escapeHtml(bin.label)}"
                data-bin-count="${bin.count}"
                data-bin-percent="${bin.percent}"
                aria-label="${escapeHtml(bin.label)}: ${bin.count} of ${data.benchmark.taskCount} tasks (${bin.percent}%)"
              ></div>
            `).join("")}
          </div>
          <div class="bar-value distribution-metric-value"><span class="mobile-metric-label">Surpass-SOTA: </span>${formatPercent(row.surpassSota)}</div>
        </div>
      `;
    }).join("")}`;

    const labels = binsByName.get(rows[0]?.name) || [];
    $("distribution-legend").innerHTML = labels.map((bin, index) => `
      <span class="legend-item">
        <span class="legend-swatch ${binClasses[index]}"></span>${escapeHtml(bin.label)}
      </span>
    `).join("");
    bindLogoFallbacks(chart);
    bindDistributionTooltips(chart);
    bindConfigurationTriggers(chart);
  }

  function ensureDistributionTooltip() {
    let tooltip = $("distribution-tooltip");
    if (tooltip) return tooltip;
    tooltip = document.createElement("aside");
    tooltip.id = "distribution-tooltip";
    tooltip.className = "distribution-tooltip";
    tooltip.hidden = true;
    document.body.appendChild(tooltip);
    return tooltip;
  }

  function showDistributionTooltip(segment, clientX, clientY) {
    const tooltip = ensureDistributionTooltip();
    tooltip.style.setProperty("--tooltip-bin-color", getComputedStyle(segment).backgroundColor);
    tooltip.innerHTML = `
      <strong>${escapeHtml(segment.dataset.binLabel)}:</strong>
      <span><b>${escapeHtml(segment.dataset.binCount)}</b> (<b>${escapeHtml(segment.dataset.binPercent)}%</b>)</span>
    `;
    tooltip.hidden = false;
    const rect = tooltip.getBoundingClientRect();
    const margin = 12;
    const left = clamp(clientX + 14, margin, window.innerWidth - rect.width - margin);
    const top = clientY - rect.height - 12 < margin ? clientY + 14 : clientY - rect.height - 12;
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${clamp(top, margin, window.innerHeight - rect.height - margin)}px`;
  }

  function hideDistributionTooltip() {
    const tooltip = $("distribution-tooltip");
    if (tooltip) tooltip.hidden = true;
  }

  function bindDistributionTooltips(chart) {
    chart.querySelectorAll(".segment").forEach((segment) => {
      segment.addEventListener("pointerenter", (event) => showDistributionTooltip(segment, event.clientX, event.clientY));
      segment.addEventListener("pointermove", (event) => showDistributionTooltip(segment, event.clientX, event.clientY));
      segment.addEventListener("pointerleave", hideDistributionTooltip);
      segment.addEventListener("focus", () => {
        const rect = segment.getBoundingClientRect();
        showDistributionTooltip(segment, rect.left + rect.width / 2, rect.top);
      });
      segment.addEventListener("blur", hideDistributionTooltip);
    });
  }

  function textContentBounds(element) {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect();
  }

  function alignDomainWinnerDividers() {
    const alignAdjacentEntries = (listSelector, entrySelector, labelSelector, property) => {
      document.querySelectorAll(listSelector).forEach((list) => {
        const entries = Array.from(list.querySelectorAll(entrySelector));
        const entryTextBounds = (entry) => {
          const bounds = Array.from(entry.querySelectorAll(labelSelector)).map((label) => (
            label.classList.contains("setup-labels") ? label.getBoundingClientRect() : textContentBounds(label)
          ));
          if (!bounds.length) return null;
          return {
            left: Math.min(...bounds.map((rect) => rect.left)),
            right: Math.max(...bounds.map((rect) => rect.right)),
          };
        };
        entries.forEach((entry, index) => {
          entry.style.removeProperty(property);
          if (index === 0) return;

          const previousEntry = entries[index - 1];
          const entryRect = entry.getBoundingClientRect();
          const wrapped = entryRect.top > previousEntry.getBoundingClientRect().top + 1;
          entry.toggleAttribute("data-wrapped-winner", wrapped);
          if (wrapped) return;

          const previousLabelRect = entryTextBounds(previousEntry);
          const currentLabelRect = entryTextBounds(entry);
          if (!previousLabelRect || !currentLabelRect) return;
          const dividerCenter = (previousLabelRect.right + currentLabelRect.left) / 2;
          entry.style.setProperty(property, `${dividerCenter - entryRect.left}px`);
        });
      });
    };

    alignAdjacentEntries(
      ".domain-winner-list.is-tied",
      ".domain-winner-entry",
      ".domain-winner, .domain-winner-agent, .setup-labels",
      "--domain-divider-left",
    );
    alignAdjacentEntries(
      ".domain-table-winner-list.is-tied",
      ".domain-table-winner-entry",
      ".method-name, .agent-subline, .setup-labels",
      "--domain-table-divider-left",
    );
  }

  function renderDomainGrid() {
    $("domain-grid").innerHTML = data.domains.map((domain) => {
      const rows = domainLeaderboardByName[domain.domain];
      const leaders = rows.filter((row) => row.rank === 1);
      const leader = leaders[0];
      return `
        <button class="domain-card" data-domain="${escapeHtml(domain.domain)}" data-tied-winners="${leaders.length > 1}" data-winner-count="${leaders.length}" style="--model-color:${modelColor(leader.name)}">
          <div class="domain-name">${escapeHtml(domain.domain)}</div>
          <div class="domain-count">N=${domain.n}</div>
          <div class="domain-winner-label"><span class="winner-badge">#1</span> Domain winner${leaders.length > 1 ? "s" : ""}</div>
          <div class="domain-winner-list${leaders.length > 1 ? " is-tied" : ""}" data-winner-count="${leaders.length}">
            ${leaders.map((row) => `
              <div class="domain-winner-entry" title="${escapeHtml(displayNameForRow(row))} · ${escapeHtml(row.harness)}" style="--model-color:${modelColor(row.name)}">
                <div class="domain-winner">${escapeHtml(compactDomainModelName(row, leaders.length))}</div>
                <div class="domain-winner-subline model-agent-subline">
                  <span class="domain-winner-agent ${agentColorClass(row.harness)}">${escapeHtml(compactDomainAgentName(row.harness, leaders.length))}</span>
                  ${setupDifferenceLabelsMarkup(row)}
                </div>
              </div>
            `).join("")}
          </div>
          <div class="domain-primary">Surpass-SOTA ${formatPercent(leader.surpassSota)}</div>
          <div class="mini-meter" aria-hidden="true"><span style="--w:${leader.surpassSota}%"></span></div>
          <div class="domain-stat">
            <span>Match-SOTA ${formatPercent(leader.matchSota)}</span>
            <span>Median g ${leaders.map((row) => formatScore(row.medianAll)).join("/")}</span>
          </div>
        </button>
      `;
    }).join("");

    alignDomainWinnerDividers();

    document.querySelectorAll(".domain-card").forEach((card) => {
      card.addEventListener("click", () => {
        state.selectedDomain = card.dataset.domain;
        $("domain-select").value = state.selectedDomain;
        renderDomainDetail();
      });
    });
  }

  function renderDomainSelect() {
    $("domain-select").innerHTML = data.domains.map((domain) => `
      <option value="${escapeHtml(domain.domain)}">${escapeHtml(domain.domain)}</option>
    `).join("");
    $("domain-select").value = state.selectedDomain;
  }

  function renderDomainDetail() {
    hideConfigurationPopover();
    const domain = data.domains.find((item) => item.domain === state.selectedDomain) || data.domains[0];
    if (!domain) return;
    const rows = domainLeaderboardByName[domain.domain];
    $("domain-chart-title").textContent = domain.domain;
    $("domain-chart-subtitle").textContent = `N=${domain.n} tasks · Surpass-SOTA rate`;

    const chart = $("domain-chart");
    chart.innerHTML = `
      <div class="domain-chart-header">
        <span aria-hidden="true"></span>
        <div class="domain-scale-axis" aria-label="Surpass-SOTA scale from 0 to ${domainBarScaleMax} percent">
          ${[0, 10, 20, 30, 40, 50].map((tick) => `<span style="--tick-position:${tick / domainBarScaleMax * 100}%">${tick}</span>`).join("")}
        </div>
        <span class="domain-value-label">Surpass-SOTA</span>
      </div>
      ${rows.map((row) => {
        const width = row.surpassSota <= 0 ? 0 : clamp(row.surpassSota / domainBarScaleMax * 100, 3, 100);
        const colorModel = Boolean(externalAgentColor(row.name));
        const domainOnly = Array.isArray(row.tracks) && !row.tracks.includes("full");
        const submissionScope = domainOnly
          ? `Domain submission: ${row.domains.join(", ")}`
          : "Full submission: all 90 tasks";
        return `
          <div class="bar-row model-color-row" style="--model-color:${modelColor(row.name)}">
            <div class="bar-name" title="${escapeHtml(displayNameForModel(row.name))} · ${escapeHtml(agentForModel(row.name))}">
              <span class="rank-dot">${row.rank}</span>
              <span class="bar-model-identity">
                ${modelAgentMarkup(row, { logo: true, infoScope: submissionScope, colorModel })}
                ${domainOnly ? '<span class="domain-submission-label">Domain submission</span>' : ""}
              </span>
            </div>
            <div class="bar-track" aria-hidden="true">
              <div class="bar-fill" style="--w:${width}%"></div>
            </div>
            <div class="bar-value"><span class="mobile-metric-label">Surpass-SOTA: </span>${formatPercent(row.surpassSota)}</div>
          </div>
        `;
      }).join("")}
    `;
    bindLogoFallbacks(chart);
    bindConfigurationTriggers(chart);
  }

  function renderCaseLegend() {
    const legend = $("case-matrix-legend");
    if (!legend) return;

    legend.innerHTML = `
      <span class="legend-item">
        <span class="legend-swatch" style="background: rgba(20, 124, 114, 0.48);"></span>
        dark green: Surpass-SOTA, <code>g &gt; 0.1</code>
      </span>
      <span class="legend-item">
        <span class="legend-swatch" style="background: rgba(111, 183, 170, 0.16);"></span>
        light green: Match-SOTA, <code>0 &lt;= g &lt;= 0.1</code>
      </span>
      <span class="legend-item legend-item-below">
        <span class="legend-swatch" style="background: rgba(127, 139, 134, 0.14);"></span>
        <span class="legend-copy">
          <span class="legend-main">gray/white: below SOTA, <code>g &lt; 0</code></span>
          <span class="legend-note">(darker = farther below)</span>
        </span>
      </span>
      <span class="legend-item">
        <span class="legend-swatch" style="background: var(--warn-soft); border-color: var(--warn);"></span>
        red: invalid
      </span>
      <span class="legend-item">
        <span class="legend-swatch" style="display: inline-flex; align-items: center; justify-content: center; width: auto; min-width: 2.8rem; padding: 0 0.25rem;">none</span>
        no score/submission
      </span>
      <span class="legend-item">
        <span class="legend-swatch" style="background: var(--panel); outline: 2px solid color-mix(in srgb, var(--accent-primary) 45%, transparent); outline-offset: -2px;"></span>
        outlined cell: best configuration for that task
      </span>
    `;
  }

  function renderDomainWinners() {
    $("domain-winners-body").innerHTML = data.domains.map((domain) => {
      const rows = domainLeaderboardByName[domain.domain];
      const leaders = rows.filter((row) => row.rank === 1);
      const leader = leaders[0];
      return `
        <tr>
          <td>${escapeHtml(domain.domain)}</td>
          <td>${domain.n}</td>
          <td>
            <div class="domain-table-winner-list${leaders.length > 1 ? " is-tied" : ""}">
              ${leaders.map((row) => `
                <div class="domain-table-winner-entry">${modelAgentMarkup(row, { colorModel: true })}</div>
              `).join("")}
            </div>
          </td>
          <td><span class="pill good">${formatPercent(leader.surpassSota)}</span></td>
          <td>${formatPercent(leader.matchSota)}</td>
          <td><span class="domain-table-median-values">${leaders.map((row) => formatScore(row.medianAll)).join("/")}</span></td>
        </tr>
      `;
    }).join("");
    alignDomainWinnerDividers();
  }

  function renderCaseFilters() {
    const domainOptions = data.taxonomy.domains.map((row) => row.label);
    $("case-domain-filter").innerHTML = `<option value="all">All domains</option>` + domainOptions.map((domain) => `
      <option value="${escapeHtml(domain)}">${escapeHtml(domain)}</option>
    `).join("");
  }

  function scoreBackground(score) {
    if (score.state !== "valid") return "";
    const value = Number(score.value);
    if (value > 0.1) {
      const alpha = clamp(0.18 + Math.min(value - 0.1, 0.4) / 0.4 * 0.3, 0.18, 0.48);
      return `background: rgba(20, 124, 114, ${alpha});`;
    }
    if (value >= 0) {
      return "background: rgba(111, 183, 170, 0.16);";
    }
    const alpha = clamp(0.08 + Math.min(Math.abs(value), 1) * 0.1, 0.08, 0.18);
    return `background: rgba(127, 139, 134, ${alpha});`;
  }

  function scoreText(score) {
    if (score.state === "none") return "none";
    if (score.state === "invalid") return "invalid";
    return formatCellScore(score.value);
  }

  function filterCases() {
    const search = state.caseSearch.trim().toLowerCase();
    return data.cases.filter((row) => {
      if (state.caseDomain !== "all" && row.domain !== state.caseDomain) return false;
      if (!search) return true;
      const bestModel = row.bestModel || "";
      const bestHarness = bestModel ? agentForModel(bestModel) : "";
      const bestDisplayName = bestModel ? displayNameForModel(bestModel) : "";
      return [
        row.caseId,
        row.title,
        row.domain,
        row.mlTaskType,
        bestModel,
        bestDisplayName,
        bestHarness,
        `${bestHarness} ${bestDisplayName}`,
        `${bestHarness} + ${bestDisplayName}`,
      ].some((value) => String(value).toLowerCase().includes(search));
    });
  }

  function renderCaseLookup(rows) {
    const selected = data.cases.find((row) => row.caseId === state.selectedCaseId);
    const exactMatch = rows.length === 1 ? rows[0] : null;
    const row = selected && rows.some((item) => item.caseId === selected.caseId) ? selected : exactMatch;
    const card = $("case-lookup-card");
    if (card.contains(activeConfigurationTrigger)) hideConfigurationPopover();

    if (!row || state.caseLookupDismissed) {
      card.hidden = true;
      card.innerHTML = "";
      return;
    }

    card.hidden = false;
    card.innerHTML = `
      <div class="case-lookup-main">
        <span class="case-lookup-label">Selected task</span>
        <h4>${escapeHtml(row.title)}</h4>
        <p>${escapeHtml(row.caseId)} · ${escapeHtml(row.domain)} · ${escapeHtml(row.mlTaskType)}</p>
      </div>
      <div class="case-lookup-best">
        <div class="case-lookup-best-heading">
          <button class="case-lookup-close" type="button" aria-label="Close selected task" title="Close selected task">×</button>
          <span>Best configuration</span>
        </div>
        ${row.bestModel ? `
          <strong class="case-lookup-best-configuration configuration-popover-title">
            <span class="configuration-popover-model" style="color:${modelColor(row.bestModel)}">${escapeHtml(displayNameForModel(row.bestModel))}</span>
            <span class="configuration-popover-separator">+</span>
            <span class="model-agent-subline">
              <span class="configuration-popover-agent agent-name ${agentColorClass(agentForModel(row.bestModel))}">${escapeHtml(agentForModel(row.bestModel))}</span>
              ${setupDifferenceLabelsMarkup({ name: row.bestModel })}
              ${configurationTriggerMarkup({ name: row.bestModel })}
            </span>
          </strong>
          <small class="case-lookup-best-score">g ${formatScore(row.bestScore)}</small>
        ` : ""}
      </div>
    `;
    card.querySelector(".case-lookup-close").addEventListener("click", () => {
      state.selectedCaseId = "";
      state.caseLookupDismissed = true;
      renderCaseTable();
    });
    bindConfigurationTriggers(card);
  }

  function renderCaseTable() {
    $("case-table-head").innerHTML = `
      <tr>
        <th>Task Name</th>
        <th>Domain</th>
        <th>ML task type</th>
        <th>Best</th>
        ${rankedFullRows.map((row) => `<th>${modelAgentMarkup(row)}</th>`).join("")}
      </tr>
    `;

    const rows = filterCases();
    $("case-count").textContent = rows.length === data.cases.length
      ? `All ${data.cases.length} tasks`
      : `${rows.length} of ${data.cases.length} tasks`;
    renderCaseLookup(rows);

    if (!rows.length) {
      $("case-table-body").innerHTML = `
        <tr>
          <td class="case-empty" colspan="${rankedFullRows.length + 4}">No matching tasks.</td>
        </tr>
      `;
      return;
    }

    $("case-table-body").innerHTML = rows.map((row) => `
      <tr class="case-row ${row.caseId === state.selectedCaseId ? "selected" : ""}" data-case-id="${escapeHtml(row.caseId)}" tabindex="0" aria-label="${escapeHtml(row.title)}">
        <td>
          <div class="case-title" title="${escapeHtml(row.title)}">${escapeHtml(row.title)}</div>
          <div class="case-meta case-id-meta">
            <span>Case ID (DOI suffix):</span>
            <span class="case-id-value">${escapeHtml(row.caseId)}</span>
          </div>
        </td>
        <td>${escapeHtml(row.domain)}</td>
        <td>${escapeHtml(row.mlTaskType)}</td>
        <td class="case-best-cell">${row.bestModel ? `<div class="case-best-identity">${modelAgentMarkup({ name: row.bestModel }, { colorModel: true })}</div><div class="case-meta">g ${formatScore(row.bestScore)}</div>` : ""}</td>
        ${rankedFullRows.map(({ name: model }) => {
          const score = row.scores[model];
          const classes = [
            "score-cell",
            score.state,
            score.state === "valid" && score.value > 0.1 ? "surpass" : "",
            score.state === "valid" && score.value >= 0 && score.value <= 0.1 ? "match-only" : "",
            row.bestModel === model ? "best" : "",
          ].filter(Boolean).join(" ");
          return `
            <td class="${classes}" style="${scoreBackground(score)}" title="${escapeHtml(displayNameForModel(model))} · ${escapeHtml(agentForModel(model))} · ${escapeHtml(row.caseId)} · ${scoreText(score)}">
              ${escapeHtml(scoreText(score))}
            </td>
          `;
        }).join("")}
      </tr>
    `).join("");

    document.querySelectorAll(".case-row").forEach((rowElement) => {
      const selectCase = () => {
        state.selectedCaseId = rowElement.dataset.caseId;
        state.caseLookupDismissed = false;
        renderCaseTable();
      };
      rowElement.addEventListener("click", selectCase);
      rowElement.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectCase();
        }
      });
    });
  }

  function selectedFeaturedCase() {
    return featuredCases.find((item) => item.key === state.featuredCase) || featuredCases[0];
  }

  function renderAttemptLineChart(item) {
    const points = item.progression.map(([label, value]) => ({
      label,
      value: Number.parseFloat(value),
      text: value,
    }));
    const width = 680;
    const height = 230;
    const left = 48;
    const right = 18;
    const top = 18;
    const bottom = 38;
    const chartWidth = width - left - right;
    const chartHeight = height - top - bottom;
    const threshold = 0.1;
    const rawMin = Math.min(0, threshold, ...points.map((point) => point.value));
    const rawMax = Math.max(0, threshold, ...points.map((point) => point.value));
    const spread = rawMax - rawMin || 0.1;
    const yMin = rawMin - Math.max(0.02, spread * 0.12);
    const yMax = rawMax + Math.max(0.02, spread * 0.12);
    const x = (index) => left + (points.length === 1 ? 0 : index / (points.length - 1) * chartWidth);
    const y = (value) => top + (yMax - value) / (yMax - yMin) * chartHeight;
    const path = points.map((point, index) => `${index === 0 ? "M" : "L"} ${x(index).toFixed(1)} ${y(point.value).toFixed(1)}`).join(" ");
    const area = `${path} L ${x(points.length - 1).toFixed(1)} ${y(yMin).toFixed(1)} L ${x(0).toFixed(1)} ${y(yMin).toFixed(1)} Z`;
    const thresholdY = y(threshold);
    const bestIndex = points.reduce((best, point, index) => point.value > points[best].value ? index : best, 0);
    const crossingIndex = points.findIndex((point) => point.value > threshold);
    const xTickInterval = points.length > 14 ? 5 : points.length > 8 ? 2 : 1;
    const yTicks = [
      [yMax, yMax.toFixed(2)],
      [threshold, "0.10"],
      [yMin, yMin.toFixed(2)],
    ];

    return `
      <svg class="attempt-line-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(item.caseId)} g by attempt">
        <defs>
          <linearGradient id="attempt-fill-${escapeHtml(item.key)}" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stop-color="var(--accent-primary)" stop-opacity="0.22"></stop>
            <stop offset="100%" stop-color="var(--accent-primary)" stop-opacity="0.02"></stop>
          </linearGradient>
        </defs>
        <line class="chart-axis" x1="${left}" x2="${left}" y1="${top}" y2="${height - bottom}"></line>
        <line class="chart-axis" x1="${left}" x2="${width - right}" y1="${height - bottom}" y2="${height - bottom}"></line>
        ${yTicks.map(([tick, label]) => `
          <line class="chart-grid" x1="${left}" x2="${width - right}" y1="${y(tick).toFixed(1)}" y2="${y(tick).toFixed(1)}"></line>
          <text class="chart-y-label" x="${left - 8}" y="${y(tick).toFixed(1)}">${escapeHtml(label)}</text>
        `).join("")}
        <line class="sota-line" x1="${left}" x2="${width - right}" y1="${thresholdY.toFixed(1)}" y2="${thresholdY.toFixed(1)}"></line>
        <text class="sota-label" x="${width - right - 126}" y="${(thresholdY - 7).toFixed(1)}">Surpass-SOTA g&gt;0.1</text>
        <path class="attempt-area" d="${area}" fill="url(#attempt-fill-${escapeHtml(item.key)})"></path>
        <path class="attempt-path" d="${path}"></path>
        ${points.map((point, index) => {
          const annotate = points.length <= 8 || index === 0 || index === bestIndex || index === points.length - 1 || index === crossingIndex;
          const showXLabel = points.length <= 10 || index === 0 || index === points.length - 1 || index === crossingIndex || index % xTickInterval === 0;
          const labelX = index === 0 ? x(index) + 20 : x(index);
          const labelY = index === 0 ? y(point.value) + 16 : y(point.value) - 9;
          const labelAnchor = index === 0 ? "start" : "middle";
          return `
            <g class="attempt-point">
              <circle cx="${x(index).toFixed(1)}" cy="${y(point.value).toFixed(1)}" r="${annotate ? 4.4 : 3.2}"></circle>
              ${showXLabel ? `<text class="chart-x-label" x="${x(index).toFixed(1)}" y="${height - 12}">${escapeHtml(point.label)}</text>` : ""}
              ${annotate ? `<text class="chart-point-label" x="${labelX.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="${labelAnchor}">${escapeHtml(point.text)}</text>` : ""}
            </g>
          `;
        }).join("")}
      </svg>
    `;
  }

  function renderFeaturedCaseTabs() {
    $("featured-case-tabs").innerHTML = featuredCases.map((item) => `
      <button class="featured-case-tab ${item.key === state.featuredCase ? "active" : ""}" data-featured-case="${escapeHtml(item.key)}">
        <span>${escapeHtml(item.role)}</span>
        <strong>${escapeHtml(item.title)}</strong>
        <small>${escapeHtml(displayNameForModel(item.model))} · <span class="agent-name ${agentColorClass(agentForModel(item.model))}">${escapeHtml(agentForModel(item.model))}</span> · ${escapeHtml(item.bestG)}</small>
      </button>
    `).join("");

    document.querySelectorAll("[data-featured-case]").forEach((button) => {
      button.addEventListener("click", () => {
        state.featuredCase = button.dataset.featuredCase;
        renderFeaturedCase();
      });
    });
  }

  function renderFeaturedSummary(item) {
    $("featured-case-summary").innerHTML = `
      <div class="board-label">${escapeHtml(item.role)}</div>
      <h3 class="featured-active-title">${escapeHtml(item.title)}</h3>
      <p class="featured-active-copy">${escapeHtml(item.task)}</p>
      <div class="featured-pills">
        <span class="pill good">${escapeHtml(displayNameForModel(item.model))}</span>
        <span class="pill">${escapeHtml(agentForModel(item.model))}</span>
        <span class="pill ${item.status.includes("invalid") ? "warn" : "good"}">${escapeHtml(item.status)}</span>
        <span class="pill">${escapeHtml(item.caseId)}</span>
      </div>
      <div class="featured-stat-grid">
        <div class="featured-mini-stat">
          <span>${escapeHtml(item.scoreLabel || "Best g")}</span>
          <strong>${escapeHtml(item.bestG)}</strong>
          <small>${escapeHtml(item.metric)}</small>
        </div>
        <div class="featured-mini-stat">
          <span>Attempts</span>
          <strong>${escapeHtml(item.attempts)}</strong>
          <small>runtime ${escapeHtml(item.runtime)}</small>
        </div>
      </div>
      <a class="featured-trace-link" href="trace-prototype.html?case=${encodeURIComponent(item.key)}">
        View full trace
      </a>
    `;
  }

  function renderFeaturedDetail() {
    const item = selectedFeaturedCase();
    $("featured-detail-body").innerHTML = `
      <div class="line-chart-card">
        <div class="line-chart-head">
          <div>
            <h4>g by attempt</h4>
            <p class="chart-explanation">
              <span>Horizontal axis is attempt; the dashed line marks Surpass-SOTA at g&gt;0.1.</span>
              ${item.status.includes("invalid") ? "<span>Raw g by attempt; the run was judged invalid.</span>" : ""}
            </p>
          </div>
          <span>${escapeHtml(item.caseId)}</span>
        </div>
        ${renderAttemptLineChart(item)}
      </div>
    `;
  }

  function renderFeaturedCase() {
    const item = selectedFeaturedCase();
    renderFeaturedCaseTabs();
    renderFeaturedSummary(item);
    renderFeaturedDetail();
  }

  function renderFeaturedCompare() {
    const compare = $("featured-case-compare");
    if (!compare) return;

    compare.innerHTML = featuredCases.map((item) => `
      <div class="featured-compare-cell">
        <span>${escapeHtml(item.role)}</span>
        <strong>${escapeHtml(item.bestG)} · ${escapeHtml(item.title)}</strong>
        <p>${escapeHtml(item.takeaway)}</p>
      </div>
    `).join("");
  }

  function renderFeaturedCases() {
    renderFeaturedCase();
    renderFeaturedCompare();
  }

  function bindLeaderboardScroller() {
    const leaderboardScroller = document.querySelector(".numeric-board-wrap");
    if (!leaderboardScroller) return;

    if (leaderboardResizeHandler) {
      window.removeEventListener("resize", leaderboardResizeHandler);
    }

    let activePointerId = null;
    let startX = 0;
    let startScrollLeft = 0;
    let moved = false;
    let suppressClick = false;

    const updateScrollableState = () => {
      leaderboardScroller.classList.toggle(
        "is-scrollable",
        leaderboardScroller.scrollWidth > leaderboardScroller.clientWidth + 1,
      );
    };

    const finishDrag = (event) => {
      if (activePointerId !== event.pointerId) return;
      if (leaderboardScroller.hasPointerCapture(activePointerId)) {
        leaderboardScroller.releasePointerCapture(activePointerId);
      }
      suppressClick = moved;
      activePointerId = null;
      leaderboardScroller.classList.remove("is-dragging");
      window.setTimeout(() => {
        suppressClick = false;
      }, 0);
    };

    leaderboardScroller.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "mouse" || event.button !== 0 || !leaderboardScroller.classList.contains("is-scrollable")) return;
      activePointerId = event.pointerId;
      startX = event.clientX;
      startScrollLeft = leaderboardScroller.scrollLeft;
      moved = false;
      leaderboardScroller.setPointerCapture(activePointerId);
    });

    leaderboardScroller.addEventListener("pointermove", (event) => {
      if (activePointerId !== event.pointerId) return;
      const deltaX = event.clientX - startX;
      if (!moved && Math.abs(deltaX) < 4) return;
      moved = true;
      leaderboardScroller.classList.add("is-dragging");
      leaderboardScroller.scrollLeft = startScrollLeft - deltaX;
      event.preventDefault();
    });

    leaderboardScroller.addEventListener("pointerup", finishDrag);
    leaderboardScroller.addEventListener("pointercancel", finishDrag);
    leaderboardScroller.addEventListener("click", (event) => {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopPropagation();
    }, true);

    leaderboardScroller.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      leaderboardScroller.scrollBy({ left: event.key === "ArrowLeft" ? -160 : 160, behavior: "smooth" });
      event.preventDefault();
    });

    updateScrollableState();
    leaderboardResizeHandler = updateScrollableState;
    window.addEventListener("resize", leaderboardResizeHandler);
  }

  function bindEvents() {
    document.addEventListener("click", (event) => {
      if (!event.target.closest("[data-configuration-trigger], #configuration-popover")) {
        hideConfigurationPopover();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") hideConfigurationPopover();
    });

    window.addEventListener("resize", hideConfigurationPopover);
    window.addEventListener("resize", alignDomainWinnerDividers);
    document.addEventListener("scroll", hideConfigurationPopover, true);

    const rankMetric = $("rank-metric");
    if (rankMetric) {
      rankMetric.addEventListener("change", (event) => {
        state.rankMetric = event.target.value;
        renderLeaderboard();
      });
    }

    const leaderboardTrackButtons = Array.from(document.querySelectorAll("[data-leaderboard-track]"));
    leaderboardTrackButtons.forEach((button, index) => {
      button.addEventListener("click", () => {
        const nextTrack = button.dataset.leaderboardTrack;
        if (!Object.hasOwn(TRACKS, nextTrack) || nextTrack === state.leaderboardTrack) return;
        state.leaderboardTrack = nextTrack;
        updateLeaderboardUrl();
        renderMainLeaderboard();
      });

      button.addEventListener("keydown", (event) => {
        let nextIndex;
        if (event.key === "ArrowRight") nextIndex = (index + 1) % leaderboardTrackButtons.length;
        else if (event.key === "ArrowLeft") nextIndex = (index - 1 + leaderboardTrackButtons.length) % leaderboardTrackButtons.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = leaderboardTrackButtons.length - 1;
        else return;

        event.preventDefault();
        leaderboardTrackButtons[nextIndex].focus();
        leaderboardTrackButtons[nextIndex].click();
      });
    });

    document.querySelectorAll("[data-leaderboard-setup]").forEach((button) => {
      button.addEventListener("click", () => {
        const setup = button.dataset.leaderboardSetup;
        if (setup === state.leaderboardSetup) return;
        state.leaderboardSetup = setup;
        updateLeaderboardUrl();
        renderMainLeaderboard();
      });
    });

    $("domain-select").addEventListener("change", (event) => {
      state.selectedDomain = event.target.value;
      renderDomainDetail();
    });

    $("case-search").addEventListener("input", (event) => {
      state.caseSearch = event.target.value;
      state.caseLookupDismissed = false;
      renderCaseTable();
    });

    $("case-domain-filter").addEventListener("change", (event) => {
      state.caseDomain = event.target.value;
      state.caseLookupDismissed = false;
      renderCaseTable();
    });

    $("theme-toggle").addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem("naturebench-theme", next);
      } catch {
        // Ignore storage failures for file:// previews.
      }
    });

    const menuToggle = $("menu-toggle");
    const navRight = $("nav-right");
    menuToggle.addEventListener("click", () => {
      const open = navRight.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(open));
    });

    navRight.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navRight.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });

    const citationCopy = $("citation-copy");
    const citationBibtex = $("citation-bibtex");
    const citationCopyStatus = $("citation-copy-status");
    if (citationCopy && citationBibtex && citationCopyStatus) {
      citationCopy.addEventListener("click", async () => {
        const citation = citationBibtex.textContent.trim();
        try {
          await navigator.clipboard.writeText(citation);
          citationCopy.textContent = "Copied";
          citationCopyStatus.textContent = "BibTeX copied to clipboard.";
        } catch {
          const selection = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(citationBibtex);
          selection.removeAllRanges();
          selection.addRange(range);
          citationCopy.textContent = "Selected";
          citationCopyStatus.textContent = "Clipboard access is unavailable; press Ctrl/Cmd+C to copy the selected BibTeX.";
        }

        window.setTimeout(() => {
          citationCopy.textContent = "Copy";
          citationCopyStatus.textContent = "";
        }, 2400);
      });
    }

  }

  function initTheme() {
    try {
      const saved = localStorage.getItem("naturebench-theme");
      if (saved === "dark" || saved === "light") {
        document.documentElement.setAttribute("data-theme", saved);
      }
    } catch {
      // Ignore storage failures for file:// previews.
    }
  }

  function init() {
    initTheme();
    initSubmittedAgentColors();
    ensureLeaderboardContainers();
    ensureCaseLegend();
    updateStaticLabels();
    renderMainLeaderboard();
    renderFeaturedCases();
    renderSetupGuides();
    renderDistribution();
    renderDomainGrid();
    renderDomainSelect();
    renderDomainDetail();
    renderDomainWinners();
    renderCaseFilters();
    renderCaseLegend();
    renderCaseTable();
    bindEvents();
    if (document.fonts?.ready) {
      document.fonts.ready.then(alignDomainWinnerDividers);
    }
  }

  init();
})();
