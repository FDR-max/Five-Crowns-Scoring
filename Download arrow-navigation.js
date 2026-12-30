// Keyboard navigation for Five Crowns score inputs.
// Uses event delegation so it works when player rows are re-rendered.
document.addEventListener("keydown", (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || !input.matches("#score-body .score-input")) return;

  const directions = {
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
  };
  const movement = directions[event.key];
  if (!movement || event.altKey || event.ctrlKey || event.metaKey) return;

  // Prevent number inputs from incrementing/decrementing with Up/Down.
  event.preventDefault();
  const player = Number(input.dataset.player) + movement[0];
  const round = Number(input.dataset.round) + movement[1];
  if (player < 0 || round < 0 || round >= 11) return;

  const next = document.querySelector(
    `#score-body .score-input[data-player="${player}"][data-round="${round}"]`
  );
  if (next && !next.disabled) {
    next.focus();
    next.select();
  }
});
