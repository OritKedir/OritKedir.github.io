// =========================================================
// calendar.js: the month calendar of step 1               (Alessandro)
//
// A month is 30 days of income. The rent is paid first, so the first days
// of the month "pay the rent". Eurostat's line is 40% of income, and 40% of
// 30 days is 12 days: the line falls on the 12th.
// Step 1 compares two neighbours with the same rent and different incomes.
// =========================================================
(function () {
  const LINE_DAY = 12;

  // the values of the sliders: every change redraws the calendars
  const state = { rent: 600, jonas: 1800, ana: 1400 };

  // ---------- small helpers ----------
  function ordinal(n) {                       // 1st, 2nd, 3rd, 4th ... 11th, 12th, 13th ... 21st
    const teen = n % 100 >= 11 && n % 100 <= 13;
    return n + (teen ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th"));
  }
  function euros(n) { return n.toLocaleString("en-US") + " €"; }
  function dayOf(days) { return Math.ceil(days - 1e-9); }   // 12.86 days of income end on the 13th

  // how much of day d (the stretch from d-1 to d) lies between `from` and `to`
  function part(d, from, to) { return Math.max(0, Math.min(d, to) - Math.max(d - 1, from)); }

  // ---------- build a month once: weekday names, two empty squares, 30 days ----------
  function buildMonth(el) {
    el.innerHTML = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<div class="dow">${d}</div>`).join("")
      + '<div class="day blank"></div><div class="day blank"></div>';      // this month starts on a Wednesday
    const days = [];
    for (let d = 1; d <= 30; d++) {
      const day = document.createElement("div");
      day.className = "day" + (d === LINE_DAY ? " line" : "");
      day.innerHTML = `<span class="fill rent"></span><b>${d}</b>`;
      el.appendChild(day);
      days.push(day);
    }
    return days;
  }

  // ---------- paint a month: the first rentDays days pay the rent ----------
  function paintMonth(days, rentDays) {
    days.forEach((day, i) => {
      const d = i + 1;
      const r = part(d, 0, rentDays);
      const rentFill = day.querySelector(".fill");
      rentFill.className = "fill " + (d > LINE_DAY ? "over" : "rent");     // past the 12th the rent turns pink
      rentFill.style.width = r * 100 + "%";
      day.classList.toggle("dark", r > 0.5);
    });
  }

  // ---------- step 1: two neighbours ----------
  const monthJonas = buildMonth(document.getElementById("cal-jonas"));
  const monthAna = buildMonth(document.getElementById("cal-ana"));

  function writeResult(el, income, his) {
    const days = state.rent / income * 30;
    const share = Math.round(state.rent / income * 100);
    const past = days > LINE_DAY;
    el.classList.toggle("past", past);
    el.innerHTML = days > 30
      ? `The rent costs more than the whole month<small>${share}% of ${his} income.</small>`
      : `Rent paid off on the ${ordinal(dayOf(days))}<small>${share}% of ${his} income. ${past ? "Past Eurostat's line." : "Inside the line."}</small>`;
  }

  // ---------- redraw everything ----------
  function update() {
    paintMonth(monthJonas, Math.min(state.rent / state.jonas * 30, 30));
    paintMonth(monthAna, Math.min(state.rent / state.ana * 30, 30));
    writeResult(document.getElementById("result-jonas"), state.jonas, "his");
    writeResult(document.getElementById("result-ana"), state.ana, "her");
    // the numbers next to the sliders and in the text
    document.querySelectorAll("[data-out]").forEach((el) => {
      const key = el.dataset.out;
      el.textContent = euros(state[key]);
    });
  }

  // ---------- the sliders ----------
  ["rent", "jonas", "ana"].forEach((key) => {
    const input = document.getElementById(key);
    const paintTrack = () => input.style.setProperty("--fill", (input.value - input.min) / (input.max - input.min) * 100 + "%");
    input.addEventListener("input", () => {
      state[key] = Number(input.value);
      paintTrack();
      update();
    });
    paintTrack();
  });
  update();
})();
