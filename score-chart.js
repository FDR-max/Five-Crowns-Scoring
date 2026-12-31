// Accessible cumulative score chart for Five Crowns. No external libraries.
(() => {
  const body = document.querySelector("#score-body");
  const mount = document.querySelector("#cumulative-chart");
  const legend = document.querySelector("#chart-legend");
  if (!body || !mount || !legend) return;

  const NS = "http://www.w3.org/2000/svg";
  const colors = ["#0072B2", "#D55E00", "#009E73", "#CC79A7", "#E69F00", "#56B4E9", "#6B4C9A", "#222222", "#8A5A24", "#767676"];
  const dashes = ["", "9 5", "2 5", "12 4 2 4", "6 3 2 3", "1 4", "15 5", "5 5", "10 3 2 3", "3 3"];
  const markers = ["circle", "square", "diamond", "triangle", "cross", "circle", "square", "diamond", "triangle", "cross"];
  const el = (tag, attrs = {}, text) => {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
    if (text !== undefined) node.textContent = String(text);
    return node;
  };
  function marker(parent, kind, x, y, color) {
    const size = 4;
    if (kind === "circle") parent.append(el("circle", {cx:x,cy:y,r:size,fill:"#fff",stroke:color,"stroke-width":2}));
    if (kind === "square") parent.append(el("rect", {x:x-size,y:y-size,width:size*2,height:size*2,fill:"#fff",stroke:color,"stroke-width":2}));
    if (kind === "diamond") parent.append(el("polygon", {points:`${x},${y-size-1} ${x+size+1},${y} ${x},${y+size+1} ${x-size-1},${y}`,fill:"#fff",stroke:color,"stroke-width":2}));
    if (kind === "triangle") parent.append(el("polygon", {points:`${x},${y-size-2} ${x+size+2},${y+size} ${x-size-2},${y+size}`,fill:"#fff",stroke:color,"stroke-width":2}));
    if (kind === "cross") {
      parent.append(el("path", {d:`M${x-size},${y-size}L${x+size},${y+size}M${x+size},${y-size}L${x-size},${y+size}`,fill:"none",stroke:color,"stroke-width":2.5}));
    }
  }
  function getPlayers() {
    return [...body.querySelectorAll(".player-row")].map((row, index) => {
      const name = row.querySelector(".player-name-input")?.value.trim() || `Player ${index+1}`;
      const scores = [...row.querySelectorAll(".score-input")].map(input => input.value === "" || !input.validity.valid ? null : Number(input.value));
      let sum = 0;
      const points = scores.map(score => {
        if (score === null) return null;
        sum += score;
        return sum;
      });
      return {name, points};
    });
  }
  function draw() {
    const players = getPlayers();
    mount.replaceChildren(); legend.replaceChildren();
    const W = 960, H = 360, left = 62, right = 22, top = 22, bottom = 45;
    const plotW = W-left-right, plotH = H-top-bottom;
    const maxValue = Math.max(10, ...players.flatMap(p => p.points.filter(v => v !== null)));
    const step = Math.max(10, Math.ceil(maxValue/5/10)*10);
    const ceiling = Math.ceil(maxValue/step)*step;
    const x = round => left + (round-1)*plotW/10;
    const y = value => top + plotH*(1-value/ceiling);
    const svg = el("svg", {viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":"Cumulative score chart, rounds 1 to 11. Player names and line styles are in the legend."});
    svg.append(el("title",{},"Cumulative scores by round"));
    for(let value=0;value<=ceiling;value+=step){
      svg.append(el("line",{x1:left,y1:y(value),x2:W-right,y2:y(value),stroke:"#e0ded7","stroke-width":1}));
      svg.append(el("text",{x:left-12,y:y(value)+4,"text-anchor":"end",fill:"#747b72","font-size":12},value));
    }
    for(let round=1;round<=11;round++){
      svg.append(el("text",{x:x(round),y:H-16,"text-anchor":"middle",fill:"#747b72","font-size":12},round));
    }
    players.forEach((player,index) => {
      const color = colors[index%colors.length], dash = dashes[index%dashes.length], kind = markers[index%markers.length];
      const group = el("g");
      let segment = [];
      const flush = () => {
        if(segment.length > 1) group.append(el("polyline",{points:segment.map(p=>`${p.x},${p.y}`).join(" "),fill:"none",stroke:color,"stroke-width":2.8,"stroke-dasharray":dash,"stroke-linecap":"round","stroke-linejoin":"round"}));
        segment=[];
      };
      player.points.forEach((value,i) => {
        if(value===null){flush();return;}
        const point={x:x(i+1),y:y(value)};
        segment.push(point);
        marker(group,kind,point.x,point.y,color);
      });
      flush();
      svg.append(group);
      const item = document.createElement("div"); item.className="chart-legend-item";
      const sample = el("svg",{viewBox:"0 0 48 20","aria-hidden":"true"});
      sample.append(el("line",{x1:2,y1:10,x2:46,y2:10,stroke:color,"stroke-width":3,"stroke-dasharray":dash}));
      marker(sample,kind,24,10,color);
      const label = document.createElement("span"); label.textContent=player.name;
      item.append(sample,label); legend.append(item);
    });
    mount.append(svg);
  }
  body.addEventListener("input",draw);
  body.addEventListener("change",draw);
  new MutationObserver(draw).observe(body,{childList:true});
  draw();
})();
