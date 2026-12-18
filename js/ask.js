/* Ask box. Mount with <div data-ask></div>. Talks to /api/ask, which answers
   only from the owner-approved facts. It never sends anything: a price request
   becomes a pre-filled email the visitor sends themselves. */

(function () {
  const EXAMPLES = [
    "Do you help families moving to The Hague?",
    "Can you help us choose a school in Atlanta?",
    "What does it cost?",
  ];

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function mount(root) {
    const history = [];
    const log = el("div", "ask__log");
    log.setAttribute("aria-live", "polite");
    const form = el("form", "ask__form");
    const input = el("input", "ask__input");
    input.type = "text";
    input.name = "question";
    input.required = true;
    input.maxLength = 500;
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

    const note = el("p", "ask__note",
      "Answers come only from what Your Expat Partner has confirmed. This assistant can't book or send anything.");

    root.classList.add("ask");
    root.append(form, chips, log, note);

    function bubble(role, text) {
      const b = el("div", "ask__msg ask__msg--" + role, text);
      log.append(b);
      b.scrollIntoView({ block: "nearest", behavior: "smooth" });
      return b;
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) return;
      chips.hidden = true;
      input.value = "";
      bubble("user", q);
      history.push({ role: "user", content: q });
      const wait = bubble("bot", "…");
      button.disabled = true;
      try {
        const r = await fetch("/api/ask", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messages: history }),
        });
        const data = await r.json();
        wait.textContent = data.answer;
        history.push({ role: "assistant", content: data.answer });
        if (Array.isArray(data.links) && data.links.length) {
          const row = el("div", "ask__links");
          data.links.forEach((l) => {
            if (typeof l.url !== "string" || !l.url.startsWith("/")) return;
            const a = el("a", "ask__link", l.label + " →");
            a.href = l.url;
            row.append(a);
          });
          wait.append(row);
        }
        if (data.price_request) {
          const a = el("a", "btn btn--outline ask__mail", "Send these answers by email");
          a.href = "mailto:" + data.contact_email +
            "?subject=" + encodeURIComponent(data.price_request.subject) +
            "&body=" + encodeURIComponent(data.price_request.body);
          wait.append(el("br"), a);
        } else if (data.known === false && !(data.links || []).length) {
          const a = el("a", "ask__contact", "Go to the contact page");
          a.href = "contact.html";
          wait.append(el("br"), a);
        }
      } catch {
        wait.textContent = "Sorry, I can't answer right now. Please use the contact page.";
      } finally {
        button.disabled = false;
        input.focus();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-ask]").forEach(mount);
  });
})();
