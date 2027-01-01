/**
 * Shared Pure Portfolio Logic (Browser + Node.js)
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.PortfolioCore = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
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

  function splitCsv(val) {
    return String(val || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function getLeafKeyword(item, domainId) {
    const t = String(item?.title || "").trim();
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

  function quadBezierPoint(p0, p1, p2, t) {
    const mt = 1 - t;
    return [
      mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
      mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]
    ];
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

  function getTreeDomains(data) {
    const safeData = data || {};
    const certsAndAchs = [
      ...(safeData.certifications || []).map((c) => ({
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
      ...(safeData.achievements || []).map((a) => ({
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
        items: (safeData.education || []).map((e) => ({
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
        items: (safeData.projects || []).map((p) => ({
          id: p.id || p.title,
          title: p.title,
          date: p.date || "",
          category: p.category || "Project",
          leafNote: [p.category, p.date].filter(Boolean).join(" • "),
          leaves: p.techStack || [],
          details: {
            summary: p.fullDescription || p.shortDescription,
            problem: p.problem || "",
            contribution: p.contribution || "",
            verification: p.verification || "",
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
        items: (safeData.skills || []).map((s, idx) => {
          const rawItems = s.items || [];
          const names = rawItems.map((it) => (typeof it === "string" ? it : it.name)).filter(Boolean);
          const labeled = rawItems
            .map((it) => {
              if (typeof it === "string") return it;
              return it.level ? `${it.name} (${it.level})` : it.name;
            })
            .filter(Boolean);
          return {
            id: `skill-${idx}`,
            title: s.category,
            date: "",
            category: "Skills",
            leafNote: names.slice(0, 3).join(", "),
            leaves: names,
            details: {
              summary: `${s.category} toolkit and technologies (Core, Used, Explored).`,
              highlights: [],
              techStack: labeled,
              links: {}
            }
          };
        })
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
        items: (safeData.clubs || []).map((c) => ({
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
        items: (safeData.hobbies || []).map((h, idx) => ({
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
        items: (safeData.more || []).map((m) => ({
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

  function filterSearchItems(data, query) {
    const q = String(query || "").trim().toLowerCase();
    const domains = getTreeDomains(data);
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
    return matches;
  }

  function boxesOverlap(a, b, pad = 6) {
    return (
      a.x1 - pad < b.x2 + pad &&
      a.x2 + pad > b.x1 - pad &&
      a.y1 - pad < b.y2 + pad &&
      a.y2 + pad > b.y1 - pad
    );
  }

  function computeSmartBranchLayout(dom) {
    const items = dom?.items || [];
    const n = items.length;
    if (!n) {
      return {
        branches: [],
        spread: 0,
        focusX: dom?.tip?.[0] ?? 600,
        focusY: dom?.tip?.[1] ?? 300,
        boxW: 240,
        boxH: 180
      };
    }

    const spread =
      n === 1 ? 0 : n === 2 ? 84 : n === 3 ? 132 : Math.min(220, 132 + (n - 3) * 20);

    const start = dom.tip;
    let minX = start[0] - 90;
    let maxX = start[0] + 90;
    let minY = start[1] - 60;
    let maxY = start[1] + 60;

    // Reserve the domain canopy pill + all big tip leaves as fixed obstacles
    const occupied = [
      { x1: start[0] - 74, y1: start[1] - 26, x2: start[0] + 74, y2: start[1] + 26 }
    ];

    const branches = items.map((item, i) => {
      const leaves = item.leaves || [];
      const leafCount = leaves.length;

      // Smart adaptive length + alternating stagger so adjacent branches separate cleanly
      const stagger = n >= 3 && i % 2 === 1 ? (n >= 6 ? 110 : 74) : 0;
      const branchLength = Math.min(580, 185 + leafCount * 42 + stagger);

      const offsetAngle = n === 1 ? 0 : -spread / 2 + (spread / (n - 1)) * i;
      const rad = ((dom.baseAngle + offsetAngle) * Math.PI) / 180;
      const perpRad = rad + Math.PI / 2;

      const end = [
        start[0] + Math.cos(rad) * branchLength,
        start[1] + Math.sin(rad) * branchLength
      ];

      const curveSign = i % 2 === 0 ? 1 : -1;
      const ctrl = [
        (start[0] + end[0]) / 2 + Math.cos(perpRad) * 28 * curveSign,
        (start[1] + end[1]) / 2 + Math.sin(perpRad) * 28 * curveSign
      ];

      // Reserve big tip leaf bounding box
      const shortTitle = getLeafKeyword(item, dom.id);
      const rawNote = item.leafNote || item.date || item.category || "";
      const shortNote = rawNote.length > 22 ? `${rawNote.slice(0, 21)}…` : rawNote;
      const halfW = Math.max(70, Math.max(shortTitle.length * 4.2, shortNote.length * 3.3) + 22);
      const halfH = shortNote ? 27 : 22;

      occupied.push({
        x1: end[0] - halfW,
        y1: end[1] - halfH,
        x2: end[0] + halfW,
        y2: end[1] + halfH
      });

      minX = Math.min(minX, end[0] - halfW - 12);
      maxX = Math.max(maxX, end[0] + halfW + 12);
      minY = Math.min(minY, end[1] - halfH - 12);
      maxY = Math.max(maxY, end[1] + halfH + 12);

      return {
        item,
        index: i,
        branchLength,
        perpRad,
        start,
        ctrl,
        end,
        leaves,
        leafPlacements: []
      };
    });

    // Place every sub-leaf pill with 2D collision avoidance against all obstacles & other pills
    branches.forEach((br) => {
      const { start: s, ctrl, end, perpRad, leaves } = br;
      const leafCount = leaves.length;

      leaves.forEach((leafText, lIdx) => {
        const baseT =
          leafCount === 1 ? 0.62 : 0.46 + (0.34 * lIdx) / (leafCount - 1);
        const prefSide = lIdx % 2 === 0 ? 1 : -1;
        const shortLeaf = leafText.length > 18 ? `${leafText.slice(0, 17)}…` : leafText;
        const pillW = Math.max(48, shortLeaf.length * 6.4 + 14);
        const pillH = 18;

        const candidates = [];
        const tOffsets = [0, 0.06, -0.06, 0.12, -0.12, 0.18, -0.18];
        const perpSteps = [18, 36, 56, 78, 102];
        const yNudges = [0, -24, 24, -48, 48, -72, 72, -96, 96];

        for (const tOff of tOffsets) {
          const t = Math.max(0.26, Math.min(0.88, baseT + tOff));
          for (const pDist of perpSteps) {
            for (const side of [prefSide, -prefSide]) {
              for (const yNudge of yNudges) {
                candidates.push({ t, pDist, side, yNudge });
              }
            }
          }
        }

        let chosen = null;
        for (const cand of candidates) {
          const [bx, by] = quadBezierPoint(s, ctrl, end, cand.t);
          const lx = bx + Math.cos(perpRad) * cand.pDist * cand.side;
          const ly = by + Math.sin(perpRad) * cand.pDist * cand.side + cand.yNudge;

          const dirX = Math.cos(perpRad) * cand.side;
          const placeRight = Math.abs(dirX) >= 0.2 ? dirX > 0 : cand.side > 0;
          const pillX = placeRight ? 10 : -pillW - 10;
          const pillY = cand.side > 0 ? -19 : 5;

          const box = {
            x1: lx + pillX,
            y1: ly + pillY,
            x2: lx + pillX + pillW,
            y2: ly + pillY + pillH
          };

          if (!occupied.some((o) => boxesOverlap(box, o, 6))) {
            chosen = { lx, ly, side: cand.side, pillW, pillX, pillY, box };
            break;
          }
        }

        if (!chosen) {
          const [bx, by] = quadBezierPoint(s, ctrl, end, baseT);
          for (let r = 28; r <= 280 && !chosen; r += 26) {
            for (let a = 0; a < 8 && !chosen; a += 1) {
              const ang = (a / 8) * Math.PI * 2;
              const lx = bx + Math.cos(ang) * r;
              const ly = by + Math.sin(ang) * r;
              const pillX = Math.cos(ang) >= 0 ? 10 : -pillW - 10;
              const pillY = -9;
              const box = {
                x1: lx + pillX,
                y1: ly + pillY,
                x2: lx + pillX + pillW,
                y2: ly + pillY + pillH
              };
              if (!occupied.some((o) => boxesOverlap(box, o, 6))) {
                chosen = { lx, ly, side: Math.cos(ang) >= 0 ? 1 : -1, pillW, pillX, pillY, box };
              }
            }
          }
          if (!chosen) {
            const lx = bx + Math.cos(perpRad) * 22 * prefSide;
            const ly = by + Math.sin(perpRad) * 22 * prefSide;
            const pillX = prefSide > 0 ? 10 : -pillW - 10;
            const pillY = prefSide > 0 ? -19 : 5;
            chosen = {
              lx,
              ly,
              side: prefSide,
              pillW,
              pillX,
              pillY,
              box: { x1: lx + pillX, y1: ly + pillY, x2: lx + pillX + pillW, y2: ly + pillY + pillH }
            };
          }
        }

        occupied.push(chosen.box);
        minX = Math.min(minX, chosen.box.x1 - 8);
        maxX = Math.max(maxX, chosen.box.x2 + 8);
        minY = Math.min(minY, chosen.box.y1 - 8);
        maxY = Math.max(maxY, chosen.box.y2 + 8);

        br.leafPlacements.push({
          text: leafText,
          shortLeaf,
          lx: chosen.lx,
          ly: chosen.ly,
          side: chosen.side,
          pillW: chosen.pillW,
          pillX: chosen.pillX,
          pillY: chosen.pillY
        });
      });
    });

    return {
      branches,
      spread,
      focusX: (minX + maxX) / 2,
      focusY: (minY + maxY) / 2,
      boxW: maxX - minX,
      boxH: maxY - minY
    };
  }

  return {
    esc,
    safeUrl,
    splitCsv,
    getLeafKeyword,
    quadBezierPoint,
    createTaperedBoughPath,
    getTreeDomains,
    filterSearchItems,
    computeSmartBranchLayout
  };
});
