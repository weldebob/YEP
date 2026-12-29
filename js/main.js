/* Shared header + footer + nav toggle.
   Each page just needs <div id="site-header"></div>, the page
   content, then <div id="site-footer"></div>. Edit the HTML
   strings below to update nav/footer site-wide. */

const NAV_LINKS = [
  { href: "index.html",    label: "Home"     },
  { href: "ask.html",      label: "Ask"      },
  { href: "services.html", label: "Services" },
  { href: "the-hague.html", label: "The Hague" },
  { href: "friends.html",  label: "New friends" },
  { href: "about.html",    label: "About"    },
  { href: "contact.html",  label: "Contact"  },
];

function currentPage() {
  const path = window.location.pathname.split("/").pop();
  return path === "" ? "index.html" : path;
}

function renderHeader() {
  const here = currentPage();
  const links = NAV_LINKS.map(l =>
    `<a href="${l.href}"${l.href === here ? ' class="is-active"' : ""}>${l.label}</a>`
  ).join("");

  document.getElementById("site-header").innerHTML = `
    <header class="site-header">
      <div class="container">
        <a class="site-logo" href="index.html">Your Expat <span>Partner</span></a>
        ${here === "index.html" ? "" : `<form class="header-ask" role="search" action="ask.html">
          <label class="visually-hidden" for="header-q">Ask a question</label>
          <input id="header-q" name="q" type="text" autocomplete="off" placeholder="Ask anything about moving with us">
          <button type="submit">Ask</button>
        </form>`}
        <button class="nav-toggle" aria-label="Toggle navigation" aria-expanded="false">&#9776;</button>
        <nav class="site-nav" id="site-nav">${links}</nav>
      </div>
    </header>`;

  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  const ask = document.querySelector(".header-ask");
  if (ask) ask.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = ask.querySelector("input").value.trim();
    if (q) YEP.ask(q);
  });

  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
}

function renderFooter() {
  const year = new Date().getFullYear();
  // Social profiles.
  const SOCIAL = [
    { label: "Facebook: Dutch in Atlanta, help for Expats", href: "https://www.facebook.com/yourexpatpartner" },
    { label: "Leontien on LinkedIn", href: "https://www.linkedin.com/in/leontienvisser-02864a2a" },
  ];
  document.getElementById("site-footer").innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <div class="site-logo" style="color:#fff">Your Expat <span>Partner</span></div>
            <p style="margin-top:0.5rem;color:rgba(251,248,244,0.75)">
              Helping expatriates and their families land smoothly in the greater Atlanta area and the Netherlands.
            </p>
          </div>
          <div>
            <h4>Explore</h4>
            <ul>
              ${NAV_LINKS.map(l => `<li><a href="${l.href}">${l.label}</a></li>`).join("")}
            </ul>
          </div>
          <div>
            <h4>Contact</h4>
            <ul>
              <li>Atlanta, Georgia, USA</li>
              <li>Amsterdam · The Hague · Rotterdam · Utrecht</li>
              ${SOCIAL.map(l => `<li><a href="${l.href}" target="_blank" rel="noopener">${l.label}</a></li>`).join("")}
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          &copy; ${year} Your Expat Partner LLC. All rights reserved.
        </div>
      </div>
    </footer>`;
}

document.addEventListener("DOMContentLoaded", () => {
  renderHeader();
  renderFooter();
  document.querySelectorAll("[data-founder]").forEach((el) => el.replaceWith(YEP.founderCard()));
  YEP.continueBar();
});

/* ---------- Shared helpers for the move questions and the answer page ---------- */
const YEP = {
  // Build an element safely: text always goes in as text, never as HTML.
  h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) el.append(kid instanceof Node ? kid : String(kid));
    return el;
  },
  // Replace an element's children, skipping empty slots (null would otherwise show as the text "null").
  put(el, ...kids) {
    el.replaceChildren(...kids.flat().filter((k) => k !== null && k !== undefined && k !== false));
  },
  svg(paths, size = 40) {
    const s = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
    const t = document.createElement("template");
    t.innerHTML = s;
    return t.content.firstChild;
  },
  ICONS: {
    home: '<path d="M3 10l9-6 9 6M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
    school: '<path d="M3 21h18M5 21V8l7-5 7 5v13"/><path d="M9 12h6M9 16h6"/>',
    health: '<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/><path d="M12 9v5M9.5 11.5h5"/>',
    paper: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h7M9 16h7"/>',
    bank: '<path d="M3 10h18L12 4zM5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/>',
    people: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.5c3 0 6 1.8 6 5.5"/>',
    plane: '<path d="M2 16l20-8-6 12-3-5z"/><path d="M13 15l9-7"/>',
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    bike: '<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-8h5l3 8M9 8h3"/>',
    steps: '<path d="M4 18h5v-5h5V8h6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  },
  // A snippet of the site, as a card.
  snippetCard(s, { big = false, link = true } = {}) {
    const { h } = YEP;
    return h("article", { class: big ? "snip snip--big" : "snip" },
      big ? h("span", { class: "snip__icon" }, YEP.svg(YEP.ICONS[s.icon] || YEP.ICONS.map)) : null,
      h("div", { class: "snip__body" },
        h("span", { class: "snip__section", text: s.section }),
        h("h3", { text: s.title }),
        h("p", { text: s.excerpt }),
        link ? h("a", { href: s.url.replace(/^\//, ""), class: "snip__link", text: "Open this section →" }) : null));
  },
  // Leontien's own words (approved for the preview; see facts/facts.md).
  founderCard() {
    const { h } = YEP;
    return h("figure", { class: "founder" },
      h("blockquote", { text: "I started Your Expat Partner after our own family's move abroad. What I love is the people: helping them with what we once struggled with and learned to overcome. Above all, I love finding the right fit between a family and a place, from the home to the right school for the kids. As a realtor who has also done home staging, that's where my heart is. I don't do this alone: a small team works with me." }),
      h("figcaption", {}, h("img", { class: "avatar", src: "images/leontien.jpg", alt: "" }),
        h("span", {}, h("strong", { text: "Leontien" }), " · founder of Your Expat Partner")));
  },
  // A link to a part of the site that opens in place, so the visitor never leaves the conversation.
  // The section is read from our own page and shown below the link, with a way to open the full page.
  peek(link, cls = "") {
    const url = link.url.replace(/^\//, "");
    const wrap = YEP.h("div", { class: "peek " + cls });
    const panel = YEP.h("div", { class: "peek__panel", hidden: true });
    const btn = YEP.h("button", { type: "button", class: "peek__btn", "aria-expanded": "false", text: link.label + " ▾" });
    let loaded = false;
    btn.addEventListener("click", async () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = link.label + (open ? " ▴" : " ▾");
      panel.hidden = !open;
      if (!open || loaded) return;
      loaded = true;
      panel.replaceChildren(YEP.h("span", { class: "skeleton" }), YEP.h("span", { class: "skeleton skeleton--short" }));
      try {
        const [file, id] = url.split("#");
        const doc = new DOMParser().parseFromString(await (await fetch(file)).text(), "text/html");
        const sec = id ? doc.getElementById(id) : doc.querySelector("main") || doc.body;
        const body = sec.querySelector(".container") || sec;
        body.querySelectorAll("script, .btn, img, svg, figure, form, .split__image").forEach((n) => n.remove());
        body.querySelectorAll("a").forEach((a) => { a.target = "_blank"; a.rel = "noopener"; });
        const content = YEP.h("div", { class: "peek__content" });
        content.append(...[...body.childNodes].map((n) => document.importNode(n, true)));
        panel.replaceChildren(content, YEP.h("a", { class: "peek__full", href: url, target: "_blank", rel: "noopener", text: "Open the full page in a new tab ↗" }));
      } catch {
        panel.replaceChildren(YEP.h("a", { href: url, target: "_blank", rel: "noopener", text: "Open " + link.label + " in a new tab ↗" }));
      }
    });
    wrap.append(btn, panel);
    return wrap;
  },
  // On every other page, while someone is partway through the questions: a bar to carry on.
  continueBar() {
    if (/move\.html$/.test(location.pathname)) return;
    let st;
    try { st = JSON.parse(sessionStorage.getItem("yep-move")); } catch { return; }
    const s = st?.slots;
    if (!s || !(s.destination || s.employer)) return;
    const done = s.employer ? (s.employer.count ? 2 : 1) : ["destination", "timing"].filter((k) => s[k]).length + (s.who?.length ? 1 : 0) + (s.needs?.length ? 1 : 0);
    const next = s.employer ? (s.employer.count ? "result" : "employer") : !s.timing ? "when" : !s.who?.length ? "who" : !s.needs?.length ? "mind" : "result";
    const bar = YEP.h("a", { class: "continue-bar", href: "move.html#" + next },
      YEP.h("span", { class: "continue-bar__dot", "aria-hidden": "true" }),
      YEP.h("span", {}, YEP.h("strong", { text: "Your move page" }), YEP.h("span", { class: "continue-bar__count", text: ` · ${Math.min(done, 4)} of 4 answered` })),
      YEP.h("span", { class: "continue-bar__go", text: next === "result" ? "See my page →" : "Continue →" }));
    document.body.append(bar);
  },
  // Open the answer page for a question. The question goes in the #fragment, so it never reaches a server log.
  ask(q) {
    window.location.href = "ask.html#q=" + encodeURIComponent(q);
  },
};
