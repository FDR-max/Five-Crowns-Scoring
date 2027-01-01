// Five Crowns Easter eggs. Replace the previous ec-easter-egg.js with this file.
(() => {
  const board = document.querySelector('#score-body');
  if (!board) return;
  const style = document.createElement('style');
  style.textContent = `.ec-crying .total-cell{background:#fde8e7!important;color:#b42328!important}.easter-icon{display:inline-block;margin-left:6px;font-size:19px;vertical-align:middle}`;
  document.head.append(style);
  let queued = false;
  function update() {
    const players = [...board.querySelectorAll('.player-row')].map(row => {
      const name = row.querySelector('.player-name-input')?.value.trim() || '';
      const scores = [...row.querySelectorAll('.score-input')].map(input => input.value === '' || !input.validity.valid ? null : Number(input.value));
      return {row,name,scores,total:scores.reduce((sum,value)=>sum+(value??0),0)};
    });
    const scoredPlayers = players.filter(p => p.scores.some(score => score !== null));
    const highestCurrent = scoredPlayers.length ? Math.max(...scoredPlayers.map(p => p.total)) : null;
    for (const p of players) {
      const hasScore = p.scores.some(s=>s!==null);
      // Show for EC when last alone OR tied for last (highest points loses).
      const crying = p.name.trim().toUpperCase() === 'EC' && hasScore && highestCurrent !== null && p.total >= highestCurrent;
      const cell = p.row.querySelector('.total-cell');
      p.row.classList.toggle('ec-crying',crying);
      if (!cell) continue;
      cell.querySelectorAll('.ec-cry-icon').forEach(icon=>icon.remove());
      if (crying) {
        const icon=document.createElement('span');icon.className='easter-icon ec-cry-icon';icon.textContent='😭';icon.title='EC has the highest score';icon.setAttribute('aria-label','Crying face');cell.append(icon);
      }

    }
  }
  function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;update();});}
  board.addEventListener('input',schedule);
  board.addEventListener('change',schedule);
  new MutationObserver(schedule).observe(board,{childList:true});
  schedule();
})();
