import { supabaseRequest } from "./supabase-client.js";

const rounds = Array.from({ length: 11 }, (_, index) => index + 1);
const maxPlayers = 10;
const editId = new URLSearchParams(location.search).get("game");
const validEditId = editId !== null && /^[1-9]\d*$/.test(editId);
const config = window.FIVE_CROWNS_SUPABASE;
const supabaseReady = Boolean(config?.url && (config?.publishableKey || config?.anonKey));
const head = document.querySelector("#score-head");
const body = document.querySelector("#score-body");
const foot = document.querySelector("#score-foot");
const saveButton = document.querySelector("#save-game");
const addPlayerButton = document.querySelector("#add-player");
const errorNotice = document.querySelector("#form-error");
let players = [
  { name: "Player 1", scores: Array(11).fill("") },
  { name: "Player 2", scores: Array(11).fill("") },
];

if (!supabaseReady) {
  document.querySelector("#setup-notice").hidden = false;
  saveButton.disabled = true;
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

function scoreValue(value) {
  return value === "" ? 0 : Number(value);
}

function playerTotal(player) {
  return player.scores.reduce((sum, score) => sum + scoreValue(score), 0);
}

function updateTotals() {
  const completePlayers = players.filter((player) => player.scores.some((score) => score !== ""));
  const lowestTotal = completePlayers.length ? Math.min(...completePlayers.map(playerTotal)) : null;
  body.querySelectorAll(".player-row").forEach((row, index) => {
    const player = players[index];
    const isLeader = lowestTotal !== null && player.scores.some((score) => score !== "") && playerTotal(player) === lowestTotal;
    row.classList.toggle("winner-row", isLeader);
    row.querySelector(".total-cell").innerHTML = `${playerTotal(player)}${isLeader ? '<span class="winner-tag" aria-label="Lowest score">♛</span>' : ""}`;
  });
}

function render() {
  head.innerHTML = `
    <tr class="round-row"><th scope="row" class="header-label">Round</th>
      ${rounds.map(round => `<th scope="col"><span class="round-number">${round}</span></th>`).join("")}
      <th scope="col" class="total-cell">Total</th></tr>
    <tr class="cards-row"><th scope="row" class="header-label">Cards</th>
      ${rounds.map(round => `<td><span class="round-cards">${round + 2}</span></td>`).join("")}
      <td class="total-cell" aria-hidden="true"></td></tr>`;
  head.innerHTML += `
    <tr class="dealer-row">
      <th scope="row" class="dealer-label">Dealer</th>
      ${rounds.map((round) => {
        const playerIndex = (round - 1) % players.length;
        const name = players[playerIndex].name.trim() || `Player ${playerIndex + 1}`;
        return `<td aria-label="Round ${round} dealer: ${escapeHtml(name)}">${escapeHtml(name)}</td>`;
      }).join("")}
      <th aria-hidden="true"></th>
    </tr>`;

  const completePlayers = players.filter((player) => player.scores.some((score) => score !== ""));
  const lowestTotal = completePlayers.length ? Math.min(...completePlayers.map(playerTotal)) : null;

  body.innerHTML = players.map((player, playerIndex) => {
    const total = playerTotal(player);
    const isLeader = lowestTotal !== null && player.scores.some((score) => score !== "") && total === lowestTotal;
    return `
      <tr class="player-row${isLeader ? " winner-row" : ""}">
        <td>
          <div class="player-name">
            <input class="player-name-input" data-player="${playerIndex}" aria-label="Player ${playerIndex + 1} name" maxlength="24" value="${escapeHtml(player.name)}">
            ${players.length > 2 ? `<button class="remove-player" data-remove="${playerIndex}" type="button" aria-label="Remove ${escapeHtml(player.name)}">×</button>` : ""}
          </div>
        </td>
        ${rounds.map((roundIndex) => `
          <td>
            <input class="score-input" data-player="${playerIndex}" data-round="${roundIndex - 1}" aria-label="${escapeHtml(player.name)}, round ${roundIndex} score" type="number" min="0" max="999" step="1" inputmode="numeric" value="${escapeHtml(player.scores[roundIndex - 1])}">
          </td>
        `).join("")}
        <td class="total-cell">${total}${isLeader ? '<span class="winner-tag" aria-label="Lowest score">♛</span>' : ""}</td>
      </tr>`;
  }).join("");

  foot.innerHTML = `<tr><td colspan="13">Lower total wins · scores update automatically</td></tr>`;
  addPlayerButton.disabled = players.length >= maxPlayers;

  body.querySelectorAll(".score-input").forEach((input) => {
    input.addEventListener("input", onScoreInput);
  });
  body.querySelectorAll(".player-name-input").forEach((input) => {
    input.addEventListener("input", onNameInput);
  });
  body.querySelectorAll(".remove-player").forEach((button) => {
    button.addEventListener("click", () => {
      players.splice(Number(button.dataset.remove), 1);
      render();
    });
  });
}

function onScoreInput(event) {
  const input = event.currentTarget;
  const playerIndex = Number(input.dataset.player);
  const roundIndex = Number(input.dataset.round);
  const value = input.value;
  if (value !== "" && (!Number.isInteger(Number(value)) || Number(value) > 999 || Number(value) < 0)) {
    input.setCustomValidity("Enter a score from 0 to 999.");
    input.reportValidity();
    return;
  }
  input.setCustomValidity("");
  players[playerIndex].scores[roundIndex] = value;
  updateTotals();
}

function onNameInput(event) {
  const input = event.currentTarget;
  players[Number(input.dataset.player)].name = input.value;
  const selectionStart = input.selectionStart;
  const selectionEnd = input.selectionEnd;
  render();
  const nextInput = body.querySelector(`.player-name-input[data-player="${input.dataset.player}"]`);
  nextInput?.focus();
  nextInput?.setSelectionRange(selectionStart, selectionEnd);
}

function showError(message) {
  errorNotice.textContent = message;
  errorNotice.hidden = false;
}

addPlayerButton.addEventListener("click", () => {
  if (players.length >= maxPlayers) return;
  players.push({ name: `Player ${players.length + 1}`, scores: Array(11).fill("") });
  render();
});

saveButton.addEventListener("click", async () => {
  errorNotice.hidden = true;
  const names = players.map((player, index) => player.name.trim() || `Player ${index + 1}`);
  if (new Set(names.map((name) => name.toLocaleLowerCase())).size !== names.length) {
    showError("Give each player a different name before saving.");
    return;
  }
  const invalidScore = body.querySelector(".score-input:invalid");
  if (invalidScore) {
    invalidScore.focus();
    showError("Scores must be whole numbers from 0 to 999.");
    return;
  }
  const hasScore = players.some((player) => player.scores.some((score) => score !== ""));
  if (!hasScore) {
    showError("Add at least one round score before saving this game.");
    return;
  }
  if (players.some((player) => player.scores.some((score) => score !== "" && (!Number.isInteger(Number(score)) || Number(score) < 0 || Number(score) > 999)))) {
    showError("Scores must be whole numbers from 0 to 999.");
    return;
  }

  if (!validEditId && players.every(p => p.scores.every(s => s !== ""))) {
    showError("Only unfinished games can be saved."); return;
  }
  saveButton.disabled = true;
  saveButton.innerHTML = "Saving…";
  const board = players.map((player, index) => ({
    name: names[index],
    scores: player.scores.map((score) => score === "" ? null : Number(score)),
  }));
  try {
    await supabaseRequest(validEditId ? `game_boards?id=eq.${editId}` : "game_boards", {
      method: validEditId ? "PATCH" : "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ players: board }),
    });
  } catch (error) {
    saveButton.disabled = false;
    saveButton.innerHTML = 'Save game <span aria-hidden="true">→</span>';
    showError(`Could not save this game: ${error.message || "Check your connection and Supabase settings."}`);
    return;
  }
  window.location.assign("saved.html");
});

render();

async function loadExistingGame() {
  if (!validEditId || !supabaseReady) return;
  saveButton.disabled = true;
  try {
    const data = await supabaseRequest(`game_boards?id=eq.${editId}&select=id,players`);
    if (!Array.isArray(data) || data.length !== 1) throw Error("Game not found");
    const saved = data[0].players;
    if (!Array.isArray(saved) || saved.length < 2 || saved.length > 10 || !saved.every(p =>
      typeof p.name === "string" && p.name.length <= 24 && Array.isArray(p.scores) && p.scores.length === 11 &&
      p.scores.every(s => s === null || (Number.isInteger(s) && s >= 0 && s <= 999)))) throw Error("Invalid game data");
    players = saved.map(p => ({name:p.name,scores:p.scores.map(s => s === null ? "" : String(s))}));
    document.querySelector("#game-title").textContent = "Continue game";
    render(); saveButton.disabled = false;
  } catch (error) { showError(`Could not load saved game: ${error.message}`); }
}
if (editId !== null && !validEditId) {saveButton.disabled = true;showError("Invalid game link");}
else loadExistingGame();
