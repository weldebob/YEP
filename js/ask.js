/* The conversation. One conversation per visit, kept in sessionStorage so it
   follows the visitor from page to page.
   - On the home page it sits in the hero (<div data-ask>).
   - On every other page it lives in a panel docked at the side (bottom on
     phones), opened with the "Ask a question" button. When a visitor follows a
     link from an answer, the panel opens again on the new page, conversation intact.
   Answers come only from the owner-approved facts (/api/ask). Nothing is sent:
   a price request becomes a pre-filled email the visitor sends themselves. */

(function () {
  const KEY = "yep-ask-history";
  const OPEN = "yep-ask-open";
  const EXAMPLES = [
    "Do you help families moving to The Hague?",
    "Can you help us choose a school in Atlanta?",
    "What does it cost?",
  ];

  const store = {
    load() { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch { return []; } },
    save(h) { try { sessionStorage.setItem(KEY, JSON.stringify(h.slice(-30))); } catch {} },
    clear() { try { sessionStorage.removeItem(KEY); } catch {} },
  };
  let history = store.load(); // [{role, content, links?, price_request?, known?, contact_email?}]

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function extras(msg) {
    const frag = document.createDocumentFragment();
    if (Array.isArray(msg.links) && msg.links.length) {
      const row = el("div", "ask__links");
      msg.links.forEach((l) => {
        if (typeof l.url !== "string" || !l.url.startsWith("/")) return;
        const a = el("a", "ask__link", l.label + " →");
        a.href = l.url;
        a.addEventListener("click", () => sessionStorage.setItem(OPEN, "1"));
        row.append(a);
      });
      frag.append(row);
    }
    if (msg.price_request) {
      const a = el("a", "btn btn--outline ask__mail", "Send these answers by email");
      a.href = "mailto:" + msg.contact_email +
        "?subject=" + encodeURIComponent(msg.price_request.subject) +
        "&body=" + encodeURIComponent(msg.price_request.body);
      frag.append(a);
    }
    return frag;
  }

  // Builds one conversation view inside root. Every view on the page shares `history`.
  const views = [];
  function mount(root, { compact = false } = {}) {
    const log = el("div", "ask__log");
    log.setAttribute("aria-live", "polite");
    const form = el("form", "ask__form");
    const input = el("input", "ask__input");
    Object.assign(input, { type: "text", name: "question", required: true, maxLength: 500 });
    input.placeholder = "Ask anything about your move…";
    input.setAttribute("aria-label", "Your question");
    const button = el("button", "btn btn--primary ask__send", "Ask");
    button.type = "submit";
    form.append(input, button);

    const chips = el("div", "ask__examples");
    EXAMPLES.forEach((q) => {
      const chip = el("button", "ask__chip", q);
      chip.type = "button";
      chip.addEventListener("click", () => { input.value = q; form.requestSubmit(); });
      chips.append(chip);
    });

    const foot = el("div", "ask__foot");
    const note = el("span", "ask__note",
      "Answers come only from what Your Expat Partner has confirmed. This assistant can't book or send anything.");
    const reset = el("button", "ask__reset", "Start over");
    reset.type = "button";
    reset.addEventListener("click", () => { history = []; store.clear(); renderAll(); input.focus(); });
    foot.append(note, reset);

    root.classList.add("ask");
    if (compact) root.classList.add("ask--compact");
    // Conversation reads top to bottom; the box sits under it once a conversation exists.
    root.append(log, form, chips, foot);

    function render() {
      log.textContent = "";
      history.forEach((m) => {
        const b = el("div", "ask__msg ask__msg--" + (m.role === "user" ? "user" : "bot"), m.content);
        if (m.role === "assistant") b.append(extras(m));
        log.append(b);
      });
      chips.hidden = history.length > 0;
      reset.hidden = history.length === 0;
      log.hidden = history.length === 0;
      log.scrollTop = log.scrollHeight;
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) return;
      input.value = "";
      history.push({ role: "user", content: q });
      history.push({ role: "assistant", content: "…", pending: true });
      renderAll();
      button.disabled = true;
      const msgs = history.filter((m) => !m.pending).map(({ role, content }) => ({ role, content }));
      let reply;
      try {
        const r = await fetch("/api/ask", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messages: msgs }),
        });
        const d = await r.json();
        reply = { role: "assistant", content: d.answer, links: d.links, price_request: d.price_request, contact_email: d.contact_email, known: d.known };
        if (d.known === false && !(d.links || []).length) reply.links = [{ label: "Contact us", url: "/contact.html" }];
      } catch {
        reply = { role: "assistant", content: "Sorry, I can't answer right now. Please use the contact page.", links: [{ label: "Contact us", url: "/contact.html" }] };
      }
      history[history.length - 1] = reply;
      store.save(history);
      renderAll();
      button.disabled = false;
      input.focus();
    });

    views.push({ render, input });
    render();
    return { input };
  }

  function renderAll() { views.forEach((v) => v.render()); }

  // Docked panel for every page without an inline conversation.
  function dock() {
    const launcher = el("button", "ask-launcher", "Ask a question");
    launcher.type = "button";
    launcher.setAttribute("aria-expanded", "false");
    const panel = el("aside", "ask-panel");
    panel.setAttribute("aria-label", "Ask Your Expat Partner");
    panel.hidden = true;
    const head = el("div", "ask-panel__head");
    head.append(el("strong", "", "Ask Your Expat Partner"));
    const close = el("button", "ask-panel__close", "×");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    head.append(close);
    const body = el("div", "ask-panel__body");
    panel.append(head, body);
    document.body.append(panel, launcher);
    const { input } = mount(body, { compact: true });

    function setOpen(open) {
      panel.hidden = !open;
      launcher.hidden = open;
      launcher.setAttribute("aria-expanded", String(open));
      document.body.classList.toggle("ask-open", open);
      sessionStorage.setItem(OPEN, open ? "1" : "0");
      if (open) { renderAll(); input.focus({ preventScroll: true }); }
    }
    launcher.addEventListener("click", () => setOpen(true));
    // On phones, following a link closes the panel so the page shows (also for links on this same page).
    panel.addEventListener("click", (e) => {
      if (e.target.closest(".ask__link") && !window.matchMedia("(min-width: 701px)").matches) setOpen(false);
    });
    close.addEventListener("click", () => setOpen(false));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) setOpen(false); });
    // Arriving from a link in an answer: on wide screens the panel stays open beside the page;
    // on phones it would cover the page, so the button offers the way back instead.
    if (history.length) launcher.textContent = "Back to your conversation";
    if (sessionStorage.getItem(OPEN) === "1" && history.length) {
      if (window.matchMedia("(min-width: 701px)").matches) setOpen(true);
      else sessionStorage.setItem(OPEN, "0");
    }
    // Any link to "#ask" (for example the nav item) opens the panel.
    document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest('a[href$="#ask"]');
      if (a) { e.preventDefault(); setOpen(true); }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const inline = document.querySelectorAll("[data-ask]");
    const mounted = [...inline].map((root) => mount(root));
    if (!inline.length) dock();
    else document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest('a[href$="#ask"]');
      if (a) { e.preventDefault(); inline[0].scrollIntoView({ behavior: "smooth", block: "center" }); mounted[0].input.focus({ preventScroll: true }); }
    });
    sessionStorage.setItem(OPEN, sessionStorage.getItem(OPEN) === "1" && !inline.length ? "1" : "0");
  });
})();
