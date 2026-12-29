// "Make new friends. Keep the old ones." From Graphr / Design's drawing.
// Four tapping steps light up two houses, then a score and one thing to do.
// Nothing is stored or sent: the answers live only in this page's memory.
(function () {
  const quiz = document.querySelector("[data-fr-quiz]");
  if (!quiz) return;
  const $ = (s) => document.querySelector(s);
  const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Small pictures for the Kith stories.
  const PIC = {
    talk: '<svg viewBox="0 0 320 220" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M50 34h170a14 14 0 0 1 14 14v76a14 14 0 0 1-14 14H112l-36 32v-32H50a14 14 0 0 1-14-14V48a14 14 0 0 1 14-14z" fill="#FBF8F4"/><circle cx="96" cy="86" r="9" fill="#23403C"/><circle cx="135" cy="86" r="9" fill="#23403C"/><circle cx="174" cy="86" r="9" fill="#23403C"/><path d="M252 96h20a12 12 0 0 1 12 12v58a12 12 0 0 1-12 12h-6v24l-28-24h-64" stroke="#E07A55" stroke-width="9"/></svg>',
    cup: '<svg viewBox="0 0 320 220" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M84 90H204V152Q204 196 160 196H128Q84 196 84 152Z" fill="#FBF8F4"/><path d="M204 106h18a24 24 0 0 1 0 48h-18" stroke="#FBF8F4" stroke-width="12"/><path d="M118 66q-12-16 0-30t0-26M168 66q-12-16 0-30t0-26" stroke="#E07A55" stroke-width="6"/><path d="M144 164C126 150 118 140 122 128 127 117 140 119 144 129 148 119 161 117 166 128 170 140 162 150 144 164Z" fill="#E07A55"/></svg>',
    party: '<svg viewBox="0 0 320 220" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M10 40Q90 100 160 62T310 34" stroke="#FBF8F4" stroke-width="3"/><circle cx="50" cy="77" r="11" fill="#F4C46B"/><circle cx="98" cy="91" r="11" fill="#E07A55"/><circle cx="150" cy="81" r="11" fill="#F4C46B"/><circle cx="205" cy="65" r="11" fill="#E07A55"/><circle cx="262" cy="59" r="11" fill="#F4C46B"/><path d="M108 118h40l-6 44a14 14 0 0 1-28 0zM128 176v30M112 206h32M176 118h40l-6 44a14 14 0 0 1-28 0zM196 176v30M180 206h32" stroke="#FBF8F4" stroke-width="4"/><path d="M111 136h34l-4 26a13 13 0 0 1-26 0zM179 136h34l-4 26a13 13 0 0 1-26 0z" fill="#E07A55"/></svg>',
    letter: '<svg viewBox="0 0 320 220" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="56" y="54" width="208" height="138" rx="6" fill="#FBF8F4"/><path d="M60 60L160 138 260 60" stroke="#23403C" stroke-width="5"/><circle cx="160" cy="146" r="24" fill="#E07A55"/><path d="M149 146l8 9 15-18" stroke="#FBF8F4" stroke-width="6"/></svg>',
    cake: '<svg viewBox="0 0 320 220" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M70 128h180v62a10 10 0 0 1-10 10H80a10 10 0 0 1-10-10z" fill="#FBF8F4"/><path d="M70 128q0-24 24-24h132q24 0 24 24v10q-15 18-30 0-15 18-30 0-15 18-30 0-15 18-30 0-15 18-30 0-15 18-30 0z" fill="#E07A55"/><path d="M110 104V66M160 104V58M210 104V66" stroke="#FBF8F4" stroke-width="8"/><path d="M110 56q-9-12 0-24 9 12 0 24zM160 48q-9-12 0-24 9 12 0 24zM210 56q-9-12 0-24 9 12 0 24z" fill="#F4C46B"/><path d="M50 202h220" stroke="#FBF8F4" stroke-width="7"/></svg>',
    bag: '<svg viewBox="0 0 320 220" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M128 52V34a14 14 0 0 1 14-14h36a14 14 0 0 1 14 14v18" stroke="#E07A55" stroke-width="11"/><path d="M84 96q0-48 48-48h56q48 0 48 48v96a14 14 0 0 1-14 14H98a14 14 0 0 1-14-14z" fill="#FBF8F4"/><rect x="108" y="128" width="104" height="62" rx="8" fill="#E07A55"/><path d="M108 150h104M160 144v14" stroke="#FFFDF8" stroke-width="6"/><path d="M122 84h76" stroke="#F6B59B" stroke-width="8"/></svg>',
  };

  // A house with five windows. on = which are lit (0..4), names = the doorbell.
  const F = [-1, -1]; // answers to the two follow-ups
  const X = [{}, {}]; // answers to the extra follow-ups, per statement
  const WIN = [[24, 192], [24, 120], [97, 120], [170, 120]];
  const GLOW = "#F9D27A", DARK = "#0E2F36";
  function house(x, c, names, on, cap) {
    const halo = on.map((i) => i === 4
      ? '<circle cx="115" cy="74" r="30" fill="#F9D27A" opacity=".28"/>'
      : `<rect x="${WIN[i][0] - 9}" y="${WIN[i][1] - 9}" width="54" height="62" rx="12" fill="#F9D27A" opacity=".28"/>`).join("");
    const wins = WIN.map(([a, b], i) => `<rect x="${a}" y="${b}" width="36" height="44" rx="4" fill="${on.includes(i) ? GLOW : DARK}"/>` +
      (on.includes(i) ? `<path d="M${a + 18} ${b}v44M${a} ${b + 22}h36" stroke="${c}" stroke-width="3"/>` : "")).join("");
    const bell = [0, 1, 2].map((i) => `<circle cx="10" cy="${15 + i * 22}" r="4" fill="#C65F3B"/>` + (names[i]
      ? `<text x="18" y="${19 + i * 22}" font-family="Inter,sans-serif" font-weight="600" font-size="11" fill="#143F47">${names[i]}</text>`
      : `<path d="M19 ${15 + i * 22}h22" stroke="#BFB3A2" stroke-width="2.5" stroke-dasharray="3 4"/>`)).join("");
    return `<g transform="translate(${x} 0)">${halo}<path d="M0 330V98L115 24 230 98V330Z" fill="${c}"/>` +
      `<path d="M-14 107L115 22 244 107" stroke="#FBF8F4" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
      `${wins}<circle cx="115" cy="74" r="17" fill="${on.includes(4) ? GLOW : DARK}"/>` +
      `<rect x="78" y="188" width="74" height="142" rx="37" fill="${DARK}"/><circle cx="138" cy="266" r="5" fill="#F6B59B"/>` +
      `<g transform="translate(168 190)"><rect width="50" height="74" rx="5" fill="#FBF8F4"/>${bell}</g></g>` +
      (cap ? `<text x="${x + 115}" y="372" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="21" fill="#fff">${cap}</text>` : "");
  }
  // If the names got away (follow-up answer 2 or 3), the new doorbell shows question marks.
  const NEW = (n) => (n ? [["Noor", "Sam", "Ines"], ["Noor", "?", "?"], ["?", "?", "?"]][Math.max(F[0], 0)] : ["Noor", "Sam", "Ines"])
    .slice(0, F[0] > 0 ? 3 : Math.ceil(n / 2));
  const OLD = ["Eva", "Daan", "Ruth"];
  const street = (h, b, c1, c2) => `<svg viewBox="0 0 560 ${c1 ? 392 : 338}" role="img" aria-label="Two houses. The new one has ${h.length} of 5 lights on, the one back home ${b.length} of 5.">` +
    house(20, "#E07A55", NEW(h.length), h, c1) + house(310, "#6FA3A8", OLD, b, c2) +
    '<path d="M0 334H560" stroke="#FBF8F4" stroke-width="8" stroke-linecap="round"/></svg>';
  const single = (side, on) => `<svg viewBox="0 0 270 338" role="img" aria-label="${on.length} of 5 lights are on">` +
    (side ? house(20, "#6FA3A8", OLD, on) : house(20, "#E07A55", NEW(on.length), on)) +
    '<path d="M0 334H270" stroke="#FBF8F4" stroke-width="8" stroke-linecap="round"/></svg>';
  const hero = $("[data-fr-doors]");
  if (hero) hero.innerHTML = street([0, 2], [0, 1, 3, 4]);

  // Each statement: [what you tap, the tip, one line, the words (or [just arrived, here a while]), 1 = said out loud]
  const T = {
    there: [
      ["I know somebody there I can call", "Ask around for one name", "Somebody you know knows somebody there.", "We’re moving soon! Do you know anybody there I should meet?"],
      ["Somebody there knows the day we arrive", "Give someone your date", "Then there’s somebody looking forward to it too.", "We arrive next month! Do you have time for a coffee that first week?"],
      ["I’ve found something to join in the first week", "Sign up before you go", "A choir, a running club, a language class.", "Hello! I’m moving to town soon and I’d love to join. Can I come by in my first week?"],
      ["I’ve said hello to a new neighbor", "Put a note through the door", "Your name and the day you move in are enough.", "Hello! We’re moving in next door soon. We’re looking forward to meeting you."],
      ["I’ve asked someone who moved there before me", "Ask someone who did it before you", "They remember exactly what it was like.", "What do you wish somebody had told you when you moved there?"]],
    here: [
      ["I’ve said hello to a new neighbor", "Turn a wave into a name", "Walk over the next time you see each other.", ["Hello! We just moved into number 14. And you are?", "Hello! We’ve been waving for months, and I still don’t know your name."], 1],
      ["I know whose bell to ring if I’m locked out", "Leave a spare key with someone", "It’s a good reason to ring a bell.", "Could we leave a spare key with you? And you can leave one with us, of course.", 1],
      ["There’s a place I go every week", "Find one thing, and go twice", "The second time, somebody will recognize you.", "Hello! I’m new in town and I’d love to join. When is the next one?"],
      ["Somebody from here has sat at our table", "Ask someone over on Saturday", "It doesn’t have to be dinner.", ["Coffee at ours on Saturday at ten? You may have to sit on a moving box.", "Coffee at ours on Saturday at ten? We’ve waved long enough."]],
      ["Somebody here knows when my birthday is", "Swap birthdays", "Next year there’s someone here to celebrate with.", "When is your birthday? Mine is in May, and there will be cake.", 1]],
    home: [
      ["I really talked to a friend this week", "Pick one friend and call", "Half an hour is plenty.", "Do you have half an hour on Sunday? I want to hear everything."],
      ["I was in touch on the last birthday", "Call about the one you missed", "Late is fine.", "I’m late, and I still want to hear all about it. How was your birthday?"],
      ["We have a fixed time to talk", "Pick a day that’s always yours", "Then neither of you has to plan it.", "Shall we make the first Thursday of the month ours? Every month, no matter what."],
      ["They’ve seen where I live now", "Give them the tour", "Hold up your phone and walk through the house.", ["Do you have five minutes? I’ll show you the house. Please ignore the boxes.", "I just realized you’ve never seen our house. Do you have five minutes? I’ll give you the tour."]],
      ["I know what’s keeping them busy right now", "Ask about them for once", "The move has had enough attention.", "We always end up talking about my move. How are you? I want to hear all of it."]],
    bye: [
      ["Our last dinner with friends is planned", "Pick the evening", "It can be pizza on the floor.", "One more dinner before we go? Friday, at ours, on the floor between the boxes."],
      ["I’ve written down everybody’s birthday", "Take the birthdays with you", "Ask for the kids’ birthdays too.", "I’m writing down birthdays before we go. When is yours? And the kids’?"],
      ["We’ve agreed when we’ll call", "Plan the first call now", "It’s nice to have something to look forward to.", "Shall we call on the Sunday after we arrive? Then you’ll hear everything first."],
      ["They have our new address", "Send them your new address", "Mail from home is worth a lot in the first week.", "Here’s our new address. We’d love it if the first card on the doormat came from you."],
      ["Somebody has picked a date to visit", "Get the first visit in the calendar", "It makes saying goodbye easier.", "The guest bed is coming with us. When are you?"]],
  };
  // With kids, one statement in each list is about school or their friends: [its place, the statement].
  const KT = {
    there: [4, ["We know a family at the new school", "Ask the school for one family", "Then there’s a face the kids know on the first day.", "Hello! Our Emma starts in your class soon. Is there a family we could meet before the first day?"]],
    here: [2, ["I’ve talked to another parent at school", "Say hello to one parent at the gate", "One is enough for tomorrow.", "Hello! We’re new here. Which one is yours?", 1]],
    home: [4, ["The kids have talked to their old friends", "Let the kids call too", "Give them the phone and leave the room.", "Is Mila home on Saturday? Somebody here would love to show off a new room."]],
    bye: [3, ["The kids know when they’ll see their best friend again", "Pick a weekend for the kids too", "Then they can count the days.", "The kids would love to know when they’ll see each other again. Shall we pick a weekend?"]],
  };
  // Follow-ups: [statement, question, three answers, title and line for "Where Kith helps" after answer 2 or 3].
  const KF = { there: [4, "Do you still know who’s who in that family?", ["Yes, all of them", "Some of them", "Not anymore"], "Which child goes with whom", "Tell Kith who you met at school, and it keeps the parents and the kids together."] };
  KF.here = KF.there.slice(); KF.here[0] = 2;
  const FU = {
    there: [3, "Do you still know the names in that family? And do they have a dog?", ["Yes, all of it", "Some of it", "Not anymore"], "The names that got away", "Tell Kith once who’s who, and it remembers the whole family. The dog too."],
    bye: [1, "Will something remind you on the morning itself?", ["Yes, all of them", "A few of them", "Not yet"], "The morning itself", "Put the birthdays in Kith, and it reminds you on the day, wherever you live."],
    home: [1, "And do you know whose birthday is next?", ["Yes, and the date", "I’d have to look it up", "No idea"], "The next birthday", "Send your friends one link and they fill in their own. Kith reminds you that morning."],
  };
  FU.here = FU.there.slice(); FU.here[0] = 0;
  // More follow-ups, matched by the statement's words: [question, three answers, title, line, 1 if it's about Kith].
  // Answer 2 or 3 adds the title and line to the score page.
  const XF = {
    "I know whose bell to ring if I’m locked out": ["Do they have a spare key of yours?", ["Yes", "Not yet", "We haven’t talked about it"], "Swap keys", "Ask if they’d hold a spare. It’s an easy favor to ask, and they’ll probably ask one back."],
    "There’s a place I go every week": ["Do you know anyone’s name there yet?", ["Yes, a few", "One or two faces", "Not yet"], "The faces at your weekly spot", "Tell Kith who you met there, and next week you greet them by name.", 1],
    "Somebody from here has sat at our table": ["Have you been to theirs yet?", ["Yes", "Not yet", "We haven’t been asked yet"], "The second visit", "The second visit is when it starts to feel like friends. Ask them to show you their favorite spot nearby."],
    "Somebody here knows when my birthday is": ["And do you know theirs?", ["Yes, and the date", "I’d have to ask", "No idea"], "Their birthday too", "Ask for theirs and put it in Kith. It reminds you on the day.", 1],
    "I know somebody there I can call": ["Have you called them yet?", ["Yes", "Not yet", "I’m not sure they remember me"], "That first call", "A short message first makes the call easier. Say when you arrive and ask for one tip."],
    "I’ve found something to join in the first week": ["Do you know when the first time is?", ["Yes, it’s in my calendar", "Roughly", "Not yet"], "Put it in the calendar", "Write down the day and time now, so the first busy week doesn’t swallow it."],
    "We have a fixed time to talk": ["Did the last one actually happen?", ["Yes", "We moved it", "We skipped it"], "Keep the next one", "If one slips, don’t try to catch up. Just keep the next one."],
    "Somebody has picked a date to visit": ["Is it in both your calendars?", ["Yes", "Only in mine", "It’s not really fixed yet"], "Make the date real", "Send the dates as a calendar invite, or look at tickets together on a call."],
  };
  const xf = (i, k) => XF[set(i)[k][0]];

  let kid = -1, w = -1, at = 0, H = [], B = [], side = 0;
  const key = (i) => i ? (w === 0 ? "bye" : "home") : (w === 0 ? "there" : "here");
  const fu = (i) => (kid === 1 && KF[key(i)]) || FU[key(i)];
  const on = (i) => i ? B : H;
  const set = (i) => { const l = T[key(i)].slice(); if (kid === 1) { const [n, x] = KT[key(i)]; l[n] = x; } return l; };
  const cap = (i) => (i ? "Back home" : w === 0 ? "There" : "Here") + ": " + on(i).length + " of 5";
  const start = () => { side = B.length < H.length ? 1 : 0; if (on(side).length === 5) side = 1 - side; };

  function ask(i) {
    const f = fu(i);
    if (!on(i).includes(f[0])) return "";
    return `<div class="fu" role="group" aria-label="${f[1]}"><p>${f[1]}</p><div>` +
      f[2].map((t, k) => `<button type="button" data-f="${k}" aria-pressed="${F[i] === k}">${t}</button>`).join("") + "</div></div>";
  }
  function askX(i, k) {
    const f = xf(i, k);
    if (!f || !on(i).includes(k)) return "";
    return `<div class="fu" role="group" aria-label="${f[0]}"><p>${f[0]}</p><div>` +
      f[1].map((t, n) => `<button type="button" data-x="${n}" data-xk="${k}" aria-pressed="${X[i][k] === n}">${t}</button>`).join("") + "</div></div>";
  }
  // Everything the follow-ups turned up, per side: [title, line, about Kith].
  function found() {
    const L = [];
    [0, 1].forEach((i) => {
      if (F[i] > 0 && on(i).includes(fu(i)[0])) L.push([fu(i)[3], fu(i)[4], 1]);
      on(i).forEach((k) => { const f = xf(i, k); if (f && X[i][k] > 0) L.push([f[2], f[3], f[4]]); });
    });
    return L;
  }
  function steps() {
    const L = found().filter((x) => !x[2]);
    if (!L.length) return "";
    return `<div class="hp"><span class="eyebrow">Small next steps</span><div>` +
      L.map((x) => `<div><h3>${x[0]}</h3><p>${x[1]}</p></div>`).join("") + "</div></div>";
  }
  function helps() {
    const L = found().filter((x) => x[2]);
    if (!L.length) return "";
    return `<div class="hp"><span class="eyebrow">Where Kith helps</span><div>` +
      L.map((x) => `<div><h3>${x[0]}</h3><p>${x[1]}</p></div>`).join("") +
      `</div><button type="button" class="txt" data-j="kith">See how Kith does that</button></div>`;
  }
  function head() {
    const h = H.length, b = B.length, n = h + b;
    if (n === 10) return ["Two homes, and every light is on", "Somebody in your street probably just moved in. You know what helps."];
    if (n === 0) return ["The first light is the hardest", "Everybody who ever moved started here. One is enough for this week."];
    if (n > 7) return ["Two homes, with the lights on", w === 0 ? "You haven’t even left, and people are already looking forward to you." : "You’ve put time into both, and it shows."];
    if (b - h > 1) return w === 0 ? ["They’ll miss you back home", "Where you’re going, nobody knows yet what they’re getting."] : ["Back home, they know you’re there", "In your new street, a few people still have to meet you."];
    if (h - b > 1) return w === 0 ? ["They’re ready for you over there", "Now the people you’re leaving behind."] : ["You’ve found your people here", "Back home, someone would love to hear all about it."];
    return ["There’s a light on in both houses", "Days fill up when you move. One more light this week is plenty."];
  }

  const H2 = '<h2>How many <em class="fr-em">lights are on?</em></h2>';
  function draw(focus) {
    if (at === 0 && kid < 0) {
      quiz.innerHTML = `<span class="eyebrow">1 of 4</span>${H2}<div class="box"><div class="l"><h3 tabindex="-1" data-fr-focus>Are the kids moving with you?</h3>` +
        `<div class="op"><button type="button" data-c="1">Yes, with kids</button><button type="button" data-c="0">No, only grown-ups</button></div></div>` +
        `<div class="r">${street([], [])}</div></div>`;
    } else if (at === 0) {
      quiz.innerHTML = `<span class="eyebrow">2 of 4</span>${H2}<div class="box"><div class="l"><h3 tabindex="-1" data-fr-focus>Where are you now?</h3><div class="op">` +
        ["Still packing", "Just arrived", "Here for a while"].map((t, k) => `<button type="button" data-w="${k}">${t}</button>`).join("") +
        `</div><div class="nxt"><button type="button" class="txt" data-j="back">Back</button></div></div><div class="r">${street([], [])}</div></div>`;
    } else if (at < 3) {
      const i = at - 1, o = on(i);
      const title = i ? 'And <em class="fr-em">back home?</em>' : w === 0 ? 'Where you’re <em class="fr-em">going</em>' : 'Your <em class="fr-em">new street</em>';
      quiz.innerHTML = `<span class="eyebrow">${at + 2} of 4</span><h2>${title}</h2><div class="box"><div class="l">` +
        `<h3 tabindex="-1" data-fr-focus>What’s already true?</h3><p class="sub">Each one turns on a light.</p><div class="op ck">` +
        set(i).map((x, k) => `<button type="button" data-k="${k}" aria-pressed="${o.includes(k)}">${x[0]}</button>` +
          (k === fu(i)[0] ? `<div data-fr-fu aria-live="polite">${ask(i)}</div>` : xf(i, k) ? `<div data-fr-x="${k}" aria-live="polite">${askX(i, k)}</div>` : "")).join("") +
        `</div><div class="nxt"><button type="button" class="btn btn--primary" data-j="next">${o.length ? (i ? "Show my score" : "Next") : "None of these yet"}</button>` +
        `<button type="button" class="txt" data-j="back">Back</button></div></div><div class="r s">${single(i, o)}</div></div>`;
    } else {
      const n = H.length + B.length, [t, l] = head(), all = n === 10;
      const k = [0, 1, 2, 3, 4].find((x) => !on(side).includes(x));
      const x = all ? [, "Ring the bell of someone new", "You know how much that means.", "Hello! We live down the street. We moved here too, so if you need anything, ring our bell.", 1] : set(side)[k];
      const m = Array.isArray(x[3]) ? x[3][w === 2 ? 1 : 0] : x[3];
      const o = 1 - side;
      const other = !all && on(o).length < 5
        ? `<button type="button" class="txt" data-j="side">${o ? "Or do something for back home" : w === 0 ? "Or something for where you’re going" : "Or do something in your new street"}</button>` : "";
      quiz.innerHTML = `<div class="res"><div><span class="eyebrow">Your score</span><div class="num">${n}<small> / 10</small></div>` +
        `<h2 tabindex="-1" data-fr-focus>${t}</h2><p>${l}</p></div><div>${street(H, B, cap(0), cap(1))}</div></div>` +
        `<div class="one"><div><span class="eyebrow">${all ? "This week" : `Within reach: ${n + 1} out of 10`}</span><h3>${x[1]}</h3><p>${x[2]}</p></div>` +
        `<div><p class="lb">${x[4] ? "You could say:" : "You could send:"}</p><div class="bub">${m}</div>` +
        (x[4] ? "" : '<button type="button" class="btn btn--outline" data-j="copy">Copy the message</button>') +
        `<div>${other}</div></div></div>${steps()}${helps()}` +
        `<p class="cnt">Ten things you could tap, one light each. We picked them ourselves, and your answers stay on this page. ` +
        `<button type="button" class="txt" data-j="again">Start again</button></p>`;
    }
    if (focus) {
      document.getElementById("quiz").scrollIntoView({ behavior: reduce() ? "auto" : "smooth", block: "start" });
      const f = quiz.querySelector("[data-fr-focus]");
      if (f) f.focus({ preventScroll: true });
    }
  }

  // How Kith helps: three stories, shown one at a time.
  // Each picture: [icon, lights, what Kith does, when, one line, your words, their words]
  const K = [
    { h: 'In your new street, <em class="fr-em">names become friends</em>', c: "#E07A55", P: [
      ["talk", [0], "You tell Kith", "Moving day", "Who you met, in your own words", "Sofie lives at number 12, with Max. Their dog Biscuit eats shoes.", ""],
      ["cup", [0, 1, 2], "Kith remembers", "Three weeks later", "You meet Sofie at the mailbox, and you know all the names", "Morning Sofie! How’s Max?", "You remembered! Come for dinner on Friday."],
      ["party", [0, 1, 2, 3, 4], "Kith reminds you", "9 June", "Sofie’s birthday came up at dinner. Now you’re at the door with flowers.", "", "Come in! The whole street is here."]] },
    { h: 'At the new school, <em class="fr-em">the kids aren’t new for long</em>', c: "#D9A441", s: 1, P: [
      ["talk", [0], "You tell Kith", "The first day", "Who you met at the gate, in your own words", "Emma sits next to Lotte. The parents are Kim and Bas.", ""],
      ["cup", [0, 1, 2], "Kith remembers", "Two weeks later", "You see Kim at the gate, and you know who’s who", "Hello Kim! Does Lotte want to come and play on Friday?", "Lotte keeps asking! And you, coffee?"],
      ["cake", [0, 1, 2, 3, 4], "Kith reminds you", "14 May", "It’s Lotte’s birthday. Emma made a card, and you stay for cake with the other parents.", "", "Emma, sit here! We kept you a seat."]] },
    { h: 'Back home, <em class="fr-em">you’re still there on the day</em>', c: "#6FA3A8", P: [
      ["letter", [0, 1, 2, 3, 4], "You send one link", "Before you leave", "Your friends fill in their own birthdays, and Kith keeps them", "", "Done! Mine is 2 April. Don’t forget us over there!"],
      ["cake", [0, 1, 2, 3, 4], "Kith reminds you", "2 April", "It’s Jasper’s birthday, and you call", "Happy birthday, Jasper! Any cake left for me?", "I’m carrying you around on my phone. Everybody says hello!"],
      ["bag", [0, 1, 2, 3, 4], "You stay close", "That summer", "You called on every birthday, and Jasper books a ticket", "", "Is the guest bed free in July?"]] },
  ];
  const ic = (k, x, y, w2, h2) => PIC[k].replace("<svg ", `<svg x="${x}" y="${y}" width="${w2}" height="${h2}" `);
  const sch = (lit) => '<rect x="66" y="167" width="98" height="19" rx="4" fill="#FBF8F4"/><text x="115" y="181" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="13" letter-spacing="1.5" fill="#143F47">SCHOOL</text>' +
    `<path d="M115 64v10l7 5" stroke="${lit.includes(4) ? "#0E2F36" : "#F9D27A"}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const scene = (k, lit, c, s) => `<svg class="w" viewBox="0 0 470 258" aria-hidden="true"><g transform="scale(.76)">${house(44, c, ["", "", ""], lit)}${s ? `<g transform="translate(44 0)">${sch(lit)}</g>` : ""}</g>${ic(k, 240, 76, 216, 150)}<path d="M0 254H470" stroke="#FBF8F4" stroke-width="7"/></svg>` +
    `<svg class="n" viewBox="0 0 270 560" aria-hidden="true">${house(20, c, ["", "", ""], lit)}${s ? `<g transform="translate(20 0)">${sch(lit)}</g>` : ""}<path d="M0 334H270" stroke="#FBF8F4" stroke-width="8"/>${ic(k, 15, 365, 240, 165)}</svg>`;
  const kithBox = $("[data-fr-kith]");
  let kt = 0;
  function kithTab() {
    if (!kithBox) return;
    const r = K[kt];
    kithBox.innerHTML = `<div class="tabs" role="group" aria-label="Where Kith helps">` +
      ["Your new street", "The new school", "Back home"].map((t, i) => `<button type="button" data-t="${i}" aria-pressed="${i === kt}">${t}</button>`).join("") +
      `</div><div class="kr"><h3>${r.h}</h3><div class="pans">` +
      r.P.map(([k, lit, l, b, c, me, them]) => `<div class="pan"><div class="sky">${scene(k, lit, r.c, r.s)}</div><div class="tx">` +
        `<span class="eyebrow">${l}</span><b>${b}</b><span>${c}</span>${me ? `<q>${me}</q>` : ""}${them ? `<q class="a">${them}</q>` : ""}</div></div>`).join("") +
      `</div>` + (r.s ? `<div class="sl"><p>“Finding the right school for the kids is where my heart is.” <b>Leontien</b></p><a href="services.html#families">How we help you find the school</a></div>` : "") +
      `</div>`;
  }
  kithTab();

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-w],[data-c],[data-t],[data-k],[data-j],[data-f],[data-x],[data-fr]");
    if (!t) return;
    const d = t.dataset;
    if (d.fr === "start") { e.preventDefault(); kid = -1; w = -1; at = 0; H = []; B = []; F[0] = F[1] = -1; X[0] = {}; X[1] = {}; draw(true); return; }
    if (d.t !== undefined) { kt = +d.t; kithTab(); kithBox.querySelector(`[data-t="${kt}"]`).focus(); return; }
    if (!quiz.contains(t)) return;
    if (d.c !== undefined) { kid = +d.c; kt = kid ? 1 : 0; kithTab(); draw(true); return; }
    if (d.k !== undefined) {
      const i = at - 1, o = on(i), k = +d.k, p = o.indexOf(k);
      if (p < 0) o.push(k); else o.splice(p, 1);
      t.setAttribute("aria-pressed", String(p < 0));
      if (k === fu(i)[0]) { F[i] = -1; quiz.querySelector("[data-fr-fu]").innerHTML = ask(i); }
      else if (xf(i, k)) { delete X[i][k]; quiz.querySelector(`[data-fr-x="${k}"]`).innerHTML = askX(i, k); }
      quiz.querySelector(".box .r").innerHTML = single(i, o);
      quiz.querySelector("[data-j=next]").textContent = o.length ? (at === 2 ? "Show my score" : "Next") : "None of these yet";
      return;
    }
    if (d.x !== undefined) {
      X[at - 1][+d.xk] = +d.x;
      quiz.querySelectorAll(`[data-xk="${d.xk}"]`).forEach((b) => b.setAttribute("aria-pressed", String(b === t)));
      return;
    }
    if (d.f !== undefined) {
      F[at - 1] = +d.f;
      quiz.querySelectorAll("[data-f]").forEach((b) => b.setAttribute("aria-pressed", String(b === t)));
      quiz.querySelector(".box .r").innerHTML = single(at - 1, on(at - 1));
      return;
    }
    if (d.j === "kith") { $("#kiths").scrollIntoView({ behavior: reduce() ? "auto" : "smooth" }); return; }
    if (d.j === "side") { side = 1 - side; draw(true); return; }
    if (d.j === "copy") {
      try { navigator.clipboard.writeText(quiz.querySelector(".bub").textContent).catch(() => {}); } catch (x) { /* no clipboard */ }
      t.textContent = "Copied ✓";
      return;
    }
    if (d.w !== undefined) { if (+d.w !== w) { H = []; B = []; F[0] = F[1] = -1; X[0] = {}; X[1] = {}; } w = +d.w; at = 1; }
    else if (d.j === "next") { at++; if (at === 3) start(); }
    else if (d.j === "back") { if (at) at--; else kid = -1; }
    else if (d.j === "again") { kid = -1; w = -1; at = 0; H = []; B = []; F[0] = F[1] = -1; X[0] = {}; X[1] = {}; }
    else return;
    draw(true);
  });
  draw(false);
})();
