/* Home: tapping where you're heading fills in the live preview of your page, then moves on. */
(() => {
  const PREVIEW = {
    nl: { dest: "the Netherlands", title: "Settling in the Netherlands", line: "BSN, DigiD, a family doctor, getting around" },
    atlanta: { dest: "Atlanta", title: "Settling in the Atlanta area", line: "A home, schools, healthcare, banking" },
    "nl-us": { dest: "the US", title: "From the Netherlands to the US", line: "Paperwork, a home, schools, settling in" },
    unsure: { dest: "somewhere new", title: "Where we help", line: "The Netherlands, the Atlanta area, or the other way" },
  };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll('.welcome a.choice[href^="move.html#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const key = a.getAttribute("href").split("#")[1];
      const pv = PREVIEW[key];
      if (!pv) return;
      e.preventDefault();
      const dest = document.querySelector('[data-pv="dest"]');
      dest.textContent = pv.dest;
      dest.classList.add("is-filled");
      const card = document.querySelector('[data-pv="dest-card"]');
      card.classList.add("is-filled");
      card.replaceChildren();
      const img = document.createElement("img");
      img.src = "images/leontien.jpg"; img.alt = ""; img.className = "avatar";
      const text = document.createElement("span");
      const strong = document.createElement("strong");
      strong.textContent = pv.title;
      text.append(strong, " · " + pv.line);
      card.append(img, text);
      document.querySelector('[data-pv="count"]').textContent = "1 of 4";
      document.querySelector('[data-pv="strip"]').textContent = "1 of 4";
      a.classList.add("is-picked");
      setTimeout(() => { window.location.href = a.href; }, reduce ? 150 : 900);
    });
  });
})();
