// =========================================================
// map.js: the map made in Tableau                                 (Ben)
//
// 1. Publish the workbook on Tableau Public.
// 2. Open it, click Share and copy the link.
// 3. Paste the link between the quotes below.
// =========================================================
const TABLEAU_URL = "https://public.tableau.com/views/HousingOverburdenMap_17965956093120/MapDash";

(function () {
  const viz = document.getElementById("tableau-map");
  const fallback = document.getElementById("map-fallback");

  if (!TABLEAU_URL) {                 // no link yet: show a short message instead of an empty box
    viz.remove();
    fallback.hidden = false;
    return;
  }
  viz.setAttribute("src", TABLEAU_URL);
})();
