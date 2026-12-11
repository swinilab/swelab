/* SWE Lab website (v1.0): shared header/footer and the data-driven parts.
   Content lives in data/*.json; each page sets <body data-page="...">. */

const SITE = {
  name: "SWE Lab",
  longName: "Software Lab",
  org: "Swinburne Vietnam",
  orgUrl: "https://swinburne-vn.edu.vn/",
  email: "congnv24@fe.edu.vn",
};

const NAV = [
  { href: "index.html", label: "Home", page: "home" },
  { href: "publications.html", label: "Publications", page: "publications" },
  { href: "members.html", label: "Members", page: "members" },
];

const TYPE_LABELS = {
  journal: "Journal", conference: "Conference", preprint: "Preprint",
  chapter: "Book chapter", book: "Book", thesis: "Thesis", other: "Other",
};

const ICONS = {
  agent: '<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  code: '<polyline points="8 7 3 12 8 17"/><polyline points="16 7 21 12 16 17"/><line x1="14" y1="4" x2="10" y2="20"/>',
  model: '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5"/><path d="M12 12v10"/>',
  architecture: '<rect x="9" y="2" width="6" height="5"/><rect x="2" y="17" width="6" height="5"/><rect x="16" y="17" width="6" height="5"/><path d="M12 7v5M5 17v-5h14v5"/>',
  car: '<path d="M4 15l1.6-5a2 2 0 0 1 1.9-1.5h9a2 2 0 0 1 1.9 1.5L20 15"/><rect x="3" y="15" width="18" height="4"/><circle cx="7.5" cy="19.5" r="1.5"/><circle cx="16.5" cy="19.5" r="1.5"/>',
};

/* ---------- helpers ---------- */

const $ = (sel, root = document) => root.querySelector(sel);

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

async function loadJSON(name) {
  const res = await fetch(`data/${name}.json`, { cache: "no-cache" });
  if (!res.ok) throw new Error(`data/${name}.json: HTTP ${res.status}`);
  return res.json();
}

function normName(name) {
  return String(name || "").toLowerCase().replace(/^(dr|prof|assoc)\.?\s+/g, "").replace(/[.\-]/g, " ").replace(/\s+/g, " ").trim();
}

function initials(name) {
  const parts = String(name).replace(/^(Prof\.|Dr\.|Assoc\.)\s*/gi, "").trim().split(/\s+/);
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

function scholarUrl(id) { return `https://scholar.google.com/citations?user=${encodeURIComponent(id)}`; }

function showError(el, err) {
  if (!el) return;
  el.innerHTML = `<div class="empty">Could not load this section (${esc(err.message)}).
    If you opened the file directly from disk, run a local web server instead (see README).</div>`;
  console.error(err);
}

function toast(msg) {
  let t = $(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.append(t); }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("show"), 1800);
}

/* ---------- motion ---------- */

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canObserve = !reduceMotion && "IntersectionObserver" in window;

// Fade elements up as they scroll into view; elements arriving together are staggered.
const revealObserver = canObserve ? new IntersectionObserver((entries, obs) => {
  entries.filter((e) => e.isIntersecting).forEach((e, k) => {
    e.target.style.setProperty("--d", `${Math.min(k * 0.07, 0.5)}s`);
    e.target.classList.add("in");
    obs.unobserve(e.target);
  });
}, { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }) : null;

function reveal(nodes) {
  if (!revealObserver) return;
  for (const el of nodes) {
    el.classList.add("reveal");
    el.addEventListener("animationend", function done(ev) {
      if (ev.target !== el) return;
      el.classList.remove("reveal", "in");
      el.style.removeProperty("--d");
      el.removeEventListener("animationend", done);
    });
    revealObserver.observe(el);
  }
}

function whenVisible(el, fn) {
  if (!el) return;
  if (!canObserve) { fn(); return; }
  const obs = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { obs.disconnect(); fn(); }
  }, { threshold: 0.25 });
  obs.observe(el);
}

// Count a number up from zero when it scrolls into view.
function countUp(el, duration = 1300) {
  const target = Number(el.textContent);
  if (!canObserve || !Number.isFinite(target) || target === 0) return;
  el.textContent = "0";
  whenVisible(el, () => {
    const start = performance.now();
    const step = (now) => {
      const p = Math.min((now - start) / duration, 1);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

function trackScroll() {
  const header = $(".site-header");
  const bar = $(".progress");
  let ticking = false;
  const update = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    header.classList.toggle("scrolled", scrollY > 8);
    bar.style.setProperty("--p", max > 0 ? Math.min(scrollY / max, 1).toFixed(4) : 0);
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

const LOGO_SVG = `<svg class="logo" viewBox="-4 -4 328 108" role="img" aria-label="SWE">
  <path class="lg-s1" fill="#000" d="M78 0H31.5A31.5 31.5 0 0 0 31.5 63H46.5V37H31.5A5.5 5.5 0 0 1 31.5 26H78Z"/>
  <path class="lg-s2" fill="#ED1C2E" d="M0 100H46.5A31.5 31.5 0 0 0 46.5 37V63A5.5 5.5 0 0 1 46.5 74H0Z"/>
  <path class="lg-w" fill="#000" d="M90 0H118L134 53.33 150 0H178L194 53.33 210 0H238L208 100H180L164 46.67 148 100H120Z"/>
  <path class="lg-e" fill="#ED1C2E" d="M250 0H320V26H276V37H312V63H276V74H320V100H250Z"/>
  <circle class="lg-dot" fill="#ED1C2E" cx="164" cy="88.5" r="8.5"/>
</svg>`;

function logoIntro() {
  // Play the logo animation once per browser session.
  if (reduceMotion) return false;
  try {
    if (sessionStorage.getItem("swe-logo")) return false;
    sessionStorage.setItem("swe-logo", "1");
  } catch { /* storage blocked: just play it */ }
  return true;
}

/* ---------- layout ---------- */

function renderHeader() {
  const page = document.body.dataset.page;
  const links = NAV.map((n) =>
    `<a href="${n.href}"${n.page === page ? ' class="active" aria-current="page"' : ""}>${n.label}</a>`).join("");
  $("#site-header").outerHTML = `
    <div class="topbar"><div class="container">
      <a href="${SITE.orgUrl}">${SITE.org}</a>
      <a class="btn btn-red" href="mailto:${SITE.email}">Contact us</a>
    </div></div>
    <header class="site-header">
      <div class="container header-inner">
        <a class="brand" href="index.html" aria-label="${SITE.name} home">
          ${logoIntro() ? LOGO_SVG.replace('class="logo"', 'class="logo logo-intro"') : LOGO_SVG}
          <span class="brand-text"><strong>${SITE.longName}</strong><span>${SITE.org}</span></span>
        </a>
        <button class="nav-toggle" aria-label="Menu" aria-expanded="false">&#9776;</button>
        <nav class="nav">${links}</nav>
      </div>
      <div class="progress" aria-hidden="true"></div>
    </header>`;
  const toggle = $(".nav-toggle");
  toggle.addEventListener("click", () => toggle.setAttribute("aria-expanded", String($(".nav").classList.toggle("open"))));
  trackScroll();
}

function renderFooter() {
  $("#site-footer").outerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <img src="assets/img/logo-swe-white.svg" alt="SWE">
            <p>${SITE.name} (${SITE.longName}) at ${SITE.org} develops frameworks, methods and tools for
              verifiable agentic AI, first for software engineering, then for other domains.</p>
          </div>
          <div>
            <h4>Explore</h4>
            <ul>${NAV.map((n) => `<li><a href="${n.href}">${n.label}</a></li>`).join("")}</ul>
          </div>
          <div>
            <h4>Contact</h4>
            <ul>
              <li><a href="mailto:${SITE.email}">${SITE.email}</a></li>
              <li><a href="${SITE.orgUrl}">${SITE.org}</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">© ${new Date().getFullYear()} ${SITE.name} · ${SITE.longName} · ${SITE.org}</div>
      </div>
    </footer>`;
}

/* ---------- data ---------- */

let dataPromise;
function loadData() {
  dataPromise ??= Promise.all([
    loadJSON("publications"), loadJSON("publications-extra"), loadJSON("members"), loadJSON("research"),
  ]).then(([raw, extra, members, research]) => buildData(raw, extra, members, research));
  return dataPromise;
}

function buildData(raw, extra, members, research) {
  const themes = research.themes || [];
  const memberIds = new Set();
  const memberNames = new Set();
  for (const g of members.groups || []) for (const m of g.members || []) {
    if (m.openalex) memberIds.add(m.openalex);
    [m.name, ...(m.aliases || [])].forEach((n) => memberNames.add(normName(n)));
  }
  const hidden = new Set(extra.hide || []);
  const overrides = extra.overrides || {};
  const added = (extra.add || []).map((p) => ({ ...p, manual: true }));
  const pubs = [...added, ...(raw.items || []).filter((p) => !hidden.has(p.id))].map((p, i) => {
    const pub = { ...p, ...(overrides[p.id] || {}), order: i };
    pub.year = String(pub.year || "");
    pub.type = pub.type || "other";
    pub.authors = (pub.authors || []).map((a) => (typeof a === "string" ? { name: a } : a));
    if (!pub.topics) {
      const hay = `${pub.title} ${pub.venue || ""}`.toLowerCase();
      pub.topics = themes.filter((t) => (t.match || []).some((m) => hay.includes(m.toLowerCase()))).map((t) => t.id);
    }
    return pub;
  });
  // Only the last N calendar years (plus accepted papers dated later), if recent_years is set.
  const recentYears = Number(extra.recent_years) || 0;
  const sinceYear = recentYears ? new Date().getFullYear() - recentYears + 1 : null;
  if (sinceYear) {
    const kept = pubs.filter((p) => Number(p.year) >= sinceYear);
    pubs.length = 0;
    pubs.push(...kept);
  }
  // Newest year first; within a year, hand-added (newest, not yet indexed) papers first, then by date.
  pubs.sort((a, b) => b.year.localeCompare(a.year) || (b.manual === true) - (a.manual === true)
    || (b.date || "").localeCompare(a.date || "") || a.order - b.order);
  const isMember = (a) => (a.openalex && memberIds.has(a.openalex)) || memberNames.has(normName(a.name));
  return { raw, pubs, members, themes, isMember, sinceYear };
}

function countBy(pubs) {
  const years = pubs.map((p) => Number(p.year)).filter(Boolean);
  return {
    total: pubs.length,
    journal: pubs.filter((p) => p.type === "journal").length,
    conference: pubs.filter((p) => p.type === "conference").length,
    first: years.length ? Math.min(...years) : null,
    last: years.length ? Math.max(...years) : null,
  };
}

function pubUrl(p) { return p.doi ? `https://doi.org/${p.doi}` : (p.url || p.pdf || ""); }

function venueLine(p) {
  const bits = [p.venue];
  if (p.volume) bits.push(`vol. ${p.volume}${p.issue ? `, no. ${p.issue}` : ""}`);
  if (p.pages) bits.push(`pp. ${p.pages}`);
  return bits.filter(Boolean).join(" · ");
}

function bibtex(p) {
  const kind = { journal: "article", conference: "inproceedings", chapter: "incollection", book: "book", thesis: "phdthesis" }[p.type] || "misc";
  const ascii = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
  const firstAuthor = ascii(p.authors[0]?.name || "anon").split(/\s+/).pop().toLowerCase().replace(/[^a-z]/g, "");
  const firstWord = ascii(p.title).toLowerCase().split(/\s+/).find((w) => w.replace(/[^a-z]/g, "").length > 3) || "paper";
  const fields = [
    ["title", `{${p.title}}`],
    ["author", p.authors.map((a) => ascii(a.name)).join(" and ")],
    [kind === "article" ? "journal" : kind === "misc" ? "howpublished" : "booktitle", p.venue],
    ["year", p.year],
    ["volume", p.volume],
    ["number", p.issue],
    ["pages", p.pages && String(p.pages).replace(/-+/, "--")],
    ["doi", p.doi],
  ].filter(([, v]) => v);
  const key = `${firstAuthor}${p.year}${firstWord.replace(/[^a-z]/g, "")}`;
  return `@${kind}{${key},\n${fields.map(([k, v]) => `  ${k} = {${v}}`).join(",\n")}\n}`;
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    document.body.append(ta); ta.select();
    const ok = document.execCommand("copy"); ta.remove(); return ok;
  }
}

/* ---------- home ---------- */

// Hero slideshow. The photos are in index.html; this adds the dots and the play/pause button.
// The red bar under the current dot is a CSS animation: when it fills up, the next photo comes in,
// so pausing that animation (hover, keyboard focus, pause button, hidden tab) pauses the slideshow.
function heroSlides() {
  const panel = $(".hero-panel");
  const slides = panel ? [...panel.querySelectorAll(".slide")] : [];
  const bar = panel && panel.querySelector(".slide-controls");
  if (slides.length < 2 || !bar) return;
  const n = slides.length;
  const autoplay = !reduceMotion;
  let current = Math.max(0, slides.findIndex((s) => s.classList.contains("active")));

  bar.innerHTML = slides.map((_, i) =>
    `<button class="slide-dot" type="button" aria-label="Show photo ${i + 1} of ${n}"></button>`).join("")
    + (autoplay ? `<button class="slide-toggle" type="button" aria-label="Pause slideshow"></button>` : "");
  bar.hidden = false;
  const dots = [...bar.querySelectorAll(".slide-dot")];
  slides.forEach((s, i) => {
    s.setAttribute("aria-roledescription", "slide");
    s.setAttribute("aria-label", `${i + 1} of ${n}`);
    // An outgoing photo keeps its zoom until it has faded out, so it does not jump.
    s.addEventListener("transitionend", (e) => {
      if (e.target === s && !s.classList.contains("active")) s.classList.remove("leaving");
    });
  });

  function show(i) {
    i = (i + n) % n;
    if (i !== current) {
      slides[current].classList.replace("active", "leaving");
      slides[i].classList.remove("leaving");
      slides[i].classList.add("active");
      current = i;
    }
    slides.forEach((s, k) => s.setAttribute("aria-hidden", String(k !== i)));
    dots.forEach((d, k) => d.setAttribute("aria-current", String(k === i)));
  }
  show(current);

  dots.forEach((d, i) => d.addEventListener("click", () => show(i)));
  if (!autoplay) return;

  bar.classList.add("playing");
  bar.addEventListener("animationend", (e) => {
    if (e.animationName === "slideFill" && e.target.getAttribute("aria-current") === "true") show(current + 1);
  });
  const toggle = bar.querySelector(".slide-toggle");
  toggle.addEventListener("click", () => {
    const paused = panel.classList.toggle("paused");
    toggle.setAttribute("aria-label", paused ? "Play slideshow" : "Pause slideshow");
  });
  document.addEventListener("visibilitychange", () => panel.classList.toggle("tab-hidden", document.hidden));

  // Swipe left / right on touch screens.
  let x0 = null;
  panel.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  panel.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 40) show(current + (dx < 0 ? 1 : -1));
  }, { passive: true });
}

async function renderHome() {
  let data;
  try { data = await loadData(); } catch (e) { showError($("#recent-pubs"), e); return; }
  const c = countBy(data.pubs);

  $("#hero-stats").innerHTML = [
    [c.total, data.sinceYear ? `Publications since ${data.sinceYear}` : "Publications"],
    [c.journal, "Journal articles"], [c.conference, "Conference papers"],
    [data.pubs.filter((p) => p.code).length, "Papers with code"],
  ].map(([n, l]) => `<div class="stat"><strong>${esc(n)}</strong><span>${esc(l)}</span></div>`).join("");

  $("#themes").innerHTML = data.themes.map((t, i) => `
    <a class="theme" href="publications.html?topic=${encodeURIComponent(t.id)}">
      <svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[t.icon] || ICONS.code}</svg>
      <span class="focus"${i === 0 ? "" : ' style="visibility:hidden" aria-hidden="true"'}>Current focus</span>
      <h3>${esc(t.title)}</h3>
      <p>${esc(t.summary)}</p>
    </a>`).join("");

  // Selected publications: the most recent ones, newest first.
  $("#recent-pubs").innerHTML = `<ul class="recent">${data.pubs.slice(0, 6).map((p) => {
    const url = pubUrl(p);
    const extras = [p.status, p.code && `<a href="${esc(p.code)}">Code</a>`].filter(Boolean);
    return `<li><div class="yr">${esc(p.year)}</div><div>
      <div class="t">${url ? `<a href="${esc(url)}">${esc(p.title)}</a>` : esc(p.title)}</div>
      <div class="v">${esc(p.venue || TYPE_LABELS[p.type])}${extras.length ? ` · ${extras.map((x) => (x === p.status ? esc(x) : x)).join(" · ")}` : ""}</div></div></li>`;
  }).join("")}</ul>`;

  if (c.first) {
    const perYear = {};
    data.pubs.forEach((p) => { if (p.year) perYear[p.year] = (perYear[p.year] || 0) + 1; });
    const max = Math.max(...Object.values(perYear));
    const bars = [];
    for (let y = c.first; y <= c.last; y++) {
      const n = perYear[y] || 0;
      bars.push(`<div style="--h:${(n / max) * 100}%;--i:${y - c.first}"${n ? ` data-y="${y}" data-n="${n}"` : ""} title="${y}: ${n}"></div>`);
    }
    $("#chart").innerHTML = `
      <h3>Publications per year</h3>
      <div class="sub">${c.total} publications, ${c.first}–${c.last}</div>
      <div class="bars">${bars.join("")}</div>
      <div class="bar-axis"><span>${c.first}</span><span>${c.last}</span></div>`;
  }

  const lead = (data.members.groups || []).find((g) => g.highlight)?.members?.[0];
  if (lead) $("#lead").innerHTML = leadCard(lead, { compact: true });

  // Motion: count-up stats, self-drawing theme icons, growing bars, scroll reveals.
  document.querySelectorAll("#hero-stats strong").forEach((el) => countUp(el));
  const themesEl = $("#themes");
  themesEl.querySelectorAll("svg *").forEach((s) => s.setAttribute("pathLength", "100"));
  whenVisible(themesEl, () => themesEl.classList.add("draw"));
  const barsEl = $(".bars");
  if (barsEl) whenVisible(barsEl, () => barsEl.classList.add("grow"));
  reveal(document.querySelectorAll(".band h2, #themes .theme, .section-title, #recent-pubs li, #chart, #recent-pubs + .btn, #lead"));
}

/* ---------- members ---------- */

function avatar(m) {
  return m.photo
    ? `<div class="avatar has-photo"><img src="${esc(m.photo)}" alt="${esc(m.name)}" loading="lazy"></div>`
    : `<div class="avatar" aria-hidden="true">${esc(initials(m.name))}</div>`;
}

function memberLinks(m) {
  const L = m.links || {};
  return [
    m.scholar && [scholarUrl(m.scholar), "Google Scholar"],
    L.website && [L.website, "Website"],
    L.github && [L.github, "GitHub"],
    L.email && [`mailto:${L.email}`, "Email"],
  ].filter(Boolean);
}

function leadCard(m, { compact = false } = {}) {
  const links = memberLinks(m).map(([u, l]) => `<a class="btn btn-dark" href="${esc(u)}">${esc(l)} <span class="arrow"></span></a>`);
  if (compact) links.push(`<a class="btn btn-line" href="members.html">All members <span class="arrow"></span></a>`);
  else links.push(`<a class="btn btn-line" href="publications.html">Publications <span class="arrow"></span></a>`);
  return `<div class="lead-card">
      ${avatar(m)}
      <div>
        <div class="role">${esc(m.role || "")}</div>
        <h2>${esc(m.name)}</h2>
        <div class="aff">${esc(m.affiliation || "")}</div>
        ${m.bio ? `<p>${esc(m.bio)}</p>` : ""}
        ${(m.interests || []).length ? `<div class="tags">${m.interests.map((i) => `<span class="tag">${esc(i)}</span>`).join("")}</div>` : ""}
        <div class="btn-row">${links.join("")}</div>
      </div>
    </div>`;
}

function personCard(m) {
  const links = memberLinks(m).map(([u, l]) => `<a href="${esc(u)}">${esc(l)}</a>`).join("");
  return `<div class="card person">
      ${avatar(m)}
      <div>
        <h3>${esc(m.name)}</h3>
        ${m.role ? `<div class="role">${esc(m.role)}</div>` : ""}
        ${links ? `<div class="links">${links}</div>` : ""}
      </div>
    </div>`;
}

async function renderMembersPage() {
  const el = $("#members");
  let members;
  try { members = await loadJSON("members"); } catch (e) { showError(el, e); return; }
  const groups = (members.groups || []).filter((g) => (g.members || []).length);
  const leads = groups.filter((g) => g.highlight);
  const others = groups.filter((g) => !g.highlight);
  el.innerHTML = leads.flatMap((g) => g.members).map((m) => `<div class="card">${leadCard(m)}</div>`).join("")
    + others.map((g) => `<h2 class="group-title">${esc(g.title)}</h2>
        <div class="people">${g.members.map(personCard).join("")}</div>`).join("")
    + (others.length ? "" : `<div class="notice"><p><strong>We are growing.</strong>
        Researchers and students of ${SITE.name} will be listed here soon. Interested in joining?
        Write to <a href="mailto:${SITE.email}">${SITE.email}</a>.</p></div>`);
  reveal(el.querySelectorAll(":scope > .card, .group-title, .person, .notice"));
}

/* ---------- publications ---------- */

function pubItem(p, data, themeTitles) {
  const url = pubUrl(p);
  const authors = p.authors.map((a) => (data.isMember(a) ? `<strong>${esc(a.name)}</strong>` : esc(a.name))).join(", ");
  const badges = [`<span class="badge badge-${esc(p.type)}">${esc(TYPE_LABELS[p.type] || "Other")}</span>`,
    p.status && `<span class="badge badge-status">${esc(p.status)}</span>`,
    ...p.topics.map((t) => `<span class="badge badge-topic">${esc(themeTitles[t] || t)}</span>`)].filter(Boolean).join("");
  const links = [
    p.doi && `<a href="https://doi.org/${esc(p.doi)}">DOI</a>`,
    !p.doi && p.url && `<a href="${esc(p.url)}">Link</a>`,
    p.pdf && `<a href="${esc(p.pdf)}">PDF</a>`,
    p.code && `<a href="${esc(p.code)}">Code</a>`,
    ...(p.links || []).map((l) => `<a href="${esc(l.url)}">${esc(l.label)}</a>`),
    `<button type="button" data-bib="${esc(p.id)}">Copy BibTeX</button>`,
  ].filter(Boolean).join("");
  return `<li class="pub">
      <div class="pub-badges">${badges}</div>
      <div class="pub-title">${url ? `<a href="${esc(url)}">${esc(p.title)}</a>` : esc(p.title)}</div>
      ${authors ? `<div class="pub-authors">${authors}</div>` : ""}
      ${venueLine(p) ? `<div class="pub-venue">${esc(venueLine(p))}</div>` : ""}
      <div class="pub-links">${links}</div>
    </li>`;
}

async function renderPublicationsPage() {
  const listEl = $("#pub-list");
  let data;
  try { data = await loadData(); } catch (e) { showError(listEl, e); return; }
  const { pubs, themes, raw } = data;
  const c = countBy(pubs);
  const themeTitles = Object.fromEntries(themes.map((t) => [t.id, t.title]));

  $("#pub-summary").innerHTML = [
    [c.total, "Publications"], [c.journal, "Journal articles"], [c.conference, "Conference papers"], [`${c.first}–${c.last}`, "Years"],
  ].map(([n, l]) => `<div><strong>${esc(n)}</strong><span>${esc(l)}</span></div>`).join("");
  document.querySelectorAll("#pub-summary strong").forEach((el) => countUp(el));

  const years =[...new Set(pubs.map((p) => p.year).filter(Boolean))].sort().reverse();
  const types = Object.keys(TYPE_LABELS).filter((t) => pubs.some((p) => p.type === t));
  $("#f-year").innerHTML = `<option value="">All years</option>${years.map((y) => `<option>${esc(y)}</option>`).join("")}`;
  $("#f-type").innerHTML = `<option value="">All types</option>${types.map((t) => `<option value="${t}">${TYPE_LABELS[t]}</option>`).join("")}`;
  $("#f-topic").innerHTML = `<option value="">All topics</option>${themes.map((t) => `<option value="${esc(t.id)}">${esc(t.title)}</option>`).join("")}`;

  const lead = (data.members.groups || []).find((g) => g.highlight)?.members?.[0];
  const scholarLink = lead?.scholar ? `the <a href="${scholarUrl(lead.scholar)}">Google Scholar profile</a> of ${esc(lead.name)}` : "Google Scholar";
  $("#pub-scope").textContent = data.sinceYear
    ? `Journal articles, conference papers and other work by SWE Lab members since ${data.sinceYear}. Search, or filter by year, type and topic.`
    : "Journal articles, conference papers and other work by SWE Lab members. Search, or filter by year, type and topic.";
  $("#source-note").innerHTML = (data.sinceYear ? `This list covers ${data.sinceYear} onwards; for earlier work see ${scholarLink}. ` : "")
    + `Collected from <a href="https://openalex.org/">OpenAlex</a>${raw.generated ? ` on ${esc(raw.generated.slice(0, 10))}` : ""}
    and checked against ${scholarLink}.
    Missing or wrong entry? Write to <a href="mailto:${SITE.email}">${SITE.email}</a>.`;

  const params = new URLSearchParams(location.search);
  const state = { q: params.get("q") || "", year: params.get("year") || "", type: params.get("type") || "", topic: params.get("topic") || "" };
  $("#f-q").value = state.q; $("#f-year").value = state.year; $("#f-type").value = state.type; $("#f-topic").value = state.topic;

  const matches = (p) => {
    if (state.year && p.year !== state.year) return false;
    if (state.type && p.type !== state.type) return false;
    if (state.topic && !p.topics.includes(state.topic)) return false;
    if (state.q) {
      const hay = `${p.title} ${p.venue || ""} ${p.authors.map((a) => a.name).join(" ")}`.toLowerCase();
      return state.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
    }
    return true;
  };

  function draw() {
    const qs = new URLSearchParams(Object.entries(state).filter(([, v]) => v));
    history.replaceState(null, "", qs.toString() ? `?${qs}` : location.pathname);
    const shown = pubs.filter(matches);
    const filtered = Object.values(state).some(Boolean);
    $("#pub-count").innerHTML = `Showing ${shown.length} of ${pubs.length} publications`
      + (filtered ? `<button type="button" id="f-clear">Clear filters</button>` : "");
    $("#f-clear")?.addEventListener("click", () => {
      Object.keys(state).forEach((k) => { state[k] = ""; });
      $("#f-q").value = ""; $("#f-year").value = ""; $("#f-type").value = ""; $("#f-topic").value = "";
      draw();
    });
    if (!shown.length) { listEl.innerHTML = `<div class="empty">No publications match these filters.</div>`; return; }
    const byYear = new Map();
    shown.forEach((p) => { const y = p.year || "Undated"; byYear.set(y, [...(byYear.get(y) || []), p]); });
    listEl.innerHTML = [...byYear].map(([y, ps]) => `
      <div class="pub-year"><h2>${esc(y)}</h2><span>${ps.length} publication${ps.length === 1 ? "" : "s"}</span></div>
      <ul class="pub-list">${ps.map((p) => pubItem(p, data, themeTitles)).join("")}</ul>`).join("");
    reveal(listEl.querySelectorAll(".pub-year, .pub"));
  }

  $("#f-q").addEventListener("input", (e) => { state.q = e.target.value.trim(); draw(); });
  for (const k of ["year", "type", "topic"]) $(`#f-${k}`).addEventListener("change", (e) => { state[k] = e.target.value; draw(); });
  listEl.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-bib]");
    if (!btn) return;
    const p = pubs.find((x) => x.id === btn.dataset.bib);
    toast((await copyText(bibtex(p))) ? "BibTeX copied" : "Could not copy");
  });
  draw();
}

/* ---------- boot ---------- */

document.addEventListener("DOMContentLoaded", () => {
  renderHeader();
  renderFooter();
  const page = document.body.dataset.page;
  if (page === "home") { heroSlides(); renderHome(); }
  else if (page === "publications") renderPublicationsPage();
  else if (page === "members") renderMembersPage();
});
