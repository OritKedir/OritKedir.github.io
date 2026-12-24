// hero.js: fills the five opening towers with windows (Alessandro)
(function () {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // a scattered but fixed order: the same windows light up every time
  function order(n, seed) {
    const o = Array.from({ length: n }, (_, i) => i);
    let s = seed;
    for (let i = n - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      const j = Math.floor((s / 233280) * (i + 1));
      [o[i], o[j]] = [o[j], o[i]];
    }
    return o;
  }

  document.querySelectorAll(".tower").forEach((tower, t) => {
    const cols = Number(tower.dataset.cols);
    const rows = Number(tower.dataset.rows);
    tower.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    tower.style.setProperty("--delay", `${t * 0.12}s`);
    const o = order(cols * rows, t + 3);

    for (let i = 0; i < cols * rows; i++) {
      const win = document.createElement("span");
      win.className = "win";
      if (o[i] % 5 < 2) {
        win.classList.add("lit-later");
        win.style.setProperty("--d", still ? "0s" : `${1.2 + t * 0.12 + (o[i] / (cols * rows)) * 1.4}s`);
      }
      tower.appendChild(win);
    }
  });

  // one frame after load, switch the windows on: the CSS transition animates them
  requestAnimationFrame(() => requestAnimationFrame(() => {
    document.querySelectorAll(".tower .lit-later").forEach((w) => w.classList.add("on"));
  }));
})();
