import { supabaseRequest } from "./supabase-client.js";
const select = document.querySelector("#player-count");
const content = document.querySelector("#stats-content");
const errorBox = document.querySelector("#stats-error");
let games = [];
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const valid = board => Array.isArray(board?.players) && board.players.length >= 1 && board.players.length <= 10 && board.players.every(p => typeof p?.name === "string" && Array.isArray(p.scores) && p.scores.length === 11 && p.scores.every(s => Number.isInteger(s) && s >= 0 && s <= 999));
const total = player => player.scores.reduce((sum, score) => sum + score, 0);
function ranking(title, entries, value) {
  return `<section class="stats-record"><h3>${title}</h3>${entries.length ? `<ol>${entries.map(e => `<li><strong>${escapeHtml(e.name)}</strong><span>${escapeHtml(value(e))}</span></li>`).join("")}</ol>` : "No records yet."}</section>`;
}
function render() {
  const all = select.value === "all";
  const filtered = all ? games : games.filter(game => game.players.length === Number(select.value));
  if (!filtered.length) {
    content.innerHTML = `<div class="empty-state"><strong>No completed ${all ? "" : `${select.value}-player `}games yet.</strong></div>`;
    return;
  }
  const wins = new Map(), scores = [], winningScores = [];
  for (const game of filtered) {
    const totals = game.players.map(total), lowest = Math.min(...totals);
    game.players.forEach((player, index) => {
      const name = player.name.trim() || `Player ${index + 1}`;
      const key = name.toLowerCase();
      const entry = wins.get(key) || {name, wins: 0};
      if (totals[index] === lowest) entry.wins++;
      wins.set(key, entry);
      scores.push({name, score: totals[index]});
      if (totals[index] === lowest) winningScores.push({name, score: totals[index]});
    });
  }
  const ranked = (items, ascending) => [...items].sort((a,b) => ascending ? a.score - b.score : b.score - a.score).slice(0,5);
  const mostWins = [...wins.values()].sort((a,b) => b.wins - a.wins || a.name.localeCompare(b.name)).slice(0,10);
  content.innerHTML = `<p class="stats-summary"><strong>${filtered.length}</strong> completed games · <strong>${wins.size}</strong> distinct player names${all ? " · All game sizes" : ` · ${select.value} players`}</p><div class="stats-grid">
    ${ranking("Most wins", mostWins, e => `${e.wins} ${e.wins === 1 ? "win" : "wins"}`)}
    ${ranking("Highest overall scores", ranked(scores,false), e => `${e.score} points`)}
    ${ranking("Lowest overall scores", ranked(scores,true), e => `${e.score} points`)}
    ${ranking("Lowest winning scores", ranked(winningScores,true), e => `${e.score} points`)}
    ${ranking("Highest winning scores", ranked(winningScores,false), e => `${e.score} points`)}
  </div><p class="stats-note">Winning scores are final game totals. Tied winners each receive a win. Names are grouped without regard to capitalisation.</p>`;
}
select.addEventListener("change", render);
async function load() {
  if (!window.FIVE_CROWNS_SUPABASE?.url) {
    errorBox.textContent = "Supabase is not configured."; errorBox.hidden = false; return;
  }
  try {
    for (let offset = 0; ; offset += 500) {
      const batch = await supabaseRequest(`game_boards?select=id,players&order=id.asc&limit=500&offset=${offset}`);
      if (!Array.isArray(batch)) throw Error("Unexpected database response");
      games.push(...batch.filter(valid));
      if (batch.length < 500) break;
    }
    render();
  } catch (error) {
    errorBox.textContent = `Could not load statistics: ${error.message}`;
    errorBox.hidden = false;
    content.textContent = "Statistics unavailable.";
  }
}
load();
