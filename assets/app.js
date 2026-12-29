(function () {
  const root = document.documentElement;
  const saved = localStorage.getItem("pf_mode") || "dark";
  root.setAttribute("data-mode", saved);

  window.toggleThemeMode = function () {
    const cur = root.getAttribute("data-mode") === "light" ? "light" : "dark";
    const next = cur === "light" ? "dark" : "light";
    root.setAttribute("data-mode", next);
    localStorage.setItem("pf_mode", next);
  };

  function stripEmojis(str) {
    return String(str || "")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function escapeHtml(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // Scroll Progress Bar
  const progEl = document.getElementById("scrollProg");
  function updateScrollProgress() {
    if (!progEl) return;
    const h = document.documentElement.scrollHeight - window.innerHeight;
    const pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
    progEl.style.width = pct.toFixed(2) + "%";
  }
  window.addEventListener("scroll", updateScrollProgress, { passive: true });
  updateScrollProgress();

  // Staggered Scroll Reveal Animations (with safety fallback)
  const autoTargets = document.querySelectorAll(
    ".hero-main, .term-card, .sec-head, .card, .shelf-row, .push-item"
  );
  autoTargets.forEach((el, idx) => {
    if (!el.classList.contains("reveal")) el.classList.add("reveal");
    const delay = (idx % 4) * 55;
    if (delay > 0) el.style.transitionDelay = delay + "ms";
  });

  function animateStatValue(el) {
    if (el.dataset.animated === "1") return;
    el.dataset.animated = "1";
    const raw = el.textContent.trim();
    const m = raw.match(/^(\d+(?:\.\d+)?)(.*)$/);
    if (!m || raw === "24/7") return;
    const target = parseFloat(m[1]);
    const suffix = m[2] || "";
    const decimals = m[1].includes(".") ? m[1].split(".")[1].length : 0;
    const start = performance.now();
    const dur = 850;
    function step(now) {
      const p = Math.min(1, (now - start) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      const val = (target * ease).toFixed(decimals);
      el.textContent = val + suffix;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = raw;
    }
    requestAnimationFrame(step);
  }

  function revealElement(el) {
    el.classList.add("in");
    el.querySelectorAll(".stat-box b, .kpi b").forEach(animateStatValue);
    if (el.matches(".stat-box")) el.querySelectorAll("b").forEach(animateStatValue);
  }

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((ent) => {
          if (ent.isIntersecting) {
            revealElement(ent.target);
            io.unobserve(ent.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -20px 0px" }
    );
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
    // Guarantee above-the-fold & slow scroll reveals never stay hidden
    setTimeout(() => {
      document.querySelectorAll(".reveal:not(.in)").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight + 160) revealElement(el);
      });
    }, 350);
  } else {
    document.querySelectorAll(".reveal").forEach(revealElement);
  }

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
      '<span class="t-dim">Open projects.html to search all 9 open-source products.</span>',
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
      termBody.innerHTML =
        '<div><span class="t-prompt">blazenxt@arch-vps:~$</span> <span class="t-dim">ready &mdash; click a command below</span><span class="t-caret" aria-hidden="true"></span></div>';
      return;
    }
    termBody.querySelectorAll(".t-caret").forEach((c) => c.remove());
    const lines = CMD_OUTPUTS[cmd] || ["Command not found: " + escapeHtml(cmd)];
    const row = document.createElement("div");
    row.className = "t-out-row";
    row.innerHTML =
      `<div><span class="t-prompt">blazenxt@arch-vps:~$</span> <span class="t-cmd">${escapeHtml(cmd)}</span></div>` +
      lines.map((l) => `<div>${l}</div>`).join("") +
      '<div style="margin-top:6px"><span class="t-prompt">blazenxt@arch-vps:~$</span> <span class="t-caret" aria-hidden="true"></span></div>';
    termBody.appendChild(row);
    termBody.scrollTop = termBody.scrollHeight;
  };

  // Live GitHub Telemetry (cached github-data.json + live API fallback, emoji-free)
  const feedEl = document.getElementById("nowBuilding");
  if (feedEl) {
    fetch("github-data.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        const rEl = document.getElementById("ghsRepos");
        const fEl = document.getElementById("ghsForks");
        if (d.public_repos && rEl) rEl.textContent = d.public_repos + "+";
        if (d.total_forks !== undefined && fEl) fEl.textContent = d.total_forks + "+";
      })
      .catch(() => {});

    fetch("https://api.github.com/users/blazenxt/repos?sort=pushed&per_page=6")
      .then((r) => (r.ok ? r.json() : null))
      .then((repos) => {
        if (!Array.isArray(repos)) return;
        feedEl.innerHTML = repos
          .slice(0, 6)
          .map((r, i) => {
            const desc = escapeHtml(stripEmojis(r.description) || "Open-source repository");
            const lang = escapeHtml(r.language || "Code");
            const date = escapeHtml(String(r.pushed_at || "").slice(0, 10));
            return `
          <a class="push-item reveal in" style="transition-delay:${(i % 3) * 60}ms" href="${r.html_url}" target="_blank" rel="noopener">
            <b>${escapeHtml(r.name)}</b>
            <p>${desc}</p>
            <span><i class="push-dot"></i>${lang} &middot; ${date}</span>
          </a>`;
          })
          .join("");
      })
      .catch(() => {
        feedEl.innerHTML = `
          <a class="push-item reveal in" href="https://github.com/blazenxt/BlazeAccStore" target="_blank" rel="noopener"><b>BlazeAccStore</b><p>Telegram Mini App Storefront + Live OTP Engine (v2.0.0)</p><span><i class="push-dot"></i>Python &middot; Live</span></a>
          <a class="push-item reveal in" href="https://github.com/blazenxt/devil-ai" target="_blank" rel="noopener"><b>devil-ai</b><p>Zero-dependency pure PHP multi-provider AI chatbot</p><span><i class="push-dot"></i>PHP &middot; Live</span></a>
          <a class="push-item reveal in" href="https://github.com/blazenxt/JARVIS-AI-Assistant" target="_blank" rel="noopener"><b>JARVIS-AI-Assistant</b><p>Modular desktop voice & HUD assistant</p><span><i class="push-dot"></i>Python &middot; Live</span></a>`;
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
      grid.querySelectorAll("article.proj-card").forEach((card) => {
        const cat = card.getAttribute("data-cat") || "";
        const txt = card.textContent.toLowerCase();
        const ok = (activeCat === "all" || cat === activeCat) && (!q || txt.includes(q));
        card.style.display = ok ? "flex" : "none";
        if (ok) shown++;
      });
      const noRes = document.getElementById("noResults");
      if (noRes) noRes.style.display = shown ? "none" : "block";
      filterBtns.forEach((b) => b.classList.toggle("on", b.getAttribute("data-f") === activeCat));
    }

    filterBtns.forEach((btn) =>
      btn.addEventListener("click", () => {
        activeCat = btn.getAttribute("data-f") || "all";
        const sp = new URLSearchParams(window.location.search);
        if (activeCat === "all") sp.delete("cat");
        else sp.set("cat", activeCat);
        history.replaceState(null, "", window.location.pathname + (sp.toString() ? "?" + sp.toString() : ""));
        applyProjFilters();
      })
    );

    if (searchIn) searchIn.addEventListener("input", applyProjFilters);
    window.addEventListener("keydown", (e) => {
      if (e.key === "/" && searchIn && document.activeElement !== searchIn) {
        e.preventDefault();
        searchIn.focus();
      }
    });
    applyProjFilters();
  }
})();
