/* The answer page (concept A): one question, its answer, snippets from the site, and what to ask next.
   The question lives in the address (#q=...), so the page can be bookmarked or shared; the #fragment
   never reaches a server log. Earlier questions in this tab are listed beside the answer. */
(() => {
  const { h } = YEP;
  const KEY = "yep-ask";
  const root = document.getElementById("answer");
  const EXAMPLES = ["Do you help in the Netherlands?", "Can you help with schools?", "How do we get started?", "What would it cost for us?"];
  let turns = load(); // [{q, r}] r = the /api/ask response

  function load() { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch { return []; } }
  function save() { sessionStorage.setItem(KEY, JSON.stringify(turns.slice(-12))); }
  const current = () => decodeURIComponent((location.hash.match(/^#q=(.*)$/) || [])[1] || "").trim();

  // What the visitor told us on the move questions, so answers can be personal.
  function moveContext() {
    try {
      const m = JSON.parse(sessionStorage.getItem("yep-move"));
      return m?.page?.answers ? m.page.answers.map(([k, v]) => `${k}: ${v}`).join("; ") : "";
    } catch { return ""; }
  }

  function askLine(placeholder, big) {
    const input = h("input", { type: "text", class: "qinput", placeholder, "aria-label": placeholder, maxlength: "500" });
    return h("form", { class: "askline" + (big ? " askline--big" : ""), onsubmit: (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (q) YEP.ask(q);
    } }, input, h("button", { type: "submit", class: "btn btn--primary", text: "Ask" }));
  }

  function aside(activeQ) {
    return h("aside", { class: "adv-aside" },
      turns.length ? h("div", { class: "panel" },
        h("h2", { class: "label", text: "Your questions" }),
        h("ol", { class: "asked" }, turns.map((t) => h("li", {},
          t.q === activeQ ? h("strong", { text: t.q }) : h("a", { href: "#q=" + encodeURIComponent(t.q), text: t.q }))))) : null,
      h("div", { class: "panel panel--dark" },
        h("h2", { text: "Ready to talk?" }),
        h("p", { text: "Send a note with when you're moving and a little about your move. We reply within a couple of days." }),
        h("a", { href: "contact.html", class: "btn btn--primary", text: "Get in touch" })),
      h("p", { class: "panel__small", text: "Answers come only from what Your Expat Partner has published. We don't give legal, tax, immigration or medical advice." }),
      turns.length ? h("button", { type: "button", class: "linkish", text: "Clear my questions", onclick: () => { turns = []; save(); location.hash = ""; render(); } }) : null);
  }

  function empty() {
    root.replaceChildren(h("div", { class: "container adv-grid answer-page" },
      h("div", { class: "adv-main" },
        h("p", { class: "eyebrow", text: "Ask us" }),
        h("h1", { text: "Ask anything about your move." }),
        h("p", { class: "lead", text: "We answer from what we've published about our services, where we help and how to start, and show you the part of the site that says more." }),
        askLine("Ask anything about moving with Your Expat Partner", true),
        h("div", { class: "pills" }, EXAMPLES.map((q) => h("a", { class: "pill", href: "#q=" + encodeURIComponent(q), text: q }))),
        h("p", { class: "panel__small" }, "Prefer a few quick questions instead? ", h("a", { href: "index.html", text: "Start here" }), ".")),
      aside("")));
  }

  function answered(q, r) {
    root.replaceChildren(h("div", { class: "container adv-grid answer-page" },
      h("div", { class: "adv-main" },
        h("p", { class: "eyebrow", text: "You asked" }),
        h("h1", { class: "asked-q", text: `“${q}”` }),
        h("div", { class: "answer-text" }, r.answer.split(/\n{2,}/).map((para) => h("p", { text: para }))),
        r.price_request ? h("a", { class: "btn btn--primary", href: YEP.mailto(r.price_request, r.contact_email), text: "Email this to us" }) : null,
        r.snippets?.length ? h("div", {},
          h("h2", { class: "label", text: "From our site" }),
          h("div", { class: "snip-grid snip-grid--2" }, r.snippets.map((s) => YEP.snippetCard(s)))) : null,
        !r.snippets?.length && r.links?.length ? h("div", { class: "pills" }, r.links.map((l) => h("a", { class: "pill", href: l.url.replace(/^\//, ""), text: l.label + " →" }))) : null,
        r.follow_ups?.length ? h("div", { class: "followups" },
          h("h2", { class: "label", text: "People also ask next" }),
          h("div", { class: "pills" }, r.follow_ups.map((f) => h("a", { class: "pill", href: "#q=" + encodeURIComponent(f), text: f })))) : null,
        askLine("Ask a follow-up…"),
        h("p", { class: "panel__small", text: "This page has its own address, so you can bookmark it or send it to your partner." })),
      aside(q)));
  }

  function loading(q) {
    root.replaceChildren(h("div", { class: "container adv-grid answer-page" },
      h("div", { class: "adv-main" },
        h("p", { class: "eyebrow", text: "You asked" }),
        h("h1", { class: "asked-q", text: `“${q}”` }),
        h("div", { class: "is-loading" }, h("span", { class: "skeleton" }), h("span", { class: "skeleton" }), h("span", { class: "skeleton skeleton--short" }))),
      aside(q)));
  }

  async function render() {
    const q = current().slice(0, 500);
    if (!q) return empty();
    const known = turns.find((t) => t.q === q);
    if (known) return answered(q, known.r);
    loading(q);
    const messages = turns.slice(-5).flatMap((t) => [{ role: "user", content: t.q }, { role: "assistant", content: t.r.answer }]);
    messages.push({ role: "user", content: q });
    let r;
    try {
      const res = await fetch("api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages, context: moveContext() }) });
      r = await res.json();
      if (!res.ok) r.known = undefined;
    } catch {
      r = { answer: "Sorry, I can't answer right now. Please get in touch through the contact page or at info@yourexpatpartner.com.", links: [{ label: "Contact us", url: "/contact.html" }], snippets: [], follow_ups: [] };
    }
    if (current() !== q) return; // the visitor moved on
    if (r.known !== undefined) { turns.push({ q, r }); save(); }
    answered(q, r);
  }

  window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); });
  render();
})();
