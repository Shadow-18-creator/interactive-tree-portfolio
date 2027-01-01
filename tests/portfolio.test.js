const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const core = require(path.join(ROOT, "core.js"));

function loadPortfolioDataFromDataJs() {
  const code = fs.readFileSync(path.join(ROOT, "data.js"), "utf8");
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox);
  return sandbox.window.PORTFOLIO_DATA;
}

test("esc() safely escapes HTML special characters", () => {
  assert.equal(
    core.esc(`<script>alert("xss" & 'test')</script>`),
    "&lt;script&gt;alert(&quot;xss&quot; &amp; &#39;test&#39;)&lt;/script&gt;"
  );
  assert.equal(core.esc(null), "");
  assert.equal(core.esc(undefined), "");
});

test("safeUrl() allows safe protocols & relative assets while blocking unsafe schemes", () => {
  assert.equal(core.safeUrl("https://github.com/Shadow-18-creator"), "https://github.com/Shadow-18-creator");
  assert.equal(core.safeUrl("http://localhost:8090"), "http://localhost:8090");
  assert.equal(core.safeUrl("mailto:sharmadevansh0606@gmail.com"), "mailto:sharmadevansh0606@gmail.com");
  assert.equal(core.safeUrl("assets/Devansh_Sharma_Resume.pdf"), "assets/Devansh_Sharma_Resume.pdf");
  assert.equal(core.safeUrl("github.com/Shadow-18-creator"), "https://github.com/Shadow-18-creator");
  assert.equal(core.safeUrl("javascript:alert(1)"), "");
  assert.equal(core.safeUrl("data:text/html,<script>"), "");
  assert.equal(core.safeUrl(""), "");
});

test("splitCsv() trims and filters empty values", () => {
  assert.deepEqual(core.splitCsv(" Python , TypeScript, , SQL "), ["Python", "TypeScript", "SQL"]);
  assert.deepEqual(core.splitCsv(""), []);
});

test("getLeafKeyword() extracts concise one-word labels per domain", () => {
  assert.equal(core.getLeafKeyword({ title: "B.Tech in Computer Science & Engineering" }, "education"), "B.Tech");
  assert.equal(core.getLeafKeyword({ title: "Senior Secondary (CBSE Class XII)" }, "education"), "Class XII");
  assert.equal(core.getLeafKeyword({ title: "Secondary (CBSE Class X)" }, "education"), "Class X");

  assert.equal(core.getLeafKeyword({ title: "Class Representative (CR)" }, "clubs"), "CR");
  assert.equal(core.getLeafKeyword({ title: "Member", category: "Agora" }, "clubs"), "Agora");
  assert.equal(core.getLeafKeyword({ title: "Member, Content Writing Department" }, "clubs"), "ACES");
  assert.equal(core.getLeafKeyword({ title: "Member, Events Management Department" }, "clubs"), "AutoClub");

  assert.equal(core.getLeafKeyword({ title: "The Truth Chronicles Reader" }, "projects"), "Truth");
  assert.equal(core.getLeafKeyword({ title: "PeerGroup — Collaborative AI" }, "projects"), "PeerGroup");
  assert.equal(core.getLeafKeyword({ title: "AI & Data" }, "skills"), "AI");
});

test("quadBezierPoint() & createTaperedBoughPath() return valid geometry", () => {
  const start = core.quadBezierPoint([0, 0], [50, 100], [100, 0], 0);
  const mid = core.quadBezierPoint([0, 0], [50, 100], [100, 0], 0.5);
  const end = core.quadBezierPoint([0, 0], [50, 100], [100, 0], 1);
  assert.deepEqual(start, [0, 0]);
  assert.deepEqual(mid, [50, 50]);
  assert.deepEqual(end, [100, 0]);

  const d = core.createTaperedBoughPath([600, 428], [505, 320], [395, 190], 11, 3.2, [450, 250]);
  assert.ok(d.startsWith("M") && d.includes(" C") && d.endsWith("Z"));
});

test("getTreeDomains() normalizes all 7 portfolio domains with full data", () => {
  const data = loadPortfolioDataFromDataJs();
  const domains = core.getTreeDomains(data);
  assert.equal(domains.length, 7);
  assert.deepEqual(
    domains.map((d) => d.id),
    ["education", "projects", "skills", "certifications", "clubs", "hobbies", "more"]
  );

  const projectsDom = domains.find((d) => d.id === "projects");
  assert.equal(projectsDom.items.length, 4);
  projectsDom.items.forEach((p) => {
    assert.ok(p.details.links.githubUrl.startsWith("https://github.com/"));
    assert.ok(p.details.links.liveUrl.startsWith("https://"));
    assert.ok(p.details.imageUrl.startsWith("assets/"));
  });

  const skillsDom = domains.find((d) => d.id === "skills");
  assert.equal(skillsDom.items.length, 8);
  assert.ok(skillsDom.items[0].leaves.includes("Python"));
});

test("filterSearchItems() matches across domains for Ctrl+K search", () => {
  const data = loadPortfolioDataFromDataJs();
  const all = core.filterSearchItems(data, "");
  assert.ok(all.length >= 15);

  const pythonHits = core.filterSearchItems(data, "python");
  assert.ok(pythonHits.some((h) => h.dom.id === "skills"));
  assert.ok(pythonHits.some((h) => h.dom.id === "projects"));

  const peerHits = core.filterSearchItems(data, "peergroup");
  assert.ok(peerHits.length >= 1);
  assert.ok(peerHits.some((h) => h.dom.id === "projects"));

  const none = core.filterSearchItems(data, "nonexistent_xyz_999");
  assert.equal(none.length, 0);
});

test("portfolio-data.json, data.js, and static assets are in sync and exist on disk", () => {
  const jsonData = JSON.parse(
    fs.readFileSync(path.join(ROOT, "storage", "portfolio-data.json"), "utf8")
  );
  const jsData = JSON.parse(JSON.stringify(loadPortfolioDataFromDataJs()));
  assert.deepEqual(jsData, jsonData);

  assert.equal(jsonData.profile.name, "Devansh Sharma");
  assert.equal(jsonData.profile.phone, "+91 8679623474");
  assert.ok(fs.existsSync(path.join(ROOT, jsonData.profile.resumeUrl)));

  jsonData.projects.forEach((p) => {
    assert.ok(fs.existsSync(path.join(ROOT, p.imageUrl)), `Missing preview asset ${p.imageUrl}`);
  });
});

test("HTML & CSS include responsive breakpoints, resize controls, and Tree/Classic dual-mode hooks", () => {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "styles.css"), "utf8");
  const js = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");

  assert.ok(html.includes('src="core.js?v=23"'));
  assert.ok(html.includes('id="cinematic-tree-canvas"'));
  assert.ok(html.includes('id="search-modal"'));
  assert.ok(html.includes('id="view-toggle-btn"'));
  assert.ok(html.includes('id="tree-stage"'));
  assert.ok(html.includes('id="main-zoom-in"'));
  assert.ok(html.includes('id="main-zoom-reset"'));
  assert.ok(css.includes("touch-action: none"));
  assert.ok(css.includes("@media (max-width: 960px)"));
  assert.ok(css.includes("@media (max-width: 640px)"));
  assert.ok(css.includes("@media (max-height: 680px)"));
  assert.ok(js.includes('window.addEventListener("resize"'));
  assert.ok(js.includes("renderCinematicTree"));
  assert.ok(js.includes("computeSmartBranchLayout"));
});

test("computeSmartBranchLayout() adapts branch length to leaf count without overlapping pills", () => {
  const shortDom = {
    tip: [600, 200],
    baseAngle: -90,
    items: [{ id: "a", title: "One", leaves: ["Tag1"] }]
  };
  const longDom = {
    tip: [600, 200],
    baseAngle: -90,
    items: [
      { id: "b", title: "Many", leaves: ["Python", "TypeScript", "SQL", "FastAPI", "React", "Docker", "PostgreSQL"] }
    ]
  };

  const shortLayout = core.computeSmartBranchLayout(shortDom);
  const longLayout = core.computeSmartBranchLayout(longDom);
  assert.ok(
    longLayout.branches[0].branchLength > shortLayout.branches[0].branchLength,
    "Branch with 7 leaves should be longer than branch with 1 leaf"
  );

  // Verify no two leaf pills on the same branch overlap
  const pills = longLayout.branches[0].leafPlacements.map((lp) => ({
    x1: lp.lx + lp.pillX,
    y1: lp.ly + lp.pillY,
    x2: lp.lx + lp.pillX + lp.pillW,
    y2: lp.ly + lp.pillY + 18
  }));
  for (let i = 0; i < pills.length; i += 1) {
    for (let j = i + 1; j < pills.length; j += 1) {
      const a = pills[i];
      const b = pills[j];
      const overlaps = a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
      assert.equal(overlaps, false, `Leaf pills ${i} and ${j} overlapped`);
    }
  }
});

test("computeSmartBranchLayout() prevents cross-branch pill overlaps in Clubs and Skills", () => {
  const data = loadPortfolioDataFromDataJs();
  const domains = core.getTreeDomains(data);

  for (const domainId of ["clubs", "skills"]) {
    const dom = domains.find((d) => d.id === domainId);
    assert.ok(dom, `Domain ${domainId} should exist`);
    const layout = core.computeSmartBranchLayout(dom);

    const allPills = [];
    layout.branches.forEach((b) => {
      b.leafPlacements.forEach((lp) => {
        allPills.push({
          label: `${b.item.title} :: ${lp.text}`,
          x1: lp.lx + lp.pillX,
          y1: lp.ly + lp.pillY,
          x2: lp.lx + lp.pillX + lp.pillW,
          y2: lp.ly + lp.pillY + 20
        });
      });
    });

    for (let i = 0; i < allPills.length; i += 1) {
      for (let j = i + 1; j < allPills.length; j += 1) {
        const a = allPills[i];
        const b = allPills[j];
        const overlaps = a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
        assert.equal(overlaps, false, `[${domainId}] Pills overlapped: "${a.label}" and "${b.label}"`);
      }
    }
  }
});

test("SEO assets (robots.txt, sitemap.xml, meta tags, Open Graph, JSON-LD) are present", () => {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const robots = fs.readFileSync(path.join(ROOT, "robots.txt"), "utf8");
  const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");

  assert.ok(robots.includes("User-agent: *") && robots.includes("Sitemap:"));
  assert.ok(sitemap.includes("<urlset") && sitemap.includes("Devansh_Sharma_Resume.pdf"));
  assert.ok(fs.existsSync(path.join(ROOT, "assets", "favicon.svg")));
  assert.ok(fs.existsSync(path.join(ROOT, "assets", "og-card.svg")));
  assert.ok(html.includes('name="description"'));
  assert.ok(html.includes('rel="canonical"'));
  assert.ok(html.includes('property="og:image"'));
  assert.ok(html.includes('name="twitter:card"'));
  assert.ok(html.includes('application/ld+json'));
});
