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

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeUrl(url) {
    if (!url) return "";
    const trimmed = String(url).trim();
    if (!trimmed) return "";
    if (
      trimmed === "#" ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("http://") ||
      trimmed.startsWith("mailto:") ||
      trimmed.startsWith("assets/") ||
      trimmed.startsWith("./assets/")
    ) {
      return trimmed;
    }
    if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(trimmed)) {
      return `https://${trimmed}`;
    }
    return "";
  }

  function renderAll() {
    renderProfile();
    renderEducation();
    renderSkills();
    renderProjects();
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
    document.getElementById("footer-copy").textContent = `© ${new Date().getFullYear()} ${p.name}. Built as a lightweight static portfolio.`;

    const links = [];
    if (safeUrl(p.github)) {
      links.push(`<a class="btn btn-primary" href="${esc(safeUrl(p.github))}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`);
    }
    if (safeUrl(p.linkedin)) {
      links.push(`<a class="btn btn-outline" href="${esc(safeUrl(p.linkedin))}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>`);
    }
    if (p.email) {
      links.push(`<a class="btn btn-outline" href="mailto:${esc(p.email)}">Email Me</a>`);
    }
    if (safeUrl(p.resumeUrl) && p.resumeUrl !== "#") {
      links.push(`<a class="btn btn-outline" href="${esc(safeUrl(p.resumeUrl))}" target="_blank" rel="noopener noreferrer">Resume ↗</a>`);
    }
    document.getElementById("hero-links").innerHTML = links.join("");

    document.getElementById("about-summary").textContent = p.about?.summary || "";
    const highlights = p.about?.highlights || [];
    document.getElementById("about-highlights").innerHTML = highlights
      .map((item) => `<li>${esc(item)}</li>`)
      .join("");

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
          ${(group.items || []).map((skill) => `<span class="pill">${esc(skill)}</span>`).join("")}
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

  function splitCsv(val) {
    return String(val || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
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
          <div class="field"><label>Skills (comma-separated) *</label><input name="items" value="${esc((editingItem?.items || []).join(", "))}" required placeholder="AWS, Docker, GitHub Actions" /></div>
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
          items: splitCsv(fd.get("items"))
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

  function getTreeDomains(data) {
    const certsAndAchs = [
      ...(data.certifications || []).map((c) => ({
        id: c.id || c.title,
        title: c.title,
        date: c.date || "",
        category: "Certification",
        leafNote: [c.issuer, c.date].filter(Boolean).join(" • "),
        leaves: [c.issuer, c.date].filter(Boolean),
        details: {
          summary: c.details || `${c.title} issued by ${c.issuer}.`,
          highlights: [c.issuer ? `Issuer: ${c.issuer}` : "", c.date ? `Year: ${c.date}` : ""].filter(Boolean),
          techStack: [],
          links: { liveUrl: c.credentialUrl || "" }
        }
      })),
      ...(data.achievements || []).map((a) => ({
        id: a.id || a.title,
        title: a.title,
        date: a.date || "",
        category: "Achievement",
        leafNote: a.date || "Honor",
        leaves: [a.date || "Honor"].filter(Boolean),
        details: {
          summary: a.description || a.title,
          highlights: [],
          techStack: [],
          links: { liveUrl: a.link || "" }
        }
      }))
    ];

    return [
      {
        id: "education",
        label: "Education",
        joint: [600, 428],
        tip: [600, 155],
        ctrl: [575, 290],
        ctrl2: [622, 220],
        baseAngle: -90,
        swayAlt: false,
        items: (data.education || []).map((e) => ({
          id: e.id || e.degree,
          title: e.degree,
          date: e.period || "",
          category: "Education",
          leafNote: [e.grade, e.period].filter(Boolean).join(" • "),
          leaves: [e.institution, e.grade, e.period].filter(Boolean),
          details: {
            summary: e.details || e.institution,
            highlights: [
              e.institution ? `Institution: ${e.institution}` : "",
              e.grade ? `Result: ${e.grade}` : "",
              e.period ? `Period: ${e.period}` : ""
            ].filter(Boolean),
            techStack: [],
            links: {}
          }
        }))
      },
      {
        id: "projects",
        label: "Projects",
        joint: [558, 438],
        tip: [270, 290],
        ctrl: [455, 365],
        ctrl2: [360, 350],
        hasVines: true,
        baseAngle: -155,
        swayAlt: true,
        items: (data.projects || []).map((p) => ({
          id: p.id || p.title,
          title: p.title,
          date: p.date || "",
          category: p.category || "Project",
          leafNote: [p.category, p.date].filter(Boolean).join(" • "),
          leaves: p.techStack || [],
          details: {
            summary: p.fullDescription || p.shortDescription,
            highlights: p.features || [],
            techStack: p.techStack || [],
            imageUrl: p.imageUrl || "",
            links: { githubUrl: p.githubUrl || "", liveUrl: p.liveUrl || "" }
          }
        }))
      },
      {
        id: "skills",
        label: "Skills",
        joint: [642, 438],
        tip: [930, 290],
        ctrl: [745, 365],
        ctrl2: [840, 350],
        hasVines: true,
        baseAngle: -25,
        swayAlt: false,
        items: (data.skills || []).map((s, idx) => ({
          id: `skill-${idx}`,
          title: s.category,
          date: "",
          category: "Skills",
          leafNote: (s.items || []).slice(0, 3).join(", "),
          leaves: s.items || [],
          details: {
            summary: `${s.category} toolkit and technologies I work with.`,
            highlights: [],
            techStack: s.items || [],
            links: {}
          }
        }))
      },
      {
        id: "certifications",
        label: "Awards & Certs",
        joint: [575, 428],
        tip: [395, 190],
        ctrl: [505, 320],
        ctrl2: [450, 250],
        baseAngle: -135,
        swayAlt: false,
        items: certsAndAchs
      },
      {
        id: "clubs",
        label: "Clubs",
        joint: [625, 428],
        tip: [805, 190],
        ctrl: [695, 320],
        ctrl2: [750, 250],
        baseAngle: -45,
        swayAlt: true,
        items: (data.clubs || []).map((c) => ({
          id: c.id || c.role,
          title: c.role,
          date: c.period || "",
          category: c.organization || "Club",
          leafNote: [c.organization, c.period].filter(Boolean).join(" • "),
          leaves: [c.organization, c.period].filter(Boolean),
          details: {
            summary: c.description || "",
            highlights: [c.organization ? `Organization: ${c.organization}` : "", c.period ? `Period: ${c.period}` : ""].filter(Boolean),
            techStack: [],
            links: {}
          }
        }))
      },
      {
        id: "hobbies",
        label: "Hobbies",
        joint: [552, 462],
        tip: [315, 445],
        ctrl: [465, 472],
        ctrl2: [385, 435],
        hasVines: true,
        baseAngle: -170,
        swayAlt: true,
        items: (data.hobbies || []).map((h, idx) => ({
          id: `hobby-${idx}`,
          title: `${h.icon ? h.icon + " " : ""}${h.name}`,
          date: "",
          category: "Hobby",
          leafNote: h.note || h.name,
          leaves: h.note ? [h.note] : [h.name],
          details: {
            summary: h.note || h.name,
            highlights: [],
            techStack: [],
            links: {}
          }
        }))
      },
      {
        id: "more",
        label: "More",
        joint: [648, 462],
        tip: [885, 445],
        ctrl: [735, 472],
        ctrl2: [815, 435],
        hasVines: true,
        baseAngle: -10,
        swayAlt: false,
        items: (data.more || []).map((m) => ({
          id: m.id || m.title,
          title: m.title,
          date: "",
          category: m.tag || "More",
          leafNote: m.tag || "Details",
          leaves: [m.tag].filter(Boolean),
          details: {
            summary: m.description || "",
            highlights: [],
            techStack: [],
            links: { liveUrl: m.link || "" }
          }
        }))
      }
    ];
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
    if (p.email) {
      links.push(`<a class="btn btn-sm btn-outline" href="mailto:${esc(p.email)}">Email</a>`);
    }
    if (safeUrl(p.resumeUrl) && p.resumeUrl !== "#") {
      links.push(`<a class="btn btn-sm btn-outline" href="${esc(safeUrl(p.resumeUrl))}" target="_blank" rel="noopener noreferrer" download>Resume ⬇</a>`);
    }
    linksEl.innerHTML = links.join("");
  }

  function createTaperedBoughPath(p0, p1, p2, wStart, wEnd, p1b = null) {
    const dx = p2[0] - p0[0];
    const dy = p2[1] - p0[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const wA = wStart * 0.68 + wEnd * 0.32;
    const wB = wStart * 0.34 + wEnd * 0.66;

    const c1 = p1;
    const c2 = p1b || p1;

    const a0 = [p0[0] + nx * wStart, p0[1] + ny * wStart];
    const a1 = [c1[0] + nx * wA, c1[1] + ny * wA];
    const a2 = [c2[0] + nx * wB, c2[1] + ny * wB];
    const a3 = [p2[0] + nx * wEnd, p2[1] + ny * wEnd];

    const b3 = [p2[0] - nx * wEnd, p2[1] - ny * wEnd];
    const b2 = [c2[0] - nx * wB, c2[1] - ny * wB];
    const b1 = [c1[0] - nx * wA, c1[1] - ny * wA];
    const b0 = [p0[0] - nx * wStart, p0[1] - ny * wStart];

    return `M${a0[0].toFixed(1)},${a0[1].toFixed(1)} C${a1[0].toFixed(1)},${a1[1].toFixed(1)} ${a2[0].toFixed(1)},${a2[1].toFixed(1)} ${a3[0].toFixed(1)},${a3[1].toFixed(1)} L${b3[0].toFixed(1)},${b3[1].toFixed(1)} C${b2[0].toFixed(1)},${b2[1].toFixed(1)} ${b1[0].toFixed(1)},${b1[1].toFixed(1)} ${b0[0].toFixed(1)},${b0[1].toFixed(1)} Z`;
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

      // Deterministic PRNG for organic individual leaves
      let seed = dom.label.split("").reduce((a, ch) => a + ch.charCodeAt(0) * 17, 42);
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };

      // Multi-layered botanical foliage crown (45 individual overlapping leaves)
      const crown = svgEl("g", { class: "foliage-crown" });
      const [cx, cy] = dom.tip;

      // Soft base foliage shadow
      crown.appendChild(
        svgEl("ellipse", { cx, cy: cy + 6, rx: 78, ry: 40, class: "foliage-lobe-deep", opacity: "0.72" })
      );

      const leafTiers = [
        { count: 9, cls: "canopy-leaf-shadow", yBias: 10, rx: 84, ry: 40, scaleMin: 1.15, scaleMax: 1.55 },
        { count: 9, cls: "canopy-leaf-mid", yBias: -2, rx: 76, ry: 36, scaleMin: 1.05, scaleMax: 1.45 },
        { count: 7, cls: "canopy-leaf-sun", yBias: -14, rx: 64, ry: 28, scaleMin: 0.95, scaleMax: 1.3 }
      ];

      leafTiers.forEach((tier) => {
        for (let li = 0; li < tier.count; li += 1) {
          const ang = (li / tier.count) * Math.PI * 2 + (rand() - 0.5) * 0.45;
          const dist = 0.35 + rand() * 0.65;
          const lx = cx + Math.cos(ang) * tier.rx * dist;
          const ly = cy + tier.yBias + Math.sin(ang) * tier.ry * dist;
          const deg = (ang * 180) / Math.PI + (rand() - 0.5) * 35;
          const sc = tier.scaleMin + rand() * (tier.scaleMax - tier.scaleMin);
          crown.appendChild(
            svgEl("path", {
              d: "M0,0 C9,-11 24,-11 32,0 C24,11 9,11 0,0 Z",
              class: tier.cls,
              transform: `translate(${lx.toFixed(1)}, ${ly.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${sc.toFixed(2)})`
            })
          );
        }
      });

      // Subtle glowing blossoms / sunlit buds
      [
        [cx - 48, cy - 14, 3],
        [cx + 46, cy - 16, 2.8],
        [cx + 4, cy - 42, 3.2]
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

  function quadBezierPoint(p0, p1, p2, t) {
    const mt = 1 - t;
    return [
      mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
      mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]
    ];
  }

  const camState = { tx: 0, ty: 0, scale: 1, baseTx: 0, baseTy: 0, baseScale: 1 };

  function applyCameraTransform() {
    const camera = document.getElementById("tree-camera");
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

  function getLeafKeyword(item, domainId) {
    const t = String(item.title || "").trim();
    if (!t) return "Item";
    if (domainId === "education") {
      if (/b\.?tech/i.test(t)) return "B.Tech";
      if (/xii|12/i.test(t)) return "Class XII";
      if (/x\b|10/i.test(t)) return "Class X";
    }
    if (domainId === "clubs") {
      if (/representative|\bcr\b/i.test(t)) return "CR";
      if (/agora/i.test(item.category || t)) return "Agora";
      if (/content/i.test(t)) return "ACES";
      if (/events/i.test(t)) return "AutoClub";
    }
    if (domainId === "projects") {
      const cleaned = t.replace(/^(the\s+)/i, "").split(/[\s—–-]+/)[0];
      return cleaned.length > 14 ? cleaned.slice(0, 14) : cleaned;
    }
    const firstWord = t.replace(/[^\w+.#&-]+/g, " ").trim().split(/\s+/)[0];
    return firstWord || t.slice(0, 14);
  }

  function renderBranchesForDomain(dom) {
    const layer = document.getElementById("dynamic-branches-layer");
    if (!layer) return { focusX: dom.tip[0], focusY: dom.tip[1] };
    layer.innerHTML = "";

    const items = dom.items || [];
    const n = items.length;
    if (!n) return { focusX: dom.tip[0], focusY: dom.tip[1] };

    const spread = 132;
    const branchLength = 275;
    let minX = dom.tip[0] - 90;
    let maxX = dom.tip[0] + 90;
    let minY = dom.tip[1] - 70;
    let maxY = dom.tip[1] + 70;

    items.forEach((item, i) => {
      const offsetAngle = n === 1 ? 0 : -spread / 2 + (spread / (n - 1)) * i;
      const rad = ((dom.baseAngle + offsetAngle) * Math.PI) / 180;
      const perpRad = rad + Math.PI / 2;

      const start = dom.tip;
      const end = [
        start[0] + Math.cos(rad) * branchLength,
        start[1] + Math.sin(rad) * branchLength
      ];
      minX = Math.min(minX, end[0] - 115);
      maxX = Math.max(maxX, end[0] + 115);
      minY = Math.min(minY, end[1] - 55);
      maxY = Math.max(maxY, end[1] + 55);

      const curveSign = i % 2 === 0 ? 1 : -1;
      const ctrl = [
        (start[0] + end[0]) / 2 + Math.cos(perpRad) * 32 * curveSign,
        (start[1] + end[1]) / 2 + Math.sin(perpRad) * 32 * curveSign
      ];

      const path = svgEl("path", {
        d: `M${start[0]},${start[1]} Q${ctrl[0].toFixed(1)},${ctrl[1].toFixed(1)} ${end[0].toFixed(1)},${end[1].toFixed(1)}`,
        class: "proc-branch",
        "stroke-dasharray": "460",
        "stroke-dashoffset": "460",
        style: `animation-delay: ${i * 60}ms;`
      });
      path.addEventListener("click", () => openDetailModal(item, dom.label));
      layer.appendChild(path);

      // Leaves along the outer 65% of the branch curve (plenty of space, no center crowding)
      const leaves = (item.leaves || []).slice(0, 6);
      leaves.forEach((leafText, lIdx) => {
        const t = leaves.length === 1
          ? 0.58
          : 0.34 + (0.46 * lIdx) / (leaves.length - 1);
        const [bx, by] = quadBezierPoint(start, ctrl, end, t);
        const side = lIdx % 2 === 0 ? 1 : -1;
        const lx = bx + Math.cos(perpRad) * 16 * side;
        const ly = by + Math.sin(perpRad) * 16 * side;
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

        const shortLeaf = leafText.length > 18 ? `${leafText.slice(0, 17)}…` : leafText;
        const pillW = Math.max(48, shortLeaf.length * 6.4 + 14);
        const pillX = side > 0 ? 12 : -pillW - 12;
        const pillY = side > 0 ? -20 : 6;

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
      focusX: (minX + maxX) / 2,
      focusY: (minY + maxY) / 2,
      boxW: maxX - minX,
      boxH: maxY - minY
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
    const svgScale = Math.min(wrapW / 1200, wrapH / 760);
    const availW = Math.max(360, wrapW - 380);
    const availH = Math.max(320, wrapH - 120);
    const fitScale = Math.min(availW / (boxW * svgScale), availH / (boxH * svgScale));
    const targetScale = Math.max(0.72, Math.min(1.18, fitScale));

    // Offset slightly left so the right-side scrollable branch panel never covers the branches
    const tx = (600 - focusX) * svgScale * targetScale - 95;
    const ty = (380 - focusY) * svgScale * targetScale + 12;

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
      if (document.hidden || document.body.classList.contains("classic-mode") || window.innerWidth < 900) {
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

      if (isDark) {
        // Moonlight glow on right + twinkling stars
        const orbX = canvas.width * 0.82;
        const orbY = canvas.height * 0.16;
        const orbGrad = ctx.createRadialGradient(orbX, orbY, 6, orbX, orbY, 150);
        orbGrad.addColorStop(0, "rgba(199, 210, 254, 0.36)");
        orbGrad.addColorStop(0.35, "rgba(99, 102, 241, 0.14)");
        orbGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(orbX, orbY, 150, 0, Math.PI * 2);
        ctx.fill();

        stars.forEach((s) => {
          s.twinkle += 0.025;
          const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(s.twinkle));
          ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(s.x * canvas.width, s.y * canvas.height, s.r, 0, Math.PI * 2);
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

  /* View Mode (Tree Mode on Desktop vs Classic List Fallback) */
  function initViewMode() {
    const saved = localStorage.getItem(VIEW_KEY) || "tree";
    applyViewMode(saved);
  }

  function applyViewMode(mode) {
    const isClassic = mode === "classic";
    document.body.classList.toggle("classic-mode", isClassic);
    document.body.classList.toggle("tree-mode", !isClassic);
    const btn = document.getElementById("view-toggle-btn");
    if (btn) {
      btn.textContent = isClassic ? "🌳 Tree View" : "☰ Classic View";
    }
    localStorage.setItem(VIEW_KEY, mode);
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
  }

  /* Event Wiring */
  const viewToggleBtn = document.getElementById("view-toggle-btn");
  if (viewToggleBtn) {
    viewToggleBtn.addEventListener("click", () => {
      const isClassic = document.body.classList.contains("classic-mode");
      applyViewMode(isClassic ? "tree" : "classic");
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
        camState.tx = Math.max(-1600, Math.min(1600, camState.tx - e.deltaX * 0.9));
        camState.ty = Math.max(-1200, Math.min(1200, camState.ty - e.deltaY * 0.9));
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
    const q = String(query || "").trim().toLowerCase();
    const domains = getTreeDomains(state);
    const matches = [];

    domains.forEach((dom) => {
      (dom.items || []).forEach((item) => {
        const hay = [
          dom.label,
          item.title,
          item.category,
          item.leafNote,
          ...(item.leaves || []),
          item.details?.summary || ""
        ]
          .join(" ")
          .toLowerCase();
        if (!q || hay.includes(q)) {
          matches.push({ dom, item });
        }
      });
    });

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
        if (document.body.classList.contains("tree-mode") && window.innerWidth >= 900) {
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
  initHero3D();
  initSkyCanvas();
  loadFromServerStorage();
  fetchGitHubStats();
  setInterval(fetchGitHubStats, 60000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") fetchGitHubStats();
  });
})();
