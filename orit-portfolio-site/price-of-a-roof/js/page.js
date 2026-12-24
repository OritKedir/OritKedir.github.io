// =========================================================
// page.js: the reading bar, the text that appears, the numbers that count   (Alessandro)
// =========================================================
(function () {
  // ---------- 1. reading bar: grows from 0% to 100% of the width as you scroll ----------
  const bar = document.getElementById("progress-bar");
  function updateBar() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
  }
  window.addEventListener("scroll", updateBar, { passive: true });
  window.addEventListener("resize", updateBar);
  updateBar();

  // people who turn off animations in their system settings see everything at once
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;

  // ---------- 2. numbers that count up to their value, e.g. <span data-count="13.2">13.2</span> ----------
  function countUp(el) {
    const target = Number(el.dataset.count);
    const decimals = (el.dataset.count.split(".")[1] || "").length;
    const start = performance.now();
    function frame(now) {
      const t = Math.min((now - start) / 1000, 1);              // one second
      const eased = 1 - Math.pow(1 - t, 3);                     // fast at first, then slower
      el.textContent = (target * eased).toFixed(decimals);
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ---------- 3. titles and paragraphs appear when they reach the screen ----------
  // Each element waits a little longer than the one before it in the same block (--i).
  const blocks = document.querySelectorAll(".chapter-head, .text-section, #notes");
  const items = [];
  blocks.forEach((block) => {
    [...block.children].forEach((el, i) => {
      el.classList.add("reveal");
      el.style.setProperty("--i", Math.min(i, 6));
      items.push(el);
    });
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("shown");
      entry.target.querySelectorAll("[data-count]").forEach(countUp);
      if (entry.target.dataset.count) countUp(entry.target);
      observer.unobserve(entry.target);                           // each element appears only once
    });
  }, { rootMargin: "0px 0px -8% 0px" });

  items.forEach((el) => observer.observe(el));
  // numbers inside the scrolling text cards count when their card reaches the screen
  document.querySelectorAll(".step [data-count]").forEach((el) => observer.observe(el));
})();
