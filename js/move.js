/* The move questions (concept D1): where → when → who → what's on your mind → Your adventure.
   Plus the path for employers. Answers stay in this browser tab (sessionStorage) and are sent to
   /api/move only to write the Good to know notes and the page. Nothing is saved on the server. */

/* OPTIONS: must match MOVE in lib/site.js (a test checks) */
const OPTIONS = {
  "destinations": { "nl": "The Netherlands", "atlanta": "The Atlanta area", "nl-us": "From the Netherlands to the US", "unsure": "Not sure yet" },
  "cities": { "amsterdam": "Amsterdam", "the-hague": "The Hague", "rotterdam": "Rotterdam", "utrecht": "Utrecht", "elsewhere": "Elsewhere in the Netherlands" },
  "timings": { "soon": "In the next 3 months", "3-6": "In 3 to 6 months", "later": "Later than that", "here": "We've already arrived" },
  "who": { "me": "Just me", "partner": "My partner", "kids": "Kids" },
  "needs": { "housing": "A home", "schools": "Schools", "healthcare": "Healthcare", "paperwork": "Paperwork", "banking": "Banking", "settling": "Settling in", "prearrival": "Before we arrive" },
  "employerCounts": { "one": "One", "few": "A few this year", "ongoing": "Ongoing" },
  "employerServices": { "orientation": "Destination orientation", "home": "Home search and tours", "school": "School search", "settling": "Settling-in services", "spouse": "Spouse and partner support", "contact": "An ongoing point of contact" }
};
/* END OPTIONS */

(() => {
  const { h } = YEP;
  const KEY = "yep-move";
  const root = document.getElementById("move");
  const state = load();

  function load() {
    try { return JSON.parse(sessionStorage.getItem(KEY)) || fresh(); } catch { return fresh(); }
  }
  function fresh() { return { slots: { who: [], needs: [] }, gtk: {}, page: null, pageFor: "" }; }
  function save() { sessionStorage.setItem(KEY, JSON.stringify(state)); }
  const sig = (o) => JSON.stringify(o);

  // ---------- Talking to /api/move ----------
  const pending = {};
  function fetchGoodToKnow(step) {
    const key = step + ":" + sig(state.slots);
    if (state.gtk[step]?.key === key) return;
    state.gtk[step] = { key, loading: true };
    save();
    refresh(step);
    pending[step] = fetch("api/move", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slots: state.slots, step }),
    }).then((r) => r.json()).then((d) => d.good_to_know).catch(() => null).then((note) => {
      if (state.gtk[step]?.key !== key) return;
      state.gtk[step] = { key, note };
      save();
      refresh(step);
    });
  }
  function refresh(step) {
    document.querySelectorAll(`[data-gtk="${step}"]`).forEach((el) =>
      el.classList.contains("gtk-stage") ? el.dispatchEvent(new Event("gtk-ready")) : fillGtk(el, step));
  }

  // ---------- Pieces ----------
  function progress(n, total = 4) {
    return h("div", { class: "progress", "aria-label": `Question ${n} of ${total}` },
      Array.from({ length: total }, (_, i) => h("span", { class: i + 1 < n ? "is-done" : i + 1 === n ? "is-current" : "" })));
  }
  function answeredChips() {
    const s = state.slots, out = [];
    if (s.destination) out.push(s.city ? OPTIONS.cities[s.city] : OPTIONS.destinations[s.destination]);
    if (s.timing) out.push(OPTIONS.timings[s.timing]);
    if (s.who.length) out.push(s.who.map((w) => OPTIONS.who[w]).join(", ") + (s.kids_ages ? ` (${s.kids_ages})` : ""));
    return out.length ? h("div", { class: "answered" }, out.map((t) => h("span", { text: t }))) : null;
  }
  // Each reply gets its own heading, so the notes don't all read the same.
  const LABELS = { destination: "Good to know", timing: "Worth knowing", who: "From experience" };
  const gtkLabel = (step) => LABELS[step] || "Good to know";
  function gtkCard(step) {
    const el = h("div", { class: "gtk", "data-gtk": step });
    fillGtk(el, step);
    return el;
  }
  function fillGtk(el, step) {
    const g = state.gtk[step];
    el.replaceChildren();
    if (g?.loading) {
      el.classList.add("is-loading");
      el.append(h("span", { class: "gtk__label", text: gtkLabel(step) }), h("span", { class: "skeleton" }), h("span", { class: "skeleton skeleton--short" }));
      return;
    }
    el.classList.remove("is-loading");
    if (!g?.note?.text) { el.hidden = true; return; }
    el.hidden = false;
    el.append(h("span", { class: "gtk__label", text: gtkLabel(step) }), h("p", { text: g.note.text }));
    if (g.note.link) el.append(YEP.peek(g.note.link));
    if (step === "destination" && state.slots.destination === "nl" && !state.slots.employer) el.append(cityPicker());
  }
  // ---------- The Good to know reply, played in order (design D1-Motion) ----------
  // Who signs the notes. Placeholder until the owner approves her first name and photo.
  const OWNER = { name: "Leontien", photo: "images/leontien.jpg" };
  const REDUCE = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const signature = () => OWNER.name ? `From ${OWNER.name}, who started Your Expat Partner` : "From the founder of Your Expat Partner";
  const avatar = () => OWNER.photo
    ? h("img", { class: "avatar", src: OWNER.photo, alt: "" })
    : h("span", { class: "avatar avatar--placeholder", "aria-hidden": "true", text: "Y" });

  // Returns the reply area; reveals the question block `q` once the note has played.
  function stagedGtk(step, q) {
    const el = h("div", { class: "gtk-stage", "data-gtk": step });
    const start = performance.now();
    let shown = false;
    const showQuestion = (delay) => setTimeout(() => {
      q.inert = false;
      q.classList.add("is-in");
      setTimeout(() => q.classList.add("is-settled"), REDUCE ? 0 : 800);
    }, REDUCE ? 0 : delay);
    q.inert = true;
    if (!state.gtk[step]) { showQuestion(350); return el; }
    if (!REDUCE) setTimeout(() => {
      if (!shown) YEP.put(el, h("div", { class: "typing", role: "status", "aria-label": "Writing a note" }, avatar(), h("span", { class: "dots" }, h("i"), h("i"), h("i"))));
    }, 350);
    const finish = () => {
      const g = state.gtk[step];
      if (shown || !g || g.loading) return;
      shown = true;
      if (!g.note?.text) { el.replaceChildren(); showQuestion(0); return; }
      const wait = REDUCE ? 0 : Math.max(0, 1300 - (performance.now() - start));
      setTimeout(() => {
        const { card, length } = noteCard(g.note, step);
        el.replaceChildren(card);
        showQuestion(length + 600);
      }, wait);
    };
    el.addEventListener("gtk-ready", finish);
    finish();
    return el;
  }
  // The note: signed, sentences fading in one by one, then the link. Returns how long it takes (ms).
  function noteCard(note, step) {
    const sentences = note.text.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) || [note.text];
    const at = (i) => ({ style: REDUCE ? null : `animation-delay:${300 + 700 * i}ms` });
    const card = h("div", { class: "gtk rise" },
      h("div", { class: "gtk__from" }, avatar(), h("span", { text: signature() })),
      h("span", { class: "gtk__label", text: gtkLabel(step) }),
      h("p", {}, sentences.map((t, i) => h("span", { class: "fade", ...at(i), text: t.trim() + " " }))));
    const n = sentences.length;
    if (note.link) { const pk = YEP.peek(note.link, "fade"); if (!REDUCE) pk.style.animationDelay = `${300 + 700 * n}ms`; card.append(pk); }
    if (step === "destination" && state.slots.destination === "nl" && !state.slots.employer) {
      const more = cityPicker();
      more.classList.add("fade");
      if (!REDUCE) more.style.animationDelay = `${300 + 700 * n}ms`;
      card.append(more);
    }
    return { card, length: 300 + 700 * n };
  }

  // "Know where yet?" lives inside the Good to know card after they answer the Netherlands.
  function cityPicker() {
    const s = state.slots;
    const wrap = h("div", { class: "gtk__more" });
    const draw = () => {
      const bub = document.querySelector(".bubble");
      if (bub) bub.textContent = saidWhere();
      YEP.put(wrap, 
        h("p", { class: "qgroup__label", text: "Know where yet? (optional)" }),
        h("div", { class: "pills pills--small" }, Object.entries(OPTIONS.cities).map(([k, v]) =>
          choiceButton(k === "elsewhere" ? "Somewhere else" : v, s.city === k, () => { s.city = s.city === k ? null : k; save(); draw(); }))),
        s.city === "the-hague" ? h("p", { class: "gtk__line", text: "In The Hague region, people moving there for a government role are a first focus for us." }) : null);
    };
    draw();
    return wrap;
  }
  function choiceButton(label, selected, onclick) {
    return h("button", { type: "button", class: "pill" + (selected ? " is-selected" : ""), "aria-pressed": selected ? "true" : "false", onclick, text: label });
  }
  // multi: show a Continue button (multi-choice); single-choice answers advance on tap.
  function screen({ n, title, body, step, said, next, back, multi, cont = "Continue" }) {
    const q = h("div", { class: "qblock" },
      h("p", { class: "qscreen__count", text: `Question ${n} of 4` }),
      h("h1", { text: title }),
      body,
      multi ? h("a", { href: next, class: "btn btn--primary qscreen__continue", text: cont }) : null,
      h("a", { href: next, class: "qscreen__skipq", text: "Skip this question" }));
    return h("div", { class: "container qscreen" },
      h("div", { class: "qscreen__top" },
        h("div", { class: "qscreen__left" }, h("a", { href: back, class: "qscreen__back", text: "← Back" }), progress(n)),
        h("a", { href: "#result", class: "qscreen__skip", text: "Skip to my page" })),
      said ? h("div", { class: "bubble-row" }, h("span", { class: "bubble slide-in", text: said })) : null,
      stagedGtk(step, q),
      q);
  }

  // ---------- Screens ----------
  function when() {
    const s = state.slots;
    const body = h("div", { class: "pills pills--grid" }, Object.entries(OPTIONS.timings).map(([k, v]) =>
      choiceButton(v, s.timing === k, () => { s.timing = k; save(); location.hash = "#who"; })));
    return screen({ n: 2, title: "When are you moving?", body, step: "destination", said: saidWhere(), next: "#who", back: "index.html" });
  }
  const saidWhere = () => state.slots.destination
    ? (state.slots.city ? `${OPTIONS.destinations[state.slots.destination]}, ${OPTIONS.cities[state.slots.city]}` : OPTIONS.destinations[state.slots.destination]) : "";
  const saidWho = () => state.slots.who.length
    ? state.slots.who.map((w) => OPTIONS.who[w]).join(", ") + (state.slots.kids_ages ? ` (${state.slots.kids_ages})` : "") : "";

  function who() {
    const s = state.slots;
    const body = h("div", { class: "qbody" });
    const draw = () => {
      const ages = s.who.includes("kids") ? h("div", { class: "qgroup" },
        h("label", { for: "ages", class: "qgroup__label", text: "Kids' ages (helps with schools)" }),
        h("input", { id: "ages", type: "text", class: "qinput", value: s.kids_ages || "", maxlength: "40", placeholder: "For example 8 and 11",
          oninput: (e) => { s.kids_ages = e.target.value; save(); } })) : null;
      YEP.put(body, 
        h("div", { class: "pills" }, Object.entries(OPTIONS.who).map(([k, v]) =>
          choiceButton(v, s.who.includes(k), () => {
            s.who = s.who.includes(k) ? s.who.filter((x) => x !== k) : k === "me" ? ["me"] : [...s.who.filter((x) => x !== "me"), k];
            save(); draw();
          }))),
        ages);
    };
    draw();
    return screen({ n: 3, title: "Who's coming along?", body, step: "timing", said: state.slots.timing ? OPTIONS.timings[state.slots.timing] : "", next: "#mind", back: "#when", multi: true });
  }

  function mind() {
    const s = state.slots;
    const body = h("div", { class: "qbody" });
    const draw = () => {
      YEP.put(body, 
        h("p", { class: "qgroup__label", text: "Pick as many as you like" }),
        h("div", { class: "pills" }, Object.entries(OPTIONS.needs).map(([k, v]) =>
          choiceButton(v, s.needs.includes(k), () => {
            s.needs = s.needs.includes(k) ? s.needs.filter((x) => x !== k) : [...s.needs, k];
            save(); draw();
          }))),
        h("div", { class: "qgroup" },
          h("label", { for: "note", class: "qgroup__label", text: "Anything else on your mind? (optional)" }),
          h("textarea", { id: "note", class: "qinput qinput--area", maxlength: "300", rows: "3",
            oninput: (e) => { s.note = e.target.value; save(); } }, s.note || "")));
    };
    draw();
    return screen({ n: 4, title: "What's on your mind most?", body, step: "who", said: saidWho(), next: "#result", back: "#who", multi: true, cont: "Show my page" });
  }

  function employer() {
    const s = state.slots;
    s.employer = s.employer || { count: null, services: [] };
    const form = h("div", { class: "qcard emp" });
    const draw = () => {
      YEP.put(form, 
        h("fieldset", {}, h("legend", { text: "1. Where are your people moving?" }),
          h("div", { class: "pills" }, ["nl", "atlanta", "nl-us"].map((k) =>
            choiceButton(OPTIONS.destinations[k], s.destination === k, () => { s.destination = k; s.city = null; save(); fetchGoodToKnow("employer"); draw(); })))),
        h("fieldset", {}, h("legend", { text: "2. How many people or families, roughly?" }),
          h("div", { class: "pills" }, Object.entries(OPTIONS.employerCounts).map(([k, v]) =>
            choiceButton(v, s.employer.count === k, () => { s.employer.count = k; save(); draw(); })))),
        h("fieldset", {}, h("legend", { text: "3. What should we take on?" }),
          h("div", { class: "checks" }, Object.entries(OPTIONS.employerServices).map(([k, v]) =>
            h("label", {}, h("input", { type: "checkbox", checked: s.employer.services.includes(k), onchange: (e) => {
              s.employer.services = e.target.checked ? [...s.employer.services, k] : s.employer.services.filter((x) => x !== k);
              save();
            } }), v)))),
        h("a", { href: "#result", class: "btn btn--primary emp__go", text: "Show what this would cover" }));
    };
    draw();
    const aside = h("aside", { class: "welcome__aside emp__aside" },
      gtkCard("employer"),
      h("div", { class: "promise" }, h("span", { class: "promise__label", text: "In person" }),
        h("span", { text: "Mostly on the ground with your people, in English, Dutch or French. The intake can be remote." })),
      h("p", { class: "welcome__small", text: "Trusted by employers." }));
    return h("div", { class: "container welcome__grid emp-page" },
      h("section", { class: "welcome__main" },
        h("a", { href: "index.html", class: "qbar__back", text: "← Back" }),
        h("p", { class: "eyebrow", text: "For HR and mobility teams" }),
        h("h1", { text: "Moving people is easier with someone on the ground." }),
        h("p", { class: "lead", text: "We provide destination services for your relocating employees and their families. Three questions, and we'll show you what that would cover." }),
        form),
      aside);
  }

  function result() {
    const key = sig(state.slots);
    const wrap = h("div", { class: "adventure" });
    if (state.page && state.pageFor === key) {
      wrap.append(...adventure(state.page));
      return wrap;
    }
    wrap.append(h("section", { class: "adv-hero" }, h("div", { class: "container" },
      h("p", { class: "eyebrow", text: "Your adventure" }),
      h("h1", { text: "Putting your page together…" }),
      h("span", { class: "skeleton skeleton--light" }))));
    fetch("api/move", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slots: state.slots }) })
      .then((r) => r.json())
      .then((page) => { state.page = page; state.pageFor = key; state.sentTo = ""; save(); YEP.put(wrap, ...adventure(page)); })
      .catch(() => wrap.replaceChildren(h("div", { class: "container section" },
        h("h1", { text: "Sorry, we couldn't make your page just now." }),
        h("p", {}, "Please ", h("a", { href: "services.html", text: "browse our services" }), " or ", h("a", { href: "contact.html", text: "get in touch" }), "."))));
    return wrap;
  }

  function adventure(p) {
    const s = state.slots;
    const extrasTitle = s.employer ? "Good to know" : {
      nl: "Things families moving to the Netherlands also need",
      atlanta: "Where we help",
      "nl-us": "Heading the other way",
    }[s.destination] || "Where we help";
    const [first, ...rest] = p.cards;
    const hidden = [...rest, ...p.extras];
    // Everything after the first card waits in the email; it opens here too once they've asked for it.
    const lockedArea = h("div", { class: "locked" });
    const showAll = () => YEP.put(lockedArea,
      rest.length ? h("div", { class: "snip-stack" }, rest.map((c) => withMarginNote(YEP.snippetCard(c, { big: true }), c.id))) : null,
      p.extras.length ? h("h2", { class: "label", text: extrasTitle }) : null,
      p.extras.length ? h("div", { class: "snip-grid" }, p.extras.map((c) => YEP.snippetCard(c))) : null);
    if (state.sentTo) showAll();
    else if (hidden.length) YEP.put(lockedArea,
      h("p", { class: "locked__head" }, h("strong", { text: `${hidden.length} more for your move` }), " · in your email"),
      h("ul", { class: "locked__list" }, hidden.map((c) => h("li", {}, h("span", { class: "locked__lock", "aria-hidden": "true", text: "🔒" }), h("span", { text: c.title })))),
      h("a", { class: "locked__cta", href: "#lead", text: "Send me the full page ↑" }));
    adventure.showAll = showAll;
    return [
      h("section", { class: "adv-hero" }, h("div", { class: "container adv-hero__inner" },
        h("div", {},
          h("p", { class: "eyebrow", text: "Your adventure" }),
          h("h1", { text: p.headline }),
          p.intro ? h("p", { class: "adv-hero__intro", text: p.intro }) : null),
        h("a", { href: s.employer ? "#employer" : "#when", class: "adv-hero__change", text: "Change my answers" }))),
      h("div", { class: "container adv-grid" },
        h("div", { class: "adv-main" },
          s.employer && s.employer.services.length ? h("ul", { class: "checklist" }, s.employer.services.map((k) => h("li", { text: OPTIONS.employerServices[k] }))) : null,
          leadPanel(p),
          h("h2", { class: "label", text: "A preview of your page" }),
          first ? withMarginNote(YEP.snippetCard(first, { big: true }), first.id) : null,
          lockedArea,
          p.follow_ups?.length ? h("div", { class: "followups" },
            h("h2", { class: "label", text: "People also ask next" }),
            h("div", { class: "pills" }, p.follow_ups.map((q) => h("a", { class: "pill", href: "ask.html#q=" + encodeURIComponent(q), text: q })))) : null,
          askForm()),
        h("aside", { class: "adv-aside" },
          YEP.founderCard(),
          h("div", { class: "panel" },
            h("h2", { class: "label", text: "How it would go" }),
            h("ol", { class: "steps" },
              h("li", {}, h("strong", { text: "1. Listen" }), h("span", { text: "A first conversation about your family, your timeline and what matters most. No commitment." })),
              h("li", {}, h("strong", { text: "2. Plan" }), h("span", { text: "A plan covering paperwork, housing, schools, healthcare and day-one details." })),
              h("li", {}, h("strong", { text: "3. Support" }), h("span", { text: "In-person coaching through arrival, settling in and the first months." })))),
          h("div", { class: "panel" },
            h("h2", { class: "label", text: "Your answers" }),
            h("dl", { class: "answers" }, p.answers.flatMap(([k, v]) => [h("dt", { text: k }), h("dd", { text: v })]))))),
    ];
  }

  // At the end: the visitor leaves their email, gets this page by email, and Leontien gets a note.
  function leadPanel(p) {
    const panel = h("div", { class: "lead lead--main", id: "lead" });
    const count = p.cards.length + p.extras.length;
    if (state.sentTo) return YEP.put(panel, h("h2", { text: "Your page is on its way" }),
      h("p", { text: `We sent it to ${state.sentTo}. Leontien will reach out personally within a couple of days.` }));
    const form = h("form", { class: "lead__form", novalidate: "" },
      h("label", { class: "lead__label", for: "lead-email", text: "Your email" }),
      h("input", { id: "lead-email", class: "qinput", type: "email", name: "email", required: "", autocomplete: "email", placeholder: "you@example.com" }),
      h("label", { class: "lead__label", for: "lead-name", text: "Your name (optional)" }),
      h("input", { id: "lead-name", class: "qinput", type: "text", name: "name", autocomplete: "name", maxlength: "80" }),
      h("label", { class: "lead__check" },
        h("input", { type: "checkbox", name: "wantsEstimate", checked: "" }),
        h("span", { text: "I'd also like a budget estimate" })),
      h("input", { class: "lead__hp", type: "text", name: "website", tabindex: "-1", autocomplete: "off", "aria-hidden": "true" }),
      h("button", { class: "btn btn--primary", type: "submit", text: "Email me my page" }),
      h("p", { class: "lead__msg", role: "status" }),
      h("p", { class: "panel__small", text: "We send you this page and Leontien reaches out personally. Your email is used for nothing else." }));
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = form.querySelector(".lead__msg"), btn = form.querySelector("button");
      const field = (n) => form.querySelector(`[name="${n}"]`);
      const email = field("email").value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = "Please check your email address."; field("email").focus(); return; }
      btn.disabled = true; msg.textContent = "Sending…";
      let ok = false, err = "";
      try {
        const r = await fetch("/api/lead", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, name: field("name").value, wantsEstimate: field("wantsEstimate").checked, website: field("website").value, slots: state.slots }) });
        ok = r.ok; if (!ok) err = (await r.json().catch(() => ({}))).error || "";
      } catch { err = "network"; }
      if (ok) {
        state.sentTo = email; save();
        YEP.put(panel, h("h2", { text: "Your page is on its way" }),
          h("p", { text: `We sent it to ${email}. Leontien will reach out personally within a couple of days. Here's the rest of your page.` }));
        adventure.showAll?.();
        return;
      }
      btn.disabled = false;
      msg.textContent = err === "bad_email" ? "Please check your email address."
        : "Sorry, we couldn't send this right now. Please try again later, or message us on Facebook.";
    });
    YEP.put(panel,
      h("p", { class: "eyebrow", text: "Your move page is ready" }),
      h("h2", { text: "Get your full page by email" }),
      h("p", { text: `Below is a preview. Your full page has all ${count} topics we picked for your move, with links, and Leontien reaches out personally to talk it through.` }),
      form);
    return panel;
  }

  // Leontien's handwritten notes beside matching cards (idea 2). Cut down from her approved words.
  const MARGIN_NOTES = {
    schools: "Finding the right school for the kids is where my heart is.\u00a0—\u00a0L.",
    housing: "I've been a realtor and staged homes. I'll walk the neighbourhoods with you.\u00a0—\u00a0L.",
  };
  function withMarginNote(card, id) {
    const text = MARGIN_NOTES[id];
    if (!text) return card;
    card.classList.add("snip--noted");
    card.append(h("aside", { class: "margin-note" },
      YEP.svg('<path d="M20 4c-6 1-11 5-13 12"/><path d="M4 13l3 4 4-2"/>', 28),
      h("span", { text })));
    return card;
  }

  function askForm() {
    const input = h("input", { type: "text", class: "qinput", placeholder: "Anything else you'd like to know?", "aria-label": "Ask anything else" });
    return h("form", { class: "askline", onsubmit: (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (q) YEP.ask(q);
    } }, input, h("button", { type: "submit", class: "btn btn--primary", text: "Ask" }));
  }

  // ---------- Routing ----------
  function route() {
    const hash = location.hash.slice(1);
    if (OPTIONS.destinations[hash]) {
      // Arrived from the welcome page's first question.
      if (state.slots.destination !== hash || state.slots.employer) {
        Object.assign(state.slots, { destination: hash, city: null, employer: null });
      }
      save();
      fetchGoodToKnow("destination");
      history.replaceState(null, "", "#when");
      return route();
    }
    if (hash === "employer" && !state.slots.employer) {
      state.slots = { who: [], needs: [], employer: { count: null, services: [] } };
      save();
    }
    if (["when", "who", "mind"].includes(hash) && state.slots.employer) {
      state.slots.employer = null;
      save();
    }
    // Ask for the Good to know note about the answer just given, before showing the next question.
    if (hash === "who" && state.slots.timing) fetchGoodToKnow("timing");
    if (hash === "mind" && state.slots.who.length) fetchGoodToKnow("who");
    const view = { when, who, mind, employer, result }[hash] || (state.slots.destination ? when : null);
    if (!view) { location.replace("index.html"); return; }
    document.body.classList.toggle("is-answering", ["when", "who", "mind", "employer"].includes(location.hash.slice(1)) || view === when);
    root.replaceChildren(view());
    window.scrollTo(0, 0);
    const h1 = root.querySelector("h1");
    if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
  }

  window.addEventListener("hashchange", route);
  route();
})();
