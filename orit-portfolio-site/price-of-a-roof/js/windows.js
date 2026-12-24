/* =========================================================
   windows.js: the 100 windows and the scrolling          (Manuel)

   Part A runs for EVERY .scrolly section (windows, trend, severity, age):
     - marks the step that has reached the middle of the screen with .is-active
     - writes its number on the section as data-step="n"
     - sends a "stepchange" event that charts.js can listen to:
         document.addEventListener("stepchange", e => {
           // e.detail.section = "trend", e.detail.step = 1
         });
   Part B draws the two buildings of the #windows section and
   reacts to the guess slider and to the steps.
   ========================================================= */

/* ---------- Numbers (Eurostat hlth_dhc060, EU-27, age 16+, 2024) ---------- */
const DATA = {
  year: 2024,
  withDisability: 10.4,     // % overburdened, some or severe limitation
  withoutDisability: 7.8,   // % overburdened, no limitation
};


/* =========================================================
   Part A: scrolling, for every .scrolly section
   ========================================================= */
function setupScrolly() {
  const sections = [...document.querySelectorAll(".scrolly")].map((section) => ({
    section,
    steps: [...section.querySelectorAll(".step")],
  }));

  // The active step is the last one whose top has passed a horizontal line:
  // the middle of the screen on desktop, lower on mobile where the graphic
  // takes the top of the screen. Checked on every scroll, so fast scrolling
  // never skips a step.
  function update() {
    const line = window.innerHeight * (window.matchMedia("(max-width: 900px)").matches ? 0.85 : 0.5);
    sections.forEach(({ section, steps }) => {
      const box = section.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight || !steps.length) return;   // off screen
      let active = steps[0];
      steps.forEach((s) => { if (s.getBoundingClientRect().top <= line) active = s; });
      steps.forEach((s) => s.classList.toggle("is-active", s === active));
      if (section.dataset.step === active.dataset.step) return;   // nothing changed
      section.dataset.step = active.dataset.step;
      document.dispatchEvent(new CustomEvent("stepchange", {
        detail: { section: section.id, step: Number(active.dataset.step) },
      }));
    });
  }

  let waiting = false;
  const onScroll = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; update(); });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
}


/* =========================================================
   Part B: the windows
   ========================================================= */
const N = 100;
const nWith = Math.round(DATA.withDisability);        // 10 windows
const nWithout = Math.round(DATA.withoutDisability);  // 8 windows

// Windows light up in a scattered but fixed order, so a guess of 12 and
// the real 10 share the same first 10 windows and are easy to compare.
function scatteredOrder(seed) {
  const order = Array.from({ length: N }, (_, i) => i);
  let s = seed;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function makeHouse(container, { modifier, title, count }) {
  const house = document.createElement("div");
  house.className = `house house--${modifier}`;

  const facade = document.createElement("div");
  facade.className = "facade";
  const windows = [];
  for (let i = 0; i < N; i++) {
    const w = document.createElement("span");
    w.className = "win";
    facade.appendChild(w);
    windows.push(w);
  }

  const label = document.createElement("p");
  label.className = "house-label";
  label.innerHTML = `<strong>${count}</strong>${title}`;
  label.hidden = true;

  house.append(facade, label);
  container.appendChild(house);
  return { house, windows, label };
}

// Light the first n windows (in scattered order) with a class; delay staggers the animation
function light(windows, order, n, className) {
  order.forEach((index, rank) => {
    const w = windows[index];
    w.style.setProperty("--d", `${Math.min(rank, n) * 25}ms`);
    w.classList.toggle(className, rank < n);
  });
}

function setupWindows() {
  const building = document.getElementById("building");
  const note = document.getElementById("building-note");
  const slider = document.getElementById("guess");
  const output = document.getElementById("guess-output");
  const reveal = document.getElementById("reveal-text");
  const section = document.getElementById("windows");
  if (!building || !section) return;

  const order = scatteredOrder(42);
  const orderNext = scatteredOrder(7);

  const main = makeHouse(building, {
    modifier: "with",
    title: `in 100 people with a disability`,
    count: `${DATA.withDisability.toLocaleString("en")}`,
  });
  const next = makeHouse(building, {
    modifier: "next",
    title: `in 100 people without a disability`,
    count: `${DATA.withoutDisability.toLocaleString("en")}`,
  });
  next.label.hidden = false;
  next.house.setAttribute("aria-hidden", "true");

  building.setAttribute("role", "img");
  note.setAttribute("aria-live", "polite");

  let guess = Number(slider ? slider.value : 20);
  let hasGuessed = false;

  function render(step) {
    const showGuess = step >= 1;
    const revealed = step >= 2;

    // Step 0: a living building, about a third of the lights on
    light(main.windows, order, step === 0 ? 34 : 0, "is-lit");
    // Step 1: the guess in gold. Step 2+: the guess stays as an outline
    light(main.windows, order, showGuess && !revealed ? guess : 0, "is-guess");
    light(main.windows, order, revealed ? guess : 0, "was-guess");
    // Step 2+: the real number in pink
    light(main.windows, order, revealed ? nWith : 0, "is-with");
    main.label.hidden = !revealed;
    // Step 3: the building next door
    light(next.windows, orderNext, step >= 3 ? nWithout : 0, "is-without");
    next.house.setAttribute("aria-hidden", step >= 3 ? "false" : "true");

    // Text under the building and for screen readers
    let text;
    if (step === 0) {
      text = "1 window = 1 person with a disability in the EU.";
    } else if (step === 1) {
      text = `<span class="key key--guess"></span>Your guess: ${guess} in 100.`;
    } else if (step === 2) {
      text = `<span class="key key--with"></span>Real: about ${nWith} in 100. `
           + `<span class="key key--guess"></span>Your guess: ${guess}.`;
    } else {
      text = `<span class="key key--with"></span>With a disability: ${nWith} in 100. `
           + `<span class="key key--without"></span>Without: ${nWithout} in 100.`;
    }
    note.innerHTML = text;
    building.setAttribute("aria-label", note.textContent);

    if (reveal && revealed) {
      const diff = guess - nWith;
      const verdict = !hasGuessed ? ""
        : Math.abs(diff) <= 1 ? " You were spot on."
        : diff > 0 ? ` You guessed ${guess}: ${diff} too many.`
        : ` You guessed ${guess}: ${-diff} too few.`;
      reveal.textContent = `The answer: about ${nWith} in 100 (${DATA.withDisability}% in ${DATA.year}).${verdict}`;
    }
  }

  if (slider) {
    slider.addEventListener("input", () => {
      guess = Number(slider.value);
      hasGuessed = true;
      output.value = guess;
      output.textContent = guess;
      render(Number(section.dataset.step || 1));
    });
  }

  document.addEventListener("stepchange", (e) => {
    if (e.detail.section === "windows") render(e.detail.step);
  });

  render(0);
}


/* ---------- Start ---------- */
setupWindows();   // first, so it hears the first stepchange
setupScrolly();
