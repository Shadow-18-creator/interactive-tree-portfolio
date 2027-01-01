(function () {
  const STORAGE_KEY = "portfolio_custom_data_v1";
  const THEME_KEY = "portfolio_theme_v1";
  const VIEW_KEY = "portfolio_view_mode_v1";

  let state = loadState();
  let activeCategory = "All";
  let activeManagerTab = "projects";
  let editingIndex = null;
  let activeTreeDomainId = null;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (_) {
      // Ignore storage errors and use default data.js
    }
    return clone(window.PORTFOLIO_DATA);
  }

  function setStorageStatus(text) {
    const el = document.getElementById("storage-status");
    if (el) el.textContent = text;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore quota errors
    }

    if (window.location.protocol.startsWith("http")) {
      fetch("/api/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state)
      })
        .then((res) => {
          if (res.ok) {
            setStorageStatus("✓ Saved to storage/portfolio-data.json");
          } else {
            setStorageStatus("Saved in browser (static mode)");
          }
        })
        .catch(() => {
          setStorageStatus("Saved in browser (static mode)");
        });
    } else {
      setStorageStatus("Saved in browser (download data.js to export)");
    }
  }

  async function loadFromServerStorage() {
    if (!window.location.protocol.startsWith("http")) {
      setStorageStatus("Static mode (browser storage)");
      return;
    }
    try {
      const res = await fetch("/api/portfolio", { cache: "no-store" });
      if (!res.ok) {
        setStorageStatus("Static mode (browser storage)");
        return;
      }
      const data = await res.json();
      if (data && data.profile) {
        state = data;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (_) {}
        renderAll();
        setStorageStatus("Connected to storage/portfolio-data.json");
      }
    } catch (_) {
      setStorageStatus("Static mode (browser storage)");
    }
  }

  const {
    esc,
    safeUrl,
    splitCsv,
    getLeafKeyword,
    createTaperedBoughPath,
    getTreeDomains,
    filterSearchItems,
    computeSmartBranchLayout
  } = window.PortfolioCore;

  function renderAll() {
    renderProfile();
    renderEducation();
    renderSkills();
    renderProjects();
    renderExperiments();
    renderWriting();
    renderCredentials();
    renderClubs();
    renderHobbies();
    renderMore();
    enhanceCards();
    renderTreeHero();
    renderTreeCanopy();
    renderContactRoots();
    if (activeTreeDomainId) {
      const dom = getTreeDomains(state).find((d) => d.id === activeTreeDomainId);
      if (dom) {
        renderBranchesForDomain(dom);
        renderZoomBranchPanel(dom);
      }
    }
  }

  function renderProfile() {
    const p = state.profile;
    document.title = `${p.name} — Portfolio`;
    document.getElementById("brand-initials").textContent = p.initials || p.name.charAt(0).toUpperCase();
    document.getElementById("brand-name").textContent = p.name;
    document.getElementById("hero-location").textContent = p.location ? `📍 ${p.location}` : "📍 Portfolio";
    document.getElementById("hero-name").textContent = p.name;
    document.getElementById("hero-role").textContent = p.role;
    document.getElementById("hero-tagline").textContent = p.tagline;
    const endYear = Math.max(2027, new Date().getFullYear());
    document.getElementById("footer-copy").textContent = `© 2026–${endYear} ${p.name}. All rights reserved.`;

    const links = [];
    if (safeUrl(p.github)) {
      links.push(`<a class="btn btn-primary" href="${esc(safeUrl(p.github))}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`);
    }
    if (safeUrl(p.linkedin)) {
      links.push(`<a class="btn btn-outline" href="${esc(safeUrl(p.linkedin))}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>`);
    }
    if (safeUrl(p.medium)) {
      links.push(`<a class="btn btn-outline" href="${esc(safeUrl(p.medium))}" target="_blank" rel="noopener noreferrer">Medium ↗</a>`);
    }
    if (safeUrl(p.instagram)) {
      links.push(`<a class="btn btn-outline" href="${esc(safeUrl(p.instagram))}" target="_blank" rel="noopener noreferrer">Instagram ↗</a>`);
    }
    if (p.email) {
      links.push(`<a class="btn btn-outline" href="mailto:${esc(p.email)}">Email Me</a>`);
    }
    if (safeUrl(p.resumeUrl) && p.resumeUrl !== "#") {
      links.push(`<a class="btn btn-outline" href="${esc(safeUrl(p.resumeUrl))}" target="_blank" rel="noopener noreferrer" download>Resume PDF ⬇</a>`);
    }
    document.getElementById("hero-links").innerHTML = links.join("");

    document.getElementById("about-summary").textContent = p.about?.summary || "";
    const highlights = p.about?.highlights || [];
    document.getElementById("about-highlights").innerHTML = highlights
      .map((item) => `<li>${esc(item)}</li>`)
      .join("");

    const wsGrid = document.getElementById("working-style-grid");
    if (wsGrid) {
      const ws = p.workingStyle || [];
      const ci = p.careerInterests || [];
      wsGrid.innerHTML = [
        ws.length
          ? `<div><h3 class="sub-heading">Working Style &amp; Strengths</h3><ul class="highlight-list">${ws.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`
          : "",
        ci.length
          ? `<div><h3 class="sub-heading">Career Interests</h3><div class="pill-row">${ci.map((x) => `<span class="pill">${esc(x)}</span>`).join("")}</div></div>`
          : ""
      ].join("");
    }

    renderContactFloat(p);
  }

  function renderContactFloat(p) {
    const body = document.getElementById("contact-float-body");
    const box = document.getElementById("contact-float");
    if (!body || !box) return;

    const items = [];
    if (p.phone) {
      const tel = String(p.phone).replace(/[^+\d]/g, "");
      items.push(`
        <a class="contact-float-item" href="tel:${esc(tel)}">
          <span class="contact-float-label">Phone</span>
          <span class="contact-float-value">${esc(p.phone)}</span>
        </a>`);
    }
    const liUrl = safeUrl(p.linkedin);
    if (liUrl) {
      const liId = liUrl.replace(/\/+$/, "").split("/").pop() || liUrl;
      items.push(`
        <a class="contact-float-item" href="${esc(liUrl)}" target="_blank" rel="noopener noreferrer">
          <span class="contact-float-label">LinkedIn ID</span>
          <span class="contact-float-value">${esc(liId)}</span>
        </a>`);
    }

    body.innerHTML = items.join("");
    box.style.display = items.length ? "block" : "none";
  }

  function renderEducation() {
    const container = document.getElementById("education-list");
    container.innerHTML = (state.education || [])
      .map(
        (edu) => `
      <article class="card timeline-item">
        <div class="timeline-top">
          <h3 class="card-title">${esc(edu.degree)}</h3>
          <span class="card-meta">${esc(edu.period)}</span>
        </div>
        <div class="card-meta">${esc(edu.institution)}${edu.grade ? ` • <strong>${esc(edu.grade)}</strong>` : ""}</div>
        <p class="card-text">${esc(edu.details)}</p>
      </article>`
      )
      .join("");
  }

  function renderSkills() {
    const container = document.getElementById("skills-grid");
    container.innerHTML = (state.skills || [])
      .map(
        (group) => `
      <article class="card">
        <h3 class="card-title">${esc(group.category)}</h3>
        <div class="pill-row">
          ${(group.items || [])
            .map((skill) => {
              const name = typeof skill === "string" ? skill : skill.name;
              const level = typeof skill === "string" ? "" : (skill.level || "");
              const levelClass = level ? ` skill-level-${level.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : "";
              return `<span class="pill skill-pill${levelClass}">${esc(name)}${level ? `<small class="skill-level-tag">${esc(level)}</small>` : ""}</span>`;
            })
            .join("")}
        </div>
      </article>`
      )
      .join("");
  }

  function renderProjects() {
    const projects = state.projects || [];
    const categories = ["All", ...new Set(projects.map((p) => p.category).filter(Boolean))];
    if (!categories.includes(activeCategory)) activeCategory = "All";

    const filterBar = document.getElementById("project-filters");
    filterBar.innerHTML = categories
      .map(
        (cat) => `
      <button class="filter-btn ${cat === activeCategory ? "active" : ""}" data-category="${esc(cat)}">
        ${esc(cat)}
      </button>`
      )
      .join("");

    filterBar.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCategory = btn.dataset.category;
        renderProjects();
      });
    });

    const filtered =
      activeCategory === "All"
        ? projects
        : projects.filter((p) => p.category === activeCategory);

    const grid = document.getElementById("projects-grid");
    grid.innerHTML = filtered
      .map((proj) => {
        const live = safeUrl(proj.liveUrl);
        const gh = safeUrl(proj.githubUrl);
        const img = safeUrl(proj.imageUrl);
        return `
      <article class="card project-card">
        <div>
          ${img ? `<div class="project-thumb-wrap"><img src="${esc(img)}" alt="${esc(proj.title)} preview" loading="lazy" /></div>` : ""}
          ${proj.category ? `<span class="badge">${esc(proj.category)}</span>` : ""}
          <h3 class="card-title">${esc(proj.title)}</h3>
          ${proj.date ? `<div class="card-meta">${esc(proj.date)}</div>` : ""}
          <p class="card-text">${esc(proj.shortDescription)}</p>
          <div class="pill-row">
            ${(proj.techStack || []).map((t) => `<span class="pill">${esc(t)}</span>`).join("")}
          </div>
        </div>
        <div class="project-actions">
          <button class="btn btn-sm btn-primary" data-project-id="${esc(proj.id)}">More Details</button>
          ${gh ? `<a class="btn btn-sm btn-outline" href="${esc(gh)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>` : ""}
          ${live ? `<a class="btn btn-sm btn-outline" href="${esc(live)}" target="_blank" rel="noopener noreferrer">Live ↗</a>` : ""}
        </div>
      </article>`;
      })
      .join("");

    grid.querySelectorAll("[data-project-id]").forEach((btn) => {
      btn.addEventListener("click", () => openProjectModal(btn.dataset.projectId));
    });
  }

  function renderExperiments() {
    const grid = document.getElementById("experiments-grid");
    if (!grid) return;
    const benchmarks = state.benchmarks || [];
    grid.innerHTML = benchmarks
      .map(
        (b) => `
      <article class="card">
        <span class="badge">${esc(b.profile)}</span>
        <h3 class="card-title">${esc(b.project)}</h3>
        <div class="card-meta">${esc(b.environment)}</div>
        <ul class="highlight-list" style="margin-top:0.65rem;">
          ${(b.metrics || []).map((m) => `<li>${esc(m)}</li>`).join("")}
        </ul>
        ${b.notes ? `<p class="card-text" style="margin-top:0.6rem;">${esc(b.notes)}</p>` : ""}
      </article>`
      )
      .join("");
  }

  function renderWriting() {
    const grid = document.getElementById("writing-grid");
    if (!grid) return;
    const w = state.writing || {};
    const novel = w.novel || {};
    const poetry = w.poetry || {};
    const medium = w.medium || {};
    const medUrl = safeUrl(medium.profileUrl);

    const cards = [];
    if (novel.title) {
      cards.push(`
        <article class="card">
          <span class="badge">${esc(novel.wordCount || "Original Novel")} • ${esc(novel.status || "IP")}</span>
          <h3 class="card-title">${esc(novel.title)}</h3>
          <p class="card-text">${esc(novel.summary || "")}</p>
        </article>`);
    }
    if (poetry.count) {
      cards.push(`
        <article class="card">
          <span class="badge">${esc(poetry.count)}</span>
          <h3 class="card-title">Poetry (${esc(poetry.style || "Original")})</h3>
          <div class="pill-row" style="margin-bottom:0.65rem;">
            ${(poetry.themes || []).map((t) => `<span class="pill">${esc(t)}</span>`).join("")}
          </div>
          ${(poetry.samples || []).map((s) => `<p class="card-text"><strong>${esc(s.title)}:</strong> ${esc(s.excerpt)}</p>`).join("")}
        </article>`);
    }
    if (medUrl) {
      cards.push(`
        <article class="card">
          <span class="badge">Medium Essays</span>
          <h3 class="card-title">Articles &amp; Ideas</h3>
          <p class="card-text">${esc(medium.note || "")}</p>
          <div class="pill-row" style="margin-bottom:0.75rem;">
            ${(medium.topics || []).map((t) => `<span class="pill">${esc(t)}</span>`).join("")}
          </div>
          <a class="btn btn-sm btn-outline" href="${esc(medUrl)}" target="_blank" rel="noopener noreferrer">Read on Medium ↗</a>
        </article>`);
    }
    grid.innerHTML = cards.join("");
  }

  function renderCredentials() {
    const certContainer = document.getElementById("certifications-list");
    certContainer.innerHTML = (state.certifications || [])
      .map((cert) => {
        const url = safeUrl(cert.credentialUrl);
        return `
      <article class="card">
        <div class="timeline-top">
          <h4 class="card-title">${esc(cert.title)}</h4>
          <span class="card-meta">${esc(cert.date)}</span>
        </div>
        <div class="card-meta">${esc(cert.issuer)}</div>
        ${cert.details ? `<p class="card-text">${esc(cert.details)}</p>` : ""}
        ${url ? `<div style="margin-top:0.65rem"><a class="btn btn-sm btn-outline" href="${esc(url)}" target="_blank" rel="noopener noreferrer">View Credential ↗</a></div>` : ""}
      </article>`;
      })
      .join("");

    const achContainer = document.getElementById("achievements-list");
    achContainer.innerHTML = (state.achievements || [])
      .map((ach) => {
        const url = safeUrl(ach.link);
        return `
      <article class="card">
        <div class="timeline-top">
          <h4 class="card-title">${esc(ach.title)}</h4>
          <span class="card-meta">${esc(ach.date)}</span>
        </div>
        <p class="card-text">${esc(ach.description)}</p>
        ${url ? `<div style="margin-top:0.65rem"><a class="btn btn-sm btn-outline" href="${esc(url)}" target="_blank" rel="noopener noreferrer">View Link ↗</a></div>` : ""}
      </article>`;
      })
      .join("");
  }

  function renderClubs() {
    const container = document.getElementById("clubs-grid");
    container.innerHTML = (state.clubs || [])
      .map(
        (club) => `
      <article class="card">
        <div class="timeline-top">
          <h3 class="card-title">${esc(club.role)}</h3>
          <span class="card-meta">${esc(club.period)}</span>
        </div>
        <div class="card-meta">${esc(club.organization)}</div>
        <p class="card-text">${esc(club.description)}</p>
      </article>`
      )
      .join("");
  }

  function renderHobbies() {
    const container = document.getElementById("hobbies-grid");
    container.innerHTML = (state.hobbies || [])
      .map(
        (hobby) => `
      <article class="card hobby-card">
        <div class="hobby-icon">${esc(hobby.icon || "✨")}</div>
        <h3 class="card-title">${esc(hobby.name)}</h3>
        ${hobby.note ? `<p class="card-text">${esc(hobby.note)}</p>` : ""}
      </article>`
      )
      .join("");
  }

  function renderMore() {
    const container = document.getElementById("more-grid");
    container.innerHTML = (state.more || [])
      .map((item) => {
        const url = safeUrl(item.link);
        return `
      <article class="card">
        ${item.tag ? `<span class="badge">${esc(item.tag)}</span>` : ""}
        <h3 class="card-title">${esc(item.title)}</h3>
        <p class="card-text">${esc(item.description)}</p>
        ${url ? `<div style="margin-top:0.7rem"><a class="btn btn-sm btn-outline" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open Link ↗</a></div>` : ""}
      </article>`;
      })
      .join("");
  }

  /* Project Details Modal */
  const projectModal = document.getElementById("project-modal");

  function setModalPreview(imageUrl, title) {
    const wrap = document.getElementById("modal-project-preview-wrap");
    const img = document.getElementById("modal-project-preview");
    if (!wrap || !img) return;
    const safeImg = safeUrl(imageUrl);
    if (safeImg) {
      img.src = safeImg;
      img.alt = `${title || "Project"} preview`;
      wrap.style.display = "block";
    } else {
      img.removeAttribute("src");
      wrap.style.display = "none";
    }
  }

  function openProjectModal(projectId) {
    const proj = (state.projects || []).find((p) => p.id === projectId);
    if (!proj) return;

    setModalPreview(proj.imageUrl, proj.title);
    document.getElementById("modal-project-category").textContent = proj.category || "Project";
    document.getElementById("modal-project-title").textContent = proj.title;
    document.getElementById("modal-project-date").textContent = proj.date ? `Year: ${proj.date}` : "";
    document.getElementById("modal-project-desc").textContent = proj.fullDescription || proj.shortDescription;

    const probWrap = document.getElementById("modal-project-problem-wrap");
    if (probWrap) {
      probWrap.style.display = proj.problem ? "block" : "none";
      document.getElementById("modal-project-problem").textContent = proj.problem || "";
    }
    const contribWrap = document.getElementById("modal-project-contribution-wrap");
    if (contribWrap) {
      contribWrap.style.display = proj.contribution ? "block" : "none";
      document.getElementById("modal-project-contribution").textContent = proj.contribution || "";
    }
    const verWrap = document.getElementById("modal-project-verification-wrap");
    if (verWrap) {
      verWrap.style.display = proj.verification ? "block" : "none";
      document.getElementById("modal-project-verification").textContent = proj.verification || "";
    }

    const featuresWrap = document.getElementById("modal-project-features-wrap");
    const features = proj.features || [];
    featuresWrap.style.display = features.length ? "block" : "none";
    document.getElementById("modal-project-features").innerHTML = features
      .map((f) => `<li>${esc(f)}</li>`)
      .join("");

    document.getElementById("modal-project-tech").innerHTML = (proj.techStack || [])
      .map((t) => `<span class="pill">${esc(t)}</span>`)
      .join("");

    const links = [];
    const gh = safeUrl(proj.githubUrl);
    const live = safeUrl(proj.liveUrl);
    if (gh) {
      links.push(`<a class="btn btn-primary" href="${esc(gh)}" target="_blank" rel="noopener noreferrer">View on GitHub ↗</a>`);
    }
    if (live) {
      links.push(`<a class="btn btn-outline" href="${esc(live)}" target="_blank" rel="noopener noreferrer">Live Demo ↗</a>`);
    }
    document.getElementById("modal-project-links").innerHTML = links.join("") || `<span class="card-meta">No external links added yet.</span>`;

    projectModal.classList.add("open");
    projectModal.setAttribute("aria-hidden", "false");
  }

  function closeProjectModal() {
    projectModal.classList.remove("open");
    projectModal.setAttribute("aria-hidden", "true");
  }

  /* Content Manager Modal */
  const managerModal = document.getElementById("manager-modal");

  function openManagerModal(tab) {
    if (typeof tab === "string" && tab) {
      activeManagerTab = tab;
    }
    editingIndex = null;
    renderManager();
    managerModal.classList.add("open");
    managerModal.setAttribute("aria-hidden", "false");
  }

  function closeManagerModal() {
    editingIndex = null;
    managerModal.classList.remove("open");
    managerModal.setAttribute("aria-hidden", "true");
  }

  function renderManager() {
    document.querySelectorAll("#manager-tabs .tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === activeManagerTab);
    });

    const formArea = document.getElementById("manager-form-area");
    const listArea = document.getElementById("manager-items-list");
    const items = state[activeManagerTab] || [];
    const editingItem = editingIndex !== null ? items[editingIndex] : null;
    const submitLabel = editingItem ? "Save Changes" : "+ Add Item";

    const forms = {
      projects: `
        <form id="manager-add-form" class="form-grid">
          <div class="field"><label>Project Title *</label><input name="title" value="${esc(editingItem?.title || "")}" required placeholder="e.g. AI Resume Analyzer" /></div>
          <div class="field"><label>Category</label><input name="category" value="${esc(editingItem?.category || "")}" placeholder="e.g. Web App, AI / Python" /></div>
          <div class="field"><label>Short Description *</label><textarea name="shortDescription" rows="2" required placeholder="1-2 sentence summary">${esc(editingItem?.shortDescription || "")}</textarea></div>
          <div class="field"><label>Full Description (More Details)</label><textarea name="fullDescription" rows="3" placeholder="Detailed explanation shown in More Details modal">${esc(editingItem?.fullDescription || "")}</textarea></div>
          <div class="field"><label>Tech Stack (comma-separated)</label><input name="techStack" value="${esc((editingItem?.techStack || []).join(", "))}" placeholder="React, Node.js, PostgreSQL" /></div>
          <div class="field"><label>Key Features (one per line)</label><textarea name="features" rows="2" placeholder="Feature 1&#10;Feature 2">${esc((editingItem?.features || []).join("\n"))}</textarea></div>
          <div class="field"><label>GitHub URL</label><input name="githubUrl" value="${esc(editingItem?.githubUrl || "")}" placeholder="https://github.com/..." /></div>
          <div class="field"><label>Live Demo URL</label><input name="liveUrl" value="${esc(editingItem?.liveUrl || "")}" placeholder="https://..." /></div>
          <div class="field"><label>Preview Image URL (optional)</label><input name="imageUrl" value="${esc(editingItem?.imageUrl || "")}" placeholder="https://... or assets/preview.svg" /></div>
          <div class="field"><label>Year / Date</label><input name="date" value="${esc(editingItem?.date || "")}" placeholder="2026" /></div>
          <div class="form-actions-row">
            <button type="submit" class="btn btn-primary">${editingItem ? "Save Project" : "+ Add Project"}</button>
            ${editingItem ? `<button type="button" class="btn btn-outline" id="cancel-edit-btn">Cancel</button>` : ""}
          </div>
        </form>`,
      certifications: `
        <form id="manager-add-form" class="form-grid">
          <div class="field"><label>Certification Title *</label><input name="title" value="${esc(editingItem?.title || "")}" required /></div>
          <div class="field"><label>Issuer *</label><input name="issuer" value="${esc(editingItem?.issuer || "")}" required placeholder="e.g. Coursera, AWS" /></div>
          <div class="field"><label>Date</label><input name="date" value="${esc(editingItem?.date || "")}" placeholder="2026" /></div>
          <div class="field"><label>Credential URL</label><input name="credentialUrl" value="${esc(editingItem?.credentialUrl || "")}" placeholder="https://..." /></div>
          <div class="field"><label>Details</label><textarea name="details" rows="2">${esc(editingItem?.details || "")}</textarea></div>
          <div class="form-actions-row">
            <button type="submit" class="btn btn-primary">${editingItem ? "Save Certification" : "+ Add Certification"}</button>
            ${editingItem ? `<button type="button" class="btn btn-outline" id="cancel-edit-btn">Cancel</button>` : ""}
          </div>
        </form>`,
      achievements: `
        <form id="manager-add-form" class="form-grid">
          <div class="field"><label>Achievement Title *</label><input name="title" value="${esc(editingItem?.title || "")}" required /></div>
          <div class="field"><label>Date</label><input name="date" value="${esc(editingItem?.date || "")}" placeholder="2026" /></div>
          <div class="field"><label>Description *</label><textarea name="description" rows="2" required>${esc(editingItem?.description || "")}</textarea></div>
          <div class="field"><label>Link (optional)</label><input name="link" value="${esc(editingItem?.link || "")}" placeholder="https://..." /></div>
          <div class="form-actions-row">
            <button type="submit" class="btn btn-primary">${editingItem ? "Save Achievement" : "+ Add Achievement"}</button>
            ${editingItem ? `<button type="button" class="btn btn-outline" id="cancel-edit-btn">Cancel</button>` : ""}
          </div>
        </form>`,
      clubs: `
        <form id="manager-add-form" class="form-grid">
          <div class="field"><label>Role *</label><input name="role" value="${esc(editingItem?.role || "")}" required placeholder="e.g. Technical Lead" /></div>
          <div class="field"><label>Organization / Club *</label><input name="organization" value="${esc(editingItem?.organization || "")}" required /></div>
          <div class="field"><label>Period</label><input name="period" value="${esc(editingItem?.period || "")}" placeholder="2025 – Present" /></div>
          <div class="field"><label>Description *</label><textarea name="description" rows="3" required>${esc(editingItem?.description || "")}</textarea></div>
          <div class="form-actions-row">
            <button type="submit" class="btn btn-primary">${editingItem ? "Save Club" : "+ Add Club Experience"}</button>
            ${editingItem ? `<button type="button" class="btn btn-outline" id="cancel-edit-btn">Cancel</button>` : ""}
          </div>
        </form>`,
      education: `
        <form id="manager-add-form" class="form-grid">
          <div class="field"><label>Degree / Program *</label><input name="degree" value="${esc(editingItem?.degree || "")}" required /></div>
          <div class="field"><label>Institution *</label><input name="institution" value="${esc(editingItem?.institution || "")}" required /></div>
          <div class="field"><label>Period</label><input name="period" value="${esc(editingItem?.period || "")}" placeholder="2023 – 2027" /></div>
          <div class="field"><label>Grade / GPA</label><input name="grade" value="${esc(editingItem?.grade || "")}" placeholder="8.8 CGPA" /></div>
          <div class="field"><label>Details / Coursework</label><textarea name="details" rows="2">${esc(editingItem?.details || "")}</textarea></div>
          <div class="form-actions-row">
            <button type="submit" class="btn btn-primary">${editingItem ? "Save Education" : "+ Add Education"}</button>
            ${editingItem ? `<button type="button" class="btn btn-outline" id="cancel-edit-btn">Cancel</button>` : ""}
          </div>
        </form>`,
      skills: `
        <form id="manager-add-form" class="form-grid">
          <div class="field"><label>Category *</label><input name="category" value="${esc(editingItem?.category || "")}" required placeholder="e.g. Cloud & DevOps" /></div>
          <div class="field"><label>Skills (comma-separated, optional "(Level)") *</label><input name="items" value="${esc((editingItem?.items || []).map((it) => typeof it === "string" ? it : (it.level ? `${it.name} (${it.level})` : it.name)).join(", "))}" required placeholder="Python (Hands-on), RAG (Project Exp)" /></div>
          <div class="form-actions-row">
            <button type="submit" class="btn btn-primary">${editingItem ? "Save Skill Group" : "+ Add Skill Group"}</button>
            ${editingItem ? `<button type="button" class="btn btn-outline" id="cancel-edit-btn">Cancel</button>` : ""}
          </div>
        </form>`,
      hobbies: `
        <form id="manager-add-form" class="form-grid">
          <div class="field"><label>Hobby Name *</label><input name="name" value="${esc(editingItem?.name || "")}" required /></div>
          <div class="field"><label>Emoji Icon</label><input name="icon" value="${esc(editingItem?.icon || "")}" placeholder="🎮" /></div>
          <div class="field"><label>Short Note</label><input name="note" value="${esc(editingItem?.note || "")}" placeholder="What you enjoy about it" /></div>
          <div class="form-actions-row">
            <button type="submit" class="btn btn-primary">${editingItem ? "Save Hobby" : "+ Add Hobby"}</button>
            ${editingItem ? `<button type="button" class="btn btn-outline" id="cancel-edit-btn">Cancel</button>` : ""}
          </div>
        </form>`,
      more: `
        <form id="manager-add-form" class="form-grid">
          <div class="field"><label>Title *</label><input name="title" value="${esc(editingItem?.title || "")}" required /></div>
          <div class="field"><label>Tag</label><input name="tag" value="${esc(editingItem?.tag || "")}" placeholder="e.g. Volunteering, Blog" /></div>
          <div class="field"><label>Description *</label><textarea name="description" rows="2" required>${esc(editingItem?.description || "")}</textarea></div>
          <div class="field"><label>Link (optional)</label><input name="link" value="${esc(editingItem?.link || "")}" placeholder="https://..." /></div>
          <div class="form-actions-row">
            <button type="submit" class="btn btn-primary">${submitLabel}</button>
            ${editingItem ? `<button type="button" class="btn btn-outline" id="cancel-edit-btn">Cancel</button>` : ""}
          </div>
        </form>`,
      profile: `
        <form id="manager-profile-form" class="form-grid">
          <div class="field"><label>Name</label><input name="name" value="${esc(state.profile.name)}" required /></div>
          <div class="field"><label>Navbar Initials</label><input name="initials" value="${esc(state.profile.initials || "")}" maxlength="3" /></div>
          <div class="field"><label>Role / Headline</label><input name="role" value="${esc(state.profile.role)}" /></div>
          <div class="field"><label>Tagline</label><input name="tagline" value="${esc(state.profile.tagline)}" /></div>
          <div class="field"><label>Location</label><input name="location" value="${esc(state.profile.location)}" /></div>
          <div class="field"><label>Phone</label><input name="phone" value="${esc(state.profile.phone || "")}" /></div>
          <div class="field"><label>Email</label><input name="email" value="${esc(state.profile.email)}" /></div>
          <div class="field"><label>GitHub URL</label><input name="github" value="${esc(state.profile.github)}" /></div>
          <div class="field"><label>LinkedIn URL</label><input name="linkedin" value="${esc(state.profile.linkedin)}" /></div>
          <div class="field"><label>Resume URL</label><input name="resumeUrl" value="${esc(state.profile.resumeUrl)}" /></div>
          <div class="field"><label>About Summary</label><textarea name="aboutSummary" rows="3">${esc(state.profile.about?.summary || "")}</textarea></div>
          <div class="field"><label>About Highlights (one per line)</label><textarea name="aboutHighlights" rows="3">${esc((state.profile.about?.highlights || []).join("\n"))}</textarea></div>
          <button type="submit" class="btn btn-primary">Save Profile</button>
        </form>`
    };

    formArea.innerHTML = forms[activeManagerTab] || "";

    if (activeManagerTab === "profile") {
      listArea.innerHTML = `<p class="card-text">Edit any profile or About section field on the left and click <strong>Save Profile</strong>. Changes appear immediately across the site.</p>`;
      document.getElementById("manager-profile-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        state.profile.name = fd.get("name").trim();
        state.profile.initials =
          fd.get("initials").trim() || state.profile.name.charAt(0).toUpperCase() || "P";
        state.profile.role = fd.get("role").trim();
        state.profile.tagline = fd.get("tagline").trim();
        state.profile.location = fd.get("location").trim();
        state.profile.phone = fd.get("phone").trim();
        state.profile.email = fd.get("email").trim();
        state.profile.github = fd.get("github").trim();
        state.profile.linkedin = fd.get("linkedin").trim();
        state.profile.resumeUrl = fd.get("resumeUrl").trim();
        state.profile.about = state.profile.about || { summary: "", highlights: [] };
        state.profile.about.summary = fd.get("aboutSummary").trim();
        state.profile.about.highlights = String(fd.get("aboutHighlights") || "")
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
        saveState();
        renderAll();
      });
      return;
    }

    listArea.innerHTML = items.length
      ? items
          .map((item, idx) => {
            const title = item.title || item.role || item.degree || item.category || item.name || "Item";
            const sub = item.category || item.issuer || item.organization || item.institution || item.date || item.period || "";
            return `
          <div class="manager-item-row">
            <div>
              <div class="manager-item-title">${esc(title)}</div>
              ${sub ? `<div class="manager-item-sub">${esc(sub)}</div>` : ""}
            </div>
            <div class="manager-item-actions">
              <button class="btn btn-sm btn-outline" data-edit-idx="${idx}">Edit</button>
              <button class="btn btn-sm btn-outline btn-danger" data-delete-idx="${idx}">Delete</button>
            </div>
          </div>`;
          })
          .join("")
      : `<p class="card-text">No items yet.</p>`;

    listArea.querySelectorAll("[data-edit-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        editingIndex = Number(btn.dataset.editIdx);
        renderManager();
      });
    });

    listArea.querySelectorAll("[data-delete-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.deleteIdx);
        state[activeManagerTab].splice(idx, 1);
        if (editingIndex === idx) editingIndex = null;
        else if (editingIndex !== null && editingIndex > idx) editingIndex -= 1;
        saveState();
        renderAll();
        renderManager();
      });
    });

    const cancelBtn = document.getElementById("cancel-edit-btn");
    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        editingIndex = null;
        renderManager();
      });
    }

    document.getElementById("manager-add-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const id = editingItem?.id || `${activeManagerTab}-${Date.now()}`;
      let entry;

      if (activeManagerTab === "projects") {
        entry = {
          id,
          title: fd.get("title").trim(),
          category: fd.get("category").trim() || "Project",
          shortDescription: fd.get("shortDescription").trim(),
          fullDescription: fd.get("fullDescription").trim() || fd.get("shortDescription").trim(),
          techStack: splitCsv(fd.get("techStack")),
          features: String(fd.get("features") || "")
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          githubUrl: fd.get("githubUrl").trim(),
          liveUrl: fd.get("liveUrl").trim(),
          imageUrl: fd.get("imageUrl").trim(),
          date: fd.get("date").trim()
        };
      } else if (activeManagerTab === "certifications") {
        entry = {
          id,
          title: fd.get("title").trim(),
          issuer: fd.get("issuer").trim(),
          date: fd.get("date").trim(),
          credentialUrl: fd.get("credentialUrl").trim(),
          details: fd.get("details").trim()
        };
      } else if (activeManagerTab === "achievements") {
        entry = {
          id,
          title: fd.get("title").trim(),
          date: fd.get("date").trim(),
          description: fd.get("description").trim(),
          link: fd.get("link").trim()
        };
      } else if (activeManagerTab === "clubs") {
        entry = {
          id,
          role: fd.get("role").trim(),
          organization: fd.get("organization").trim(),
          period: fd.get("period").trim(),
          description: fd.get("description").trim()
        };
      } else if (activeManagerTab === "education") {
        entry = {
          id,
          degree: fd.get("degree").trim(),
          institution: fd.get("institution").trim(),
          period: fd.get("period").trim(),
          grade: fd.get("grade").trim(),
          details: fd.get("details").trim()
        };
      } else if (activeManagerTab === "skills") {
        entry = {
          category: fd.get("category").trim(),
          items: splitCsv(fd.get("items")).map((raw) => {
            const m = raw.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
            return m ? { name: m[1].trim(), level: m[2].trim() } : raw;
          })
        };
      } else if (activeManagerTab === "hobbies") {
        entry = {
          name: fd.get("name").trim(),
          icon: fd.get("icon").trim() || "✨",
          note: fd.get("note").trim()
        };
      } else if (activeManagerTab === "more") {
        entry = {
          id,
          title: fd.get("title").trim(),
          tag: fd.get("tag").trim(),
          description: fd.get("description").trim(),
          link: fd.get("link").trim()
        };
      }

      if (entry) {
        state[activeManagerTab] = state[activeManagerTab] || [];
        if (editingIndex !== null) {
          state[activeManagerTab][editingIndex] = entry;
          editingIndex = null;
        } else {
          state[activeManagerTab].unshift(entry);
        }
        saveState();
        renderAll();
        renderManager();
      }
    });
  }

  /* 3D Card Tilt & Scroll Reveal */
  let revealObserver = null;

  function enhanceCards() {
    const cards = document.querySelectorAll(".card");
    if (!revealObserver && "IntersectionObserver" in window) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08 }
      );
    }

    cards.forEach((card) => {
      card.classList.add("reveal");
      if (revealObserver) {
        revealObserver.observe(card);
      } else {
        card.classList.add("visible");
      }

      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = "1";

      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-2px)`;
      });

      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  }

  /* 3D Interactive Hero Icosahedron */
  function initHero3D() {
    const canvas = document.getElementById("hero-3d-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;

    const phi = (1 + Math.sqrt(5)) / 2;
    const rawVerts = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
    ].map(([x, y, z]) => {
      const len = Math.hypot(x, y, z);
      return [x / len, y / len, z / len];
    });

    const edges = [
      [0, 11], [0, 5], [0, 1], [0, 7], [0, 10],
      [1, 5], [5, 11], [11, 10], [10, 7], [7, 1],
      [3, 9], [3, 4], [3, 2], [3, 6], [3, 8],
      [4, 9], [2, 4], [6, 2], [8, 6], [9, 8],
      [4, 5], [5, 9], [9, 1], [1, 8], [8, 7],
      [7, 6], [6, 10], [10, 2], [2, 11], [11, 4]
    ];

    let rotX = 0.4;
    let rotY = 0.2;
    let velX = 0.004;
    let velY = 0.007;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;

    canvas.addEventListener("pointerdown", (e) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });

    window.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      rotY += dx * 0.01;
      rotX += dy * 0.01;
      velY = dx * 0.002;
      velX = dy * 0.002;
    });

    window.addEventListener("pointerup", () => {
      isDragging = false;
    });

    function project([x, y, z]) {
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;

      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;

      const scale = 250 / (3.2 - z2);
      return {
        x: cx + x1 * scale,
        y: cy + y2 * scale,
        z: z2
      };
    }

    function frame() {
      if (document.hidden || (document.body.classList.contains("tree-mode") && window.innerWidth >= 900)) {
        setTimeout(() => requestAnimationFrame(frame), 300);
        return;
      }
      ctx.clearRect(0, 0, w, h);
      if (!isDragging) {
        rotX += velX;
        rotY += velY;
        velX = velX * 0.98 + 0.004 * 0.02;
        velY = velY * 0.98 + 0.007 * 0.02;
      }

      const pts = rawVerts.map(project);
      const isDark = document.documentElement.getAttribute("data-theme") !== "light";

      edges.forEach(([a, b]) => {
        const p1 = pts[a];
        const p2 = pts[b];
        const depth = (p1.z + p2.z) / 2;
        const alpha = Math.max(0.18, Math.min(0.9, (depth + 1.2) / 2.2));
        ctx.strokeStyle = isDark
          ? `rgba(129, 140, 248, ${alpha})`
          : `rgba(79, 70, 229, ${alpha})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      });

      pts.forEach((p) => {
        const r = Math.max(2.5, (p.z + 1.5) * 2.2);
        const alpha = Math.max(0.3, Math.min(1, (p.z + 1.2) / 2));
        ctx.fillStyle = isDark
          ? `rgba(199, 210, 254, ${alpha})`
          : `rgba(67, 56, 202, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      });

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  function downloadDataJs() {
    const content = `/**\n * Portfolio Data Configuration\n */\nwindow.PORTFOLIO_DATA = ${JSON.stringify(state, null, 2)};\n`;
    const blob = new Blob([content], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "data.js";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  /* =========================================================
     Interactive Tree Portfolio Engine
     ========================================================= */
  const SVG_NS = "http://www.w3.org/2000/svg";

  function svgEl(tag, attrs = {}, text = null) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    if (text !== null) el.textContent = text;
    return el;
  }

  function renderTreeHero() {
    const p = state.profile;
    const locEl = document.getElementById("tree-hero-location");
    const nameEl = document.getElementById("tree-hero-name");
    const roleEl = document.getElementById("tree-hero-role");
    const tagEl = document.getElementById("tree-hero-tagline");
    const linksEl = document.getElementById("tree-hero-links");
    if (!nameEl) return;

    locEl.textContent = p.location ? `📍 ${p.location}` : "📍 Portfolio";
    nameEl.textContent = p.name;
    roleEl.textContent = p.role;
    tagEl.textContent = p.tagline;

    const links = [];
    if (safeUrl(p.github)) {
      links.push(`<a class="btn btn-sm btn-primary" href="${esc(safeUrl(p.github))}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`);
    }
    if (safeUrl(p.linkedin)) {
      links.push(`<a class="btn btn-sm btn-outline" href="${esc(safeUrl(p.linkedin))}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>`);
    }
    if (safeUrl(p.medium)) {
      links.push(`<a class="btn btn-sm btn-outline" href="${esc(safeUrl(p.medium))}" target="_blank" rel="noopener noreferrer">Medium ↗</a>`);
    }
    if (p.email) {
      links.push(`<a class="btn btn-sm btn-outline" href="mailto:${esc(p.email)}">Email</a>`);
    }
    if (safeUrl(p.resumeUrl) && p.resumeUrl !== "#") {
      links.push(`<a class="btn btn-sm btn-outline" href="${esc(safeUrl(p.resumeUrl))}" target="_blank" rel="noopener noreferrer" download>Resume ⬇</a>`);
    }
    linksEl.innerHTML = links.join("");
  }

  function renderTreeCanopy() {
    const canopyLayer = document.getElementById("tree-canopy-layer");
    if (!canopyLayer) return;
    canopyLayer.innerHTML = "";

    const domains = getTreeDomains(state);
    domains.forEach((dom) => {
      const g = svgEl("g", {
        class: `canopy-limb ${activeTreeDomainId && activeTreeDomainId !== dom.id ? "dimmed" : ""}`,
        "data-domain-id": dom.id,
        tabindex: "0",
        role: "button",
        "aria-label": `Open ${dom.label} (${dom.items.length} items)`
      });

      const sway = svgEl("g", {
        class: dom.swayAlt ? "limb-sway-alt" : "limb-sway",
        style: `transform-origin: ${dom.joint[0]}px ${dom.joint[1]}px;`
      });

      const isPrimary = dom.id === "education" || dom.id === "projects" || dom.id === "skills";
      const c2 = dom.ctrl2 || dom.ctrl;
      const bough = svgEl("path", {
        d: createTaperedBoughPath(dom.joint, dom.ctrl, dom.tip, isPrimary ? 15 : 11, 3.2, c2),
        class: "limb-bough-filled"
      });

      const boughRidge = svgEl("path", {
        d: `M${dom.joint[0]},${dom.joint[1] - 3} C${dom.ctrl[0]},${dom.ctrl[1] - 4} ${c2[0]},${c2[1] - 4} ${dom.tip[0]},${dom.tip[1] - 2}`,
        class: "bough-highlight",
        "stroke-width": "3"
      });

      if (dom.hasVines) {
        const vx = (dom.ctrl[0] + c2[0]) / 2;
        const vy = (dom.ctrl[1] + c2[1]) / 2;
        sway.appendChild(
          svgEl("path", {
            d: `M${vx.toFixed(1)},${vy.toFixed(1)} Q${(vx - 8).toFixed(1)},${(vy + 45).toFixed(1)} ${(vx + 4).toFixed(1)},${(vy + 92).toFixed(1)}`,
            class: "aerial-vine"
          })
        );
      }

      // Forked wooden sub-twigs reaching into the foliage
      const twigLeft = svgEl("path", {
        d: createTaperedBoughPath(dom.ctrl, [(dom.ctrl[0] + dom.tip[0]) / 2 - 14, dom.tip[1] + 24], [dom.tip[0] - 58, dom.tip[1] + 4], 4.8, 1.4),
        class: "limb-bough-filled"
      });

      const twigRight = svgEl("path", {
        d: createTaperedBoughPath(dom.ctrl, [(dom.ctrl[0] + dom.tip[0]) / 2 + 14, dom.tip[1] + 24], [dom.tip[0] + 58, dom.tip[1] + 4], 4.8, 1.4),
        class: "limb-bough-filled"
      });

      const twigTop = svgEl("path", {
        d: createTaperedBoughPath(c2, [(c2[0] + dom.tip[0]) / 2, dom.tip[1] - 12], [dom.tip[0] + 6, dom.tip[1] - 38], 3.8, 1.2),
        class: "limb-bough-filled"
      });

      // Lightweight SVG canopy glow + 3 accent leaves (heavy 1000+ leaf detail is rendered on #cinematic-tree-canvas)
      const crown = svgEl("g", { class: "foliage-crown" });
      const [cx, cy] = dom.tip;

      crown.appendChild(
        svgEl("ellipse", { cx, cy, rx: 74, ry: 34, class: "foliage-lobe-deep", opacity: "0.18" })
      );

      [
        [cx - 54, cy - 12, 3],
        [cx + 52, cy - 14, 2.8],
        [cx + 4, cy - 38, 3.2]
      ].forEach(([bx, by, r]) => {
        crown.appendChild(
          svgEl("circle", { cx: bx, cy: by, r, class: "foliage-blossom" })
        );
      });

      const labelBg = svgEl("rect", {
        x: dom.tip[0] - 68,
        y: dom.tip[1] - 20,
        width: 136,
        height: 40,
        rx: 20,
        class: "canopy-label-bg"
      });

      const titleText = svgEl(
        "text",
        { x: dom.tip[0], y: dom.tip[1] - 2, "text-anchor": "middle", class: "canopy-label-text" },
        dom.label
      );

      const countText = svgEl(
        "text",
        { x: dom.tip[0], y: dom.tip[1] + 13, "text-anchor": "middle", class: "canopy-count-text" },
        `${dom.items.length} ${dom.items.length === 1 ? "item" : "items"}`
      );

      sway.append(bough, boughRidge, twigLeft, twigRight, twigTop, crown, labelBg, titleText, countText);
      g.appendChild(sway);

      g.addEventListener("click", () => zoomToDomain(dom.id));
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          zoomToDomain(dom.id);
        }
      });

      canopyLayer.appendChild(g);
    });
  }

  const camState = { tx: 0, ty: 0, scale: 1, baseTx: 0, baseTy: 0, baseScale: 1 };

  function applyCameraTransform() {
    const camera = document.getElementById("tree-camera");
    const resetLabel = document.getElementById("main-zoom-reset");
    if (resetLabel) {
      resetLabel.textContent = `${Math.round(camState.scale * 100)}%`;
    }
    if (!camera) return;
    const isDefault =
      !activeTreeDomainId &&
      Math.abs(camState.tx) < 0.5 &&
      Math.abs(camState.ty) < 0.5 &&
      Math.abs(camState.scale - 1) < 0.01;
    if (isDefault) {
      camera.style.transform = "";
      camera.classList.remove("zoomed");
      return;
    }
    camera.classList.toggle("zoomed", !!activeTreeDomainId);
    camera.style.transform = `translate(${camState.tx.toFixed(1)}px, ${camState.ty.toFixed(1)}px) scale(${camState.scale})`;
  }

  function renderBranchesForDomain(dom) {
    const layer = document.getElementById("dynamic-branches-layer");
    if (!layer) return { focusX: dom.tip[0], focusY: dom.tip[1], boxW: 240, boxH: 180 };
    layer.innerHTML = "";

    const layout = computeSmartBranchLayout(dom);
    if (!layout.branches.length) {
      return { focusX: layout.focusX, focusY: layout.focusY, boxW: layout.boxW, boxH: layout.boxH };
    }

    layout.branches.forEach(({ item, index: i, branchLength, start, ctrl, end, leafPlacements }) => {
      const dashLen = Math.ceil(branchLength + 80);
      const path = svgEl("path", {
        d: `M${start[0]},${start[1]} Q${ctrl[0].toFixed(1)},${ctrl[1].toFixed(1)} ${end[0].toFixed(1)},${end[1].toFixed(1)}`,
        class: "proc-branch",
        "stroke-dasharray": String(dashLen),
        "stroke-dashoffset": String(dashLen),
        style: `animation-delay: ${i * 60}ms;`
      });
      path.addEventListener("click", () => openDetailModal(item, dom.label));
      layer.appendChild(path);

      // Smart-spaced leaves along the branch curve
      leafPlacements.forEach(({ shortLeaf, lx, ly, side, pillW, pillX, pillY }, lIdx) => {
        const leafGroup = svgEl("g", {
          class: "leaf-node",
          transform: `translate(${lx.toFixed(1)}, ${ly.toFixed(1)})`
        });

        const leafPop = svgEl("g", {
          class: "leaf-pop-inner",
          style: `animation-delay: ${180 + i * 70 + lIdx * 45}ms;`
        });

        const leafRot = `rotate(${side * 32 - 16})`;
        const leafPath = svgEl("path", {
          d: "M0,0 C9,-12 24,-12 34,0 C24,12 9,12 0,0 Z",
          class: "leaf-shape",
          transform: leafRot
        });

        const leafVein = svgEl("path", {
          d: "M2,0 Q16,-1 31,0 M12,0 L17,-5 M18,0 L23,5",
          class: "leaf-vein",
          transform: leafRot
        });

        const leafBg = svgEl("rect", {
          x: pillX,
          y: pillY,
          width: pillW,
          height: 18,
          rx: 9,
          class: "leaf-pill-bg"
        });

        const leafLabel = svgEl(
          "text",
          {
            x: pillX + pillW / 2,
            y: pillY + 12.5,
            "text-anchor": "middle",
            class: "leaf-pill-text"
          },
          shortLeaf
        );

        leafPop.append(leafPath, leafVein, leafBg, leafLabel);
        leafGroup.appendChild(leafPop);
        leafGroup.addEventListener("click", (e) => {
          e.stopPropagation();
          openDetailModal(item, dom.label);
        });
        layer.appendChild(leafGroup);
      });

      // One Large Main Leaf at the Branch Tip with One-Word Keyword + Key Context
      const shortTitle = getLeafKeyword(item, dom.id);
      const rawNote = item.leafNote || item.date || item.category || "";
      const shortNote = rawNote.length > 22 ? `${rawNote.slice(0, 21)}…` : rawNote;
      const halfW = Math.max(70, Math.max(shortTitle.length * 4.2, shortNote.length * 3.3) + 22);
      const halfH = shortNote ? 27 : 22;

      const bigLeafGroup = svgEl("g", {
        class: "big-leaf-node",
        transform: `translate(${end[0].toFixed(1)}, ${end[1].toFixed(1)})`
      });

      const bigLeafPop = svgEl("g", {
        class: "leaf-pop-inner",
        style: `animation-delay: ${120 + i * 70}ms;`
      });

      const bigLeafShape = svgEl("path", {
        d: `M-${halfW},0 C-${halfW * 0.52},-${halfH * 1.45} ${halfW * 0.52},-${halfH * 1.45} ${halfW},0 C${halfW * 0.52},${halfH * 1.45} -${halfW * 0.52},${halfH * 1.45} -${halfW},0 Z`,
        class: "big-leaf-shape"
      });

      const bigLeafVein = svgEl("path", {
        d: `M-${halfW - 8},0 Q0,-3 ${halfW - 8},0`,
        class: "big-leaf-vein"
      });

      const bigTitle = svgEl(
        "text",
        {
          x: 0,
          y: shortNote ? -4 : 4,
          "text-anchor": "middle",
          class: "big-leaf-title"
        },
        shortTitle
      );

      bigLeafPop.append(bigLeafShape, bigLeafVein, bigTitle);
      if (shortNote) {
        const bigSub = svgEl(
          "text",
          { x: 0, y: 11, "text-anchor": "middle", class: "big-leaf-sub" },
          shortNote
        );
        bigLeafPop.appendChild(bigSub);
      }

      bigLeafGroup.appendChild(bigLeafPop);
      bigLeafGroup.addEventListener("click", (e) => {
        e.stopPropagation();
        openDetailModal(item, dom.label);
      });
      layer.appendChild(bigLeafGroup);
    });

    return {
      focusX: layout.focusX,
      focusY: layout.focusY,
      boxW: layout.boxW,
      boxH: layout.boxH
    };
  }

  function renderZoomBranchPanel(dom) {
    const panel = document.getElementById("zoom-branch-panel");
    const titleEl = document.getElementById("zoom-panel-title");
    const listEl = document.getElementById("zoom-panel-list");
    if (!panel || !titleEl || !listEl) return;

    titleEl.textContent = `${dom.label} (${dom.items.length})`;
    listEl.innerHTML = (dom.items || [])
      .map(
        (item, idx) => `
      <div class="zoom-branch-card" data-branch-idx="${idx}">
        <div class="zoom-branch-title">${esc(item.title)}</div>
        ${item.date ? `<div class="zoom-branch-sub">${esc(item.date)}</div>` : ""}
        ${
          (item.leaves || []).length
            ? `<div class="zoom-leaf-row">
                ${item.leaves
                  .map((leaf) => `<span class="zoom-leaf-pill">${esc(leaf)}</span>`)
                  .join("")}
               </div>`
            : ""
        }
      </div>`
      )
      .join("");

    listEl.querySelectorAll("[data-branch-idx]").forEach((card) => {
      card.addEventListener("click", () => {
        const item = dom.items[Number(card.dataset.branchIdx)];
        if (item) openDetailModal(item, dom.label);
      });
    });

    panel.classList.add("visible");
    panel.setAttribute("aria-hidden", "false");
  }

  function zoomToDomain(domainId) {
    const dom = getTreeDomains(state).find((d) => d.id === domainId);
    if (!dom) return;

    activeTreeDomainId = domainId;
    const { focusX, focusY, boxW = 480, boxH = 420 } = renderBranchesForDomain(dom);

    const wrap = document.getElementById("tree-camera-wrap");
    const wrapW = wrap ? wrap.clientWidth : window.innerWidth;
    const wrapH = wrap ? wrap.clientHeight : window.innerHeight - 64;
    const svgScale = Math.min(wrapW / 1200, wrapH / 760) || 1;
    const isStacked = window.innerWidth <= 960;
    const availW = isStacked ? Math.max(260, wrapW - 40) : Math.max(360, wrapW - 380);
    const availH = isStacked ? Math.max(220, wrapH * 0.56) : Math.max(320, wrapH - 120);
    const fitScale = Math.min(availW / (boxW * svgScale), availH / (boxH * svgScale));
    const targetScale = Math.max(0.65, Math.min(1.18, fitScale));

    // Offset left on desktop for right-side panel; shift up on tablet/mobile for bottom-sheet panel
    const tx = (600 - focusX) * svgScale * targetScale - (isStacked ? 0 : 95);
    const ty = (380 - focusY) * svgScale * targetScale + (isStacked ? -wrapH * 0.14 : 12);

    camState.baseTx = tx;
    camState.baseTy = ty;
    camState.baseScale = targetScale;
    camState.tx = tx;
    camState.ty = ty;
    camState.scale = targetScale;
    applyCameraTransform();

    document.querySelectorAll(".canopy-limb").forEach((el) => {
      el.classList.toggle("dimmed", el.dataset.domainId !== domainId);
    });

    const navPill = document.getElementById("tree-nav-pill");
    const crumb = document.getElementById("tree-breadcrumb");
    const heroCard = document.getElementById("tree-hero-card");
    if (navPill && crumb) {
      crumb.textContent = `Tree / ${dom.label}`;
      navPill.classList.add("visible");
      navPill.setAttribute("aria-hidden", "false");
    }
    if (heroCard) heroCard.classList.add("compact-hidden");

    renderZoomBranchPanel(dom);
  }

  function resetTreeCamera() {
    activeTreeDomainId = null;
    camState.tx = 0;
    camState.ty = 0;
    camState.scale = 1;
    applyCameraTransform();

    document.querySelectorAll(".canopy-limb").forEach((el) => el.classList.remove("dimmed"));
    const layer = document.getElementById("dynamic-branches-layer");
    if (layer) layer.innerHTML = "";

    const navPill = document.getElementById("tree-nav-pill");
    const heroCard = document.getElementById("tree-hero-card");
    const panel = document.getElementById("zoom-branch-panel");
    if (navPill) {
      navPill.classList.remove("visible");
      navPill.setAttribute("aria-hidden", "true");
    }
    if (panel) {
      panel.classList.remove("visible");
      panel.setAttribute("aria-hidden", "true");
    }
    if (heroCard) heroCard.classList.remove("compact-hidden");
  }

  function openDetailModal(item, domainLabel) {
    setModalPreview(item.details?.imageUrl, item.title);
    document.getElementById("modal-project-category").textContent = item.category || domainLabel;
    document.getElementById("modal-project-title").textContent = item.title;
    document.getElementById("modal-project-date").textContent = item.date ? `Period / Year: ${item.date}` : "";
    document.getElementById("modal-project-desc").textContent = item.details?.summary || "";

    const probWrap = document.getElementById("modal-project-problem-wrap");
    if (probWrap) {
      probWrap.style.display = item.details?.problem ? "block" : "none";
      document.getElementById("modal-project-problem").textContent = item.details?.problem || "";
    }
    const contribWrap = document.getElementById("modal-project-contribution-wrap");
    if (contribWrap) {
      contribWrap.style.display = item.details?.contribution ? "block" : "none";
      document.getElementById("modal-project-contribution").textContent = item.details?.contribution || "";
    }
    const verWrap = document.getElementById("modal-project-verification-wrap");
    if (verWrap) {
      verWrap.style.display = item.details?.verification ? "block" : "none";
      document.getElementById("modal-project-verification").textContent = item.details?.verification || "";
    }

    const featuresWrap = document.getElementById("modal-project-features-wrap");
    const highlights = item.details?.highlights || [];
    featuresWrap.style.display = highlights.length ? "block" : "none";
    document.getElementById("modal-project-features").innerHTML = highlights
      .map((f) => `<li>${esc(f)}</li>`)
      .join("");

    const tags = (item.details?.techStack && item.details.techStack.length)
      ? item.details.techStack
      : (item.leaves || []);
    document.getElementById("modal-project-tech").innerHTML = tags
      .map((t) => `<span class="pill">${esc(t)}</span>`)
      .join("");

    const links = [];
    const gh = safeUrl(item.details?.links?.githubUrl);
    const live = safeUrl(item.details?.links?.liveUrl);
    if (gh) {
      links.push(`<a class="btn btn-primary" href="${esc(gh)}" target="_blank" rel="noopener noreferrer">View on GitHub ↗</a>`);
    }
    if (live) {
      links.push(`<a class="btn btn-outline" href="${esc(live)}" target="_blank" rel="noopener noreferrer">Open Link ↗</a>`);
    }
    document.getElementById("modal-project-links").innerHTML =
      links.join("") || `<span class="card-meta">${esc(domainLabel)}</span>`;

    projectModal.classList.add("open");
    projectModal.setAttribute("aria-hidden", "false");
  }

  /* Contact Roots Quick-Copy Card */
  function renderContactRoots() {
    const list = document.getElementById("contact-roots-list");
    if (!list) return;
    const p = state.profile || {};
    const liUrl = safeUrl(p.linkedin);
    const liId = liUrl ? liUrl.replace(/\/+$/, "").split("/").pop() : "";

    const rows = [
      p.phone ? { label: "Phone", val: p.phone, copy: p.phone } : null,
      liId ? { label: "LinkedIn ID", val: liId, copy: liUrl || liId } : null,
      p.email ? { label: "Email", val: p.email, copy: p.email } : null,
      safeUrl(p.medium) ? { label: "Medium", val: "@sharmadevansh0606", copy: safeUrl(p.medium) } : null,
      safeUrl(p.instagram) ? { label: "Instagram", val: "@devansh906831", copy: safeUrl(p.instagram) } : null,
      p.location ? { label: "Location", val: p.location, copy: p.location } : null
    ].filter(Boolean);

    list.innerHTML = rows
      .map(
        (r, idx) => `
      <div class="contact-copy-row">
        <div class="contact-copy-meta">
          <div class="contact-copy-label">${esc(r.label)}</div>
          <div class="contact-copy-val">${esc(r.val)}</div>
        </div>
        <button class="btn btn-sm btn-outline" data-copy-idx="${idx}">Copy</button>
      </div>`
      )
      .join("");

    list.querySelectorAll("[data-copy-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const row = rows[Number(btn.dataset.copyIdx)];
        if (navigator.clipboard && row) {
          navigator.clipboard.writeText(row.copy).catch(() => {});
        }
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.textContent = "Copy";
        }, 1200);
      });
    });
  }

  function toggleContactRoots(forceOpen = null) {
    const card = document.getElementById("contact-roots-card");
    if (!card) return;
    const willOpen = forceOpen !== null ? forceOpen : !card.classList.contains("open");
    card.classList.toggle("open", willOpen);
    card.setAttribute("aria-hidden", willOpen ? "false" : "true");
  }

  /* Prebuilt Visual Assets for Canvas Polishing */
  const TREE_ASSETS = {
    meadow: { img: new Image(), ready: false },
    bark: { img: new Image(), ready: false },
    foliage: { img: new Image(), ready: false }
  };

  function preloadTreeAssets() {
    TREE_ASSETS.meadow.img.onload = () => {
      TREE_ASSETS.meadow.ready = true;
    };
    TREE_ASSETS.meadow.img.src = "assets/meadow-backdrop.jpg";

    TREE_ASSETS.bark.img.onload = () => {
      TREE_ASSETS.bark.ready = true;
      renderCinematicTree();
    };
    TREE_ASSETS.bark.img.src = "assets/bark-texture.jpg";

    TREE_ASSETS.foliage.img.onload = () => {
      TREE_ASSETS.foliage.ready = true;
      renderCinematicTree();
    };
    TREE_ASSETS.foliage.img.src = "assets/foliage-cluster.png";
  }
  preloadTreeAssets();

  /* Layer 1: Ambient Sky & Falling Leaves Canvas */
  function initSkyCanvas() {
    const canvas = document.getElementById("sky-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    function resize() {
      canvas.width = canvas.offsetWidth || window.innerWidth;
      canvas.height = canvas.offsetHeight || window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    let pointerX = 0;
    let pointerY = 0;
    window.addEventListener("pointermove", (e) => {
      pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 18;
      pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 10;
    }, { passive: true });

    const fireflies = Array.from({ length: 18 }, () => ({
      x: Math.random(),
      y: 0.52 + Math.random() * 0.42,
      r: 1.5 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
      vx: (Math.random() - 0.5) * 0.0005,
      vy: (Math.random() - 0.5) * 0.0004
    }));

    const leaves = Array.from({ length: 16 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: 6 + Math.random() * 6,
      speedY: 0.85 + Math.random() * 1.15,
      speedX: 0.45 + Math.random() * 0.75,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2
    }));

    const stars = Array.from({ length: 24 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.65,
      r: 0.8 + Math.random() * 1.4,
      twinkle: Math.random() * Math.PI * 2
    }));

    const clouds = Array.from({ length: 4 }, (_, idx) => ({
      x: (idx * canvas.width) / 3.2,
      y: 45 + (idx % 3) * 58,
      scale: 0.78 + (idx % 3) * 0.24,
      speed: 0.28 + (idx % 3) * 0.14
    }));

    function drawCloud(c) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.arc(28, -8, 32, 0, Math.PI * 2);
      ctx.arc(62, -2, 24, 0, Math.PI * 2);
      ctx.arc(82, 8, 18, 0, Math.PI * 2);
      ctx.arc(-22, 8, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    let lastTick = 0;
    function draw(now = 0) {
      if (document.hidden || document.body.classList.contains("classic-mode")) {
        setTimeout(() => requestAnimationFrame(draw), 300);
        return;
      }
      if (now - lastTick < 32) {
        requestAnimationFrame(draw);
        return;
      }
      lastTick = now;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const isDark = document.documentElement.getAttribute("data-theme") !== "light";

      // Draw Prebuilt Meadow & Distant Forest Backdrop with Subtle Parallax
      if (TREE_ASSETS.meadow.ready) {
        const img = TREE_ASSETS.meadow.img;
        const pad = 26;
        const targetW = canvas.width + pad * 2;
        const targetH = canvas.height + pad * 2;
        const scale = Math.max(targetW / img.width, targetH / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const drawX = (canvas.width - drawW) / 2 - pointerX;
        const drawY = (canvas.height - drawH) / 2 - pointerY;
        ctx.save();
        ctx.globalAlpha = isDark ? 0.52 : 0.88;
        ctx.drawImage(img, drawX, drawY, drawW, drawH);
        ctx.restore();

        if (isDark) {
          ctx.fillStyle = "rgba(8, 15, 36, 0.62)";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else {
          const mistGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
          mistGrad.addColorStop(0, "rgba(186, 230, 253, 0.18)");
          mistGrad.addColorStop(0.65, "rgba(255, 255, 255, 0)");
          mistGrad.addColorStop(1, "rgba(22, 101, 52, 0.12)");
          ctx.fillStyle = mistGrad;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      }

      if (isDark) {
        // Moonlight glow on right + twinkling stars + meadow fireflies
        const orbX = canvas.width * 0.82;
        const orbY = canvas.height * 0.16;
        const orbGrad = ctx.createRadialGradient(orbX, orbY, 6, orbX, orbY, 170);
        orbGrad.addColorStop(0, "rgba(199, 210, 254, 0.42)");
        orbGrad.addColorStop(0.35, "rgba(99, 102, 241, 0.16)");
        orbGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(orbX, orbY, 170, 0, Math.PI * 2);
        ctx.fill();

        stars.forEach((s) => {
          s.twinkle += 0.025;
          const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(s.twinkle));
          ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(s.x * canvas.width, s.y * canvas.height, s.r, 0, Math.PI * 2);
          ctx.fill();
        });

        fireflies.forEach((f) => {
          f.phase += 0.04;
          f.x = (f.x + f.vx + 1) % 1;
          f.y = Math.max(0.45, Math.min(0.95, f.y + f.vy));
          const glow = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(f.phase));
          const fx = f.x * canvas.width;
          const fy = f.y * canvas.height;
          ctx.fillStyle = `rgba(167, 243, 208, ${glow.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(fx, fy, f.r, 0, Math.PI * 2);
          ctx.fill();
        });
      } else {
        // Warm sunbeams radiating from top-left Sun + drifting clouds
        const sunGrad = ctx.createRadialGradient(180, 175, 40, 180, 175, 420);
        sunGrad.addColorStop(0, "rgba(253, 224, 71, 0.38)");
        sunGrad.addColorStop(0.45, "rgba(253, 224, 71, 0.12)");
        sunGrad.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(180, 175, 420, 0, Math.PI * 2);
        ctx.fill();

        clouds.forEach((c) => {
          c.x += c.speed;
          if (c.x > canvas.width + 130) c.x = -130;
          drawCloud(c);
        });
      }

      leaves.forEach((leaf) => {
        leaf.y += leaf.speedY;
        leaf.phase += 0.02;
        leaf.x += leaf.speedX + Math.sin(leaf.phase) * 0.55;
        leaf.rot += 0.015;

        if (leaf.y > canvas.height + 16) {
          leaf.y = -16;
          leaf.x = Math.random() * canvas.width;
        }
        if (leaf.x > canvas.width + 16) leaf.x = -16;

        ctx.save();
        ctx.translate(leaf.x, leaf.y);
        ctx.rotate(leaf.rot);
        ctx.fillStyle = isDark
          ? "rgba(52, 211, 153, 0.34)"
          : "rgba(22, 163, 74, 0.42)";
        ctx.beginPath();
        ctx.moveTo(-leaf.size, 0);
        ctx.quadraticCurveTo(0, -leaf.size * 0.72, leaf.size, 0);
        ctx.quadraticCurveTo(0, leaf.size * 0.72, -leaf.size, 0);
        ctx.fill();

        ctx.strokeStyle = isDark
          ? "rgba(167, 243, 208, 0.4)"
          : "rgba(20, 83, 45, 0.35)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-leaf.size * 0.8, 0);
        ctx.lineTo(leaf.size * 0.8, 0);
        ctx.stroke();
        ctx.restore();
      });

      requestAnimationFrame(draw);
    }

    requestAnimationFrame(draw);
  }

  let manualViewOverride = false;

  /* View Mode (Tree Mode on Desktop/Tablet, Classic List Default on Phones) */
  function initViewMode() {
    const saved = localStorage.getItem(VIEW_KEY);
    if (saved) manualViewOverride = true;
    const defaultMode = window.innerWidth < 768 ? "classic" : "tree";
    applyViewMode(saved || defaultMode, false);
  }

  function applyViewMode(mode, persist = true) {
    const isClassic = mode === "classic";
    document.body.classList.toggle("classic-mode", isClassic);
    document.body.classList.toggle("tree-mode", !isClassic);
    const btn = document.getElementById("view-toggle-btn");
    if (btn) {
      btn.textContent = isClassic ? "🌳 Tree View" : "☰ Classic View";
    }
    if (persist) {
      localStorage.setItem(VIEW_KEY, mode);
    }
  }

  /* Theme */
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || "light";
    applyTheme(saved);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    document.getElementById("theme-icon").textContent = theme === "dark" ? "☀️" : "🌙";
    localStorage.setItem(THEME_KEY, theme);
    renderCinematicTree();
  }

  /* =========================================================
     Cinematic 3D-Shaded Recursive Fractal Tree Renderer
     ========================================================= */
  function renderCinematicTree() {
    const canvas = document.getElementById("cinematic-tree-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = 1200;
    const H = 760;
    const isDark = document.documentElement.getAttribute("data-theme") !== "light";

    ctx.clearRect(0, 0, W, H);

    // Deterministic PRNG for consistent cinematic forest & foliage
    let seed = 18062026;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    // 1. Volumetric God-Rays / Moonlight Shafts
    ctx.save();
    const rayColor = isDark ? "199, 210, 254" : "254, 240, 138";
    const rayAlpha = isDark ? 0.055 : 0.16;
    [
      [120, 40, 480, 720, 150],
      [150, 60, 720, 720, 190],
      [180, 80, 980, 710, 140]
    ].forEach(([sx, sy, ex, ey, spread]) => {
      const grad = ctx.createLinearGradient(sx, sy, ex, ey);
      grad.addColorStop(0, `rgba(${rayColor}, ${rayAlpha})`);
      grad.addColorStop(0.65, `rgba(${rayColor}, ${(rayAlpha * 0.4).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rayColor}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(sx - 30, sy);
      ctx.lineTo(sx + 50, sy);
      ctx.lineTo(ex + spread, ey);
      ctx.lineTo(ex - spread, ey);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();

    // 2. Atmospheric Mid-Ground Forest Silhouettes (Depth-of-Field Framing)
    ctx.save();
    ctx.fillStyle = isDark ? "rgba(6, 40, 32, 0.42)" : "rgba(21, 128, 61, 0.22)";
    [
      [85, 680, 18, 290],
      [155, 675, 14, 240],
      [1045, 675, 16, 260],
      [1115, 682, 22, 310]
    ].forEach(([tx, ty, w, h]) => {
      ctx.beginPath();
      ctx.moveTo(tx - w, ty);
      ctx.quadraticCurveTo(tx - w * 0.4, ty - h * 0.5, tx - w * 0.25, ty - h);
      ctx.lineTo(tx + w * 0.25, ty - h);
      ctx.quadraticCurveTo(tx + w * 0.4, ty - h * 0.5, tx + w, ty);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.arc(tx, ty - h, 85, 0, Math.PI * 2);
      ctx.arc(tx - 45, ty - h + 25, 62, 0, Math.PI * 2);
      ctx.arc(tx + 45, ty - h + 25, 62, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    const barkPattern = TREE_ASSETS.bark.ready
      ? ctx.createPattern(TREE_ASSETS.bark.img, "repeat")
      : null;

    // Helper: Draw a 3D cylindrically-shaded organic bark segment with prebuilt bark texture
    function drawShadedSegment(x1, y1, x2, y2, w1, w2) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const mx = (x1 + x2) / 2 + nx * (rand() - 0.5) * len * 0.14;
      const my = (y1 + y2) / 2 + ny * (rand() - 0.5) * len * 0.14;

      const grad = ctx.createLinearGradient(
        x1 - nx * w1,
        y1 - ny * w1,
        x1 + nx * w1,
        y1 + ny * w1
      );
      if (isDark) {
        grad.addColorStop(0, "#1f1510");
        grad.addColorStop(0.35, "#3e271c");
        grad.addColorStop(0.65, "#5c3d2e");
        grad.addColorStop(1, "#180f0b");
      } else {
        grad.addColorStop(0, "#432818");
        grad.addColorStop(0.32, "#7f5539");
        grad.addColorStop(0.62, "#c89f78");
        grad.addColorStop(0.85, "#6f452c");
        grad.addColorStop(1, "#3b2114");
      }

      ctx.beginPath();
      ctx.moveTo(x1 + nx * w1, y1 + ny * w1);
      ctx.quadraticCurveTo(mx + nx * ((w1 + w2) / 2), my + ny * ((w1 + w2) / 2), x2 + nx * w2, y2 + ny * w2);
      ctx.lineTo(x2 - nx * w2, y2 - ny * w2);
      ctx.quadraticCurveTo(mx - nx * ((w1 + w2) / 2), my - ny * ((w1 + w2) / 2), x1 - nx * w1, y1 - ny * w1);
      ctx.closePath();

      ctx.fillStyle = grad;
      ctx.fill();

      if (barkPattern) {
        ctx.save();
        ctx.globalAlpha = isDark ? 0.34 : 0.48;
        ctx.globalCompositeOperation = "multiply";
        ctx.fillStyle = barkPattern;
        ctx.fill();
        ctx.restore();
      }
    }

    const leafClusterQueue = [];

    function growFractalLimb(x, y, angle, length, width, depth) {
      const endX = x + Math.cos(angle) * length;
      const endY = y + Math.sin(angle) * length;
      const nextW = Math.max(1.2, width * 0.68);
      drawShadedSegment(x, y, endX, endY, width, nextW);

      if (depth <= 1) {
        leafClusterQueue.push({ x: endX, y: endY, r: 24 + rand() * 22 });
        return;
      }

      if (depth <= 3) {
        leafClusterQueue.push({ x: endX, y: endY, r: 18 + rand() * 16 });
      }

      const spread = 0.38 + rand() * 0.22;
      growFractalLimb(endX, endY, angle - spread, length * (0.72 + rand() * 0.1), nextW, depth - 1);
      growFractalLimb(endX, endY, angle + spread, length * (0.72 + rand() * 0.1), nextW, depth - 1);
      if (depth >= 3 && rand() > 0.45) {
        growFractalLimb(endX, endY, angle + (rand() - 0.5) * 0.2, length * 0.66, nextW * 0.85, depth - 2);
      }
    }

    // 3. Recursive 3D Fractal Canopy Limbs branching from the 7 domain boughs
    const domains = getTreeDomains(state);
    domains.forEach((dom) => {
      const dx = dom.tip[0] - dom.joint[0];
      const dy = dom.tip[1] - dom.joint[1];
      const baseAngle = Math.atan2(dy, dx);
      growFractalLimb(dom.tip[0], dom.tip[1], baseAngle - 0.35, 58, 5.5, 4);
      growFractalLimb(dom.tip[0], dom.tip[1], baseAngle + 0.35, 58, 5.5, 4);
      growFractalLimb(dom.tip[0], dom.tip[1], baseAngle, 64, 6.0, 4);
    });

    // Extra lush crown clusters around each domain tip
    domains.forEach((dom) => {
      for (let i = 0; i < 9; i += 1) {
        const ang = (i / 9) * Math.PI * 2;
        leafClusterQueue.push({
          x: dom.tip[0] + Math.cos(ang) * (35 + rand() * 48),
          y: dom.tip[1] + Math.sin(ang) * (18 + rand() * 28),
          r: 22 + rand() * 20
        });
      }
    });

    // 4. Render Lush Foliage Canopy (Prebuilt Botanical Sprite + 3-Tier Depth Fallback)
    if (TREE_ASSETS.foliage.ready) {
      const sprite = TREE_ASSETS.foliage.img;
      leafClusterQueue.forEach((c, idx) => {
        const size = c.r * 3.1;
        const rot = (rand() - 0.5) * 0.9;
        const flip = idx % 2 === 0 ? 1 : -1;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(rot);
        ctx.scale(flip, 1);
        ctx.globalAlpha = isDark ? 0.62 : 0.9;
        ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
        ctx.restore();
      });
    } else {
      const tiers = isDark
        ? [
            { fill: "rgba(4, 47, 46, 0.85)", count: 5, dy: 8 },
            { fill: "rgba(16, 185, 129, 0.55)", count: 4, dy: 0 },
            { fill: "rgba(110, 231, 183, 0.42)", count: 3, dy: -8 }
          ]
        : [
            { fill: "rgba(5, 46, 22, 0.78)", count: 5, dy: 8 },
            { fill: "rgba(21, 128, 61, 0.82)", count: 4, dy: 0 },
            { fill: "rgba(163, 230, 53, 0.76)", count: 3, dy: -9 }
          ];

      tiers.forEach((tier) => {
        ctx.fillStyle = tier.fill;
        leafClusterQueue.forEach((c) => {
          for (let i = 0; i < tier.count; i += 1) {
            const lx = c.x + (rand() - 0.5) * c.r * 1.45;
            const ly = c.y + tier.dy + (rand() - 0.5) * c.r * 0.95;
            const rot = rand() * Math.PI * 2;
            const ls = 5.5 + rand() * 5.5;
            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate(rot);
            ctx.beginPath();
            ctx.moveTo(-ls, 0);
            ctx.quadraticCurveTo(0, -ls * 0.68, ls, 0);
            ctx.quadraticCurveTo(0, ls * 0.68, -ls, 0);
            ctx.fill();
            ctx.restore();
          }
        });
      });
    }

    // 5. Dappled Golden Sunlight Speckles in Canopy
    ctx.fillStyle = isDark ? "rgba(167, 243, 208, 0.35)" : "rgba(254, 240, 138, 0.48)";
    for (let i = 0; i < 45; i += 1) {
      const c = leafClusterQueue[Math.floor(rand() * leafClusterQueue.length)];
      if (!c) continue;
      ctx.beginPath();
      ctx.arc(c.x + (rand() - 0.5) * 40, c.y - 10 + (rand() - 0.5) * 26, 1.5 + rand() * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* Event Wiring */
  const viewToggleBtn = document.getElementById("view-toggle-btn");
  if (viewToggleBtn) {
    viewToggleBtn.addEventListener("click", () => {
      manualViewOverride = true;
      const isClassic = document.body.classList.contains("classic-mode");
      applyViewMode(isClassic ? "tree" : "classic", true);
    });
  }

  const backToTreeBtn = document.getElementById("back-to-tree-btn");
  if (backToTreeBtn) {
    backToTreeBtn.addEventListener("click", resetTreeCamera);
  }

  const recenterTreeBtn = document.getElementById("recenter-tree-btn");
  if (recenterTreeBtn) {
    recenterTreeBtn.addEventListener("click", () => {
      if (!activeTreeDomainId) return;
      camState.tx = camState.baseTx;
      camState.ty = camState.baseTy;
      camState.scale = camState.baseScale;
      applyCameraTransform();
    });
  }

  const zoomInBtn = document.getElementById("zoom-in-btn");
  if (zoomInBtn) {
    zoomInBtn.addEventListener("click", () => {
      if (!activeTreeDomainId) return;
      camState.scale = Math.min(2.2, +(camState.scale + 0.18).toFixed(2));
      applyCameraTransform();
    });
  }

  const zoomOutBtn = document.getElementById("zoom-out-btn");
  if (zoomOutBtn) {
    zoomOutBtn.addEventListener("click", () => {
      if (!activeTreeDomainId) return;
      camState.scale = Math.max(0.55, +(camState.scale - 0.18).toFixed(2));
      applyCameraTransform();
    });
  }

  const mainZoomInBtn = document.getElementById("main-zoom-in");
  if (mainZoomInBtn) {
    mainZoomInBtn.addEventListener("click", () => {
      camState.scale = Math.min(2.2, +(camState.scale + 0.15).toFixed(2));
      applyCameraTransform();
    });
  }

  const mainZoomOutBtn = document.getElementById("main-zoom-out");
  if (mainZoomOutBtn) {
    mainZoomOutBtn.addEventListener("click", () => {
      camState.scale = Math.max(0.55, +(camState.scale - 0.15).toFixed(2));
      applyCameraTransform();
    });
  }

  const mainZoomResetBtn = document.getElementById("main-zoom-reset");
  if (mainZoomResetBtn) {
    mainZoomResetBtn.addEventListener("click", () => {
      if (activeTreeDomainId) {
        camState.tx = camState.baseTx;
        camState.ty = camState.baseTy;
        camState.scale = camState.baseScale;
      } else {
        camState.tx = 0;
        camState.ty = 0;
        camState.scale = 1;
      }
      applyCameraTransform();
    });
  }

  /* Live Window Resize Adaptation */
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (window.innerWidth > 960) {
        document.getElementById("nav-links")?.classList.remove("open");
      }
      if (!manualViewOverride) {
        applyViewMode(window.innerWidth < 768 ? "classic" : "tree", false);
      }
      if (activeTreeDomainId) {
        zoomToDomain(activeTreeDomainId);
      }
    }, 120);
  });

  /* Pan & Scroll Navigation (Main Screen + Zoomed View) */
  const treeStageEl = document.getElementById("tree-stage");
  const cameraWrapEl = document.getElementById("tree-camera-wrap");
  const cameraEl = document.getElementById("tree-camera");
  if (treeStageEl && cameraWrapEl && cameraEl) {
    treeStageEl.addEventListener(
      "wheel",
      (e) => {
        if (e.target.closest(".zoom-branch-panel")) return;
        e.preventDefault();
        cameraEl.classList.add("panning");
        if (e.ctrlKey || e.metaKey) {
          const delta = e.deltaY < 0 ? 0.1 : -0.1;
          camState.scale = Math.max(0.55, Math.min(2.2, +(camState.scale + delta).toFixed(2)));
        } else {
          camState.tx = Math.max(-1600, Math.min(1600, camState.tx - e.deltaX * 0.9));
          camState.ty = Math.max(-1200, Math.min(1200, camState.ty - e.deltaY * 0.9));
        }
        applyCameraTransform();
        clearTimeout(treeStageEl._wheelTimer);
        treeStageEl._wheelTimer = setTimeout(() => cameraEl.classList.remove("panning"), 120);
      },
      { passive: false }
    );

    let panActive = false;
    let panMoved = false;
    let suppressNextClick = false;
    let startX = 0;
    let startY = 0;
    let startTx = 0;
    let startTy = 0;

    cameraWrapEl.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      panActive = true;
      panMoved = false;
      startX = e.clientX;
      startY = e.clientY;
      startTx = camState.tx;
      startTy = camState.ty;
    });

    window.addEventListener("pointermove", (e) => {
      if (!panActive) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!panMoved && Math.hypot(dx, dy) > 5) {
        panMoved = true;
        cameraEl.classList.add("panning");
      }
      if (panMoved) {
        camState.tx = Math.max(-1600, Math.min(1600, startTx + dx));
        camState.ty = Math.max(-1200, Math.min(1200, startTy + dy));
        applyCameraTransform();
      }
    });

    window.addEventListener("pointerup", () => {
      if (!panActive) return;
      if (panMoved) {
        suppressNextClick = true;
        setTimeout(() => {
          suppressNextClick = false;
        }, 60);
      }
      panActive = false;
      cameraEl.classList.remove("panning");
    });

    cameraWrapEl.addEventListener(
      "click",
      (e) => {
        if (suppressNextClick) {
          e.stopPropagation();
          e.preventDefault();
        }
      },
      true
    );
  }

  const treeRoots = document.getElementById("tree-roots");
  if (treeRoots) {
    treeRoots.addEventListener("click", () => toggleContactRoots());
    treeRoots.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleContactRoots();
      }
    });
  }

  const closeContactRoots = document.getElementById("close-contact-roots");
  if (closeContactRoots) {
    closeContactRoots.addEventListener("click", () => toggleContactRoots(false));
  }

  document.getElementById("theme-toggle").addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });

  document.getElementById("mobile-menu-btn").addEventListener("click", () => {
    document.getElementById("nav-links").classList.toggle("open");
  });

  document.querySelectorAll("#nav-links a").forEach((a) => {
    a.addEventListener("click", () => {
      document.getElementById("nav-links").classList.remove("open");
    });
  });

  document.getElementById("close-project-modal").addEventListener("click", closeProjectModal);
  projectModal.addEventListener("click", (e) => {
    if (e.target === projectModal) closeProjectModal();
  });

  document.getElementById("open-manager-btn").addEventListener("click", () => openManagerModal());
  document.getElementById("footer-manage-btn").addEventListener("click", () => openManagerModal());
  document.querySelectorAll(".quick-edit-btn").forEach((btn) => {
    btn.addEventListener("click", () => openManagerModal(btn.dataset.editTab));
  });
  document.getElementById("close-manager-modal").addEventListener("click", closeManagerModal);
  managerModal.addEventListener("click", (e) => {
    if (e.target === managerModal) closeManagerModal();
  });

  document.querySelectorAll("#manager-tabs .tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeManagerTab = btn.dataset.tab;
      editingIndex = null;
      renderManager();
    });
  });

  document.getElementById("download-data-btn").addEventListener("click", downloadDataJs);

  document.getElementById("reset-data-btn").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    state = clone(window.PORTFOLIO_DATA);
    editingIndex = null;
    renderAll();
    renderManager();
  });

  /* =========================================================
     Feature 3: Quick-Jump Search Modal (Ctrl + K)
     ========================================================= */
  const searchModal = document.getElementById("search-modal");
  const searchInput = document.getElementById("search-input");

  function openSearchModal() {
    if (!searchModal) return;
    renderSearchResults("");
    searchModal.classList.add("open");
    searchModal.setAttribute("aria-hidden", "false");
    if (searchInput) {
      searchInput.value = "";
      setTimeout(() => searchInput.focus(), 40);
    }
  }

  function closeSearchModal() {
    if (!searchModal) return;
    searchModal.classList.remove("open");
    searchModal.setAttribute("aria-hidden", "true");
  }

  function renderSearchResults(query) {
    const container = document.getElementById("search-results");
    if (!container) return;
    const matches = filterSearchItems(state, query);

    if (!matches.length) {
      container.innerHTML = `<p class="card-text" style="padding:0.75rem;">No matching items found for "${esc(query)}".</p>`;
      return;
    }

    container.innerHTML = matches
      .slice(0, 14)
      .map(
        ({ dom, item }, idx) => `
      <button type="button" class="search-result-row" data-search-idx="${idx}">
        <div>
          <div class="search-result-title">${esc(item.title)}</div>
          <div class="search-result-sub">${esc(item.leafNote || (item.leaves || []).slice(0, 3).join(", "))}</div>
        </div>
        <span class="badge" style="margin:0;">${esc(dom.label)}</span>
      </button>`
      )
      .join("");

    container.querySelectorAll("[data-search-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const hit = matches[Number(btn.dataset.searchIdx)];
        if (!hit) return;
        closeSearchModal();
        if (document.body.classList.contains("tree-mode")) {
          zoomToDomain(hit.dom.id);
        }
        openDetailModal(hit.item, hit.dom.label);
      });
    });
  }

  /* =========================================================
     Feature 4: Real-Time Live GitHub Data Integration
     ========================================================= */
  let liveRepoMap = {};

  async function fetchGitHubStats() {
    const ghUrl = safeUrl(state.profile?.github);
    if (!ghUrl) return;
    const username = ghUrl.replace(/\/+$/, "").split("/").pop();
    if (!username) return;

    try {
      const [userRes, reposRes] = await Promise.all([
        fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
          cache: "no-store"
        }),
        fetch(
          `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed`,
          { cache: "no-store" }
        )
      ]);
      if (!userRes.ok) return;
      const user = await userRes.json();
      const repos = reposRes.ok ? await reposRes.json() : [];

      liveRepoMap = {};
      let totalStars = 0;
      const langCounts = {};
      if (Array.isArray(repos)) {
        repos.forEach((r) => {
          totalStars += r.stargazers_count || 0;
          if (r.language) langCounts[r.language] = (langCounts[r.language] || 0) + 1;
          if (r.name) {
            liveRepoMap[r.name.toLowerCase()] = {
              stars: r.stargazers_count || 0,
              forks: r.forks_count || 0,
              language: r.language || "",
              pushedAt: r.pushed_at || r.updated_at || ""
            };
          }
        });
      }

      const topLangs = Object.entries(langCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .map(([lang]) => lang);

      const latestRepo = Array.isArray(repos) && repos.length ? repos[0] : null;
      renderGitHubStats({
        repos: user.public_repos ?? repos.length,
        stars: totalStars,
        followers: user.followers ?? 0,
        topLangs,
        latestRepo: latestRepo?.name || ""
      });
    } catch (_) {
      // Fail silently if offline or rate-limited
    }
  }

  function renderGitHubStats(stats) {
    if (!stats) return;
    const badges = [
      `<span class="gh-stat-badge" title="Live from GitHub API">● Live: ${stats.repos} Repos</span>`,
      `<span class="gh-stat-badge">★ ${stats.stars} Stars</span>`,
      stats.topLangs?.length
        ? `<span class="gh-stat-badge">⚡ ${esc(stats.topLangs.join(" / "))}</span>`
        : ""
    ]
      .filter(Boolean)
      .join("");

    const treeBox = document.getElementById("tree-github-stats");
    const classicBox = document.getElementById("classic-github-stats");
    if (treeBox) treeBox.innerHTML = badges;
    if (classicBox) classicBox.innerHTML = badges;
  }

  const openSearchBtn = document.getElementById("open-search-btn");
  if (openSearchBtn) openSearchBtn.addEventListener("click", openSearchModal);
  const closeSearchBtn = document.getElementById("close-search-modal");
  if (closeSearchBtn) closeSearchBtn.addEventListener("click", closeSearchModal);
  if (searchModal) {
    searchModal.addEventListener("click", (e) => {
      if (e.target === searchModal) closeSearchModal();
    });
  }
  if (searchInput) {
    searchInput.addEventListener("input", (e) => renderSearchResults(e.target.value));
  }

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openSearchModal();
      return;
    }
    if (e.key === "Escape") {
      closeProjectModal();
      closeManagerModal();
      closeSearchModal();
      toggleContactRoots(false);
    }
  });

  initTheme();
  initViewMode();
  renderAll();
  renderCinematicTree();
  initHero3D();
  initSkyCanvas();
  loadFromServerStorage();
  fetchGitHubStats();
  setInterval(fetchGitHubStats, 60000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") fetchGitHubStats();
  });
})();
