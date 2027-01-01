// Broken crown for a player who led after round 1 but finished last.
(() => {
  const board = document.querySelector('#score-body');
  if (!board) return;
  const style = document.createElement('style');
  style.textContent = '.broken-crown-icon{display:inline-block;margin-left:6px;font-size:19px;vertical-align:middle}';
  document.head.append(style);
  let queued = false;
  function update() {
    const players = [...board.querySelectorAll('.player-row')].map(row => {
      const scores = [...row.querySelectorAll('.score-input')].map(input => input.value === '' || !input.validity.valid ? null : Number(input.value));
      return {row,scores,total:scores.reduce((sum,score)=>sum+(score??0),0)};
    });
    // A game counts as finished when ANY player has a round 11 score (including zero).
    // Other blank scores count as zero, matching the Game stats rules.
    const complete = players.length >= 2 && players.some(p => p.scores[10] !== null);
    const firstRoundKnown = players.every(p => p.scores[0] !== null);
    const lowestFirst = complete && firstRoundKnown ? Math.min(...players.map(p => p.scores[0])) : null;
    const highestFinal = complete ? Math.max(...players.map(p => p.total)) : null;
    for (const p of players) {
      const broken = complete && firstRoundKnown && p.scores[0] === lowestFirst && p.total === highestFinal;
      const cell = p.row.querySelector('.total-cell');
      if (!cell) continue;
      cell.querySelectorAll('.broken-crown-icon').forEach(icon => icon.remove());
      if (broken) {
        const icon = document.createElement('span');
        icon.className = 'broken-crown-icon';
        icon.textContent = '♛💔';
        icon.title = 'Led after round one, finished last';
        icon.setAttribute('role','img');
        icon.setAttribute('aria-label','Broken crown: first-round leader finished last');
        cell.append(icon);
      }
    }
  }
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {queued = false;update();});
  }
  board.addEventListener('input',schedule);
  board.addEventListener('change',schedule);
  new MutationObserver(schedule).observe(board,{childList:true});
  schedule();
})();
