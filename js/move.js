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
  function fresh() { return { slots: { who: [], needs: [] }, gtk: {}, page: null, pageFor: "", name: "", nameSkipped: false }; }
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
    if (step === "destination" && !state.slots.employer) el.append(namePicker());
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
    if (step === "destination" && !state.slots.employer) {
      const nm = namePicker();
      nm.classList.add("fade");
      if (!REDUCE) nm.style.animationDelay = `${300 + 700 * n}ms`;
      card.append(nm);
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
  // Design R1: an optional first name after the first reply, used once in the next question and on the page.
  const whenTitle = () => state.name ? `${state.name}, when are you moving?` : "When are you moving?";
  function namePicker() {
    const wrap = h("div", { class: "gtk__more namebox" });
    const draw = () => {
      const t = document.querySelector('h1[data-title="destination"]');
      if (t) t.textContent = whenTitle();
      if (state.name) return YEP.put(wrap, h("p", { class: "gtk__line" }, `Nice to meet you, ${state.name}. `,
        h("button", { type: "button", class: "linkbtn", text: "Change", onclick: () => { state.name = ""; save(); draw(); } })));
      if (state.nameSkipped) return wrap.replaceChildren();
      const input = h("input", { class: "qinput", type: "text", maxlength: "40", autocomplete: "given-name", "aria-label": "Your first name", placeholder: "First name" });
      const form = h("form", { class: "namebox__form", onsubmit: (e) => {
        e.preventDefault();
        const v = input.value.replace(/[<>\r\n]/g, "").trim().slice(0, 40);
        if (!v) { input.focus(); return; }
        state.name = v; save(); draw();
      } },
        input,
        h("button", { type: "submit", class: "btn btn--primary", text: "That's me" }),
        h("button", { type: "button", class: "linkbtn", text: "Skip", onclick: () => { state.nameSkipped = true; save(); draw(); } }));
      YEP.put(wrap,
        h("p", { class: "qgroup__label", text: "By the way, what should I call you?" }),
        form,
        h("p", { class: "namebox__hint", text: "Just so your page can say hello. We don't keep it." }));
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
      h("h1", { text: title, "data-title": step }),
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
    return screen({ n: 2, title: whenTitle(), body, step: "destination", said: saidWhere(), next: "#who", back: "index.html" });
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

  // Where the page is about, for the headline.
  function placeName() {
    const s = state.slots;
    if (s.employer) return "";
    if (s.destination === "nl") return s.city && s.city !== "elsewhere" ? OPTIONS.cities[s.city] : "the Netherlands";
    return { atlanta: "the Atlanta area", "nl-us": "the United States" }[s.destination] || "";
  }
  const topicsOf = (p) => [...p.cards, ...p.extras];
  // "what landing in the Netherlands means" / "what your team's move means"
  const overviewOf = () => state.slots.employer ? "what your team's move means"
    : placeName() ? `what landing in ${placeName()} means` : "what your move means";

  // Leontien's handwritten notes under a matching card (idea 2). Cut down from her approved words.
  const MARGIN_NOTES = {
    schools: "Finding the right school for the kids is where my heart is.\u00a0—\u00a0L.",
    housing: "I've been a realtor and staged homes. I'll walk the neighbourhoods with you.\u00a0—\u00a0L.",
  };
  function marginNote(id) {
    const text = MARGIN_NOTES[id];
    return text ? h("aside", { class: "margin-note margin-note--under" },
      YEP.svg('<path d="M20 4c-6 1-11 5-13 12"/><path d="M4 13l3 4 4-2"/>', 28), h("span", { text })) : null;
  }

  // Step 1 (design R2): your head start. Three topics and one button; the rest comes by email.
  function adventure(p) {
    const s = state.slots, all = topicsOf(p);
    const sent = !!state.sentTo;
    const shown = sent ? all : all.slice(0, 3);
    const more = all.length - 3;
    const place = placeName();
    const headline = s.employer
      ? (state.name ? `${state.name}, here's your team's head start.` : "Here's your team's head start.")
      : `${state.name ? state.name + ", here's" : "Here's"} your head start${place ? " in " + place : ""}.`;
    const col = (c, i) => h("div", { class: "head-col" }, YEP.snippetCard(c, { link: false }), i === 0 ? marginNote(c.id) : null);
    return [
      h("section", { class: "adv-hero" }, h("div", { class: "container" },
        h("p", { class: "eyebrow", text: "Your head start" }),
        h("h1", { text: headline }),
        p.intro ? h("p", { class: "adv-hero__intro", text: p.intro }) : null,
        h("div", { class: "head-chips" },
          p.answers.filter(([, v]) => v && v !== "Not said").map(([, v]) => h("span", { class: "head-chip", text: v })),
          h("a", { href: s.employer ? "#employer" : "#when", class: "head-chips__change", text: "Change" })))),
      h("div", { class: "container head" },
        h("p", { class: "head-lead", text: "Based on what you told me, we can help you with:" }),
        h("div", { class: "head-grid" }, shown.map(col)),
        sent
          ? h("div", { class: "head-strip head-strip--sent" },
              h("img", { class: "avatar", src: OWNER.photo, alt: "" }),
              h("div", {}, h("h2", { text: "Your overview is on its way" }),
                h("p", { text: `We sent it to ${state.sentTo}.` })))
          : h("div", { class: "head-strip" },
              h("img", { class: "avatar", src: OWNER.photo, alt: "" }),
              h("div", { class: "head-strip__text" },
                h("h2", { text: `Happy to send you an initial overview of ${overviewOf()}.` }),
                h("p", { text: more > 0
                  ? `Everything above, plus ${more} more thing${more === 1 ? "" : "s"} we picked for you, in one email. Free, no strings.`
                  : "Everything above in one email, to keep and share. Free, no strings." })),
              h("a", { href: "#send", class: "btn btn--primary", text: "Send me my overview →" }))),
    ];
  }

  // Step 2 (design R3): only the email. The visitor gets the page; Leontien gets a note.
  function send() {
    const p = state.page;
    if (!p || state.pageFor !== sig(state.slots)) { location.replace("#result"); return h("div"); }
    const total = topicsOf(p).length;
    const card = h("div", { class: "send-card" });
    const done = (email) => YEP.put(card,
      h("img", { class: "avatar avatar--lg", src: OWNER.photo, alt: "" }),
      h("h1", { text: "Your overview is on its way" }),
      h("p", { text: state.wantsContact ? `We sent it to ${email}. I'll reach out personally within a couple of days.` : `We sent it to ${email}. Questions? Just reply to that email.` }),
      h("a", { href: "#result", class: "btn btn--primary", text: "Back to my head start" }));
    if (state.sentTo) done(state.sentTo);
    else {
      const form = h("form", { class: "send-form", novalidate: "" },
        h("label", { class: "lead__label", for: "lead-email", text: "Your email" }),
        h("input", { id: "lead-email", class: "qinput", type: "email", name: "email", required: "", autocomplete: "email", placeholder: "you@example.com" }),
        h("label", { class: "lead__check" },
          h("input", { type: "checkbox", name: "wantsContact" }),
          h("span", { text: "I'd like Leontien to reach out personally (optional)" })),
        h("input", { class: "lead__hp", type: "text", name: "website", tabindex: "-1", autocomplete: "off", "aria-hidden": "true" }),
        h("button", { class: "btn btn--primary", type: "submit", text: "Email me my overview" }),
        h("p", { class: "lead__msg", role: "status" }),
        h("p", { class: "panel__small", text: "We only use your email to send your overview, and to reach out if you ask us to." }));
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
            body: JSON.stringify({ email, name: state.name || "", wantsContact: field("wantsContact").checked, website: field("website").value, slots: state.slots }) });
          ok = r.ok; if (!ok) err = (await r.json().catch(() => ({}))).error || "";
        } catch { err = "network"; }
        if (ok) { state.sentTo = email; state.wantsContact = field("wantsContact").checked; save(); done(email); return; }
        btn.disabled = false;
        msg.textContent = err === "bad_email" ? "Please check your email address."
          : "Sorry, we couldn't send this right now. Please try again later, or message us on Facebook.";
      });
      YEP.put(card,
        h("img", { class: "avatar avatar--lg", src: OWNER.photo, alt: "" }),
        h("h1", { text: `Where should I send your overview${state.name ? ", " + state.name : ""}?` }),
        h("p", { text: `An initial overview of ${overviewOf()}, with all ${total} things we picked for you and where to read more.` }),
        form);
    }
    return h("div", { class: "container send" },
      h("a", { href: "#result", class: "send__back", text: "← Back to my head start" }),
      card,
      h("p", { class: "send__steps", text: "Listen · Plan · Support" }));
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
    const view = { when, who, mind, employer, result, send }[hash] || (state.slots.destination ? when : null);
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
