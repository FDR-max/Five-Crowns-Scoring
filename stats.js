import { supabaseRequest } from "./supabase-client.js";
const select = document.querySelector("#player-count");
const content = document.querySelector("#stats-content");
const errorBox = document.querySelector("#stats-error");
const config = window.FIVE_CROWNS_SUPABASE;
let completed = [];
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const total = player => player.scores.reduce((sum, score) => sum + score, 0);
const valid = board => board && Array.isArray(board.players) && board.players.length >= 2 && board.players.length <= 7 && board.players.every(p => p && typeof p.name === "string" && Array.isArray(p.scores) && p.scores.length === 11 && p.scores.every(s => Number.isInteger(s) && s >= 0 && s <= 999));
function record(label, entries, valueLabel) {
  if (!entries.length) return `<div class="stats-record"><h3>${label}</h3><p>No records yet.</p></div>`;
  return `<div class="stats-record"><h3>${label}</h3><ol>${entries.map(e => `<li><strong>${escapeHtml(e.name)}</strong><span>${escapeHtml(valueLabel(e))}</span></li>`).join("")}</ol></div>`;
}
function render() {
  const count = Number(select.value);
  const games = completed.filter(g => g.players.length === count);
  if (!games.length) { content.innerHTML = `<div class="empty-state"><strong>No completed ${count}-player games yet.</strong>Complete all scores in a saved game to add it to the statistics.</div>`; return; }
  const players = new Map();
  const scores = [];
  const winners = [];
  games.forEach(game => {
    const totals = game.players.map(total);
    const lowest = Math.min(...totals);
    game.players.forEach((p, i) => {
      const name = p.name.trim() || `Player ${i + 1}`;
      const key = name.toLocaleLowerCase();
      const existing = players.get(key) || {name, wins: 0};
      if (totals[i] === lowest) existing.wins += 1; // Ties count as a win for each tied player.
      players.set(key, existing);
      scores.push({name, score: totals[i]});
      if (totals[i] === lowest) winners.push({name, score: totals[i]});
    });
  });
  const byScore = (list, ascending) => [...list].sort((a,b) => ascending ? a.score - b.score : b.score - a.score).slice(0,5);
  const byWins = [...players.values()].sort((a,b) => b.wins - a.wins || a.name.localeCompare(b.name)).slice(0,10);
  content.innerHTML = `<p class="stats-summary"><strong>${games.length}</strong> completed ${count}-player ${games.length === 1 ? "game" : "games"} · <strong>${players.size}</strong> distinct player names</p><div class="stats-grid">
    ${record("Most wins", byWins, e => `${e.wins} ${e.wins === 1 ? "win" : "wins"}`)}
    ${record("Highest overall scores", byScore(scores, false), e => `${e.score} points`)}
    ${record("Lowest overall scores", byScore(scores, true), e => `${e.score} points`)}
    ${record("Lowest winning scores", byScore(winners, true), e => `${e.score} points`)}
    ${record("Highest winning scores", byScore(winners, false), e => `${e.score} points`)}
  </div><p class="stats-note">Overall scores include every player's final total. Winning scores include only players who finished with the lowest total in their game. Ties count as wins for all tied players. Names are grouped without regard to capitalisation.</p>`;
}
select.addEventListener("change", render);
async function load() {
  if (!config?.url || !(config.publishableKey || config.anonKey)) { document.querySelector("#stats-notice").hidden = false; content.textContent = "Stats unavailable until Supabase is configured."; return; }
  try {
    // Page through records rather than silently restricting statistics to the newest 100 games.
    const pageSize = 500;
    for (let offset = 0; ; offset += pageSize) {
      const batch = await supabaseRequest(`game_boards?select=id,players&order=id.asc&limit=${pageSize}&offset=${offset}`);
      if (!Array.isArray(batch)) throw Error("Unexpected database response");
      completed.push(...batch.filter(valid));
      if (batch.length < pageSize) break;
    }
    render();
  } catch (error) { errorBox.textContent = `Could not load game stats: ${error.message}`; errorBox.hidden = false; content.textContent = "Statistics could not be loaded."; }
}
load();
