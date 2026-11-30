(() => {
  const body = document.body;
  const prefix = body.dataset.prefix || "";
  const searchButton = document.querySelector("[data-open-search]");
  const modal = document.querySelector(".search-modal");
  const input = document.querySelector(".search-input");
  const results = document.querySelector(".search-results");
  const navToggle = document.querySelector(".nav-toggle");
  const overlay = document.querySelector(".mobile-overlay");
  const sidebar = document.querySelector(".sidebar");
  const progress = document.querySelector(".scroll-progress span");
  let index = [];

  const setModal = (open) => {
    if (!modal) return;
    modal.hidden = !open;
    if (open) {
      input.value = "";
      renderResults("");
      input.focus();
    } else {
      searchButton?.focus();
    }
  };

  const renderResults = (query) => {
    if (!results) return;
    results.textContent = "";
    const q = query.trim().toLowerCase();
    const scored = index.map((item) => {
      const text = `${item.title} ${item.summary} ${item.text}`.toLowerCase();
      let score = 0;
      if (item.title.toLowerCase().includes(q)) score += 10;
      if (item.summary.toLowerCase().includes(q)) score += 4;
      if (text.includes(q)) score += 1;
      return { item, score };
    }).filter((x) => !q || x.score > 0).sort((a, b) => b.score - a.score).slice(0, 9);

    if (!scored.length) {
      const empty = document.createElement("p");
      empty.className = "search-empty";
      empty.textContent = q ? `No docs match “${query}”.` : "Type a keyword, command or concept.";
      results.appendChild(empty);
      return;
    }

    for (const { item } of scored) {
      const a = document.createElement("a");
      a.className = "search-result";
      a.href = prefix + item.url;
      const title = document.createElement("strong");
      title.textContent = item.title;
      const meta = document.createElement("span");
      meta.textContent = item.section;
      const summary = document.createElement("small");
      summary.textContent = item.summary;
      a.append(title, meta, summary);
      results.appendChild(a);
    }
  };

  const loadIndex = async () => {
    try {
      const response = await fetch(prefix + "search-index.json");
      if (response.ok) index = await response.json();
    } catch (_) {
      index = [];
    }
  };

  searchButton?.addEventListener("click", () => setModal(true));
  modal?.addEventListener("click", (event) => {
    if (event.target === modal) setModal(false);
  });
  modal?.querySelector("[data-close-search]")?.addEventListener("click", () => setModal(false));
  input?.addEventListener("input", (event) => renderResults(event.target.value));

  document.addEventListener("keydown", (event) => {
    const typing = ["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName);
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      setModal(true);
      return;
    }
    if (event.key === "/" && !typing && modal?.hidden) {
      event.preventDefault();
      setModal(true);
      return;
    }
    if (event.key === "Escape") {
      if (!modal?.hidden) setModal(false);
      if (body.classList.contains("nav-open")) closeNav();
    }
  });

  const closeNav = () => {
    body.classList.remove("nav-open");
    overlay.hidden = true;
    navToggle?.setAttribute("aria-expanded", "false");
  };

  navToggle?.addEventListener("click", () => {
    const open = !body.classList.contains("nav-open");
    body.classList.toggle("nav-open", open);
    overlay.hidden = !open;
    navToggle.setAttribute("aria-expanded", String(open));
  });
  overlay?.addEventListener("click", closeNav);
  sidebar?.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeNav();
  });

  document.querySelectorAll(".copy-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      const code = button.closest("pre")?.querySelector("code")?.innerText || "";
      try {
        await navigator.clipboard.writeText(code);
        button.textContent = "Copied";
        setTimeout(() => { button.textContent = "Copy"; }, 1200);
      } catch (_) {
        button.textContent = "Copy";
        button.title = "Clipboard unavailable — select the code manually";
      }
    });
  });

  const tocLinks = [...document.querySelectorAll(".toc a")];
  const headings = [...document.querySelectorAll(".doc-body h2, .doc-body h3")];
  if (tocLinks.length && headings.length) {
    const updateToc = () => {
      let active = headings[0];
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= 110) active = heading;
      }
      tocLinks.forEach((link) => link.classList.toggle("on", link.getAttribute("href") === `#${active.id}`));
    };
    window.addEventListener("scroll", updateToc, { passive: true });
    updateToc();
  }

  const updateProgress = () => {
    if (!progress) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? window.scrollY / max : 0;
    progress.style.transform = `scaleX(${Math.min(1, Math.max(0, ratio))})`;
  };
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();
  loadIndex();
})();
