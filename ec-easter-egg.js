// Easter egg: EC gets a red broken crown when tied for the highest score.
(() => {
  const tableBody = document.querySelector("#score-body");
  if (!tableBody) return;

  const style = document.createElement("style");
  style.textContent = `
    .ec-last-place .total-cell { color:#a32727 !important; background:#fbe7e5 !important; }
    .ec-broken-crown { display:inline-flex;vertical-align:middle;margin-left:7px;color:#bd2929; }
    .ec-broken-crown svg { width:20px;height:20px; }
  `;
  document.head.append(style);

  function update() {
    const rows = [...tableBody.querySelectorAll(".player-row")];
    const players = rows.map(row => {
      const name = row.querySelector(".player-name-input")?.value.trim() || "";
      const scores = [...row.querySelectorAll(".score-input")];
      const hasScore = scores.some(input => input.value !== "" && input.validity.valid);
      const total = scores.reduce((sum, input) => sum + (input.value !== "" && input.validity.valid ? Number(input.value) : 0), 0);
      return {row, name, hasScore, total};
    });
    const scored = players.filter(p => p.hasScore);
    const highest = scored.length ? Math.max(...scored.map(p => p.total)) : null;
    for (const player of players) {
      const active = player.name.toUpperCase() === "EC" && player.hasScore && player.total === highest;
      const cell = player.row.querySelector(".total-cell");
      player.row.classList.toggle("ec-last-place", active);
      if (!cell) continue;
      const existing = cell.querySelector(".ec-broken-crown");
      if (active && !existing) {
        const crown = document.createElement("span");
        crown.className = "ec-broken-crown";
        crown.setAttribute("role", "img");
        crown.setAttribute("aria-label", "Broken crown: EC has the highest score");
        crown.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7 6 11 9 4 12 10 15 4 18 11 22 7 20 19H4L2 7Z"/><path d="m13 8-3 5 3 2-2 4" stroke-width="2.6"/><path d="M4 21h16"/></svg>`;
        cell.append(crown);
      } else if (!active && existing) {
        existing.remove();
      }
    }
  }
  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; update(); });
  }
  tableBody.addEventListener("input", schedule);
  new MutationObserver(schedule).observe(tableBody, {childList:true, subtree:true});
  schedule();
})();
