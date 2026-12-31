// Adds a Clear board button next to Add player.
(() => {
  const addPlayer = document.querySelector("#add-player");
  if (!addPlayer || document.querySelector("#clear-board")) return;

  const button = document.createElement("button");
  button.id = "clear-board";
  button.type = "button";
  button.className = "button button-secondary";
  button.textContent = "Clear board";
  button.setAttribute("aria-label", "Clear scores and start a new game");
  button.style.cssText = "color:#a34036;border-color:#e8d1cb;";
  addPlayer.insertAdjacentElement("afterend", button);

  button.addEventListener("click", () => {
    if (!window.confirm("Clear the board and start a new game? Unsaved scores and player changes will be lost. Previously saved games will not be deleted.")) return;
    window.location.replace("index.html");
  });
})();
