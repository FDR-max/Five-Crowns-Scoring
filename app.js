import { supabaseRequest } from "./supabase-client.js";

const rounds = Array.from({ length: 11 }, (_, index) => index + 1);
const maxPlayers = 10;
const editId = new URLSearchParams(location.search).get("game");
const validEditId = editId !== null && /^[1-9]\d*$/.test(editId);
let currentGameId = validEditId ? editId : null;
let readyToSave = !validEditId;
let saveTimer;
let saving = false;
let revision = 0;
let savedRevision = 0;
const saveStatus = document.createElement("span");
saveStatus.setAttribute("role", "status");
saveStatus.style.cssText = "font-size:12px;color:#2f604b;";
const config = window.FIVE_CROWNS_SUPABASE;
const supabaseReady = Boolean(config?.url && (config?.publishableKey || config?.anonKey));
const head = document.querySelector("#score-head");
const body = document.querySelector("#score-body");
const foot = document.querySelector("#score-foot");
const saveButton = document.querySelector("#save-game");
const addPlayerButton = document.querySelector("#add-player");
const errorNotice = document.querySelector("#form-error");
saveButton.insertAdjacentElement("beforebegin", saveStatus);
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
      markChanged();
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
  markChanged();
}

function onNameInput(event) {
  const input = event.currentTarget;
  players[Number(input.dataset.player)].name = input.value;
  markChanged();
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
  markChanged();
});

function makeBoard() {
  const names = players.map((p,i) => p.name.trim() || `Player ${i+1}`);
  if (new Set(names.map(n=>n.toLowerCase())).size !== names.length) throw Error("Give each player a different name.");
  if (!players.some(p=>p.scores.some(s=>s!==""))) throw Error("Enter at least one score.");
  if (players.some(p=>p.scores.some(s=>s!=="" && (!Number.isInteger(Number(s)) || Number(s)<0 || Number(s)>999)))) throw Error("Scores must be whole numbers from 0 to 999.");
  return players.map((p,i)=>({name:names[i],scores:p.scores.map(s=>s===""?null:Number(s))}));
}
function markChanged() {
  if (!readyToSave) return;
  revision++;
  if (currentGameId || players.some(p=>p.scores[10]!=="")) {
    clearTimeout(saveTimer);
    saveStatus.textContent="Unsaved changes";
    saveTimer=setTimeout(()=>{saveInBackground();},500);
  }
}
async function saveInBackground() {
  clearTimeout(saveTimer);
  if (saving || !readyToSave) return;
  saving=true;
  try {
    while (savedRevision < revision) {
      const version=revision;
      const board=makeBoard();
      saveStatus.textContent="Saving…";
      if (currentGameId) {
        await supabaseRequest(`game_boards?id=eq.${currentGameId}`, {method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({players:board})});
      } else {
        const result=await supabaseRequest("game_boards?select=id", {method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({players:board})});
        if (!Array.isArray(result) || !result[0]?.id) throw Error("Supabase did not return the new game ID.");
        currentGameId=String(result[0].id);
        history.replaceState(null,"",`index.html?game=${encodeURIComponent(currentGameId)}`);
      }
      savedRevision=version;
    }
    saveStatus.textContent="All changes saved";
    errorNotice.hidden=true;
  } catch(error) {
    saveStatus.textContent="Save failed";
    showError(`Could not save: ${error.message}`);
  } finally {
    saving=false;
    if (savedRevision<revision && errorNotice.hidden) saveTimer=setTimeout(()=>saveInBackground(),500);
  }
}
saveButton.addEventListener("click", async () => {
  errorNotice.hidden=true;
  try {
    makeBoard();
    if (!readyToSave) throw Error("Game is still loading.");
    revision++;
    await saveInBackground();
    if (savedRevision===revision && currentGameId) window.location.assign("saved.html");
  } catch(error) {showError(`Could not save this game: ${error.message}`);}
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
    readyToSave=true;
    revision=0;
    savedRevision=0;
  } catch (error) { showError(`Could not load saved game: ${error.message}`); }
}
if (editId !== null && !validEditId) {saveButton.disabled = true;showError("Invalid game link");}
else loadExistingGame();
