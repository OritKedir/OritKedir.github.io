// =========================================================
// charts.js: puts the Python charts into the page               (Orit)
//
// Each Python script in charts/ writes a file website/charts/<name>.js that
// stores one Plotly figure in window.CHARTS. Here every element with
// data-chart="<name>" gets its figure.
// =========================================================
(function () {
  const config = { displayModeBar: false, responsive: true };
  const charts = window.CHARTS || {};
  const notes = window.CHART_NOTES || {};

  // on a phone the charts are narrow: smaller text and margins, fewer year labels
  const COMPACT = {
    severity: { "margin.l": 56, "margin.r": 10, "margin.t": 84, "legend.y": 1.22 },
    age:      { "margin.l": 56, "margin.r": 10, "margin.t": 84, "legend.y": 1.22 },
    trend:    { "margin.l": 50, "margin.r": 100, "margin.t": 150, "xaxis.tickvals": [2010, 2018, 2025], "xaxis.tickangle": 0,
                "updatemenus[0].y": 1.75, "updatemenus[1].x": 0, "updatemenus[1].xanchor": "left", "updatemenus[1].y": 1.45,
                "title.font.size": 10, "updatemenus[0].font.size": 12, "updatemenus[1].font.size": 12,
                "margin.l": 56 },
  };

  // ---------- what each chart shows at each step of the scrolling text ----------
  // windows.js sends a "stepchange" event when a new text card reaches the middle of the screen.
  // Bars grow from zero and lines draw from left to right, so the reader sees what changed.
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const full = {};                       // the real values of each chart, saved before hiding them
  const shown = {};                      // what is already on screen, so nothing is animated twice

  // Python sends some arrays in a compact binary form ({bdata, dtype}): turn them back into lists of numbers
  function values(v) {
    if (!v) return [];
    if (Array.isArray(v) || ArrayBuffer.isView(v)) return Array.from(v);
    if (v.bdata) {
      const bytes = Uint8Array.from(atob(v.bdata), (c) => c.charCodeAt(0));
      const Type = { f8: Float64Array, f4: Float32Array, i4: Int32Array, i2: Int16Array, i1: Int8Array, u1: Uint8Array, u2: Uint16Array, u4: Uint32Array }[v.dtype];
      return Array.from(new Type(bytes.buffer));
    }
    return [];
  }

  function save(gd, name) {
    full[name] = gd.data.map((t) => ({ x: values(t.x), y: values(t.y), text: Array.isArray(t.text) ? t.text.slice() : null }));
    shown[name] = gd.data.map(() => false);
  }

  // bars: trace i shows its real heights if on[i] is true, otherwise height 0
  function growBars(gd, name, on) {
    const data = full[name].map((t, i) => ({
      y: on[i] ? t.y : t.y.map(() => 0),
      text: t.text ? (on[i] ? t.text : t.text.map(() => "")) : undefined,
    }));
    const traces = data.map((_, i) => i);
    if (still) return Plotly.restyle(gd, { y: data.map((d) => d.y), text: data.map((d) => d.text) }, traces);
    return Plotly.animate(gd, { data, traces }, { transition: { duration: 700, easing: "cubic-in-out" }, frame: { duration: 700, redraw: false } });
  }

  // lines: draw trace i point by point, in about one second
  function drawLine(gd, name, i) {
    const t = full[name][i];
    if (still) return Plotly.restyle(gd, { x: [t.x], y: [t.y], visible: true }, [i]);
    let k = 1;
    return new Promise((done) => {
      const tick = () => {
        Plotly.restyle(gd, { x: [t.x.slice(0, k)], y: [t.y.slice(0, k)], visible: true }, [i]);
        if (k++ < t.x.length) setTimeout(tick, 1000 / t.x.length); else done();
      };
      tick();
    });
  }
  function hideLine(gd, i) { return Plotly.restyle(gd, { x: [[]], y: [[]] }, [i]); }

  const STEPS = {
    severity(gd, step) {               // no limitation, then some, then severe: each group of bars grows
      growBars(gd, "severity", [true, step >= 1, step >= 2]);
    },
    age(gd, step) {                    // grey bars grow, then the pink ones, then the note on the widest gap
      growBars(gd, "age", [true, step >= 1]).then(() => Plotly.relayout(gd, { "annotations[0].visible": step >= 2 }));
    },
    async trend(gd, step) {            // grey line, pink line and gap, widest gap, the ratio, then the country menu
      const buttons = gd.layout.updatemenus[0].buttons;
      const was = shown.trend;
      if (step >= 4) {                 // back to the two rates, everything drawn: the reader picks a country
        await Plotly.update(gd, { visible: [true, true, false, true] }, { ...buttons[0].args[1], "updatemenus[0].active": 0 });
        if (!was[0]) await drawLine(gd, "trend", 0);
        if (!was[1]) await drawLine(gd, "trend", 1);
        await Plotly.relayout(gd, { "annotations[0].visible": true, "annotations[1].visible": true, "annotations[2].visible": true });
        shown.trend = [true, true, true];
        return;
      }
      if (step >= 3) {
        await Plotly.update(gd, buttons[1].args[0], { ...buttons[1].args[1], "updatemenus[0].active": 1 });
        if (!was[2]) { hideLine(gd, 2); await drawLine(gd, "trend", 2); }
        shown.trend = [was[0], was[1], true];   // the two rates are hidden here: remember if they were really drawn
        return;
      }
      await Plotly.update(gd, { visible: [true, true, false] }, { ...buttons[0].args[1], "updatemenus[0].active": 0 }, [0, 1, 2]);
      await Plotly.relayout(gd, { "annotations[0].visible": false, "annotations[1].visible": false, "annotations[2].visible": false });
      if (!was[0]) await drawLine(gd, "trend", 0);
      if (step >= 1 && !was[1]) await drawLine(gd, "trend", 1);
      if (step < 1) await hideLine(gd, 1);
      await Plotly.relayout(gd, { "annotations[1].visible": true, "annotations[0].visible": step >= 1, "annotations[2].visible": step >= 2 });
      shown.trend = [true, step >= 1, false];
    },
  };
  const START = {                      // how each chart looks before the reader reaches it: empty
    severity: (gd) => Plotly.restyle(gd, { y: full.severity.map((t) => t.y.map(() => 0)), text: full.severity.map((t) => t.text.map(() => "")) }),
    age: (gd) => { Plotly.restyle(gd, { y: full.age.map((t) => t.y.map(() => 0)), text: full.age.map((t) => t.text.map(() => "")) }); Plotly.relayout(gd, { "annotations[0].visible": false }); },
    trend: (gd) => { Plotly.restyle(gd, { x: [[], [], []], y: [[], [], []] }, [0, 1, 2]); Plotly.relayout(gd, { "annotations[0].visible": false, "annotations[1].visible": false, "annotations[2].visible": false }); },
  };

  const currentStep = {};
  const queue = {};                    // one animation at a time per chart, always to the latest step
  function showStep(name) {
    const gd = document.querySelector(`[data-chart="${name}"]`);
    if (!gd || !full[name] || !(name in currentStep)) return;
    queue[name] = (queue[name] || Promise.resolve()).then(() => STEPS[name](gd, currentStep[name])).catch(() => {});
  }
  document.addEventListener("stepchange", (e) => {
    currentStep[e.detail.section] = e.detail.step;
    showStep(e.detail.section);
  });

  // when the reader drags the year slider, remember the new values of that year
  function followSlider(gd, name) {
    gd.on("plotly_animated", () => { if (currentStep[name] >= 2) save(gd, name), (shown[name] = gd.data.map(() => true)); });
  }

  function smallText(fig) {
    const shrink = (font) => { if (font) font.size = Math.min(font.size || 12, 12); };
    const traces = fig.data.concat(...(fig.frames || []).map((f) => f.data));
    traces.forEach((t) => shrink(t.textfont));
    (fig.layout.annotations || []).forEach((a) => shrink(a.font));
    (fig.layout.updatemenus || []).forEach((m) => m.buttons.forEach((b) => ((b.args[1] || {}).annotations || []).forEach((a) => shrink(a.font))));
    if (fig.layout.legend) fig.layout.legend.font = { size: 12 };
    if (fig.layout.yaxis && fig.layout.yaxis.tickfont) fig.layout.yaxis.tickfont.size = 14;
  }

  function draw() {
    document.querySelectorAll("[data-chart]").forEach((box) => {
      const name = box.dataset.chart;
      const fig = charts[name];
      if (!fig) {                                   // the Python script has not been run yet
        box.classList.add("is-missing");
        box.innerHTML = `<p>Run <code>python charts/${name}.py</code> to make this chart.</p>`;
        return;
      }
      const small = box.clientWidth < 560;
      if (small) smallText(fig);
      Plotly.newPlot(box, fig.data, fig.layout, config).then(() => {
        if (fig.frames) Plotly.addFrames(box, fig.frames);    // the frames are the years of the slider
        if (small && COMPACT[name]) Plotly.relayout(box, COMPACT[name]);
        if (START[name]) {                                    // charts that build up while scrolling
          save(box, name);
          START[name](box);
          if (name === "severity") followSlider(box, name);
          showStep(name);                                     // if the reader is already there
        }
      });
    });

    // sentences written by the Python scripts, for example under the age chart
    document.querySelectorAll("[data-chart-note]").forEach((p) => {
      p.textContent = notes[p.dataset.chartNote] || "";
    });
  }

  // wait for the page fonts, so Plotly measures the labels with the right font
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(draw);
})();
