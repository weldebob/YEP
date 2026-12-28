// "Make new friends. Keep the old ones." Four taps, two tips. Nothing is stored or sent:
// answers live only in this page's memory and are gone on reload.
(function () {
  const quiz = document.querySelector("[data-fr-quiz]");
  if (!quiz) return;
  const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Two front doors: the new street (left) and the old one (right).
  // n = names on the new doorbell, lit = lights on at the old house.
  function door(x, colour, bell, lit) {
    const win = lit ? "#F9D27A" : "#0E2F36";
    return `<g transform="translate(${x} 0)"><path d="M0 330V96L105 26 210 96V330Z" fill="${colour}"/>` +
      `<path d="M-14 104L105 22 224 104" stroke="#FBF8F4" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<rect x="66" y="172" width="78" height="158" rx="39" fill="#0E2F36"/><circle cx="130" cy="258" r="5" fill="#F6B59B"/>` +
      `<rect x="22" y="118" width="34" height="42" rx="4" fill="${win}"/><rect x="154" y="118" width="34" height="42" rx="4" fill="${win}"/>` +
      `<circle cx="105" cy="96" r="15" fill="${win}"/>${bell}</g>`;
  }
  function plate(names) {
    let rows = "";
    for (let i = 0; i < 3; i++) {
      rows += `<circle cx="10" cy="${15 + i * 22}" r="4" fill="#C65F3B"/>`;
      rows += names[i]
        ? `<text x="18" y="${19 + i * 22}" font-family="Inter,sans-serif" font-weight="600" font-size="11" fill="#143F47">${names[i]}</text>`
        : `<path d="M19 ${15 + i * 22}h22" stroke="#BFB3A2" stroke-width="2.5" stroke-dasharray="3 4"/>`;
    }
    return `<g transform="translate(154 184)"><rect width="50" height="74" rx="5" fill="#FBF8F4"/>${rows}</g>`;
  }
  function doors(n, homeLit) {
    const label = `Two front doors. The new one has ${n ? n + (n === 1 ? " name" : " names") : "no names yet"} on its doorbell; ` +
      `the one back home has its lights ${homeLit ? "on" : "off"}.`;
    return `<svg viewBox="0 0 520 346" role="img" aria-label="${label}">` +
      door(20, "#E07A55", plate(["Noor", "Sam", "Ines"].slice(0, n)), n > 0) +
      door(290, "#6FA3A8", plate(["Eva", "Daan", "Ruth"]), homeLit) +
      `<path d="M0 334H520" stroke="#FBF8F4" stroke-width="8" stroke-linecap="round"/></svg>`;
  }
  const hero = document.querySelector('[data-fr-doors="hero"]');
  if (hero) hero.innerHTML = doors(1, true);

  let B = [], at = 0;
  const packing = () => B[0] === 0;
  const Q = [
    { q: () => "Where are you now?", o: () => ["Still packing", "Just arrived", "Here for a while"] },
    { q: () => packing() ? "Do you know anybody where you’re going?" : "You lock yourself out tonight. Whose doorbell do you ring?",
      o: () => packing() ? ["Yes, someone I can call", "A friend of a friend", "Nobody yet"] : ["I know whose", "Someone I’ve only waved at", "I’d sit on the step"] },
    { q: () => packing() ? "Your last evening before the move. Who’s at the table?" : "When did you last really talk to a friend back home?",
      o: () => packing() ? ["It’s planned", "I keep meaning to ask them", "I hadn’t thought about it"] : ["This week, for an hour", "We send each other hearts", "I’d have to scroll back"] },
    { q: () => "Whose birthday is next, back home?", o: () => ["I know, and I’ll call", "I’d have to look it up", "I think I just missed one"] },
  ];

  function here() {
    const x = B[1];
    if (packing()) return x === 0 ? ["Ask them for one more name", "Tell them the date you arrive, and ask who else you should meet."]
      : x === 1 ? ["Say yes to the friend of a friend", "Send that message before you fly. “I’m told you know where to get good bread” is enough."]
      : ["Find one place before you go", "A choir, a running group, a language class. Sign up now, so there’s somewhere to be in your first week."];
    return x === 0 ? ["You have a door to ring", "Now ask them over. Soup is fine, and the boxes can stay where they are."]
      : x === 1 ? ["Turn the wave into a name", (B[0] === 1 ? "Next time, walk over. “I’m from number twelve, we just moved in.”" : "Next time, walk over. “We’ve been waving for months, and I still don’t know your name.”") + " Write the name down when you’re back inside."]
      : ["Ring one doorbell this week", "Ask which day the trash goes out. You’ll come home with a name, and probably the dog’s name too."];
  }
  function home() {
    const x = B[2];
    if (B[3] === 2) return ["Call about the birthday you missed", "Late is fine. “I’m three days late and I still want to hear all about it” gets you a real conversation."];
    if (packing()) return x === 0 ? ["Take the birthdays with you", "Before that dinner is over, go around the table and write down everybody’s birthday."]
      : ["Pick the evening and ask them", "Soup between the boxes will do. While they’re there, write down everybody’s birthday."];
    return x === 0 ? ["Keep that hour", "Agree on a fixed time, so neither of you has to plan it."]
      : x === 1 ? ["Trade one heart for a call", "Pick one friend and send a time instead: “Sunday, your evening, my lunch?”"]
      : ["Pick one friend and call", "Walk them through your new street on the phone. It gives you both something to talk about."];
  }

  function draw(focus) {
    if (at < 4) {
      const names = at > 1 ? (B[1] === 0 ? 2 : B[1] === 1 ? 1 : 0) : 0;
      const lit = at > 2 ? B[2] === 0 : true;
      quiz.innerHTML =
        `<span class="eyebrow">${at + 1} of 4</span><h2>Where do <em class="fr-em">you</em> start?</h2>` +
        `<div class="fr-box"><div class="fr-box__q"><h3 tabindex="-1" data-fr-focus>${Q[at].q()}</h3>` +
        `<div class="fr-opts">${Q[at].o().map((t, k) => `<button type="button" data-a="${k}">${t}</button>`).join("")}</div>` +
        (at ? `<button type="button" class="fr-link" data-j="back">Back</button>` : "") +
        `</div><div class="fr-box__doors fr-fade">${doors(names, lit)}</div></div>`;
    } else {
      const h = here(), b = home();
      quiz.innerHTML =
        `<span class="eyebrow">Your start</span><h2 tabindex="-1" data-fr-focus>Two things for <em class="fr-em">this week</em></h2>` +
        `<div class="fr-two"><section class="fr-pane fr-fade"><span class="fr-pane__tag">${packing() ? "Where you’re going" : "Here"}</span><h3>${h[0]}</h3><p>${h[1]}</p></section>` +
        `<section class="fr-pane fr-pane--home fr-fade"><span class="fr-pane__tag">Back home</span><h3>${b[0]}</h3><p>${b[1]}</p></section></div>` +
        `<div class="fr-kith"><div><span class="eyebrow">For all those new names</span><h3>The neighbor, the dog, and Eva’s birthday back home</h3>` +
        `<p>Kith is a free app that keeps who’s who. You tell it in your own words, and it emails you on the morning of a birthday. It’s made in our own family.</p></div>` +
        `<a class="btn btn--primary" href="https://yourgraphr.com/ask?from=yep">Ask for an invitation</a></div>` +
        `<button type="button" class="fr-link" data-j="again">Start again</button>`;
    }
    if (focus) {
      const f = quiz.querySelector("[data-fr-focus]");
      if (f) f.focus({ preventScroll: true });
      document.getElementById("quiz").scrollIntoView({ behavior: reduce() ? "auto" : "smooth", block: "start" });
    }
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-a],[data-j],[data-fr]");
    if (!t) return;
    const d = t.dataset;
    if (d.fr === "start") { e.preventDefault(); B = []; at = 0; draw(true); return; }
    if (!quiz.contains(t)) return;
    if (d.a !== undefined) { B[at] = +d.a; at++; }
    else if (d.j === "back") at = Math.max(0, at - 1);
    else if (d.j === "again") { B = []; at = 0; }
    draw(true);
  });
  draw(false);
})();
