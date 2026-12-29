(function () {
  // Theme persistence (Dark default matching SGXCODEX / The Blaze)
  const root = document.documentElement;
  const saved = localStorage.getItem("pf_mode") || "dark";
  root.setAttribute("data-mode", saved);

  window.toggleThemeMode = function () {
    const cur = root.getAttribute("data-mode") === "light" ? "light" : "dark";
    const next = cur === "light" ? "dark" : "light";
    root.setAttribute("data-mode", next);
    localStorage.setItem("pf_mode", next);
  };

  // Interactive Arch-VPS Terminal on index.html
  const termBody = document.getElementById("termBody");
  const CMD_OUTPUTS = {
    ping: [
      '<span class="t-ok">[OK]</span> api.telegram.org :: 18.2 ms [CONNECTED]',
      '<span class="t-ok">[OK]</span> BlazeAccStore Mini App (port 8792) :: 200 OK',
      '<span class="t-ok">[OK]</span> venommusic.dpdns.org :: 22.8 ms [320kbps LIVE]',
      '<span class="t-ok">[OK]</span> ai.blazenxt.in :: 31.4 ms [HEALTHY]',
    ],
    projects: [
      '1. BlazeAccStore · SGXCODEX — Mini App Web Store + Live OTP (aiogram v3)',
      '2. VenomMusic — Ad-free 320kbps streaming (TypeScript / Android APK)',
      '3. Devil AI — Pure PHP AI engine (Gemini / Groq / OpenAI)',
      '4. VibeTube — Open-source Flutter YouTube client (PiP + SponsorBlock)',
      '<span class="t-dim">Open projects.html to search all 10 open-source products.</span>',
    ],
    stack: [
      'Languages: Python 3.12, TypeScript, Dart, PHP 8.2, Go',
      'Telegram:  aiogram v3, Telethon (777000 OTP), Pyrogram, Mini Apps (?p=)',
      'Infra:     Linux VPS, Docker Multi-Arch GHCR, Cloudflare Edge, SQLite',
    ],
    contact: [
      'Telegram: https://t.me/blaze_nxt (@blaze_nxt)',
      'Email:    bipulkumar@bk.run.place',
      'GitHub:   https://github.com/blazenxt',
    ],
  };

  window.runTermCmd = function (cmd) {
    if (!termBody) return;
    if (cmd === "clear") {
      termBody.innerHTML = '<div><span class="t-prompt">blazenxt@arch-vps:~$</span> <span class="t-dim">ready — click a command below</span></div>';
      return;
    }
    const lines = CMD_OUTPUTS[cmd] || ['Command not found: ' + cmd];
    const row = document.createElement("div");
    row.style.marginTop = "8px";
    row.innerHTML = `<div><span class="t-prompt">blazenxt@arch-vps:~$</span> <span class="t-cmd">${cmd}</span></div>` +
      lines.map(l => `<div>${l}</div>`).join("");
    termBody.appendChild(row);
    termBody.scrollTop = termBody.scrollHeight;
  };

  // Live GitHub Telemetry (cached github-data.json + live API fallback)
  const feedEl = document.getElementById("nowBuilding");
  if (feedEl) {
    fetch("github-data.json")
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (!d) return;
        if (d.public_repos && document.getElementById("ghsRepos")) document.getElementById("ghsRepos").textContent = d.public_repos + "+";
        if (d.total_forks !== undefined && document.getElementById("ghsForks")) document.getElementById("ghsForks").textContent = d.total_forks;
      })
      .catch(() => {});

    fetch("https://api.github.com/users/blazenxt/repos?sort=pushed&per_page=6")
      .then(r => r.ok ? r.json() : null)
      .then(repos => {
        if (!Array.isArray(repos)) return;
        feedEl.innerHTML = repos.slice(0, 6).map(r => `
          <a class="push-item" href="${r.html_url}" target="_blank" rel="noopener">
            <b>${r.name}</b>
            <p>${(r.description || "Open-source repository").replace(/</g, "&lt;")}</p>
            <span>${r.language || "Code"} · ${String(r.pushed_at || "").slice(0, 10)}</span>
          </a>`).join("");
      })
      .catch(() => {
        feedEl.innerHTML = `
          <a class="push-item" href="https://github.com/blazenxt/BlazeAccStore" target="_blank" rel="noopener"><b>BlazeAccStore</b><p>Telegram Mini App Storefront + Live OTP Engine (v2.0.0)</p><span>Python · Live</span></a>
          <a class="push-item" href="https://github.com/blazenxt/devil-ai" target="_blank" rel="noopener"><b>devil-ai</b><p>Zero-dependency pure PHP multi-provider AI chatbot</p><span>PHP · Live</span></a>
          <a class="push-item" href="https://github.com/blazenxt/JARVIS-AI-Assistant" target="_blank" rel="noopener"><b>JARVIS-AI-Assistant</b><p>Modular desktop voice & HUD assistant</p><span>Python · Live</span></a>`;
      });
  }

  // Projects search & filter (projects.html)
  const grid = document.getElementById("projectsGrid");
  const searchIn = document.getElementById("projSearch");
  const filterBtns = document.querySelectorAll(".f-btn");
  if (grid && filterBtns.length) {
    let activeCat = new URLSearchParams(window.location.search).get("cat") || "all";
    let query = new URLSearchParams(window.location.search).get("q") || "";
    if (searchIn && query) searchIn.value = query;

    function applyProjFilters() {
      const q = (searchIn ? searchIn.value : "").trim().toLowerCase();
      let shown = 0;
      grid.querySelectorAll("article.proj-card").forEach(card => {
        const cat = card.getAttribute("data-cat") || "";
        const txt = card.textContent.toLowerCase();
        const ok = (activeCat === "all" || cat === activeCat) && (!q || txt.includes(q));
        card.style.display = ok ? "flex" : "none";
        if (ok) shown++;
      });
      const noRes = document.getElementById("noResults");
      if (noRes) noRes.style.display = shown ? "none" : "block";
      filterBtns.forEach(b => b.classList.toggle("on", b.getAttribute("data-f") === activeCat));
    }

    filterBtns.forEach(btn => btn.addEventListener("click", () => {
      activeCat = btn.getAttribute("data-f") || "all";
      const sp = new URLSearchParams(window.location.search);
      if (activeCat === "all") sp.delete("cat"); else sp.set("cat", activeCat);
      history.replaceState(null, "", window.location.pathname + (sp.toString() ? "?" + sp.toString() : ""));
      applyProjFilters();
    }));

    if (searchIn) searchIn.addEventListener("input", applyProjFilters);
    window.addEventListener("keydown", e => {
      if (e.key === "/" && searchIn && document.activeElement !== searchIn) {
        e.preventDefault(); searchIn.focus();
      }
    });
    applyProjFilters();
  }
})();
