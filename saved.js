import { supabaseRequest } from "./supabase-client.js";

const config = window.FIVE_CROWNS_SUPABASE;
const supabaseReady = Boolean(config?.url && (config?.publishableKey || config?.anonKey));
const list = document.querySelector("#saved-list");
const errorNotice = document.querySelector("#saved-error");

if (!supabaseReady) {
  document.querySelector("#saved-notice").hidden = false;
} else {
  loadBoards();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function totalFor(player) {
  return player.scores.reduce((sum, score) => sum + (score ?? 0), 0);
}

function isValidBoard(board) {
  return Boolean(board)
    && Array.isArray(board.players)
    && board.players.length >= 2
    && board.players.length <= 7
    && board.players.every((player) =>
      player
      && typeof player.name === "string"
      && player.name.length <= 24
      && Array.isArray(player.scores)
      && player.scores.length === 11
      && player.scores.every((score) =>
        score === null || (Number.isInteger(score) && score >= 0 && score <= 999)
      )
    );
}

function isUnfinished(board) {
  return board.players.some(p => p.scores.some(s => s === null));
}
function renderBoard(board) {
  const players = board.players;
  const totals = players.map(totalFor);
  const lowest = Math.min(...totals);
  const winners = players
    .filter((player) => totalFor(player) === lowest)
    .map((player) => player.name);
  const date = new Date(board.created_at);
  const isValidDate = !Number.isNaN(date.getTime());
  const formattedDate = isValidDate
    ? date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
    : "Date unavailable";

  return `
    <article class="saved-card">
      <div class="saved-card-heading">
        <div>
          <h2>Five Crowns game</h2>
          <p class="saved-winner">♛ ${winners.map(escapeHtml).join(", ")} lead${winners.length === 1 ? "s" : ""} with ${lowest} points</p>
        </div>
        <time class="saved-date"${isValidDate ? ` datetime="${escapeHtml(date.toISOString())}"` : ""}>${escapeHtml(formattedDate)}</time>
      </div>
      <div class="saved-players">
        ${players.map((player) => `
          <section class="saved-player" aria-label="${escapeHtml(player.name)}: ${totalFor(player)} points">
            <div class="saved-player-top">
              <span class="saved-player-name">${escapeHtml(player.name)}</span>
              <span class="saved-player-total">${totalFor(player)}</span>
            </div>
            <div class="saved-rounds" aria-label="Round scores">
              ${player.scores.map((score, index) => `
                <span class="saved-round${score === null ? " empty" : ""}" title="Round ${index + 1}" aria-label="Round ${index + 1}: ${score ?? "not played"}">${score ?? "–"}</span>
              `).join("")}
            </div>
          </section>
        `).join("")}
      </div>
      <div class="saved-footer saved-card-action"><a class="button button-primary" href="index.html?game=${encodeURIComponent(board.id)}">Continue game →</a></div>
    </article>`;
}

async function loadBoards() {
  const params = new URLSearchParams({
    select: "id,created_at,players",
    order: "created_at.desc",
    limit: "100",
  });
  let data;
  try {
    data = await supabaseRequest(`game_boards?${params}`);
  } catch (error) {
    errorNotice.textContent = `Could not load saved games: ${error.message}`;
    errorNotice.hidden = false;
    return;
  }

  const validBoards = data.filter(isValidBoard);
  if (validBoards.length !== data.length) {
    errorNotice.textContent = "Some saved boards contain invalid data and were skipped.";
    errorNotice.hidden = false;
  }
  const unfinishedBoards = validBoards.filter(isUnfinished);
  if (!unfinishedBoards.length) {
    list.innerHTML = '<div class="empty-state"><strong>No unfinished games yet.</strong>Save your first scoreboard and it will show up here.</div>';
    return;
  }
  list.innerHTML = unfinishedBoards.map(renderBoard).join("");
}
