import { supabaseRequest } from "./supabase-client.js";
const select=document.querySelector("#player-count"),content=document.querySelector("#stats-content"),errorBox=document.querySelector("#stats-error");
let games=[];
const escapeHtml=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const valid=b=>Array.isArray(b?.players)&&b.players.length>=2&&b.players.length<=10&&b.players.every(p=>typeof p?.name==="string"&&Array.isArray(p.scores)&&p.scores.length===11&&p.scores.every(s=>Number.isInteger(s)&&s>=0&&s<=999));
const total=p=>p.scores.reduce((a,b)=>a+b,0);
function ranking(title,rows,format){return `<section class="stats-record"><h3>${title}</h3>${rows.length?`<ol>${rows.map(r=>`<li><strong>${escapeHtml(r.name)}</strong><span>${format(r)}</span></li>`).join("")}</ol>`:"No records yet."}</section>`;}
function render(){const selected=games.filter(g=>g.players.length===Number(select.value));if(!selected.length){content.innerHTML=`<div class="empty-state"><strong>No completed ${select.value}-player games yet.</strong></div>`;return;}
const wins=new Map(),all=[],winning=[];
for(const g of selected){const scores=g.players.map(total),min=Math.min(...scores);g.players.forEach((p,i)=>{const name=p.name.trim()||`Player ${i+1}`,key=name.toLowerCase(),entry=wins.get(key)||{name,wins:0};if(scores[i]===min)entry.wins++;wins.set(key,entry);all.push({name,score:scores[i]});if(scores[i]===min)winning.push({name,score:scores[i]});});}
const order=(arr,asc)=>[...arr].sort((a,b)=>asc?a.score-b.score:b.score-a.score).slice(0,5);
content.innerHTML=`<p>${selected.length} completed games · ${wins.size} distinct player names</p><div class="stats-grid">${ranking("Most wins",[...wins.values()].sort((a,b)=>b.wins-a.wins||a.name.localeCompare(b.name)).slice(0,10),r=>`${r.wins} wins`)}${ranking("Highest overall scores",order(all,false),r=>`${r.score} points`)}${ranking("Lowest overall scores",order(all,true),r=>`${r.score} points`)}${ranking("Lowest winning scores",order(winning,true),r=>`${r.score} points`)}${ranking("Highest winning scores",order(winning,false),r=>`${r.score} points`)}</div><p class="stats-note">Winning scores are final game totals. Tied winners each receive a win. Names are grouped case-insensitively.</p>`;}
select.addEventListener("change",render);
async function load(){if(!window.FIVE_CROWNS_SUPABASE?.url){errorBox.textContent="Supabase is not configured";errorBox.hidden=false;return;}try{for(let offset=0;;offset+=500){const batch=await supabaseRequest(`game_boards?select=id,players&order=id.asc&limit=500&offset=${offset}`);if(!Array.isArray(batch))throw Error("Unexpected response");games.push(...batch.filter(valid));if(batch.length<500)break;}render();}catch(e){errorBox.textContent=`Could not load statistics: ${e.message}`;errorBox.hidden=false;content.textContent="Statistics unavailable.";}}
load();
