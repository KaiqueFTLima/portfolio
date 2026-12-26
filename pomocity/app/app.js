'use strict';
const $ = id => document.getElementById(id),
  KEY = 'cidade-em-foco-v1',
  DURATIONS = { focus: [15, 25, 45, 60], break: [5, 10, 15] },
  GOALS = [1, 2, 3, 4, 5, 6, 7, 8],
  DEFAULT_GOAL = 4,
  HISTORY_DAYS = 400,
  // Paid style id; declared early because load() validates saved styles before the catalog.
  JAPAN_PACK = 'japao';
// Free, permanent challenges use earned progress; previews and edits never award titles.
const CITY_CHALLENGES = [
  { id: 'arrival', name: 'Uma chave na porta', metric: 'buildings', goal: 1, unit: 'construções', title: 'Fundador de Aurora', mark: '01', hint: 'Conclua um foco para construir seu primeiro endereço.', story: 'Uma luz se acendeu. Agora existe um lugar para voltar.' },
  { id: 'neighbors', name: 'Gente na vizinhança', metric: 'buildings', goal: 8, unit: 'construções', title: 'Amigo da vizinhança', mark: '08', hint: 'Escolha construir novos lugares nas sessões de foco.', story: 'Na padaria, alguém já sabe seu pedido. O bairro começa a se reconhecer.' },
  { id: 'districts', name: 'Além da primeira rua', metric: 'buildings', goal: 32, unit: 'construções', title: 'Arquiteto de bairros', mark: '32', hint: 'Preencha dois bairros com construções conquistadas.', story: 'Um caminho liga duas vizinhanças, e cada uma tem suas próprias histórias.' },
  { id: 'horizon', name: 'Uma cidade inteira', metric: 'buildings', goal: 64, unit: 'construções', title: 'Guardião de Aurora', mark: '64', hint: 'Continue construindo, um foco por vez, até completar quatro bairros.', story: 'Do alto da colina, tantas janelas iluminadas lembram o quanto você caminhou.' },
  { id: 'afternoons', name: 'Tardes bem cuidadas', metric: 'minutes', goal: 300, unit: 'minutos de foco', title: 'Colecionador de tardes', mark: '5h', hint: 'Some cinco horas de foco. Melhorar prédios também conta.', story: 'O relógio da praça marcou pequenas pausas e grandes recomeços.' },
  { id: 'timekeeper', name: 'Tempo que vira história', metric: 'minutes', goal: 1500, unit: 'minutos de foco', title: 'Guardião do tempo', mark: '25h', hint: 'Acumule 25 horas em sessões concluídas, no seu ritmo.', story: 'Há um pouco de cada dia nos tijolos desta cidade.' },
  { id: 'garden', name: 'Um jardim na janela', metric: 'improvements', goal: 1, unit: 'melhorias', title: 'Jardineiro do bairro', mark: '+1', hint: 'Em Dar uma intenção ao foco, escolha melhorar uma construção.', story: 'As primeiras flores apareceram. Uma moradora parou para admirar.' },
  { id: 'caretaker', name: 'O carinho nos detalhes', metric: 'improvements', goal: 8, unit: 'melhorias', title: 'Cuidador da cidade', mark: '+8', hint: 'Dedique oito sessões a melhorias nos prédios já conquistados.', story: 'Bancos, jardins e luminárias transformaram endereços em lugares de encontro.' },
  { id: 'campus', name: 'Caderno aberto', metric: 'study', goal: 4, unit: 'construções de estudo', title: 'Mestre dos cadernos', mark: 'ABC', hint: 'Construa quatro lugares com o objetivo Campus dos estudos.', story: 'A biblioteca ganhou leitores. As dúvidas agora encontram companhia.' },
  { id: 'workshop', name: 'Ideias em movimento', metric: 'work', goal: 4, unit: 'construções de trabalho', title: 'Inventor da vila', mark: 'OF', hint: 'Construa quatro lugares com o objetivo Vila do trabalho.', story: 'Na oficina da esquina, uma ideia saiu do papel e ganhou sua primeira forma.' },
  { id: 'reader', name: 'Mais um capítulo', metric: 'read', goal: 4, unit: 'construções de leitura', title: 'Contador de histórias', mark: 'LIV', hint: 'Construa quatro lugares com o objetivo Recanto da leitura.', story: 'O clube do livro reservou uma cadeira para você junto da janela.' },
  { id: 'dreamer', name: 'Um projeto só seu', metric: 'personal', goal: 4, unit: 'construções de projetos', title: 'Semeador de sonhos', mark: 'SOL', hint: 'Construa quatro lugares com o objetivo Jardim dos projetos.', story: 'O ateliê abriu as portas. Aqui, as suas ideias têm espaço para crescer.' }
];
function cityChallenges() {
  const metrics = { buildings: saved.buildings, minutes: saved.minutes, improvements: improvementCount(), study: 0, work: 0, read: 0, personal: 0 };
  for (const plot of Object.values(saved.life?.plots || {})) {
    if (['study', 'work', 'read', 'personal'].includes(plot.objective)) metrics[plot.objective]++;
  }
  return CITY_CHALLENGES.map(challenge => ({ ...challenge, value: metrics[challenge.metric], earned: metrics[challenge.metric] >= challenge.goal }));
}
function chooseCityTitle(id) {
  sync();
  if (id !== '' && !cityChallenges().some(challenge => challenge.id === id && challenge.earned)) {
    $('challengeStatus').textContent = 'Complete o desafio para usar este título.';
    return false;
  }
  ensureLife().title = id;
  persist();
  renderChallenges();
  $('challengeStatus').textContent = id ? 'Seu novo título já aparece na cidade.' : 'Título removido da cidade.';
  return true;
}
function renderChallenges() {
  const challenges = cityChallenges();
  const earned = challenges.filter(challenge => challenge.earned);
  const selected = earned.find(challenge => challenge.id === saved.life?.title);
  $('cityTitleBadge').hidden = !selected;
  $('cityTitleBadge').textContent = selected ? selected.title : '';
  $('challengeCount').textContent = earned.length + ' de ' + challenges.length + ' títulos';
  $('cityTitleSelect').replaceChildren();
  $('cityTitleSelect').add(new Option('Sem título', ''));
  earned.forEach(challenge => $('cityTitleSelect').add(new Option(challenge.title, challenge.id)));
  $('cityTitleSelect').value = selected?.id || '';
  $('cityTitleSelect').disabled = earned.length === 0;
  const next = challenges.filter(challenge => !challenge.earned).sort((a, b) => b.value / b.goal - a.value / a.goal)[0];
  $('challengeNext').textContent = next
    ? 'Seu próximo horizonte: ' + next.name + ' · ' + next.value + ' / ' + next.goal + ' ' + next.unit + '.'
    : 'Todas as histórias desta coleção são suas. Sua cidade pode continuar crescendo.';
  $('challengeGrid').replaceChildren();
  challenges.forEach(challenge => {
    const card = document.createElement('article');
    card.className = 'challenge-card' + (challenge.earned ? ' earned' : '');
    const mark = document.createElement('span');
    mark.className = 'challenge-stamp';
    mark.textContent = challenge.mark;
    mark.setAttribute('aria-hidden', 'true');
    const heading = document.createElement('h3');
    heading.textContent = challenge.name;
    const hint = document.createElement('p');
    hint.textContent = challenge.earned ? challenge.story : challenge.hint;
    const progress = document.createElement('progress');
    progress.max = challenge.goal;
    progress.value = Math.min(challenge.value, challenge.goal);
    progress.setAttribute('aria-label', challenge.name + ': ' + progress.value + ' de ' + challenge.goal + ' ' + challenge.unit);
    const status = document.createElement('p');
    status.className = 'challenge-progress';
    status.textContent = challenge.earned ? 'História desbloqueada' : progress.value + ' / ' + challenge.goal + ' ' + challenge.unit;
    const reward = document.createElement('p');
    reward.className = 'challenge-reward';
    reward.textContent = 'Título: ' + challenge.title;
    const button = document.createElement('button');
    button.className = 'editor-toggle';
    button.disabled = !challenge.earned || selected?.id === challenge.id;
    button.textContent = selected?.id === challenge.id ? 'Em uso na cidade' : challenge.earned ? 'Usar título' : 'Continue no seu ritmo';
    button.setAttribute('aria-label', 'Usar título ' + challenge.title);
    button.onclick = () => chooseCityTitle(challenge.id);
    card.append(mark, heading, hint, progress, status, reward, button);
    $('challengeGrid').append(card);
  });
}


// Residents and their keepsakes are permanent, free content, independent of calendar dates.
const NEIGHBORS = [
  { id: 'lia', name: 'Lia', role: 'Bibliotecária', arrival: 1, color: '#788ba1', intro: 'Trouxe livros e uma vontade enorme de conhecer a vizinhança.' },
  { id: 'bento', name: 'Bento', role: 'Padeiro', arrival: 4, color: '#b97856', intro: 'O pão está quase pronto. Só falta um cantinho para conversar.' },
  { id: 'rosa', name: 'Rosa', role: 'Jardineira', arrival: 8, color: '#68885a', intro: 'Onde existe um terreno vazio, eu já imagino um jardim.' }
];
const NEIGHBOR_REQUESTS = [
  { id: 'reading', person: 'lia', goal: 2, reward: 'bench', title: 'Um lugar para ler', text: 'Vamos criar um cantinho de leitura? Dedique dois focos ao que importa para você.', ending: 'Lia deixou um livro no banco: “Pode levar. Depois me conta o final!”' },
  { id: 'lanterns', person: 'lia', goal: 3, reward: 'lamp', previous: 'reading', title: 'Mais um capítulo', text: 'Uma luz na praça ajuda as histórias a durarem um pouquinho mais.', ending: 'A luminária acendeu. Hoje a roda de histórias ficou até mais tarde.' },
  { id: 'coffee', person: 'bento', goal: 2, reward: 'table', title: 'Café na calçada', text: 'Ajude Bento a preparar uma mesa para receber os vizinhos.', ending: 'Bento trouxe uma toalha e café fresquinho. Já tem gente puxando uma cadeira.' },
  { id: 'welcome', person: 'bento', goal: 4, reward: 'planter', previous: 'coffee', title: 'Uma entrada florida', text: 'A padaria merece flores na porta. Um foco de cada vez, vamos cuidar delas.', ending: 'Entre o cheiro de pão e as flores, ficou difícil passar sem sorrir.' },
  { id: 'garden', person: 'rosa', goal: 3, reward: 'flowers', title: 'O primeiro canteiro', text: 'Rosa separou as sementes. Seus próximos focos vão ajudar esse jardim a nascer.', ending: 'As primeiras flores abriram. Rosa guardou sementes para o próximo jardim.' },
  { id: 'fountain', person: 'rosa', goal: 5, reward: 'fountain', previous: 'garden', title: 'O coração da praça', text: 'Vamos construir um ponto de encontro com o som tranquilo da água?', ending: 'A fonte ficou pronta. Agora a praça tem seu próprio som de boas-vindas.' }
];
const DECORATIONS = { bench: 'Banco de leitura', lamp: 'Luminária da praça', table: 'Mesa do café', planter: 'Floreira da padaria', flowers: 'Canteiro de flores', fountain: 'Fonte dos encontros' };
function cleanNeighbors(value, buildings) {
  if (!value || typeof value !== 'object') return null;
  const completed = [];
  for (const request of NEIGHBOR_REQUESTS) {
    if (Array.isArray(value.completed) && value.completed.includes(request.id) && buildings >= NEIGHBORS.find(p => p.id === request.person).arrival && (!request.previous || completed.includes(request.previous))) completed.push(request.id);
  }
  const request = NEIGHBOR_REQUESTS.find(q => q.id === value.active?.id);
  const available = request && !completed.includes(request.id) && buildings >= NEIGHBORS.find(p => p.id === request.person).arrival && (!request.previous || completed.includes(request.previous));
  return { completed, active: available ? { id: request.id, progress: Number.isInteger(value.active.progress) ? Math.max(0, Math.min(request.goal - 1, value.active.progress)) : 0 } : null };
}
function unlockedDecorations(neighbors = saved.life?.neighbors) {
  return NEIGHBOR_REQUESTS.filter(q => neighbors?.completed.includes(q.id)).map(q => q.reward);
}
function acceptNeighborRequest(id) {
  sync();
  if (session) return showToast('Termine a sessão atual antes de escolher um pedido.');
  const state = saved.life?.neighbors || { completed: [], active: null };
  if (state.active) return showToast('Você já está ajudando um morador. Conclua esse pedido primeiro.');
  const checked = cleanNeighbors({ completed: state.completed, active: { id, progress: 0 } }, saved.buildings);
  if (!checked.active) return;
  ensureLife().neighbors = checked;
  persist(); renderCity();
  $('neighborStatus').textContent = 'Pedido aceito! Seus próximos focos concluídos também vão ajudar esse morador.';
}
function advanceNeighborRequest(done) {
  const state = saved.life?.neighbors, active = state?.active;
  if (done.mode !== 'focus' || !active || done.requestId !== active.id) return '';
  const request = NEIGHBOR_REQUESTS.find(q => q.id === active.id);
  active.progress++;
  if (active.progress < request.goal) return '';
  state.completed.push(request.id); state.active = null;
  return 'Pedido concluído! ' + DECORATIONS[request.reward] + ' disponível no editor.';
}
function decorateWith(id) {
  sync();
  if (session || !unlockedDecorations().includes(id)) return;
  editorDecoration = id; editorTool = 'decoration'; editorOpen = true; viewObjective = 'all';
  renderCity(); $('editorCell').focus();
}
function renderNeighbors() {
  const state = saved.life?.neighbors || { completed: [], active: null };
  $('neighborCount').textContent = state.completed.length + ' de 6 pedidos concluídos';
  $('neighborCards').replaceChildren();
  for (const person of NEIGHBORS) {
    const arrived = saved.buildings >= person.arrival;
    const card = document.createElement('article'); card.className = 'neighbor-card';
    const portrait = document.createElement('div'); portrait.className = 'neighbor-portrait'; portrait.style.setProperty('--coat', person.color); portrait.setAttribute('aria-hidden', 'true');
    const name = document.createElement('h3'); name.textContent = person.name + ' · ' + person.role;
    const intro = document.createElement('p'); intro.textContent = arrived ? person.intro : 'Chega quando sua cidade tiver ' + person.arrival + ' construções.';
    card.append(portrait, name, intro);
    for (const request of NEIGHBOR_REQUESTS.filter(q => q.person === person.id)) {
      const complete = state.completed.includes(request.id), active = state.active?.id === request.id;
      const ready = arrived && (!request.previous || state.completed.includes(request.previous));
      const section = document.createElement('div'); section.className = 'neighbor-request';
      const title = document.createElement('h4'); title.textContent = request.title;
      const text = document.createElement('p'); text.textContent = complete ? request.ending : request.text;
      const progress = document.createElement('p'); progress.className = 'request-progress';
      progress.textContent = complete ? 'Concluído · ' + DECORATIONS[request.reward] : (active ? state.active.progress : 0) + ' / ' + request.goal + ' focos · ' + DECORATIONS[request.reward];
      const button = document.createElement('button'); button.className = 'editor-toggle';
      button.textContent = complete ? 'Decorar com este presente' : active ? 'Pedido em andamento' : !arrived ? 'Aguardando chegada' : !ready ? 'Conclua o pedido anterior' : 'Ajudar ' + person.name;
      button.disabled = !!session || (!complete && (!ready || !!state.active));
      button.onclick = () => complete ? decorateWith(request.reward) : acceptNeighborRequest(request.id);
      section.append(title, text, progress, button); card.append(section);
    }
    $('neighborCards').append(card);
  }
}
function decorationSvg(id) {
  const shapes = {
    bench: '<path d="M19 28h26v4H19zM21 34h26v4H21z" fill="#bd8951"/><path d="M22 38h3v7h-3zM42 38h3v7h-3zM21 31h3v3h-3zM41 31h3v3h-3z" fill="#5b654a"/>',
    lamp: '<path d="M30 18h4v29h-4zM26 46h12v3H26z" fill="#526654"/><path d="M26 9h12v13H26z" fill="#8b7149"/><path d="M28 11h8v8h-8z" fill="#ffe49b"/><path d="M29 6h6v3h-6z" fill="#526654"/>',
    table: '<path d="M20 28h24v12H20z" fill="#c18c57"/><path d="M22 28h20v8H22z" fill="#f0d9a5"/><path d="M23 40h3v7h-3zM38 40h3v7h-3zM11 34h7v9h-7zM46 34h7v9h-7z" fill="#785d3c"/><path d="M28 26h5v5h-5z" fill="#fff5dc"/>',
    planter: '<path d="M19 32h26v12H19zM17 30h30v4H17z" fill="#bb7856"/><path d="M22 22h3v9h-3zM31 19h3v12h-3zM40 22h3v9h-3z" fill="#62824c"/><path d="M20 20h7v5h-7zM29 17h7v5h-7zM38 20h7v5h-7z" fill="#e8b0a1"/>',
    flowers: '<path d="M16 34h32v10H16z" fill="#7c9154"/><path d="M22 27h3v13h-3zM32 24h3v13h-3zM41 29h3v12h-3z" fill="#4d784b"/><path d="M20 24h7v7h-7zM30 21h7v7h-7zM39 26h7v7h-7z" fill="#e8b982"/><path d="M22 26h3v3h-3zM32 23h3v3h-3zM41 28h3v3h-3z" fill="#bd745f"/>',
    fountain: '<path d="M16 31h32v14H16zM20 45h24v3H20z" fill="#899d94"/><path d="M20 32h24v9H20z" fill="#89c1bd"/><path d="M29 19h6v17h-6zM25 18h14v5H25z" fill="#c5cbb3"/><path d="M30 12h4v6h-4zM23 24h3v6h-3zM38 24h3v6h-3z" fill="#a6d9d1"/>'
  };
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" shape-rendering="crispEdges"><path d="M32 30 62 45 32 60 2 45Z" fill="#9eb780"/><path d="M32 50 48 42 54 45 32 56 12 46 18 43Z" fill="#859d6b"/>' + shapes[id] + '</svg>';
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
}

// Physical neighborhoods retain stable building IDs; objective selection is a visual filter.
function validCell(cell) { return Number.isInteger(cell) && cell >= 0 && cell < 36; }
function cleanLayouts(value, buildings, unlocked = []) {
  const result = {};
  if (!value || typeof value !== 'object') return result;
  for (const [key, raw] of Object.entries(value)) {
    const page = Number(key);
    if (!Number.isSafeInteger(page) || String(page) !== key || page < 0 || page > Math.floor(buildings / 16) || !raw || typeof raw !== 'object') continue;
    const placements = {}, occupied = new Set();
    for (const [id, cell] of Object.entries(raw.placements || {})) {
      const index = Number(id);
      if (!Number.isInteger(index) || String(index) !== id || index < page * 16 || index >= Math.min(buildings, page * 16 + 16)) continue;
      if (cell === null) placements[id] = null;
      else if (validCell(cell) && !occupied.has(cell)) { placements[id] = cell; occupied.add(cell); }
    }
    const roads = [...new Set(Array.isArray(raw.roads) ? raw.roads.filter(c => validCell(c) && !occupied.has(c)) : [])];
    const signals = [...new Set(Array.isArray(raw.signals) ? raw.signals.filter(c => roads.includes(c)) : [])];
    const decorations = {};
    for (const [cell, id] of Object.entries(raw.decorations || {})) {
      if (String(Number(cell)) === cell && validCell(Number(cell)) && unlocked.includes(id) && !occupied.has(Number(cell)) && !roads.includes(Number(cell))) decorations[cell] = id;
    }
    result[key] = { placements, roads, signals, ...(Object.keys(decorations).length ? { decorations } : {}) };
  }
  return result;
}
function cellPoint(cell) {
  const r = Math.floor(cell / 6), c = cell % 6;
  return { x: 340 + (c - r) * 52, y: 106 + (c + r) * 26, r, c };
}
function neighborhoodLayout(page = district) {
  const existing = saved.life?.layouts?.[page];
  const roads = existing ? [...existing.roads] : [12,13,14,15,16,17,4,10,22,28,34];
  const placements = { ...(existing?.placements || {}) };
  const decorations = { ...(existing?.decorations || {}) };
  const used = new Set([...Object.keys(decorations).map(Number), ...roads, ...Object.values(placements).filter(validCell)]);
  for (let index = page * 16; index < Math.min(saved.buildings, page * 16 + 16); index++) {
    if (Object.hasOwn(placements, index)) continue;
    const free = Array.from({length:36}, (_, i) => i).find(c => !used.has(c));
    placements[index] = free ?? null;
    if (free !== undefined) used.add(free);
  }
  return { placements, roads, signals: existing ? [...existing.signals] : [10,16], ...(Object.keys(decorations).length ? { decorations } : {}) };
}
function roadLinks(cell,roads){
  const r=Math.floor(cell/6),c=cell%6;
  return [r>0&&roads.includes(cell-6),c<5&&roads.includes(cell+1),r<5&&roads.includes(cell+6),c>0&&roads.includes(cell-1)];
}
// One car per connected street network. Routes are transient, never part of the save.
function streetCars(roads) {
  const network = new Map();
  for (const cell of roads) {
    const links = roadLinks(cell, roads);
    network.set(cell, [-6, 1, 6, -1].filter((_, i) => links[i]).map(step => cell + step));
  }
  const seen = new Set(), cars = [];
  for (const cell of roads) {
    if (seen.has(cell) || !network.get(cell).length) continue;
    const queue = [cell];
    for (const current of queue) {
      if (seen.has(current)) continue;
      seen.add(current);
      queue.push(...network.get(current));
    }
    cars.push({ network, from: cell, to: network.get(cell)[0], progress: 0, turns: new Map() });
    if (cars.length === 3) break;
  }
  return cars;
}

function advanceCar(car, seconds, green) {
  // Stop before the crossing. A car already crossing finishes the maneuver.
  if (car.progress <= 0.32 && !green) {
    car.progress = Math.min(0.32, car.progress + seconds / 1.6);
    return;
  }
  car.progress += seconds / 1.6;
  if (car.progress < 1) return;
  car.progress -= 1;
  const exits = car.network.get(car.to).filter(cell => cell !== car.from);
  const approach = car.from * 36 + car.to;
  const turn = car.turns.get(approach) || 0;
  if (exits.length > 1) car.turns.set(approach, (turn + 1) % exits.length);
  const next = exits[turn] ?? car.from;
  car.from = car.to;
  car.to = next;
}

function paintCar(car) {
  const a = cellPoint(car.from), b = cellPoint(car.to);
  const x = a.x + (b.x - a.x) * car.progress;
  const y = a.y + (b.y - a.y) * car.progress;
  car.node.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) +
    'px) scaleX(' + Math.sign(b.x - a.x) + ')';
  car.node.classList.toggle('away', b.y < a.y);
  car.node.style.zIndex = String(10 + Math.round((y - 106) / 26));
}

let trafficFrame = null, trafficVisible = true;
const quietMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
function stopTraffic() {
  if (trafficFrame !== null) window.cancelAnimationFrame(trafficFrame);
  trafficFrame = null;
}
function refreshTraffic() {
  stopTraffic();
  const map = $('map');
  map.querySelectorAll?.('.city-car').forEach(node => node.remove());
  const layout = neighborhoodLayout();
  const walkers = renderResidents(layout.roads);
  $('cityStage').classList.toggle('meadow-paused', document.hidden || !trafficVisible);
  map.classList.toggle('animals-paused', document.hidden || !trafficVisible);
  if (editorOpen || document.hidden || !trafficVisible || saved.life?.motion === false ||
      quietMotion?.matches || !window.requestAnimationFrame) return;
  const cars = streetCars(layout.roads);
  if (!cars.length && !walkers.length) return;
  const lights = new Map();
  const lamps = map.querySelectorAll('.signal-green');
  layout.signals.forEach((cell, i) => lights.set(cell, lamps[i]));
  cars.forEach((car, i) => {
    car.node = document.createElement('span');
    car.node.className = 'city-car car-' + i;
    car.node.setAttribute('aria-hidden', 'true');
    car.node.append(document.createElement('i'));
    map.append(car.node);
    paintCar(car);
  });
  let last;
  function drive(now) {
    if (last === undefined) last = now;
    if (now - last >= 32) {
      const seconds = Math.min(0.15, (now - last) / 1000);
      last = now;
      for (const person of walkers) walkResident(person, seconds, layout.roads);
      for (const car of cars) {
        const lamp = lights.get(car.to);
        const cycle = lamp?.getAnimations()[0];
        const phase = cycle ? ((cycle.currentTime - cycle.effect.getTiming().delay) % 12000) / 12000 : 0;
        advanceCar(car, seconds, !lamp || (phase >= 0.5 && phase < 0.9));
        paintCar(car);
      }
    }
    trafficFrame = window.requestAnimationFrame(drive);
  }
  trafficFrame = window.requestAnimationFrame(drive);
}

function roadSvg(cell, roads, japan=false) {
  // Draw paving and curb in plan view, then project the whole tile onto the grid.
  const links=roadLinks(cell,roads);
  let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 104 52"><defs><pattern id="p" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#c1b197"/><rect width="4.5" height="4.5" fill="#e8dcc2"/></pattern></defs><g transform="matrix(1.3 .65 -1.3 .65 52 0)"><rect width="40" height="40" fill="url(#p)"/>';
  let path='M8 8';
  links.forEach((open,i)=>path+=open?['V0H32V8','H40V32H32','V40H8V32','H0V8H8'][i]:['H32','V32','H8','V8'][i]);
  svg+='<path d="'+path+'Z" fill="'+(japan?'#b8a68d':'#899792')+'"/>';
  links.forEach((open,i)=>{
    const curb=open?'M8 0V8M32 0V8':'M8 8H32';
    svg+='<g transform="rotate('+90*i+' 20 20)"><path d="'+curb+'" fill="none" stroke="#9e927b" stroke-width="2.5"/><path d="'+curb+'" fill="none" stroke="#fff1d3" stroke-width="1.45"/>';
    if(open&&!japan) svg+='<path d="M20 0V4M20 8V12" stroke="#fff0bd" stroke-width=".9"/>';
    if(open&&links.filter(Boolean).length>=3&&i%2===0) svg+='<path d="M11 5H29" stroke="#fff5dc" stroke-width="3.5" stroke-dasharray="2 1.3"/>';
    svg+='</g>';
  });
  return 'url("data:image/svg+xml,'+encodeURIComponent(svg+'</g></svg>')+'")';
}
// Each letter paints one 2px square, with the feet anchored at the plot center.
const animalArt = {
  dog: [
    '        bbbb  ',
    '       bkkwwb ',
    ' w     bkbwkw ',
    '  bbbbbkkbwwwk',
    '  bwwbbkkbwww ',
    '  bwwbbbrrr   ',
    '  bbbbbbbw    ',
    '  kb  b kw    ',
    '  ww    ww    '
  ],
  cat: [
    '       o   o ',
    ' oo    oo oo ',
    'o      ooooo ',
    'o      okwko ',
    ' o  oooowwww ',
    '  oookooww   ',
    '   okoooww   ',
    '   oooooww   ',
    '   www  ww   '
  ],
  bird: [
    '     kkk  ',
    '    kcwko ',
    'k   ccwwoo',
    ' kkccwww  ',
    '  ckkww   ',
    '   o o    '
  ]
};
function animalSprite(rows) {
  const colors = {
    b: '#a25a32', k: '#352e36', o: '#ef822a', w: '#fff4d5', r: '#d23036', c: '#3186a6'
  };
  const dots = [];
  rows.forEach((row, y) => {
    [...row].forEach((key, x) => {
      if (!colors[key]) return;
      dots.push((2 * x - row.length) + 'px ' + (2 * (y - rows.length)) + 'px ' + colors[key]);
    });
  });
  return dots.join(',');
}

function addStreetLife(map,layout,occupied,japan){
  const used=new Set([...layout.roads,...occupied,...Object.keys(layout.decorations||{}).map(Number)]);
  function scenery(name,cell,dx,dy){
    const p=cellPoint(cell),el=document.createElement('span');
    el.className=name;
    el.style.left=p.x+dx+'px';el.style.top=p.y+dy+'px';
    el.style.zIndex=String(10+p.r+p.c);
    el.setAttribute('aria-hidden','true');
    map.append(el);
    return el;
  }
  const posts=[];
  for(const cell of [...layout.roads].sort((a,b)=>a-b)){
    if(layout.signals.includes(cell)) continue;
    const links=roadLinks(cell,layout.roads);
    const side=[3,0,2,1].find(i=>!links[i]);
    if(side===undefined) continue;
    const [dx,dy]=[[21,-10],[21,10],[-21,10],[-21,-10]][side];
    const p=cellPoint(cell),x=p.x+dx,y=p.y+dy;
    if(posts.some(q=>Math.hypot(x-q.x,(y-q.y)*1.6)<108)) continue;
    posts.push({x,y});
    scenery('street-post',cell,dx-1,dy-29).append(document.createElement('i'));
  }
  function plantTree(cell, dx, dy, size, blossom) {
    const p = cellPoint(cell);
    const tree = scenery('wind-tree' + (blossom ? ' blossom' : ''), cell, dx - 25, dy - 55);
    tree.style.setProperty('--gust', -((p.x + dx) / 85 + (p.y + dy) / 145) + 's');
    tree.style.setProperty('--size', String(size));
    const crown = document.createElement('i');
    crown.className = 'wind-crown';
    for (let i = 0; i < 3; i++) crown.append(document.createElement('b'));
    tree.append(crown);
  }
  // Small groves outside the buildable diamond travel with the terrain.
  if (!editorOpen) {
    for (const [cell, dx, dy] of [[0,-94,-39],[5,-52,-100],[30,54,-103],[35,98,31],[35,-106,24]]) {
      plantTree(cell, dx, dy, 0.82, japan);
      plantTree(cell, dx + 24, dy + 12, 1.08, false);
      plantTree(cell, dx - 13, dy + 19, 0.62, japan);
    }
  }
  // Only vacant plots receive ambient trees. No changes to the saved layout.
  const trees=[];
  for(const cell of [30,35,1,17,25,11,13,34,6,23,31,29,4,18,3,8,15,20,32,0,5,24]){
    if(used.has(cell)) continue;
    const p=cellPoint(cell);
    if(trees.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<84)) continue;
    trees.push(p);
    used.add(cell);
    plantTree(cell, 0, 0, .78 + (cell % 5) * .06, japan && trees.length % 3 !== 0);
    if(trees.length===7) break;
  }
  if (editorOpen) return;
  const animals = ['dog', 'cat', 'bird'];
  // Prefer open grass near the front. Keep each animation inside its plot.
  for (const cell of [26, 19, 21, 27, 33, 32, 24, 20, 29, 18, 31, 23, 25, 30, 35, 22, 28, 34]) {
    if (used.has(cell)) continue;
    const kind = animals.shift();
    const animal = scenery('city-animal ' + kind, cell, 0, 0);
    animal.style.boxShadow = animalSprite(animalArt[kind]);
    if (!animals.length) break;
  }
}

function buildingInCell(layout, cell) {
  const entry = Object.entries(layout.placements).find(([, value]) => value === cell);
  return entry ? Number(entry[0]) : null;
}
function editorCellLabel(layout, cell) {
  const p = cellPoint(cell), index = buildingInCell(layout, cell);
  const content = index !== null
    ? '#' + (index + 1) + ' · ' + buildingName(index)
    : layout.roads.includes(cell) ? 'rua' : layout.decorations?.[cell] ? DECORATIONS[layout.decorations[cell]] : 'terreno livre';
  return 'Linha ' + (p.r + 1) + ', coluna ' + (p.c + 1) + ': ' + content
    + (layout.signals.includes(cell) ? ', semáforo' : '');
}
function editorFeedback(message) {
  $('editorStatus').textContent = message;
  showToast(message);
  return false;
}
// On a phone the editor panel scrolls out of view, so the map caption repeats each result.
function editorSaved(message) {
  $('editorStatus').textContent = message;
  $('mapCaption').textContent = message;
}
// Coordinates for Japan are local to each 464 px tile. Project them onto the map,
// keeping particles outside the clipped sprite so steam can rise above the roof.
function addBuildingMotion(host, type, cell) {
  const layer = document.createElement('span');
  layer.className = 'building-life';
  layer.setAttribute('aria-hidden', 'true');
  let sequence = 0;
  function particle(kind, x, y, delay = 0) {
    const item = document.createElement('i');
    item.className = 'life-' + kind;
    item.style.left = x + 'px';
    item.style.top = y + 'px';
    item.style.animationDelay = -(cell * .71 + delay + sequence++ * .17) + 's';
    layer.append(item);
  }
  if (Number.isInteger(type.jp)) {
    const [a,b,c,d,e,f] = groundMatrix(type);
    function at(kind, x, y, delay) {
      const u = x * 110 / 464, v = y * 110 / 464;
      particle(kind, 55 + .8 * (a*u + c*v + e - 55), 74 + .8 * (b*u + d*v + f - 74), delay);
    }
    switch (type.jp) {
      case 0:
        at('glow', 87, 243); at('glow', 290, 157, 1.7);
        at('butterfly', 321, 305); break;
      case 1:
        at('glow', 123, 246); at('glow', 299, 277, 1.4);
        at('petal', 64, 162); at('petal', 89, 148, 2.7); break;
      case 2:
        at('ripple', 266, 347); at('ripple', 326, 329, 1.1);
        at('leaf', 372, 111); at('leaf', 330, 90, 2.8); break;
      case 3:
        for (const [i,x,y] of [[0,110,147],[1,157,160],[2,203,175],[3,140,244],[4,200,267]]) at('glow',x,y,i*.63);
        break;
      case 4:
        at('glow', 195, 270); at('glow', 275, 272, 1.4);
        at('glint', 226, 33); break;
      case 5:
        at('glint', 223, 33); at('leaf', 373, 195); at('leaf', 341, 205, 2.6);
        at('glow', 202, 306); break;
      case 6:
        at('steam', 316, 316); at('steam', 345, 306, 1.1); at('steam', 297, 320, 2.2);
        at('ripple', 320, 342); at('glow', 54, 223); break;
      case 7:
        for (let i=0; i<6; i++) at('petal', 282 + i*23, 95 + (i%3)*23, i*.91);
        at('glow', 265, 205); break;
    }
  } else {
    // Aurora uses several atlases. Ground-relative accents stay clear of the roofs.
    if (type.garden === 1 || type.tile === 7) {
      particle('ripple', type.garden === 1 ? 70 : 55, type.garden === 1 ? 82 : 71);
      particle('ripple', type.garden === 1 ? 76 : 60, type.garden === 1 ? 79 : 74, 1.2);
    } else if (type.garden === 0) {
      const x = 72;
      const y = 10;
      particle('steam', x, y); particle('steam', x + 2, y, 1.55);
    } else if (type.pos === '100% 100%' || type.pos === '0% 100%') {
      particle('glint', 46, 42); particle('glint', 68, 58, 2.4);
    } else {
      particle('butterfly', cell % 2 ? 22 : 80, 70);
    }
  }
  host.append(layer);
}

// The camera moves the map and its residents together, outside the saved layout.
const camera = { zoom: 100, x: 0, y: 0, home: true, cells: [], pan: false, touches: new Map(), frame: null };
function toggleMapDialog() {
  const dialog = $('mapDialog');
  const opening = !dialog.open;
  setPan(false);
  if (!opening) dialog.close();
  (opening ? dialog : $('mapHome')).append($('mapWorkspace'));
  $('mapExpand').textContent = opening ? 'Sair da tela cheia' : 'Tela cheia';
  $('mapTime').hidden = !opening || !session;
  if (opening && session) $('mapTime').textContent = $('timer').textContent;
  if (opening) dialog.showModal();
  $('mapExpand').focus();
  measureCamera();
  if (camera.home) goHome();
  else paintCamera();
}
function measureCamera() {
  const stage = $('cityStage').getBoundingClientRect?.();
  const map = $('map').getBoundingClientRect?.();
  if (!stage || !map?.width) return;
  camera.cx = stage.left + stage.width / 2;
  camera.cy = stage.top + stage.height / 2;
  camera.width = map.width / (camera.previousScale || 1);
  camera.height = map.height / (camera.previousScale || 1);
  camera.viewport = stage;
}

// Opening view: close to the first houses, stepping back until the whole block fits.
function homeView() {
  const wide = { zoom: 100, x: 0, y: 0 };
  if (editorOpen || !camera.viewport || !camera.width) return wide;
  const cells = camera.cells.map(cellPoint);
  if (!cells.length) return wide;
  const xs = cells.map(p => p.x), ys = cells.map(p => p.y);
  // A building reaches 55 units to each side, 74 above and 36 below its cell; keep a street of margin.
  const left = Math.min(...xs) - 107, right = Math.max(...xs) + 107,
    top = Math.min(...ys) - 100, bottom = Math.max(...ys) + 88;
  const unit = camera.width / 680;
  const zoom = Math.min(1.75, camera.viewport.width / ((right - left) * unit), camera.viewport.height / ((bottom - top) * unit));
  if (zoom < 1.1) return wide;
  return {
    zoom: Math.round(zoom * 20) * 5,
    x: (340 - (left + right) / 2) * unit * zoom,
    y: (240 - (top + bottom) / 2) * unit * zoom
  };
}
function goHome() {
  camera.home = true;
  measureCamera();
  Object.assign(camera, homeView());
  paintCamera();
}

function paintCamera() {
  const scale = camera.zoom / 100;
  if (camera.viewport) {
    // Keep the village within reach, even on tall portrait screens.
    const limit = (size, view) => Math.max(Math.min(view * 0.18, 125), size * scale / 2 - view * 0.24);
    const x = limit(camera.width, camera.viewport.width);
    const y = limit(camera.height, camera.viewport.height);
    camera.x = Math.max(-x, Math.min(x, camera.x));
    camera.y = Math.max(-y, Math.min(y, camera.y));
  }
  $('mapScroll').style.transform =
    'translate(' + camera.x + 'px,' + camera.y + 'px) scale(' + scale + ')';
  const backdrop = $('cityStage').querySelector?.('.meadow-depth');
  if (backdrop) {
    const still = quietMotion?.matches || saved.life?.motion === false;
    const x = Math.max(-30, Math.min(30, camera.x * .14));
    const y = Math.max(-24, Math.min(24, camera.y * .14));
    backdrop.style.transform = still ? 'none' :
      'translate(' + x + 'px,' + y + 'px) scale(' + (1 + Math.max(0, scale - 1) * .08) + ')';
  }
  camera.previousScale = scale;
  const label = Math.round(camera.zoom) + '%';
  $('zoomIn').disabled = camera.zoom >= 250;
  $('zoomOut').disabled = camera.zoom <= 75;
  if (camera.label !== label) {
    camera.label = label;
    $('mapReset').textContent = label;
    $('mapReset').setAttribute('aria-label', 'Zoom de ' + label + '. Centralizar e restaurar zoom');
  }
}

function stopGlide() {
  if (camera.frame !== null) window.cancelAnimationFrame(camera.frame);
  camera.frame = null;
}

function stopPan() {
  stopGlide();
  const ids = [...camera.touches.keys()];
  camera.touches.clear();
  for (const id of ids) {
    if ($('cityStage').hasPointerCapture?.(id)) $('cityStage').releasePointerCapture(id);
  }
}

function glideCamera(vx, vy) {
  if (!window.requestAnimationFrame || quietMotion?.matches || saved.life?.motion === false ||
      Math.hypot(vx, vy) < 0.08) return;
  let last;
  function coast(now) {
    camera.frame = null;
    if (document.hidden || quietMotion?.matches || saved.life?.motion === false) return;
    const dt = last === undefined ? 16 : Math.min(64, now - last);
    last = now;
    const decay = Math.exp(-dt / 175);
    const x = camera.x, y = camera.y;
    camera.x += vx * 175 * (1 - decay);
    camera.y += vy * 175 * (1 - decay);
    paintCamera();
    vx = camera.x === x ? 0 : vx * decay;
    vy = camera.y === y ? 0 : vy * decay;
    if (Math.hypot(vx, vy) > 0.012) camera.frame = window.requestAnimationFrame(coast);
  }
  camera.frame = window.requestAnimationFrame(coast);
}

// The point under the old midpoint follows the new midpoint as the fingers move.
function scaleCamera(zoom, x, y, nextX = x, nextY = y) {
  camera.home = false;
  zoom = Math.min(250, Math.max(75, zoom));
  camera.x = nextX + (camera.x - x) * zoom / camera.zoom;
  camera.y = nextY + (camera.y - y) * zoom / camera.zoom;
  camera.zoom = zoom;
  paintCamera();
}

function pinchGeometry() {
  const [a, b] = camera.touches.values();
  return {
    x: (a.x + b.x) / 2 - (camera.cx || 0),
    y: (a.y + b.y) / 2 - (camera.cy || 0),
    span: Math.max(12, Math.hypot(a.x - b.x, a.y - b.y))
  };
}

function setPan(enabled) {
  stopPan();
  cancelMapGesture();
  camera.pan = enabled;
  $('cityStage').classList.toggle('panning', enabled);
  $('mapPan').setAttribute('aria-pressed', String(enabled));
  $('mapPan').textContent = enabled ? 'Parar de mover' : 'Mover mapa';
  $('map').inert = enabled && editorOpen;
}
function zoomMap(delta) {
  stopPan();
  cancelMapGesture();
  measureCamera();
  scaleCamera(camera.zoom + delta, 0, 0);
}
function resetCamera() {
  setPan(false);
  goHome();
}
let roadStroke = null;
function cancelRoadStroke() {
  if (!roadStroke) return;
  const { pointer, buttons } = roadStroke;
  roadStroke = null;
  for (const button of buttons) button.classList.toggle('road-preview', false);
  if ($('map').hasPointerCapture?.(pointer)) $('map').releasePointerCapture(pointer);
}

// Interpolate skipped cells on fast swipes. Each step shares an edge with the last one.
function extendRoad(cell) {
  const { layout, path, buttons } = roadStroke;
  const target = cellPoint(cell);
  const start = cellPoint(roadStroke.last);
  const rows = Math.abs(target.r - start.r);
  const cols = Math.abs(target.c - start.c);
  let r = 0, c = 0;
  while (true) {
    const row = start.r + r * Math.sign(target.r - start.r);
    const col = start.c + c * Math.sign(target.c - start.c);
    const next = row * 6 + col;
    if (layout.decorations?.[next] || buildingInCell(layout, next) !== null) break;
    path.add(next);
    buttons[next].classList.toggle('road-preview', true);
    roadStroke.last = next;
    if (r === rows && c === cols) break;
    if ((2 * r + 1) * cols < (2 * c + 1) * rows) r++;
    else c++;
  }
}

function beginRoad(event, cell) {
  if (!editorOpen || session || editorTool !== 'road' || roadStroke ||
      !event.isPrimary || event.button !== 0) return;
  const layout = neighborhoodLayout();
  if (layout.decorations?.[cell] || buildingInCell(layout, cell) !== null) return;
  const map = $('map');
  map.setPointerCapture(event.pointerId);
  roadStroke = {
    pointer: event.pointerId, page: district, layout, path: new Set(),
    buttons: map.querySelectorAll('.edit-cell'), last: cell
  };
  extendRoad(cell);
}

function traceRoad(event) {
  if (roadStroke?.pointer !== event.pointerId) return;
  const hit = document.elementFromPoint(event.clientX, event.clientY);
  const cell = Array.prototype.indexOf.call(roadStroke.buttons, hit);
  if (cell >= 0 && cell !== roadStroke.last) extendRoad(cell);
}

function finishRoad(event) {
  if (roadStroke?.pointer !== event.pointerId) return;
  traceRoad(event);
  const { page, layout, path, last } = roadStroke;
  cancelRoadStroke();
  const before = JSON.stringify(layout);
  sync();
  if (!editorOpen || session || page !== district || editorTool !== 'road') return;
  if (JSON.stringify(neighborhoodLayout()) !== before)
    return editorFeedback('O bairro mudou. Desenhe a rua novamente.');
  const added = [...path].filter(cell => !layout.roads.includes(cell));
  if (!added.length) return editorFeedback('Já existe uma rua nesse caminho.');
  layout.roads.push(...added);
  editorCell = last;
  saveEditorChange(page, before, layout, last);
  if (added.length > 1) editorSaved('Rua salva com ' + added.length + ' novos trechos.');
}

let buildingDrag = null;
function beginBuildingDrag(event, cell, sprite) {
  if (!editorOpen || session || buildingDrag || !event.isPrimary || event.button !== 0) return;
  const layout = neighborhoodLayout();
  const id = buildingInCell(layout, cell);
  if (id === null) return;
  const map = $('map');
  map.setPointerCapture(event.pointerId);
  buildingDrag = {
    pointer: event.pointerId, page: district, layout, id, sprite, origin: cell,
    buttons: Array.from(map.querySelectorAll('.edit-cell')), target: cell
  };
  sprite.classList.toggle('moving', true);
}

function previewBuilding(event) {
  const drag = buildingDrag;
  if (!drag || drag.pointer !== event.pointerId) return;
  const hit = document.elementFromPoint(event.clientX, event.clientY);
  const cell = drag.buttons.indexOf(hit);
  if (cell === drag.target) return;
  drag.buttons[drag.target]?.classList.toggle(drag.blocked ? 'drop-blocked' : 'drop-free', false);
  drag.target = cell;
  drag.blocked = cell !== drag.origin && (
    drag.layout.roads.includes(cell) || !!drag.layout.decorations?.[cell] ||
    buildingInCell(drag.layout, cell) !== null
  );
  const point = cellPoint(validCell(cell) && !drag.blocked ? cell : drag.origin);
  drag.sprite.style.left = point.x - 55 + 'px';
  drag.sprite.style.top = point.y - 74 + 'px';
  if (cell !== drag.origin)
    drag.buttons[cell]?.classList.toggle(drag.blocked ? 'drop-blocked' : 'drop-free', true);
}

function cancelMapGesture() {
  cancelRoadStroke();
  if (!buildingDrag) return;
  const { sprite, origin, buttons, target, blocked, pointer } = buildingDrag;
  buildingDrag = null;
  const point = cellPoint(origin);
  sprite.style.left = point.x - 55 + 'px';
  sprite.style.top = point.y - 74 + 'px';
  sprite.classList.toggle('moving', false);
  buttons[target]?.classList.toggle(blocked ? 'drop-blocked' : 'drop-free', false);
  if ($('map').hasPointerCapture?.(pointer)) $('map').releasePointerCapture(pointer);
}

function finishBuildingDrag(event) {
  if (!buildingDrag || buildingDrag.pointer !== event.pointerId) return;
  previewBuilding(event);
  const { page, layout, id, target, origin, blocked } = buildingDrag;
  cancelMapGesture();
  if (!validCell(target)) return;
  sync();
  if (!editorOpen || session || district !== page || editorTool !== 'building') return;
  const before = JSON.stringify(layout);
  if (JSON.stringify(neighborhoodLayout()) !== before)
    return editorFeedback('O bairro mudou. Selecione a construção novamente.');
  editorBuilding = id;
  $('editorBuilding').value = id;
  if (blocked) return editorFeedback('Terreno ocupado. Escolha um terreno livre.');
  editorCell = target;
  if (target === origin) {
    renderCity();
    return editorSaved('Construção selecionada. Toque em um terreno livre para mover.');
  }
  layout.placements[id] = target;
  saveEditorChange(page, before, layout, target);
}

function renderEditableMap() {
  cancelMapGesture();
  stopTraffic();
  const sprites = new Map();
  const layout = neighborhoodLayout(), japan = japanDistrict(district);
  $('cityStage').classList.toggle('japan-district', japan);
  $('map').replaceChildren();
  activePlotSprite = null;
  for (const cell of layout.roads) {
    const p = cellPoint(cell), road = document.createElement('div');
    road.className = 'road-tile';
    road.style.left = p.x - 52 + 'px'; road.style.top = p.y - 26 + 'px';
    road.style.backgroundImage = roadSvg(cell, layout.roads, japan);
    $('map').append(road);
  }
  const entries = Object.entries(layout.placements).filter(([id, cell]) => validCell(cell) && (viewObjective === 'all' || plotInfo(Number(id)).objective === viewObjective));
  const plan = session?.plan || draftPlan;
  if (!editorOpen && plan.action !== 'upgrade' && Math.floor(saved.buildings / 16) === district && (viewObjective === 'all' || viewObjective === plan.objective)) {
    const free = Array.from({length:36}, (_,i) => i).find(c => !layout.roads.includes(c) && !layout.decorations?.[c] && buildingInCell(layout,c) === null);
    if (free !== undefined) entries.push([String(saved.buildings),free]);
  }
  // Built plots plus the preview of the next one: what the opening view frames.
  camera.cells = entries.map(entry => Number(entry[1]));
  addStreetLife($('map'), layout, [...Object.values(layout.placements), ...entries.map(entry => entry[1])], japan);
  entries.sort((a,b) => { const p=cellPoint(a[1]),q=cellPoint(b[1]); return p.r+p.c-q.r-q.c; });
  for (const [id, cell] of entries) {
    const idx=Number(id), p=cellPoint(cell), b=document.createElement('div'), art=document.createElement('div');
    b.className='building'; b.style.left=p.x-55+'px'; b.style.top=p.y-74+'px'; b.style.zIndex=String(10+p.r+p.c);
    b.setAttribute('data-plot', String(idx));
    const type = styledType(buildingAt(idx), district);
    paintSprite(art,type); b.append(art);
    if (idx === saved.buildings) activePlotSprite=art;
    else { addPlotDetails(b,idx); addBuildingMotion(b, type, cell); }
    b.title=idx === saved.buildings ? 'Prévia da próxima construção' : '#'+(idx+1)+' · '+type.name;
    $('map').append(b);
    sprites.set(cell, b);
  }
  for (const [cell, id] of Object.entries(layout.decorations || {})) {
    const p = cellPoint(Number(cell)), art = document.createElement('div');
    art.className = 'city-decoration'; art.style.left = p.x - 48 + 'px'; art.style.top = p.y - 68 + 'px';
    art.style.zIndex = String(10 + p.r + p.c); art.style.backgroundImage = decorationSvg(id);
    art.setAttribute('role', 'img'); art.setAttribute('aria-label', DECORATIONS[id]); art.title = DECORATIONS[id];
    $('map').append(art);
  }
  for (const cell of layout.signals) {
    const p=cellPoint(cell), signal=document.createElement('div');
    signal.className='traffic-signal'; signal.style.left=p.x+15+'px'; signal.style.top=p.y-27+'px';
    signal.style.zIndex=String(11+p.r+p.c);
    signal.style.animationDelay='0s';
    signal.setAttribute('aria-label','Semáforo'); signal.setAttribute('role','img');
    for (const color of ['red','amber','green']) { const light=document.createElement('i'); light.className='signal-'+color; signal.append(light); }
    $('map').append(signal);
  }
  if (editorOpen) for (let cell=0;cell<36;cell++) {
    const p=cellPoint(cell), button=document.createElement('button');
    button.className='edit-cell'+(cell===editorCell?' chosen':'');
    button.style.left=p.x-52+'px'; button.style.top=p.y-26+'px';
    const label=editorCellLabel(layout,cell);
    button.setAttribute('aria-pressed',String(cell===editorCell));
    button.setAttribute('aria-label',label); button.title=label;
    const sprite = sprites.get(cell);
    if (sprite) button.className += ' has-building';
    button.onpointerdown = event => {
      if (editorTool === 'building' && sprite) beginBuildingDrag(event, cell, sprite);
      else beginRoad(event, cell);
    };
    button.onclick=()=>{ editorCell=cell; applyEditorAction(cell); };
    $('map').append(button);
  }
  $('map').setAttribute('role',editorOpen?'group':'img');
  refreshTraffic();
  $('map').setAttribute('aria-label',editorOpen?'Editor da cidade. Selecione uma ferramenta e um terreno.':describeDistrict(saved.buildings)+' '+layout.roads.length+' trechos de rua e '+layout.signals.length+' semáforos.');
}
function renderEditor() {
  if (session && editorOpen) {
    editorOpen = false;
    editorHistory.clear();
  }
  $('editorPanel').hidden=!editorOpen;
  $('editorToggle').textContent=editorOpen?'Concluir edição':'Editar minha cidade';
  $('editorToggle').setAttribute('aria-expanded',String(editorOpen));
  $('editorToggle').disabled=!!session;
  $('map').classList.toggle('editing',editorOpen);
  $('map').classList.toggle('drawing-roads', editorOpen && editorTool === 'road');
  $('map').classList.toggle('moving-buildings', editorOpen && editorTool === 'building');
  $('cityStage').classList.toggle('editing',editorOpen);
  if (camera.page !== district || camera.editing !== editorOpen) {
    camera.page = district;
    camera.editing = editorOpen;
    resetCamera();
  }
  $('editorTool').value=editorTool;
  $('editorBuilding').replaceChildren();
  const layout=neighborhoodLayout();
  const ids=Object.keys(layout.placements).map(Number);
  if (!ids.includes(editorBuilding)) editorBuilding=ids[0]??null;
  ids.forEach(id=>$('editorBuilding').add(new Option('#'+(id+1)+' · '+buildingName(id)+(layout.placements[id]===null?' · guardado':''),id)));
  $('editorBuilding').value=editorBuilding??'';
  $('editorBuildingField').hidden=editorTool!=='building';
  $('editorBuilding').disabled=ids.length===0;
  const unlocked = unlockedDecorations();
  if (!unlocked.includes(editorDecoration)) editorDecoration = unlocked[0] || null;
  $('editorDecorationField').hidden = editorTool !== 'decoration';
  $('editorDecoration').replaceChildren();
  if (!unlocked.length) $('editorDecoration').add(new Option('Ajude um morador para desbloquear', ''));
  unlocked.forEach(id => $('editorDecoration').add(new Option(DECORATIONS[id], id)));
  $('editorDecoration').value = editorDecoration || '';
  $('editorDecoration').disabled = !unlocked.length;
  $('editorCell').replaceChildren();
  for (let cell = 0; cell < 36; cell++) {
    $('editorCell').add(new Option(editorCellLabel(layout, cell), cell));
  }
  $('editorCell').value=editorCell;
  $('editorApply').disabled=(editorTool==='building' && ids.length===0) || (editorTool==='decoration' && !unlocked.length);
  const history = editorHistory.get(district);
  $('editorUndo').disabled = !history?.undo.length;
  $('editorRedo').disabled = !history?.redo.length;
  $('editorHelp').textContent={decoration:'Escolha um presente desbloqueado e um terreno livre. Use quantas vezes quiser. Liberar terreno guarda a decoração para reutilizar.',road:'Toque ou arraste pelos terrenos livres para criar uma rua. Solte para salvar. Use Mover mapa para navegar sem desenhar.',building:'Arraste a base da construção até um terreno livre ou escolha na lista e toque no destino. Verde indica terreno livre e vermelho, ocupado.',signal:'Toque numa rua para colocar ou retirar um semáforo. As luzes alternam automaticamente.',erase:'Retira ruas e semáforos. Construções voltam para a lista, sem perder suas conquistas.'}[editorTool];
  const stored=Object.values(layout.placements).filter(c=>c===null).length;
  $('editorInventory').textContent=stored ? count(stored,'construção guardada','construções guardadas')+' para recolocar.' : 'Seu desenho é salvo a cada alteração.';
}
function applyEditorAction(cell) {
  const page=district, decoration=editorDecoration;
  sync();
  district=page;
  if (!editorOpen || session || !validCell(cell)) return false;
  const layout=neighborhoodLayout(), before=JSON.stringify(layout), occupant=buildingInCell(layout,cell);
  if (layout.decorations?.[cell] && editorTool !== 'erase') return editorFeedback('Libere a decoração deste terreno antes de colocar outro item.');
  if (editorTool==='decoration') {
    if (!unlockedDecorations().includes(decoration)) return editorFeedback('Ajude um morador para desbloquear uma decoração.');
    if (occupant !== null || layout.roads.includes(cell)) return editorFeedback('Escolha um terreno livre para decorar.');
    layout.decorations ||= {}; layout.decorations[cell] = decoration;
  } else if (editorTool==='road') {
    if (occupant!==null) { return editorFeedback('Mova ou guarde a construção antes de abrir uma rua.'); }
    if (!layout.roads.includes(cell)) layout.roads.push(cell);
  } else if (editorTool==='building') {
    if (!Number.isInteger(editorBuilding) || !Object.hasOwn(layout.placements,editorBuilding)) { return editorFeedback('Conclua um foco para conquistar uma construção.'); }
    if (layout.roads.includes(cell) || occupant!==null && occupant!==editorBuilding) { return editorFeedback('Escolha um terreno livre para esta construção.'); }
    layout.placements[editorBuilding]=cell;
  } else if (editorTool==='signal') {
    if (!layout.roads.includes(cell)) { return editorFeedback('Os semáforos precisam ficar em uma rua.'); }
    layout.signals=layout.signals.includes(cell)?layout.signals.filter(c=>c!==cell):[...layout.signals,cell];
  } else if (editorTool==='erase') {
    if (occupant!==null) layout.placements[occupant]=null;
    if (layout.decorations) { delete layout.decorations[cell]; if (!Object.keys(layout.decorations).length) delete layout.decorations; }
    layout.roads=layout.roads.filter(c=>c!==cell); layout.signals=layout.signals.filter(c=>c!==cell);
  }
  return saveEditorChange(page, before, layout, cell);
}
function saveEditorChange(page, before, layout, cell) {
  const after=JSON.stringify(layout);
  if (after===before) return editorFeedback('Este terreno já está assim. Escolha outro endereço.');
  ensureLife().layouts ||= {};
  saved.life.layouts[page]=layout;
  const history = editorHistory.get(page) || { undo: [], redo: [] };
  if (history.undo.at(-1)?.after !== before) history.undo.length = 0;
  history.undo.push({ before, after, cell });
  if (history.undo.length > 30) history.undo.shift();
  history.redo.length = 0;
  editorHistory.set(page, history);
  persist(); renderCity();
  editorSaved('Alteração salva na linha '+(Math.floor(cell/6)+1)+', coluna '+(cell%6+1)+'.');
  return true;
}
function replayEditorAction(redo) {
  const page = district;
  sync();
  if (!editorOpen || session || district !== page) return;
  const history = editorHistory.get(page);
  const source = redo ? history?.redo : history?.undo;
  const change = source?.at(-1);
  if (!change) return;
  const expected = redo ? change.before : change.after;
  if (JSON.stringify(neighborhoodLayout(page)) !== expected) {
    editorHistory.delete(page);
    renderEditor();
    return editorFeedback('O bairro mudou em outra aba. Mantivemos a versão mais recente.');
  }
  source.pop();
  (redo ? history.undo : history.redo).push(change);
  ensureLife().layouts ||= {};
  saved.life.layouts[page] = JSON.parse(redo ? change.after : change.before);
  editorCell = change.cell;
  persist();
  renderCity();
  const row = Math.floor(editorCell / 6) + 1;
  const column = (editorCell % 6) + 1;
  editorSaved((redo ? 'Alteração refeita' : 'Alteração desfeita') + ' na linha ' + row + ', coluna ' + column + '.');
  const next = redo ? $('editorRedo') : $('editorUndo');
  (next.disabled ? (redo ? $('editorUndo') : $('editorRedo')) : next).focus();
}

// Local city life: optional data, so older saves and sprites retain their identity.
const OBJECTIVES = {
  aurora: 'Bairro Aurora',
  study: 'Campus dos estudos',
  work: 'Vila do trabalho',
  read: 'Recanto da leitura',
  personal: 'Jardim dos projetos'
};
function cleanTask(value) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 80) : '';
}
function objectiveId(value) {
  return Object.hasOwn(OBJECTIVES, value) ? value : 'aurora';
}

// Small, optional queue: existing saves, cloud copies and backups share this validation.
function cleanTasks(value) {
  const ids = new Set(), tasks = [];
  for (const t of value.slice(0, 100)) {
    if (!t || typeof t.id !== 'string' || !/^[a-z0-9-]{1,64}$/.test(t.id) || ids.has(t.id) || !cleanTask(t.label)) continue;
    const target = Number.isInteger(t.target) && t.target >= 1 && t.target <= 8 ? t.target : 1;
    tasks.push({ id: t.id, label: cleanTask(t.label), objective: objectiveId(t.objective), target,
      done: Number.isInteger(t.done) ? Math.max(0, Math.min(target, t.done)) : 0 });
    ids.add(t.id);
    if (tasks.length === 20) break;
  }
  return tasks;
}
function addTask() {
  const label = cleanTask($('queueLabel').value);
  const target = Number($('queueTarget').value);
  if (!label || !Number.isInteger(target) || target < 1 || target > 8) {
    $('queueStatus').textContent = 'Escreva uma tarefa e escolha de 1 a 8 focos.';
    return;
  }
  sync();
  const life = ensureLife();
  const tasks = life.tasks ||= [];
  if (tasks.length >= 20) { $('queueStatus').textContent = 'Sua lista tem 20 tarefas. Remova as que não precisa mais.'; return; }
  let id;
  do { id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); } while (tasks.some(t => t.id === id));
  tasks.push({ id, label, objective: objectiveId($('queueObjective').value), target, done: 0 });
  persist();
  $('queueLabel').value = '';
  renderTasks();
  $('queueStatus').textContent = 'Tarefa guardada. Use Preparar foco quando quiser começar.';
}
function prepareTask(id) {
  sync();
  if (session) { $('queueStatus').textContent = 'Termine a sessão atual antes de preparar outra tarefa.'; return; }
  const task = saved.life?.tasks?.find(t => t.id === id && t.done < t.target);
  if (!task) return;
  draftPlan = { objective: task.objective, task: task.label, action: 'build', target: null, taskId: id };
  setMode('focus');
  saveUi();
  renderCity();
  $('queueStatus').textContent = 'Tudo pronto: ' + task.label + '. Inicie o cronômetro para construir.';
  openTab('foco');
  $('start').focus();
}
function removeTask(id) {
  sync();
  if (session?.plan?.taskId === id) return;
  const life = saved.life;
  if (!life?.tasks) return;
  life.tasks = life.tasks.filter(t => t.id !== id);
  if (draftPlan.taskId === id) { delete draftPlan.taskId; saveUi(); }
  persist(); renderTasks();
  $('queueStatus').textContent = 'Tarefa removida. Suas construções e focos continuam guardados.';
}
function renderTasks() {
  const tasks = saved.life?.tasks || [];
  const pending = tasks.filter(t => t.done < t.target).length;
  $('queueSummary').textContent = tasks.length ? pending + ' pendentes · ' + (tasks.length - pending) + ' concluídas' : 'Uma tarefa pequena é um bom começo.';
  $('queueList').replaceChildren();
  for (const task of [...tasks].sort((a, b) => Number(a.done === a.target) - Number(b.done === b.target))) {
    const row = document.createElement('li'), info = document.createElement('div'), title = document.createElement('strong'), detail = document.createElement('span');
    row.className = 'queue-item' + (task.done === task.target ? ' is-done' : '');
    title.textContent = task.label;
    detail.textContent = OBJECTIVES[task.objective] + ' · ' + task.done + '/' + task.target + ' focos' + (task.done === task.target ? ' · Concluída!' : '');
    info.append(title, detail);
    const actions = document.createElement('div'); actions.className = 'queue-actions';
    if (task.done < task.target) {
      const prepare = document.createElement('button'); prepare.className = 'queue-prepare'; prepare.textContent = 'Preparar foco';
      prepare.disabled = !!session; prepare.onclick = () => prepareTask(task.id);
      prepare.setAttribute('aria-label', 'Preparar foco: ' + task.label); actions.append(prepare);
    }
    const remove = document.createElement('button'); remove.className = 'link-button'; remove.textContent = 'Remover';
    remove.disabled = session?.plan?.taskId === task.id; remove.onclick = () => removeTask(task.id);
    remove.setAttribute('aria-label', 'Remover tarefa: ' + task.label); actions.append(remove);
    row.append(info, actions); $('queueList').append(row);
  }
}
function weekProgress(now = Date.now()) {
  const today = new Date(now); today.setHours(12, 0, 0, 0);
  const monday = new Date(today); monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(monday); date.setDate(date.getDate() + i);
    const key = dayKey(date.getTime());
    return { key, count: date <= today ? saved.days[key] || 0 : 0, today: key === dayKey(now), future: date > today };
  });
}
function renderWeek() {
  const days = weekProgress(), total = days.reduce((n, d) => n + d.count, 0), goal = saved.life?.weeklyGoal || 5;
  $('weeklyGoal').value = goal;
  $('weekProgress').max = goal; $('weekProgress').value = Math.min(total, goal);
  $('foldWeekHint').textContent = total + ' de ' + goal + ' focos';
  $('weekSummary').textContent = total >= goal ? 'Semana conquistada! ' + total + ' focos concluídos.' : total + ' de ' + goal + ' focos nesta semana';
  $('weekDays').replaceChildren(...days.map((day, i) => {
    const cell = document.createElement('li'); cell.className = 'week-day' + (day.count ? ' has-focus' : '') + (day.today ? ' is-today' : '');
    const name = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'][i];
    cell.textContent = name + ' · ' + (day.future ? '—' : day.count);
    cell.setAttribute('aria-label', name + ', ' + day.key + ': ' + (day.future ? 'ainda por vir' : day.count + ' focos') + (day.today ? ', hoje' : ''));
    if (day.today) cell.setAttribute('aria-current', 'date');
    return cell;
  }));
}

function cleanLife(value, buildings) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const neighbors = cleanNeighbors(value.neighbors, buildings);
  const plots = {};
  if (value.plots && typeof value.plots === 'object') {
    for (const [key, p] of Object.entries(value.plots)) {
      const index = Number(key);
      if (!Number.isSafeInteger(index) || String(index) !== key || index < 0 || index >= buildings || !p || typeof p !== 'object') continue;
      plots[key] = {
        objective: objectiveId(p.objective),
        task: cleanTask(p.task),
        lastTask: cleanTask(p.lastTask),
        improvements: Number.isInteger(p.improvements) && p.improvements >= 0 && p.improvements <= 2 ? p.improvements : 0
      };
    }
  }
  return {
    plots,
    ...(neighbors ? { neighbors } : {}),
    ...(Array.isArray(value.tasks) ? { tasks: cleanTasks(value.tasks) } : {}),
    ...([5, 10, 15, 20].includes(value.weeklyGoal) ? { weeklyGoal: value.weeklyGoal } : {}),
    ...(typeof value.title === 'string' && CITY_CHALLENGES.some(c => c.id === value.title) ? { title: value.title } : {}),
    ...(value.layouts ? { layouts: cleanLayouts(value.layouts, buildings, unlockedDecorations(neighbors)) } : {}),
    // The style is only a preference: rendering also requires the purchase (storeOwned).
    ...(Object.keys(cleanStyles(value.styles, buildings)).length ? { styles: cleanStyles(value.styles, buildings) } : {}),
    lighting: ['auto', 'day', 'night'].includes(value.lighting) ? value.lighting : 'auto',
    ...(['clear', 'cloudy', 'rain'].includes(value.weather) ? { weather: value.weather } : {}),
    motion: value.motion !== false
  };
}
function cleanPlan(plan, data) {
  if (!plan || typeof plan !== 'object') return null;
  const target = plan.target;
  const upgrade = plan.action === 'upgrade' && Number.isSafeInteger(target) && target >= 0 && target < data.buildings && (data.life?.plots[target]?.improvements || 0) < 2;
  // A corrupt upgrade must not silently turn into a new building reward.
  if (plan.action === 'upgrade' && !upgrade) return null;
  const task = data.life?.tasks?.find(t => t.id === plan.taskId && t.label === cleanTask(plan.task) && t.objective === objectiveId(plan.objective) && t.done < t.target);
  return { objective: objectiveId(plan.objective), task: cleanTask(plan.task), action: upgrade ? 'upgrade' : 'build', target: upgrade ? target : null, ...(!upgrade && task ? { taskId: task.id } : {}) };
}
function ensureLife() {
  return saved.life ||= { plots: {}, lighting: 'auto', motion: true };
}
function plotInfo(index) {
  return saved.life?.plots[index] || { objective: 'aurora', task: '', lastTask: '', improvements: 0 };
}
function improvementCount() {
  return Object.values(saved.life?.plots || {}).reduce((sum, p) => sum + p.improvements, 0);
}
function recordFocus(done, index) {
  const plan = done.plan;
  if (!plan) return;
  const life = ensureLife();
  const task = life.tasks?.find(t => t.id === plan.taskId && t.label === plan.task && t.objective === plan.objective);
  if (task && plan.action === 'build') task.done = Math.min(task.target, task.done + 1);
  if (plan.action === 'upgrade') {
    const p = { ...plotInfo(plan.target) };
    p.improvements = Math.min(2, p.improvements + 1);
    p.lastTask = plan.task;
    life.plots[plan.target] = p;
  } else {
    life.plots[index] = { objective: plan.objective, task: plan.task, lastTask: '', improvements: 0 };
  }
}
function objectiveIndexes() {
  if (viewObjective === 'all') return null;
  // Only explicitly assigned plots need enumeration. Aurora includes legacy buildings.
  if (viewObjective !== 'aurora') return Object.keys(saved.life?.plots || {}).map(Number).filter(i => plotInfo(i).objective === viewObjective).sort((a, b) => a - b);
  const other = new Set(Object.keys(saved.life?.plots || {}).filter(i => plotInfo(i).objective !== 'aurora').map(Number));
  // A sparse lookup avoids constructing an array for an entire legacy city.
  return { length: saved.buildings - other.size, at(position) {
    let index = position;
    for (const excluded of [...other].sort((a, b) => a - b)) if (excluded <= index) index++;
    return index;
  } };
}
function visiblePlots() {
  const first=district*16, total=saved.buildings, layout=neighborhoodLayout();
  const built=Object.keys(layout.placements).map(Number).filter(i=>validCell(layout.placements[i]) && (viewObjective==='all'||plotInfo(i).objective===viewObjective)).sort((a,b)=>a-b);
  const plan=session?.plan||draftPlan;
  const free=Array.from({length:36},(_,i)=>i).some(c=>!layout.roads.includes(c)&&!layout.decorations?.[c]&&buildingInCell(layout,c)===null);
  const pending=plan.action!=='upgrade' && free && (viewObjective==='all'||viewObjective===plan.objective) && total>=first && total<first+16;
  return {total,first,built,pending};
}
function plannedBuilding() {
  const plan = session?.plan || draftPlan;
  const index = plan.action === 'upgrade' && Number.isInteger(plan.target) ? plan.target : saved.buildings;
  return styledType(buildingAt(index), Math.floor(index / 16));
}
function renderPlan() {
  const plan = session?.plan || draftPlan;
  // A running focus freezes its plan; during a break the next focus can be planned.
  const disabled = session?.mode === 'focus';
  $('planSummary').textContent = plan.task ? plan.task : plan.objective !== 'aurora' ? OBJECTIVES[plan.objective] : 'Dar uma intenção ao foco';
  $('focusObjective').value = plan.objective;
  $('focusTask').value = plan.task;
  $('sessionAction').value = plan.action;
  for (const id of ['focusObjective', 'focusTask', 'sessionAction', 'upgradeTarget']) $(id).disabled = disabled;
  $('focusObjective').disabled = disabled || plan.action === 'upgrade';
  $('upgradeField').hidden = plan.action !== 'upgrade';
  $('upgradeTarget').replaceChildren();
  const candidates = visiblePlots().built.filter(i => plotInfo(i).improvements < 2);
  if (Number.isInteger(plan.target) && plan.target < saved.buildings && !candidates.includes(plan.target)) candidates.unshift(plan.target);
  $('upgradeTarget').add(new Option('Escolha uma construção', ''));
  candidates.forEach(i => $('upgradeTarget').add(new Option('#' + (i + 1) + ' · ' + buildingName(i) + ' · nível ' + (plotInfo(i).improvements + 1), i)));
  $('upgradeTarget').value = plan.target ?? '';
  $('planHelp').textContent = mode === 'break' ? 'Planeje o próximo foco enquanto descansa. Sua intenção fica guardada.' : plan.action === 'upgrade'
    ? 'Dedique uma sessão para ganhar um jardim (nível 2) ou um banco e uma luminária (nível 3). Não cria um novo prédio. Navegue pelos bairros para escolher outros.'
    : 'Cada foco concluído constrói neste bairro. A tarefa fica guardada como uma lembrança.';
}
function updatePlan() {
  if (session?.mode === 'focus') return;
  const selected = $('upgradeTarget').value;
  draftPlan = {
    objective: objectiveId($('focusObjective').value),
    task: cleanTask($('focusTask').value),
    action: $('sessionAction').value === 'upgrade' ? 'upgrade' : 'build',
    target: selected === '' || selected === undefined ? null : Number(selected)
  };
  if (draftPlan.action === 'upgrade' && Number.isInteger(draftPlan.target)) draftPlan.objective = plotInfo(draftPlan.target).objective;
  saveUi();
  renderPlan();
  renderConstruction();
  renderReward();
  renderTimer();
}
function renderReward() {
  const upgrade = (session?.plan || draftPlan).action === 'upgrade';
  $('rewardTag').textContent = upgrade ? 'SUA PRÓXIMA MELHORIA' : 'SUA PRÓXIMA CONSTRUÇÃO';
  const needsTarget = upgrade && !Number.isInteger((session?.plan || draftPlan).target);
  $('rewardName').textContent = needsTarget ? 'Escolha um lugar para cuidar' : plannedBuilding().name;
  $('rewardSprite').hidden = needsTarget;
  $('rewardInfo').textContent = upgrade ? 'Um novo detalhe para um lugar que já é seu.' : 'Um novo lugar para uma nova conquista.';
  paintSprite($('rewardSprite'), plannedBuilding());
}
function addPlotDetails(container, index) {
  const level = plotInfo(index).improvements;
  if (level) {
    const garden = document.createElement('span');
    garden.className = 'plot-garden';
    garden.setAttribute('aria-hidden', 'true');
    container.append(garden);
  }
  if (level > 1) {
    const bench = document.createElement('span');
    bench.className = 'plot-bench';
    bench.setAttribute('aria-hidden', 'true');
    container.append(bench);
  }
  const lamp = document.createElement('span');
  lamp.className = 'plot-lamp';
  lamp.setAttribute('aria-hidden', 'true');
  container.append(lamp);
}
// Follow the paved edge clockwise. At an open side, continue on the
// adjoining tile instead of crossing a traffic lane. Corners run N, E, S, W.
function sidewalkStep(cell, corner, roads) {
  if (roadLinks(cell, roads)[corner]) {
    return { cell: cell + [-6, 1, 6, -1][corner], corner: (corner + 3) % 4 };
  }
  return { cell, corner: (corner + 1) % 4 };
}

function sidewalkPoint({ cell, corner }) {
  const point = cellPoint(cell);
  return { x: point.x + [0, 42, 0, -42][corner], y: point.y + [-21, 0, 21, 0][corner] };
}

function walkResident(person, seconds, roads) {
  // A segment is 8 units across a tile boundary or 32 along a closed edge.
  person.distance += seconds * person.speed;
  let next = sidewalkStep(person.cell, person.corner, roads);
  let length = next.cell === person.cell ? 32 : 8;
  while (person.distance >= length) {
    person.distance -= length;
    person.cell = next.cell;
    person.corner = next.corner;
    next = sidewalkStep(person.cell, person.corner, roads);
    length = next.cell === person.cell ? 32 : 8;
  }
  const a = sidewalkPoint(person);
  const b = sidewalkPoint(next);
  const x = Math.round(a.x + (b.x - a.x) * person.distance / length);
  const y = Math.round(a.y + (b.y - a.y) * person.distance / length);
  person.node.style.transform = 'translate(' + x + 'px,' + y + 'px) scaleX(' + Math.sign(b.x - a.x) + ')';
  // Same depth as the street tile, so buildings in front cover whoever walks behind them.
  person.node.style.zIndex = String(10 + Math.round((cellPoint(person.cell).y - 106) / 26));
  person.node.classList.toggle('stride', person.distance % 8 >= 4);
}

// Lives inside the map, which is rebuilt often: the reference outlives being detached.
const residentsLayer = $('residents');
function renderResidents(roads) {
  const layer = residentsLayer;
  layer.className = 'residents';
  layer.replaceChildren();
  $('map').append(layer);
  if (editorOpen) return [];
  const number = Math.min(4, Math.ceil(visiblePlots().built.length / 4), roads.length);
  return Array.from({ length: number }, (_, i) => {
    const node = document.createElement('span');
    node.className = 'pixel-resident resident-' + i;
    const cell = roads[Math.floor(i * roads.length / number)];
    const person = { node, cell, corner: (i + 2) % 4, distance: 0, speed: 9 + i };
    walkResident(person, 0, roads);
    layer.append(node);
    return person;
  });
}
const WEATHER_CYCLE = ['clear', 'cloudy', 'clear', 'cloudy', 'rain', 'cloudy'];
function cityWeather(now) {
  const slot = now.getHours() * 2 + Math.floor(now.getMinutes() / 30);
  return saved.life?.weather || WEATHER_CYCLE[slot % WEATHER_CYCLE.length];
}
let lastAppearance = '';
function renderAppearance() {
  const lighting = saved.life?.lighting || 'auto';
  const now = new Date();
  const hour = now.getHours();
  const weather = cityWeather(now);
  const night = lighting === 'night' || lighting === 'auto' && (hour >= 18 || hour < 6);
  const motion = saved.life?.motion !== false;
  const signature = lighting + night + motion + weather + (saved.life?.weather || 'auto');
  if (signature === lastAppearance) return;
  lastAppearance = signature;
  $('cityStage').classList.toggle('night', night);
  $('cityStage').classList.toggle('still', !motion);
  $('lighting').value = lighting;
  $('weather').value = saved.life?.weather || 'auto';
  $('cityStage').setAttribute('data-weather', weather);
  $('cityMotion').checked = motion;
  const sky = weather === 'rain' ? 'Chuva leve' : weather === 'cloudy' ? 'Céu nublado'
    : night ? 'Céu estrelado' : 'Sol no bairro';
  $('lightStatus').textContent = sky + (night ? ' · noite' : ' · dia') +
    (saved.life?.weather ? '' : ' · O clima muda a cada 30 min.');
}
function renderStories() {
  const built = visiblePlots().built;
  $('storyBuilding').replaceChildren();
  $('storyBuilding').add(new Option('Escolha um lugar do bairro', ''));
  built.forEach(i => $('storyBuilding').add(new Option('#' + (i + 1) + ' · ' + buildingName(i), i)));
  if (!built.includes(storyIndex)) storyIndex = built[0] ?? null;
  $('storyBuilding').value = storyIndex ?? '';
  renderStory();
}
function renderStory() {
  if (storyIndex === null) {
    $('plotStory').textContent = 'Seu primeiro foco vai deixar uma lembrança aqui.';
    $('plotLevel').textContent = 'Um lugar para suas conquistas';
    return;
  }
  const p = plotInfo(storyIndex);
  $('plotLevel').textContent = OBJECTIVES[p.objective] + ' · nível ' + (p.improvements + 1) + ' de 3';
  $('plotStory').textContent = (p.task ? 'Nasceu com: “' + p.task + '”.' : 'Este lugar faz parte da sua história de foco.') + (p.lastTask ? ' Última melhoria: “' + p.lastTask + '”.' : '');
}
function achievementData() {
  const goals = new Set(Object.values(saved.life?.plots || {}).map(p => p.objective).filter(p => p !== 'aurora')).size;
  return [
    { name: 'Primeiro endereço', mark: '01', value: saved.buildings, goal: 1, unit: 'construções' },
    { name: 'Uma vizinhança', mark: '04', value: saved.buildings, goal: 4, unit: 'construções' },
    { name: 'Bairro completo', mark: '16', value: saved.buildings, goal: 16, unit: 'construções' },
    { name: 'Tempo bem vivido', mark: '10h', value: saved.minutes, goal: 600, unit: 'minutos de foco' },
    { name: 'Cuidado com o lar', mark: '+', value: improvementCount(), goal: 1, unit: 'melhorias' },
    { name: 'Novos caminhos', mark: '03', value: goals, goal: 3, unit: 'bairros por objetivo' }
  ];
}
function renderAlbum() {
  const achievements = achievementData();
  $('albumCount').textContent = achievements.filter(a => a.value >= a.goal).length + ' de ' + achievements.length + ' conquistas';
  $('albumGrid').replaceChildren();
  achievements.forEach(a => {
    const card = document.createElement('article');
    card.className = 'achievement' + (a.value >= a.goal ? ' earned' : '');
    const mark = document.createElement('span');
    mark.className = 'achievement-mark';
    mark.textContent = a.mark;
    mark.setAttribute('aria-hidden', 'true');
    const title = document.createElement('h3');
    title.textContent = a.name;
    const progress = document.createElement('p');
    progress.textContent = a.value >= a.goal ? 'Conquistado · ' + a.goal + ' ' + a.unit : Math.min(a.value, a.goal) + ' / ' + a.goal + ' ' + a.unit;
    card.append(mark, title, progress);
    $('albumGrid').append(card);
  });
}
function renderLife() {
  renderNeighbors();
  $('cityName').textContent = viewObjective === 'all' ? 'Sua cidade, suas histórias' : OBJECTIVES[viewObjective];
  $('viewObjective').value = viewObjective;
  renderPlan();
  renderTasks();
  renderStories();
  renderAlbum();
  renderChallenges();
  renderAppearance();
  renderFolds();
}

// Local calendar day, e.g. '2026-10-19'; focus sessions are counted per day in saved.days.
function dayKey(ms) {
  const d = new Date(ms);
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}
function cleanDays(days) {
  const out = {};
  if (days && typeof days === 'object' && !Array.isArray(days))
    for (const [k, v] of Object.entries(days))
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isSafeInteger(v) && v > 0) out[k] = v;
  return out;
}
function validSession(x) {
  return (
    !!x &&
    Object.hasOwn(DURATIONS, x.mode) &&
    DURATIONS[x.mode].includes(x.minutes) &&
    Number.isFinite(x.end) &&
    x.end - Date.now() <= x.minutes * 60000
  );
}
// Validates a parsed save (from storage or a restored backup); returns null if unusable.
// Far beyond real use; keeps a tampered backup from pushing the counters past safe integers.
const MAX_BUILDINGS = 1e6,
  MAX_MINUTES = 1e8;
function cleanSave(s) {
  if (
    !s ||
    !Number.isSafeInteger(s.buildings) ||
    s.buildings < 0 ||
    s.buildings > MAX_BUILDINGS ||
    !Number.isFinite(s.minutes) ||
    s.minutes < 0 ||
    s.minutes > MAX_MINUTES
  )
    return null;
  if (!validSession(s.session)) s.session = null;
  // Saves from before the daily history have no days/goal; they load with an empty history.
  s.days = cleanDays(s.days);
  if (!GOALS.includes(s.goal)) s.goal = DEFAULT_GOAL;
  // Preserve the appearance of every building earned before the expanded catalog.
  if (!Number.isSafeInteger(s.catalogStart) || s.catalogStart < 0 || s.catalogStart > s.buildings)
    s.catalogStart = s.buildings;
  // Freeze pre-expansion buildings; future rewards may use the garden catalog.
  if (!Number.isSafeInteger(s.expansionStart) || s.expansionStart < 0 || s.expansionStart > s.buildings)
    s.expansionStart = s.buildings;
  if (s.life !== undefined) {
    const life = cleanLife(s.life, s.buildings);
    if (life) s.life = life;
    else delete s.life;
  }
  if (s.session?.plan) {
    const plan = cleanPlan(s.session.plan, s);
    if (!plan) s.session = null;
    else s.session.plan = plan;
  }
  if (s.session && s.session.requestId !== s.life?.neighbors?.active?.id) delete s.session.requestId;
  return s;
}
// Keep the current city authoritative in memory if the web storage cannot accept a write.
// Otherwise the next sync would reload an older city over a recovered or completed session.
let pendingLocalSave = null;
function load() {
  try {
    return cleanSave(JSON.parse(pendingLocalSave ?? localStorage.getItem(KEY)));
  } catch {
    return null;
  }
}
function writeLocalSave(json) {
  try {
    localStorage.setItem(KEY, json);
    pendingLocalSave = null;
    return true;
  } catch {
    pendingLocalSave = json;
    return false;
  }
}
let saved = load() || { buildings: 0, minutes: 0, session: null, days: {}, goal: DEFAULT_GOAL, catalogStart: 0, expansionStart: 0 };
let editorDecoration = null;
let editorOpen=false, editorTool='road', editorBuilding=null, editorCell=0;
const editorHistory = new Map();
let viewObjective = 'all', storyIndex = null;
let draftPlan = { objective: 'aurora', task: '', action: 'build', target: null };
if (saved.session?.plan) draftPlan = { ...saved.session.plan };
// Next mode, duration and intention, kept outside the city schema so a reload (or Android
// recreating the page) does not send a finished focus back to focus mode or lose a typed task.
const UI_KEY = 'cidade-em-foco-ui';
function loadUi() {
  try {
    const ui = JSON.parse(localStorage.getItem(UI_KEY));
    return ui && typeof ui === 'object' ? ui : null;
  } catch {
    return null;
  }
}
function saveUi() {
  try {
    localStorage.setItem(UI_KEY, JSON.stringify({ mode, duration, draft: draftPlan }));
  } catch {}
}
const savedUi = loadUi();
// A running focus keeps its frozen plan; otherwise (idle or on a break) the draft returns.
if (savedUi && saved.session?.mode !== 'focus') draftPlan = cleanPlan(savedUi.draft, saved) || draftPlan;
let mode = 'focus',
  duration = 25,
  session = saved.session,
  district = Math.floor(Math.max(0, saved.buildings - 1) / 16),
  toastTimeout;
if (session) {
  mode = session.mode;
  duration = session.minutes;
} else if (savedUi && Object.hasOwn(DURATIONS, savedUi.mode)) {
  mode = savedUi.mode;
  duration = savedUi.duration;
}
const types = [
  { name: 'Casa do começo', at: 0, pos: '0% 0%', noun: ['casa', 'casas'] },
  { name: 'Sobrado do bairro', at: 4, pos: '100% 0%', noun: ['sobrado', 'sobrados'] },
  { name: 'Edifício da praça', at: 12, pos: '0% 100%', noun: ['edifício', 'edifícios'] },
  { name: 'Torre da cidade', at: 24, pos: '100% 100%', noun: ['torre', 'torres'] }
];
const catalog = [
  { ...types[0], id: 'casa', description: 'O primeiro endereço da sua cidade.' },
  { id: 'casa-azul', name: 'Casa azul', at: 1, tile: 0, noun: ['casa azul', 'casas azuis'], description: 'Uma vizinha colorida para a sua rua.' },
  { id: 'padaria', name: 'Padaria Aurora', at: 2, tile: 1, noun: ['padaria', 'padarias'], description: 'Pão quentinho para começar mais um dia.' },
  { id: 'cafe', name: 'Café da esquina', at: 3, tile: 2, noun: ['cafeteria', 'cafeterias'], description: 'Um lugar para as pausas da vizinhança.' },
  { ...types[1], id: 'sobrado', description: 'Mais espaço para novas histórias.' },
  { id: 'livraria', name: 'Livraria Capítulo', at: 6, tile: 3, noun: ['livraria', 'livrarias'], description: 'Toda boa ideia merece uma estante.' },
  { id: 'biblioteca', name: 'Biblioteca municipal', at: 8, tile: 4, noun: ['biblioteca', 'bibliotecas'], description: 'Conhecimento que cresce com o seu foco.' },
  { id: 'escola', name: 'Escola Horizonte', at: 10, tile: 5, noun: ['escola', 'escolas'], description: 'Um bairro inteiro aprendendo junto.' },
  { ...types[2], id: 'edificio', description: 'Sua cidade começa a ganhar altura.' },
  { id: 'clinica', name: 'Clínica Bem-estar', at: 16, tile: 6, noun: ['clínica', 'clínicas'], description: 'Cuidar de si também faz parte do caminho.' },
  { id: 'praca', name: 'Praça do encontro', at: 20, tile: 7, noun: ['praça', 'praças'], description: 'Uma fonte e um respiro entre as construções.' },
  { ...types[3], id: 'torre', description: 'Um novo horizonte, conquistado aos poucos.' },
  { id: 'floricultura', name: 'Floricultura Primavera', at: 28, garden: 0, noun: ['floricultura', 'floriculturas'], description: 'Flores na calçada e cor para os dias comuns.' },
  { id: 'chale', name: 'Chalé do lago', at: 32, garden: 1, noun: ['chalé', 'chalés'], description: 'Uma varanda tranquila à beira de um pequeno lago.' },
  { id: 'estacao', name: 'Estação Aurora', at: 40, garden: 2, noun: ['estação', 'estações'], description: 'Novas chegadas, encontros e caminhos para o bairro.' },
  { id: 'moinho', name: 'Moinho dos girassóis', at: 48, garden: 3, noun: ['moinho', 'moinhos'], description: 'Um pedacinho do campo no horizonte da cidade.' }
];
// Pacote Japão (paid). The style is a per-district skin: building identity, tasks, upgrades and
// placements never change, so turning it off (or a refund) restores the original sprites.
const JAPAN = [
  { name: 'Minka', noun: ['minka', 'minkas'], description: 'Casa de campo com telhado de palha e lanterna de pedra.' },
  { name: 'Machiya', noun: ['machiya', 'machiyas'], description: 'Sobrado de madeira com treliças e cortina noren.' },
  { name: 'Casa de chá', noun: ['casa de chá', 'casas de chá'], description: 'Varanda de madeira, lago e pedras para atravessar.' },
  { name: 'Loja de lanternas', noun: ['loja de lanternas', 'lojas de lanternas'], description: 'Lanternas vermelhas iluminam a fachada de madeira.' },
  { name: 'Templo', noun: ['templo', 'templos'], description: 'Pilares vermelhos e telhado duplo sobre a escadaria.' },
  { name: 'Pagode', noun: ['pagode', 'pagodes'], description: 'Telhados verdes em camadas e uma ponta dourada.' },
  { name: 'Ryokan', noun: ['ryokan', 'ryokans'], description: 'Pousada com fonte termal no quintal.' },
  { name: 'Santuário do torii', noun: ['santuário', 'santuários'], description: 'Um portal vermelho entre cerejeiras.' }
];
const JAPAN_SKIN = { casa: 0, 'casa-azul': 0, moinho: 0, padaria: 1, sobrado: 1, cafe: 2, chale: 2, livraria: 3, floricultura: 3, biblioteca: 4, escola: 4, torre: 5, edificio: 6, clinica: 6, praca: 7, estacao: 7 };
// Left, right and front curb corners in each 464 px cell of the Aurora artwork.
const JAPAN_GROUND = [
  [23,306,442,306,229,412], [21,306,441,306,232,412],
  [25,307,444,307,235,413], [22,306,441,306,229,412],
  [23,310,442,310,229,415], [25,314,437,314,230,418],
  [20,310,440,310,232,416], [21,309,439,309,228,416]
];
// Purchases confirmed by RevenueCat, cached outside the city schema so the pack works offline.
// A backup or the cloud never grants a pack; a refund clears it on the next store check.
const STORE_KEY = 'cidade-em-foco-loja';
let storeOwned = loadStoreOwned();
function japanDistrict(page) {
  return !!storeOwned[JAPAN_PACK] && saved.life?.styles?.[page] === JAPAN_PACK;
}
function styledType(type, page) {
  if (!japanDistrict(page)) return type;
  // Legacy types (before catalogStart) carry no id; their sprite position identifies them.
  const jp = JAPAN_SKIN[type.id || catalog.find(c => c.pos && c.pos === type.pos)?.id];
  return Number.isInteger(jp) ? { ...type, ...JAPAN[jp], jp } : type;
}
// Display name in the building's own district style (identity and counts use buildingAt).
function buildingName(index) {
  return styledType(buildingAt(index), Math.floor(index / 16)).name;
}
function cleanStyles(value, buildings) {
  const styles = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return styles;
  for (const [key, style] of Object.entries(value)) {
    const page = Number(key);
    if (Number.isSafeInteger(page) && String(page) === key && page >= 0 && page <= Math.floor(buildings / 16) && style === JAPAN_PACK) styles[key] = style;
  }
  return styles;
}
let activePlotSprite = null;
const stageNames = ['Preparando o terreno', 'Erguendo a fundação', 'Levantando as paredes'];
function buildingAt(index) {
  if (index < saved.catalogStart) return typeAt(index);
  const unlocked = catalog.filter(t => t.at <= index && (index >= saved.expansionStart || !Number.isInteger(t.garden)));
  return unlocked.find(t => t.at === index) || unlocked[(index - saved.catalogStart) % unlocked.length];
}
// Measured ground corners (left, right, front) in each source image.
// Map geometry uses the ground plane, never the transparent image rectangle.
function groundCorners(type) {
  if (Number.isInteger(type.jp)) return JAPAN_GROUND[type.jp].map(n => n * 110 / 464);
  if (Number.isInteger(type.tile)) {
    const corners = [
      [46,250,316,250,182,326], [46,250,316,250,182,326],
      [46,250,316,250,182,326], [46,250,316,250,182,326],
      [46,260,316,260,182,336], [46,260,316,260,182,336],
      [46,260,316,260,182,336], [25,244,339,244,182,334],
      [45,210,316,210,182,293], [45,210,316,210,182,293],
      [45,210,316,210,182,293]
    ][type.tile];
    return corners.map(n => n * 110 / 362);
  }
  if (Number.isInteger(type.garden)) return [
    [100,426,576,426,330,560], [51,432,541,437,293,572],
    [55,423,596,423,326,578], [39,433,568,423,303,578]
  ][type.garden].map(n => n * 110 / 627);
  const index = types.findIndex(t => t.pos === type.pos);
  const raw = [
    [112,444,564,444,340,578], [700,444,1180,444,940,578],
    [112,1080,604,1080,346,1220], [696,1095,1204,1095,950,1240]
  ][index < 0 ? 0 : index];
  const height = [236.203,238.7,207.746,203.467][index < 0 ? 0 : index];
  return raw.map((n, i) => i % 2 ? n * height / 1254 + (index >= 2 ? 110 - height : 0) : n * 220 / 1254 - (index % 2 === 1 ? 110 : 0));
}
function groundMatrix(type) {
  const [lx,ly,rx,ry,fx,fy] = groundCorners(type);
  const ux=rx-lx, uy=ry-ly, vx=fx-lx, vy=fy-ly;
  const determinant=ux*vy-uy*vx;
  // All three visible corners land on the same 96 x 48 ground diamond.
  const a=(96*vy-48*uy)/determinant, c=(48*ux-96*vx)/determinant;
  const b=-24*uy/determinant, d=24*ux/determinant;
  return [a,b,c,d,7-a*lx-c*ly,74-b*lx-d*ly];
}
// Fade the garden into the meadow just inside the two visible masonry edges.
// Compute percentages in sprite space so the foliage and roof remain untouched.
function gardenEdgeMask(type) {
  const [lx, ly, rx, ry, fx, fy] = groundCorners(type);
  const japan = Number.isInteger(type.jp);
  const inset = japan ? 4 : Number.isInteger(type.garden) ? 7.5 : 8;
  function edge(x, y, direction) {
    const slope = (fy - y) / Math.abs(fx - x);
    const angle = 180 + direction * Math.atan(slope) * 180 / Math.PI;
    const origin = direction > 0 ? 110 - x : x;
    const end = (y + slope * origin - inset) * 100 / (110 * (1 + slope));
    return 'linear-gradient(' + angle + 'deg,#000 ' + (end - 4.5) + '%,transparent ' + end + '%)';
  }
  return edge(lx, ly, 1) + ',' + edge(rx, ry, -1);
}


function paintSprite(el, type) {
  el.style.setProperty('--garden-mask', gardenEdgeMask(type));
  el.style.setProperty('--ground-transform', 'matrix(' + groundMatrix(type).join(',') + ')');
  if (Number.isInteger(type.jp)) {
    el.className = 'sprite japan-sprite';
    el.style.backgroundPosition = (type.jp % 4) * 100 / 3 + '% ' + Math.floor(type.jp / 4) * 100 + '%';
    el.style.backgroundSize = '400% 200%';
    return;
  }
  if (Number.isInteger(type.garden)) {
    el.className = 'sprite garden-sprite';
    el.style.backgroundPosition = (type.garden % 2) * 100 + '% ' + Math.floor(type.garden / 2) * 100 + '%';
    el.style.backgroundSize = '200% 200%';
    return;
  }
  el.className = Number.isInteger(type.tile) ? 'sprite neighborhood-sprite' : 'sprite';
  el.style.backgroundPosition = Number.isInteger(type.tile)
    ? (type.tile % 4) * 100 / 3 + '% ' + Math.floor(type.tile / 4) * 50 + '%'
    : type.pos;
  el.style.backgroundSize = Number.isInteger(type.tile) ? '400% 300%' : '';
}
function constructionStage() {
  if (!session || session.mode !== 'focus') return -1;
  const progress = Math.max(0, Math.min(1, (session.minutes * 60000 - session.end + Date.now()) / (session.minutes * 60000)));
  return progress < 0.2 ? 0 : progress < 0.55 ? 1 : 2;
}
function renderConstruction() {
  const stage = constructionStage(), running = stage >= 0;
  const next = plannedBuilding();
  const upgrade = (session?.plan || draftPlan).action === 'upgrade';
  const percent = running ? Math.min(99, Math.max(0, Math.floor(100 * (session.minutes * 60000 - session.end + Date.now()) / (session.minutes * 60000)))) : 0;
  $('constructionTitle').textContent = running ? (upgrade ? 'Cuidando deste lugar' : stageNames[stage]) : mode === 'break' ? 'Uma pausa entre conquistas' : (upgrade ? 'Um novo detalhe' : 'Seu próximo endereço');
  $('constructionDetail').textContent = running ? next.name + ' · ' + percent + '% da sessão' : next.name + (upgrade ? ' · melhoria ao concluir o foco' : ' · pronta ao concluir o próximo foco');
  const needsTarget = upgrade && !Number.isInteger((session?.plan || draftPlan).target);
  $('constructionSprite').hidden = needsTarget;
  if (needsTarget) $('constructionDetail').textContent = 'Escolha uma construção nos ajustes da intenção.';
  paintSprite($('constructionSprite'), running && !upgrade ? { tile: 8 + stage } : next);
  $('constructionProgress').value = percent;
  $('constructionProgress').setAttribute('aria-label', 'Progresso da construção');
  $('constructionSteps').textContent = upgrade ? 'Nível 1 · Jardim no nível 2 · Banco e luz no nível 3' : running ? ['Terreno • Fundação • Paredes • Entrega', 'Terreno ✓ Fundação • Paredes • Entrega', 'Terreno ✓ Fundação ✓ Paredes • Entrega'][stage] : 'Terreno → Fundação → Paredes → Entrega';
  if (activePlotSprite) {
    paintSprite(activePlotSprite, running ? { tile: 8 + stage } : next);
    activePlotSprite.style.opacity = running ? '1' : '0.45';
  }
}
function renderCollection() {
  const unlocked = catalog.filter(t => t.at <= saved.buildings);
  $('collectionCount').textContent = unlocked.length + ' de ' + catalog.length + ' disponíveis';
  const next = catalog.find(t => t.at > saved.buildings);
  $('collectionNext').textContent = next
    ? 'Próximo: ' + next.name + ' em ' + count(next.at - saved.buildings, 'nova construção', 'novas construções') + '.'
    : 'Coleção completa! Continue construindo novos bairros.';
  $('collectionGrid').replaceChildren();
  catalog.forEach(t => {
    const available = saved.buildings >= t.at;
    const item = document.createElement('article');
    item.className = 'collection-item' + (available ? ' available' : ' locked');
    const art = document.createElement('div');
    paintSprite(art, t);
    art.setAttribute('aria-hidden', 'true');
    const name = document.createElement('h3');
    name.textContent = t.name;
    const description = document.createElement('p');
    description.textContent = t.description;
    const status = document.createElement('span');
    status.className = 'collection-status';
    status.textContent = available ? 'Disponível para construir' : 'Desbloqueia com ' + count(t.at, 'construção', 'construções');
    item.append(art, name, description, status);
    $('collectionGrid').append(item);
  });
}
const count = (n, one, many) => n + ' ' + (n === 1 ? one : many);
function formatMinutes(m) {
  return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h ' + (m % 60) + 'min';
}
function persist() {
  saved.session = session;
  const json = JSON.stringify(saved);
  const localSaved = writeLocalSave(json);
  if (!localSaved && !native?.Preferences) {
    showToast('Não foi possível salvar neste aparelho. Mantenha a página aberta.');
  }
  mirrorNative(json);
  scheduleCloudSync();
}
function typeAt(n) {
  return types.reduce((v, t) => (n >= t.at ? t : v), types[0]);
}
function showToast(t) {
  $('toast').textContent = t;
  $('toast').hidden = false;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => ($('toast').hidden = true), 6500);
}
// Text alternative for the map (role="img"): the sprites themselves carry no text.
function describeDistrict(n) {
  const visible = visiblePlots(),
    first = visible.first, built = visible.built.length,
    label = 'Bairro ' + String(district + 1).padStart(2, '0');
  const parts = [...types, ...catalog.filter(t => Number.isInteger(t.tile) || Number.isInteger(t.garden))]
    .map(t => {
      let k = 0;
      for (const i of visible.built) if (buildingAt(i).name === t.name) k++;
      return k && count(k, ...t.noun);
    })
    .filter(Boolean);
  const next = visible.pending ? ' Próxima construção: ' + buildingName(n) + '.' : '';
  return built
    ? label +
        ', ' +
        count(built, 'construção', 'construções') +
        ': ' +
        new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(parts) +
        '.' +
        next
    : label + ': nenhuma construção ainda.' + next;
}
function renderCity() {
  const n = saved.buildings;
  $('buildings').textContent = n;
  $('minutes').textContent = formatMinutes(saved.minutes);
  $('districts').textContent = Math.floor(n / 16);
  $('level').textContent =
    n >= 24
      ? 'Cidade em expansão'
      : n >= 12
        ? 'Bairro em crescimento'
        : n >= 4
          ? 'Uma nova vizinhança'
          : 'Primeiros passos';
  district = Math.min(district, Math.floor(n / 16));
  const visible = visiblePlots();
  $('districtLabel').textContent = 'Bairro ' + String(district + 1).padStart(2, '0');
  $('previous').disabled = district === 0;
  $('next').disabled = district >= Math.floor(visible.total / 16);
  renderEditor();
  renderEditableMap();
  if (camera.home) goHome();
  $('mapCaption').textContent=editorOpen?'Escolha uma ferramenta e toque num terreno.':saved.buildings?'Sua cidade cresce do seu jeito. Edite ruas e endereços quando quiser.':'Conclua um foco para conquistar sua primeira construção.';
  renderReward();
  const next = types.find(t => t.at > n);
  $('journeyDescription').textContent = next
    ? (next.at - n === 1 ? 'Falta ' : 'Faltam ') +
      count(next.at - n, 'nova construção', 'novas construções') +
      ' para desbloquear ' +
      (next.at === 4 ? 'os sobrados.' : next.at === 12 ? 'os edifícios.' : 'as torres.')
    : 'Continue focando para expandir seus bairros.';
  $('milestones').replaceChildren();
  types.forEach(t => {
    const el = document.createElement('div');
    el.className = 'milestone' + (n >= t.at ? ' unlocked' : '');
    const sprite = document.createElement('div');
    sprite.className = 'sprite';
    sprite.style.backgroundPosition = t.pos;
    const text = document.createElement('div');
    const strong = document.createElement('strong');
    strong.textContent = ['Casas', 'Sobrados', 'Edifícios', 'Torres'][types.indexOf(t)];
    const span = document.createElement('span');
    span.textContent = t.at === 0 ? 'Desde o início' : t.at + ' construções';
    text.append(strong, span);
    el.append(sprite, text);
    $('milestones').append(el);
  });
  renderDay();
  renderCollection();
  renderConstruction();
  renderLife();
  renderStore();
}
let shownDay;
// Consecutive days with at least one focus session. Today counts once it has a session;
// until then the streak from yesterday is still alive.
function streakDays() {
  const d = new Date(Date.now());
  d.setHours(12, 0, 0, 0);
  if (!saved.days[dayKey(d.getTime())]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (n < HISTORY_DAYS && saved.days[dayKey(d.getTime())]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
function renderDay() {
  shownDay = dayKey(Date.now());
  const today = saved.days[shownDay] || 0,
    goal = saved.goal,
    streak = streakDays();
  $('date').textContent = new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long'
  }).format(new Date());
  $('todayCount').textContent =
    today >= goal
      ? 'Meta alcançada: ' + today + ' de ' + goal
      : today + ' de ' + goal + (goal === 1 ? ' sessão' : ' sessões');
  $('goalPips').replaceChildren(
    ...GOALS.slice(0, goal).map((_, i) => {
      const pip = document.createElement('span');
      pip.className = 'pip' + (i < today ? ' done' : '');
      return pip;
    })
  );
  $('streak').textContent =
    streak === 0
      ? 'Comece uma sequência hoje'
      : 'Sequência: ' +
        streak +
        (streak === 1 ? ' dia' : ' dias') +
        (today ? '' : ' · foque hoje para manter');
  $('goal').value = goal;
  renderWeek();
  renderCalendar();
}
// Longest run of consecutive days with at least one focus session in the stored history.
function bestStreak() {
  let best = 0,
    run = 0,
    previous = null;
  for (const key of Object.keys(saved.days).sort()) {
    const [y, m, d] = key.split('-').map(Number);
    const day = new Date(y, m - 1, d, 12).getTime();
    run = previous !== null && Math.round((day - previous) / 86400000) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}
// Intensity 0–4 relative to the daily goal, so the colors mean the same for every goal.
function calendarLevel(n, goal) {
  if (!n) return 0;
  if (n >= goal) return n > goal && n >= goal * 1.5 ? 4 : 3;
  return n >= goal / 2 ? 2 : 1;
}
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
let calendarSignature = '';
// Last 53 weeks, Sunday first, one column per week, ending today (local days, like saved.days).
function renderCalendar() {
  const today = new Date(Date.now());
  today.setHours(12, 0, 0, 0);
  const signature = dayKey(today.getTime()) + saved.goal + JSON.stringify(saved.days);
  if (signature === calendarSignature) return;
  calendarSignature = signature;
  const day = new Date(today);
  day.setDate(day.getDate() - 52 * 7 - day.getDay());
  const cells = [],
    months = [],
    format = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' });
  let total = 0,
    active = 0,
    column = 0;
  while (day <= today) {
    if (day.getDay() === 0 && cells.length) column++;
    if (day.getDate() === 1 || !cells.length) months.push([column, MONTHS[day.getMonth()]]);
    const n = saved.days[dayKey(day.getTime())] || 0;
    total += n;
    if (n) active++;
    const cell = document.createElement('span');
    cell.className = 'cal-day lv' + calendarLevel(n, saved.goal);
    cell.title = format.format(day) + ': ' + (n ? count(n, 'sessão', 'sessões') : 'sem foco');
    cells.push(cell);
    day.setDate(day.getDate() + 1);
  }
  $('calendarGrid').replaceChildren(...cells);
  $('calendarMonths').replaceChildren(
    ...months
      // A label needs about three columns; drop the partial first month if the next is close.
      .filter(([c], i, all) => !all[i + 1] || all[i + 1][0] - c >= 3)
      .map(([c, name]) => {
        const label = document.createElement('span');
        label.textContent = name;
        label.style.gridColumn = String(c + 1);
        return label;
      })
  );
  const best = bestStreak();
  $('calendarSummary').textContent = total
    ? count(total, 'sessão', 'sessões') + ' em ' + count(active, 'dia', 'dias') + ' no último ano.'
    : 'Cada quadradinho é um dia. Conclua um foco para colorir o de hoje.';
  $('calendarBest').hidden = !best;
  $('calendarBest').textContent = 'Melhor sequência: ' + count(best, 'dia', 'dias');
  const todayCount = saved.days[dayKey(today.getTime())] || 0;
  $('calendarGrid').setAttribute(
    'aria-label',
    'Calendário de foco do último ano: ' + $('calendarSummary').textContent +
      ' Hoje: ' + (todayCount ? count(todayCount, 'sessão', 'sessões') : 'nenhuma sessão ainda') + '.'
  );
  // Today is at the right edge; on a phone the scroller starts there.
  const scroll = $('calendarScroll');
  scroll.scrollLeft = scroll.scrollWidth || 0;
}
function renderTimer() {
  renderConstruction();
  const remaining = session
    ? Math.max(0, Math.ceil((session.end - Date.now()) / 1000))
    : duration * 60;
  $('timer').textContent =
    String(Math.floor(remaining / 60)).padStart(2, '0') +
    ':' +
    String(remaining % 60).padStart(2, '0');
  document.title = (session ? $('timer').textContent + ' · ' : '') + 'PomoCity';
  $('tabFocoLabel').textContent = session ? $('timer').textContent : 'Foco';
  document.body.classList?.toggle('in-session', !!session);
  $('mapTime').hidden = !$('mapDialog').open || !session;
  if (!$('mapTime').hidden) $('mapTime').textContent = $('timer').textContent;
  $('dial').style.setProperty(
    '--progress',
    session ? 100 - (remaining / (session.minutes * 60)) * 100 + '%' : '0%'
  );
  $('start').disabled = !!session || nativeRestoring;
  const upgrading = (session?.plan || draftPlan).action === 'upgrade';
  $('start').innerHTML = session
    ? 'Construção em andamento'
    : mode === 'focus'
      ? (upgrading ? '<span>▶</span> Cuidar desta construção' : '<span>▶</span> Começar a construir')
      : '<span>▶</span> Começar pausa';
  if (session && mode === 'break') $('start').textContent = 'Pausa em andamento';
  if (nativeRestoring) $('start').textContent = 'Recuperando sua cidade…';
  $('cancel').hidden = !session;
  $('duration').disabled = !!session;
  $('focusMode').disabled = !!session;
  $('breakMode').disabled = !!session;
  $('focusMode').classList.toggle('selected', mode === 'focus');
  $('breakMode').classList.toggle('selected', mode === 'break');
  $('sessionLabel').textContent = mode === 'focus' ? 'Sessão de foco' : 'Hora de respirar';
  $('timerCaption').textContent =
    mode === 'focus' ? 'TEMPO PARA CONSTRUIR' : 'TEMPO PARA RECARREGAR';
  $('hint').textContent =
    mode === 'break'
      ? 'Descanse um pouco. Sua cidade espera por você.'
      : session
        ? (upgrading ? 'Um novo detalhe cresce com o seu foco.' : 'Sua construção cresce enquanto você mantém o foco.')
        : upgrading ? 'Conclua o foco para evoluir o lugar escolhido.' : 'Conclua a sessão para ganhar ' +
          (saved.buildings ? 'uma nova construção.' : 'sua primeira casa.');
}
function setMode(m, minutes) {
  if (session) return;
  mode = m;
  duration = DURATIONS[m].includes(minutes) ? minutes : m === 'focus' ? 25 : 5;
  $('duration').replaceChildren();
  DURATIONS[m].forEach(v => {
    const o = new Option(v + ' minutos', v, v === duration, v === duration);
    $('duration').add(o);
  });
  saveUi();
  renderPlan();
  renderTimer();
}
const SOUND_KEY = 'cidade-em-foco-som';
let audio,
  endTimeout,
  muted = false;
try {
  muted = localStorage.getItem(SOUND_KEY) === 'off';
} catch {}
function schedule() {
  clearTimeout(endTimeout);
  if (session) endTimeout = setTimeout(tick, Math.max(0, session.end - Date.now()) + 50);
}
function unlockAudio() {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    return audio.resume();
  } catch {}
}
function renderSound() {
  $('sound').textContent = muted ? 'Desligado' : 'Ligado';
  $('sound').setAttribute('aria-pressed', String(!muted));
}
function toggleSound() {
  muted = !muted;
  try {
    localStorage.setItem(SOUND_KEY, muted ? 'off' : 'on');
  } catch {}
  renderSound();
  scheduleNativeAlert();
  if (!muted) unlockAudio()?.then(chime, () => {});
}
function prepareAlerts() {
  unlockAudio()?.catch(() => {});
  askNativePermission();
  const N = window.Notification;
  if (N?.permission === 'default')
    try {
      Promise.resolve(N.requestPermission()).catch(() => {});
    } catch {}
}
function chime() {
  if (muted || audio?.state !== 'running') return;
  const t = audio.currentTime;
  [784, 1047].forEach((f, i) => {
    const o = audio.createOscillator(),
      g = audio.createGain(),
      at = t + i * 0.18;
    o.type = 'square';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.08, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    o.connect(g).connect(audio.destination);
    o.start(at);
    o.stop(at + 0.32);
  });
}
function notify(text) {
  chime();
  const N = window.Notification;
  if (
    N?.permission !== 'granted' ||
    (document.visibilityState === 'visible' && document.hasFocus())
  )
    return;
  try {
    const n = new N('PomoCity', { body: text, tag: 'cidade-em-foco', renotify: true });
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch {}
}

// Android (Capacitor) plugins. Browsers and check.cjs have none unless a test injects them,
// so every native call is optional and its failure never blocks the web behavior.
const native = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins : null,
  ALERT_ID = 1,
  NATIVE_KEY = KEY + '-nativo',
  SAVED_AT_KEY = KEY + '-salvo-em';
const EXACT_OFFER_KEY = KEY + '-alarme-exato';
let permissionPending = false,
  notificationsAllowed = true;
let exactAlerts = false,
  missedMessage = '';
let nativeRestoring = !!native?.Preferences,
  nativeWriteQueue = Promise.resolve();
// Android 13+ asks once. Until the answer arrives nothing else may reach the plugin: its
// schedule() also asks, and Android drops one of two simultaneous requests with its callback.
function askNativePermission() {
  const N = native?.LocalNotifications;
  if (!N || permissionPending) return;
  permissionPending = true;
  const answered = result => {
    permissionPending = false;
    notificationsAllowed = result?.display === 'granted';
    scheduleNativeAlert();
    if (notificationsAllowed) checkExactAlerts().then(offerExactAlerts);
  };
  N.requestPermissions().then(answered, () => answered());
}
// Without exact alarms Android may deliver the end alert minutes late, so the first session
// offers the permission once; afterwards it stays under "Ajustes da sessão".
function offerExactAlerts() {
  if (exactAlerts || !session || $('confirm').open) return;
  try {
    if (localStorage.getItem(EXACT_OFFER_KEY)) return;
    localStorage.setItem(EXACT_OFFER_KEY, '1');
  } catch {
    return;
  }
  $('exactOffer').showModal();
}
function allowExactAlerts() {
  return native?.LocalNotifications?.changeExactNotificationSetting().then(checkExactAlerts, () => {});
}
// The WebView has no Notification API and may be suspended in the background, so the end of
// a session is scheduled with the system alarm as soon as it starts.
function scheduleNativeAlert() {
  const N = native?.LocalNotifications;
  if (!N || !session || nativeRestoring || permissionPending) return;
  // The system may allow alerts in its settings later; the ongoing notice checks by itself.
  if (!notificationsAllowed) return showSessionNotice();
  const body =
    session.mode === 'break'
      ? 'Pausa concluída. Pronto para construir de novo?'
      : session.plan?.action === 'upgrade'
        ? 'Sessão concluída! Sua construção ganhou um novo detalhe.'
        : 'Sessão concluída! Uma nova construção chegou à sua cidade.';
  N.schedule({
    notifications: [
      {
        id: ALERT_ID,
        title: 'PomoCity',
        body,
        channelId: muted ? 'pomocity-silencioso' : 'pomocity-sessao',
        smallIcon: 'ic_stat_pomocity',
        iconColor: '#164d48',
        autoCancel: true,
        // Without the "Alarms & reminders" permission Android may deliver it a few minutes late.
        isExactNotification: exactAlerts,
        schedule: { at: new Date(session.end), allowWhileIdle: true }
      }
    ]
  }).catch(() => {});
  showSessionNotice();
}
function cancelNativeAlert() {
  native?.LocalNotifications?.cancel({ notifications: [{ id: ALERT_ID }] }).catch(() => {});
  hideSessionNotice();
}
// Ongoing notification with a live countdown (local SessionNotificationPlugin in android/).
function showSessionNotice() {
  const S = native?.SessionNotification;
  if (!S || !session) return;
  const plan = session.plan;
  const title =
    session.mode === 'break'
      ? 'Pausa para respirar'
      : plan?.action === 'upgrade'
        ? 'Cuidando de ' + buildingName(plan.target)
        : 'Construindo ' + plannedBuilding().name;
  const ends = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(
    new Date(session.end)
  );
  S.show({
    title,
    body: (plan?.task ? plan.task + ' · ' : '') + 'termina às ' + ends,
    end: session.end,
    abandonLabel: 'Abandonar'
  }).catch(() => {});
}
function hideSessionNotice() {
  native?.SessionNotification?.hide().catch(() => {});
}
// The notification's "Abandonar" opens the app; the usual confirmation still decides.
function requestAbandon() {
  if (session && !$('confirm').open) $('confirm').showModal();
}
function clearNativeAlert() {
  cancelNativeAlert();
  native?.LocalNotifications?.removeAllDeliveredNotifications().catch(() => {});
}
function renderExactAlerts() {
  $('exactRow').hidden = !native?.LocalNotifications || exactAlerts;
}
function checkExactAlerts() {
  const N = native?.LocalNotifications;
  if (!N?.checkExactNotificationSetting) return Promise.resolve();
  return N.checkExactNotificationSetting().then(
    r => {
      const allowed = r?.exact_alarm === 'granted';
      if (allowed !== exactAlerts) {
        exactAlerts = allowed;
        scheduleNativeAlert();
      }
      renderExactAlerts();
    },
    () => {}
  );
}
// Writes the save to SharedPreferences too: WebView localStorage reaches the disk with a delay,
// so a process killed right after a write could lose a started session or a reward.
function mirrorNative(json) {
  const P = native?.Preferences;
  if (!P) return;
  const at = Date.now();
  try {
    // A timestamp must never claim that a failed local write reached disk.
    if (pendingLocalSave === null) localStorage.setItem(SAVED_AT_KEY, String(at));
  } catch {}
  // A slow bridge must not finish an old session write after its cancellation or reward.
  nativeWriteQueue = nativeWriteQueue
    .then(() => P.set({ key: NATIVE_KEY, value: JSON.stringify({ at, data: json }) }))
    .catch(() => {
      if (pendingLocalSave !== null)
        showToast('Não foi possível salvar no aparelho. Mantenha o app aberto e exporte um backup.');
    });
  return nativeWriteQueue;
}
// At startup, adopts the native copy when it is newer than what localStorage kept.
function restoreNative() {
  const P = native?.Preferences;
  if (!P) return Promise.resolve();
  return P.get({ key: NATIVE_KEY }).then(
    ({ value }) => {
      let copy = null,
        localAt = 0,
        local = null,
        nativeCity = null,
        localCity = null;
      try {
        copy = value ? JSON.parse(value) : null;
        if (Number.isSafeInteger(copy?.at) && copy.at >= 0 && typeof copy.data === 'string')
          nativeCity = cleanSave(JSON.parse(copy.data));
      } catch {}
      try {
        local = localStorage.getItem(KEY);
        localCity = cleanSave(JSON.parse(local));
        const at = Number(localStorage.getItem(SAVED_AT_KEY));
        if (Number.isSafeInteger(at) && at >= 0) localAt = at;
      } catch {}
      if (nativeCity && (!localCity || copy.at > localAt) && copy.data !== local) {
        if (writeLocalSave(copy.data)) {
          try {
            localStorage.setItem(SAVED_AT_KEY, String(copy.at));
          } catch {}
        }
        sync();
      } else if (localCity && (!nativeCity || copy.data !== local)) mirrorNative(local);
    },
    () => {}
  );
}
// Android Back: close what is open first, then move the app to the background without
// destroying the page, so a running session and a typed intention stay as they are.
// On phones the page is split into three tabs; wider windows keep showing everything.
const TABS = {
  foco: ['dayIntro', 'timerCard', 'focusPlanner', 'foldCalendar'],
  cidade: ['cityCard', 'foldNeighbors'],
  colecao: ['collectionSection', 'foldAlbum', 'foldStories', 'japanPack', 'appFooter']
};
const TAB_BUTTONS = { foco: 'tabFoco', cidade: 'tabCidade', colecao: 'tabColecao' };
let currentTab;
function openTab(name) {
  if (name === currentTab) return window.scrollTo({ top: 0, behavior: 'smooth' });
  currentTab = name;
  for (const [tab, ids] of Object.entries(TABS)) {
    for (const id of ids) $(id).classList.toggle('off-tab', tab !== name);
    $(TAB_BUTTONS[tab]).setAttribute('aria-current', tab === name ? 'page' : 'false');
  }
  if (name === 'cidade') $('tabCidadeNew').hidden = true;
  setPan(false);
  window.scrollTo({ top: 0 });
}
// Secondary sections start folded on phones; each row says enough to skip opening it.
const FOLDS = ['foldTasks', 'foldWeek', 'foldCalendar', 'foldPlaces', 'foldNeighbors', 'foldAlbum', 'foldStories'];
const phoneLayout = window.matchMedia?.('(max-width: 900px)');
function layoutFolds() {
  for (const id of FOLDS) $(id).open = !phoneLayout?.matches;
}
layoutFolds();
phoneLayout?.addEventListener('change', layoutFolds);
function renderFolds() {
  const life = saved.life,
    waiting = (life?.tasks || []).filter(t => t.done < t.target).length,
    streak = streakDays();
  $('foldTasksHint').textContent = waiting ? count(waiting, 'tarefa na fila', 'tarefas na fila') : 'Nada na fila';
  $('foldCalendarHint').textContent = streak ? count(streak, 'dia seguido', 'dias seguidos') : 'Seu ano em um quadro';
  $('foldPlacesHint').textContent = count(saved.buildings, 'construção', 'construções');
  $('foldNeighborsHint').textContent = life?.neighbors?.active ? 'Um pedido em andamento' : $('neighborCount').textContent;
  $('foldAlbumHint').textContent = $('albumCount').textContent;
  $('foldStoriesHint').textContent = $('challengeCount').textContent;
}
for (const [tab, id] of Object.entries(TAB_BUTTONS)) $(id).onclick = () => openTab(tab);
function handleBack() {
  if ($('confirm').open) return $('confirm').close();
  if ($('exactOffer').open) return $('exactOffer').close();
  if ($('privacy').open) return $('privacy').close();
  if ($('cloudChoice').open) return keepDeviceCity();
  if ($('account').open) return $('account').close();
  if ($('welcome').open) return native?.App?.minimizeApp().catch(() => {});
  if ($('restoreConfirm').open) {
    pendingRestore = null;
    return $('restoreConfirm').close();
  }
  if (camera.pan) return setPan(false);
  if ($('mapDialog').open) return toggleMapDialog();
  if (editorOpen) {
    editorOpen = false;
    editorHistory.clear();
    renderCity();
    return $('editorToggle').focus();
  }
  if (window.scrollY > 0) return window.scrollTo({ top: 0, behavior: 'smooth' });
  if (currentTab !== 'foco') return openTab('foco');
  native?.App?.minimizeApp().catch(() => {});
}
function setupNative() {
  const N = native?.LocalNotifications;
  if (N) {
    N.createChannel({
      id: 'pomocity-sessao',
      name: 'Fim das sessões',
      description: 'Avisa quando um foco ou uma pausa termina.',
      importance: 4,
      sound: 'pomocity_chime.wav',
      vibration: true
    }).catch(() => {});
    N.createChannel({
      id: 'pomocity-silencioso',
      name: 'Fim das sessões (sem som)',
      description: 'Usado quando o som do PomoCity está desligado.',
      importance: 2
    }).catch(() => {});
    // The answer may change in the Android settings while the app is closed.
    Promise.resolve(N.checkPermissions?.()).then(
      r => {
        if (r) notificationsAllowed = r.display === 'granted';
        checkExactAlerts();
      },
      () => checkExactAlerts()
    );
  }
  native?.App?.addListener('backButton', handleBack);
  const S = native?.SessionNotification;
  if (S) {
    S.addListener('abandonRequested', requestAbandon);
    S.takeAbandonRequest().then(r => r?.requested && requestAbandon(), () => {});
    // Restores the countdown after a reboot or if Android dropped it; hides a stale one.
    if (session) showSessionNotice();
    else hideSessionNotice();
  }
  renderExactAlerts();
}
function onVisible() {
  if (nativeRestoring) return;
  tick();
  if (document.visibilityState !== 'visible') return;
  checkExactAlerts();
  if (account && Date.now() - lastCloudCheck > 60000) syncCloud({ full: true });
  if (missedMessage) {
    showToast(missedMessage);
    missedMessage = '';
    clearNativeAlert();
  }
}
function adopt(s) {
  session = null;
  setMode(s.mode);
  duration = s.minutes;
  $('duration').value = duration;
  session = s;
  schedule();
}
function sync() {
  const s = load();
  if (!s) return;
  const prev = session,
    n = saved.buildings;
  saved = s;
  session = null;
  if (s.session) {
    if (prev && prev.end === s.session.end && prev.mode === s.session.mode) session = s.session;
    else adopt(s.session);
  } else if (prev && Date.now() >= prev.end) setMode(prev.mode === 'focus' ? 'break' : 'focus');
  if (saved.buildings !== n) district = Math.floor(Math.max(0, saved.buildings - 1) / 16);
  renderCity();
  renderTimer();
}
function start() {
  if (nativeRestoring) return { started: false };
  sync();
  if (session) return { started: false };
  const plan = cleanPlan(draftPlan, saved);
  if (mode === 'focus' && !plan) {
    showToast('Escolha uma construção de nível 1 ou 2 para melhorar.');
    return { started: false };
  }
  session = { mode, minutes: duration, end: Date.now() + duration * 60000 };
  if (mode === 'focus' && saved.life?.neighbors?.active) session.requestId = saved.life.neighbors.active.id;
  if (mode === 'focus' && (plan.action === 'upgrade' || plan.task || plan.objective !== 'aurora')) session.plan = plan;
  persist();
  schedule();
  scheduleNativeAlert();
  renderCity();
  renderTimer();
  return { started: true, mode, minutes: duration };
}
function tick() {
  if (nativeRestoring) return;
  if (session && Date.now() >= session.end) sync();
  if (session && Date.now() >= session.end) {
    const done = session;
    let msg =
      done.mode === 'focus'
        ? 'Sessão concluída! Uma nova construção chegou à sua cidade.'
        : 'Pausa concluída. Pronto para construir de novo?';
    session = null;
    if (done.mode === 'focus') {
      const upgrade = done.plan?.action === 'upgrade';
      const neighborMessage = advanceNeighborRequest(done);
      recordFocus(done, saved.buildings);
      if (!upgrade) saved.buildings++;
      else msg = 'Sessão concluída! ' + buildingName(done.plan.target) + ' chegou ao nível ' + (plotInfo(done.plan.target).improvements + 1) + '.';
      draftPlan.task = '';
      delete draftPlan.taskId;
      if (upgrade && plotInfo(done.plan.target).improvements >= 2) {
        draftPlan.action = 'build';
        draftPlan.target = null;
      }
      saved.minutes += done.minutes;
      // Credit the day the session ended, even if the page only notices after a reload.
      const day = dayKey(done.end);
      saved.days[day] = (saved.days[day] || 0) + 1;
      for (const old of Object.keys(saved.days).sort().slice(0, -HISTORY_DAYS))
        delete saved.days[old];
      if (saved.days[day] === saved.goal && day === dayKey(Date.now()))
        msg = 'Sessão concluída! Meta do dia alcançada.';
      if (neighborMessage) { msg = neighborMessage; $('neighborStatus').textContent = neighborMessage; }
      if (done.plan) viewObjective = done.plan.objective;
      district = Math.floor(Math.max(0, saved.buildings - 1) / 16);
      renderCity();
      if (!upgrade) $('map').querySelector?.('[data-plot="' + (saved.buildings - 1) + '"]')
        ?.classList.add('new-arrival');
      $('tabCidadeNew').hidden = currentTab === 'cidade';
    }
    showToast(msg);
    persist();
    notify(msg);
    hideSessionNotice();
    if (document.visibilityState === 'visible') clearNativeAlert();
    else missedMessage = msg;
    setMode(done.mode === 'focus' ? 'break' : 'focus');
  }
  if (dayKey(Date.now()) !== shownDay) renderDay();
  renderAppearance();
  renderTimer();
}
// --- Account and cloud save -------------------------------------------------------------------
// Email/password accounts on Supabase through its REST API (no SDK; see supabase/schema.sql and
// dist/cloud-config.js). The cloud keeps one city per account in the backup's data shape, never
// the running session. Sync is automatic: a device with more focus minutes uploads; when the
// account has more, the person chooses; an empty device adopts the account's city silently.
const CLOUD =
    window.POMOCITY_CLOUD?.url && window.POMOCITY_CLOUD?.key ? window.POMOCITY_CLOUD : null,
  ACCOUNT_KEY = 'cidade-em-foco-conta',
  CLOUD_ERRORS = {
    invalid_credentials: 'E-mail ou senha incorretos.',
    user_already_exists: 'Já existe uma conta com este e-mail. Entre com sua senha.',
    email_exists: 'Já existe uma conta com este e-mail. Entre com sua senha.',
    email_not_confirmed: 'Confirme seu e-mail com o código que enviamos.',
    weak_password: 'Use uma senha com pelo menos 6 caracteres.',
    otp_expired: 'Código inválido ou expirado. Peça um novo.',
    over_email_send_rate_limit: 'Muitos e-mails enviados. Espere alguns minutos e tente de novo.',
    over_request_rate_limit: 'Muitas tentativas. Espere um pouco e tente de novo.',
    validation_failed: 'Confira o e-mail e a senha.'
  },
  ACCOUNT_VIEWS = {
    signin: {
      title: 'Entrar na sua conta',
      intro: 'Guarde sua cidade na nuvem e continue de onde parou em outro celular.',
      fields: ['email', 'password'],
      submit: 'Entrar',
      links: [['signup', 'Criar conta'], ['forgot', 'Esqueci a senha']]
    },
    signup: {
      title: 'Criar conta',
      intro:
        'Vamos enviar um código para confirmar seu e-mail. Guardamos o e-mail e a sua cidade só para sincronizar, e você pode excluir a conta quando quiser.',
      fields: ['email', 'password'],
      submit: 'Criar conta',
      links: [['signin', 'Já tenho conta']]
    },
    confirm: {
      title: 'Confirme seu e-mail',
      intro: () => 'Enviamos um código para ' + accountEmail + '. Digite-o abaixo.',
      fields: ['code'],
      submit: 'Confirmar',
      links: [['resend', 'Reenviar código'], ['signin', 'Voltar']]
    },
    forgot: {
      title: 'Esqueci a senha',
      intro: 'Enviaremos um código para você criar uma nova senha.',
      fields: ['email'],
      submit: 'Enviar código',
      links: [['signin', 'Voltar']]
    },
    reset: {
      title: 'Nova senha',
      intro: () => 'Digite o código enviado para ' + accountEmail + ' e a nova senha.',
      fields: ['code', 'password'],
      submit: 'Salvar nova senha',
      links: [['signin', 'Voltar']]
    },
    profile: {
      title: 'Sua conta',
      intro: () => 'Conectado como ' + account.email + '. Sua cidade é salva na nuvem automaticamente.',
      fields: [],
      submit: 'Sincronizar agora',
      links: [['signout', 'Sair da conta'], ['delete', 'Excluir conta']]
    },
    delete: {
      title: 'Excluir conta?',
      intro:
        'Sua conta e a cidade guardada na nuvem serão apagadas para sempre. A cidade deste aparelho continua aqui.',
      fields: [],
      submit: 'Excluir definitivamente',
      links: [['profile', 'Cancelar']]
    }
  };
let account = loadAccount(),
  accountView = account ? 'profile' : 'signin',
  accountEmail = account?.email || '',
  accountBusy = false,
  cloudSyncing = false,
  cloudTimer,
  lastCloudJson = '',
  lastCloudCheck = 0,
  accountLinkTargets = [],
  pendingCloud = null;
function loadAccount() {
  try {
    const a = JSON.parse(localStorage.getItem(ACCOUNT_KEY));
    return a && typeof a.refresh === 'string' && typeof a.userId === 'string' ? a : null;
  } catch {
    return null;
  }
}
function saveAccount(a) {
  account = a;
  try {
    if (a) localStorage.setItem(ACCOUNT_KEY, JSON.stringify(a));
    else localStorage.removeItem(ACCOUNT_KEY);
  } catch {}
}
function accountFrom(data) {
  return {
    email: data.user?.email || accountEmail,
    userId: data.user?.id || account?.userId,
    access: data.access_token,
    refresh: data.refresh_token,
    expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000
  };
}
function cloudError(message, status, code) {
  return Object.assign(new Error(message), { status, code });
}
async function cloudRequest(path, { method = 'GET', body, auth = false, prefer } = {}) {
  const headers = { apikey: CLOUD.key, 'Content-Type': 'application/json' };
  if (auth) headers.Authorization = 'Bearer ' + (await accessToken());
  if (prefer) headers.Prefer = prefer;
  let response;
  try {
    response = await fetch(CLOUD.url.replace(/\/+$/, '') + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw cloudError('Sem conexão. Tente de novo quando estiver online.', 0);
  }
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {}
  if (!response.ok) {
    const code = data?.error_code || data?.code;
    throw cloudError(
      CLOUD_ERRORS[code] ||
        (response.status === 429
          ? CLOUD_ERRORS.over_request_rate_limit
          : 'Não foi possível falar com a nuvem agora. Tente de novo.'),
      response.status,
      code
    );
  }
  return data;
}
// Refreshes the access token a minute before it expires; a refused refresh signs out locally.
async function accessToken() {
  if (!account) throw cloudError('Entre na sua conta para sincronizar.', 401);
  if (Date.now() < account.expiresAt - 60000) return account.access;
  try {
    const data = await cloudRequest('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: { refresh_token: account.refresh }
    });
    saveAccount(accountFrom(data));
    return account.access;
  } catch (error) {
    if (error.status >= 400 && error.status < 500) {
      saveAccount(null);
      accountView = 'signin';
      renderAccount();
      throw cloudError('Sua sessão expirou. Entre de novo.', 401);
    }
    throw error;
  }
}
// Key-sorted JSON: the database reorders object keys, so plain strings would never match.
function stableJson(value) {
  if (Array.isArray(value)) return '[' + value.map(stableJson).join(',') + ']';
  if (value && typeof value === 'object')
    return (
      '{' +
      Object.keys(value)
        .filter(k => value[k] !== undefined)
        .sort()
        .map(k => JSON.stringify(k) + ':' + stableJson(value[k]))
        .join(',') +
      '}'
    );
  return JSON.stringify(value);
}
function cityData(s = saved) {
  const { buildings, minutes, days, goal, catalogStart, expansionStart, life } = s;
  return { buildings, minutes, days, goal, catalogStart, expansionStart, life };
}
// A cloud city passes the same validation as a backup; anything else counts as absent.
function cleanCloud(data) {
  if (!data || typeof data !== 'object') return null;
  const city = cleanSave({ ...data, session: null });
  return city && cityData(city);
}
function progress(city) {
  return city.minutes * 1000 + city.buildings;
}
function describeCity(city) {
  return count(city.buildings, 'construção', 'construções') + ' e ' + formatMinutes(city.minutes) + ' de foco';
}
function pushCity(city) {
  return cloudRequest('/rest/v1/cities?on_conflict=user_id', {
    method: 'POST',
    auth: true,
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: {
      user_id: account.userId,
      data: city,
      buildings: city.buildings,
      minutes: Math.floor(city.minutes),
      updated_at: new Date(Date.now()).toISOString()
    }
  });
}
function setCloudStatus(text) {
  $('cloudStatus').textContent = text;
}
function scheduleCloudSync() {
  if (!CLOUD || !account) return;
  clearTimeout(cloudTimer);
  cloudTimer = setTimeout(() => syncCloud(), 3000);
}
// full: also downloads, to notice progress made on another device. Saves on this device only
// upload when the city changed since the last sync.
async function syncCloud({ full = false } = {}) {
  if (!CLOUD || !account || cloudSyncing) return;
  sync();
  const local = cityData(),
    localJson = stableJson(local);
  if (!full && localJson === lastCloudJson) return;
  cloudSyncing = true;
  setCloudStatus('Sincronizando…');
  try {
    if (full) {
      lastCloudCheck = Date.now();
      const rows = await cloudRequest('/rest/v1/cities?select=data&user_id=eq.' + account.userId, {
        auth: true
      });
      const remote = cleanCloud(rows?.[0]?.data);
      if (remote && stableJson(remote) !== localJson) {
        const empty = saved.buildings === 0 && saved.minutes === 0;
        if (empty && !session) {
          lastCloudJson = stableJson(remote);
          adoptCity(remote);
          setCloudStatus('Cidade da conta carregada neste aparelho.');
          showToast('Sua cidade da conta chegou: ' + describeCity(remote) + '.');
          return;
        }
        if (progress(remote) > progress(local)) {
          offerCloudCity(remote);
          setCloudStatus('A conta tem mais progresso. Escolha qual cidade usar.');
          return;
        }
      }
      if (remote && stableJson(remote) === localJson) {
        lastCloudJson = localJson;
        setCloudStatus('Sincronizado às ' + clockTime());
        return;
      }
    }
    await pushCity(local);
    lastCloudJson = localJson;
    setCloudStatus('Sincronizado às ' + clockTime());
  } catch (error) {
    setCloudStatus(
      error.status === 0 ? 'Sem conexão: sincroniza quando a internet voltar.' : error.message
    );
  } finally {
    cloudSyncing = false;
    renderAccount();
  }
}
function clockTime() {
  return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(
    new Date(Date.now())
  );
}
function offerCloudCity(remote) {
  pendingCloud = remote;
  $('cloudSummary').textContent =
    'Sua conta tem uma cidade com ' + describeCity(remote) + '. Este aparelho tem ' +
    describeCity(saved) + '. A cidade escolhida substitui a outra.';
  if (!$('cloudChoice').open) $('cloudChoice').showModal();
}
// Replaces the whole city (backup restore and cloud adoption). Callers refuse a running session.
function adoptCity(city) {
  saved = { ...city, session: null };
  editorOpen = false;
  editorHistory.clear();
  viewObjective = 'all';
  storyIndex = null;
  draftPlan = { objective: 'aurora', task: '', action: 'build', target: null };
  saveUi();
  district = Math.floor(Math.max(0, saved.buildings - 1) / 16);
  persist();
  renderCity();
  renderTimer();
}
function useCloudCity() {
  $('cloudChoice').close();
  const remote = pendingCloud;
  pendingCloud = null;
  if (!remote) return;
  sync();
  if (session) return showToast('Termine ou abandone a sessão atual antes de trocar de cidade.');
  lastCloudJson = stableJson(remote);
  adoptCity(remote);
  setCloudStatus('Sincronizado às ' + clockTime());
  showToast('Cidade da conta carregada: ' + describeCity(remote) + '.');
}
function keepDeviceCity() {
  $('cloudChoice').close();
  pendingCloud = null;
  lastCloudJson = '';
  syncCloud();
}
function setAccountMessage(text, error = false) {
  $('accountMessage').textContent = text;
  $('accountMessage').classList.toggle('error', error);
}
function renderAccount() {
  $('accountButton').hidden = !CLOUD;
  $('accountButton').textContent = account ? 'Conta' : 'Entrar';
  $('accountButton').setAttribute('aria-label', account ? 'Sua conta: ' + account.email : 'Entrar ou criar conta');
  if (!account && (accountView === 'profile' || accountView === 'delete')) accountView = 'signin';
  const view = ACCOUNT_VIEWS[accountView];
  $('accountTitle').textContent = view.title;
  $('accountIntro').textContent = typeof view.intro === 'function' ? view.intro() : view.intro;
  $('accountEmailField').hidden = !view.fields.includes('email');
  $('accountPasswordField').hidden = !view.fields.includes('password');
  $('accountCodeField').hidden = !view.fields.includes('code');
  const newPassword = accountView === 'signup' || accountView === 'reset';
  $('accountPasswordLabel').textContent = accountView === 'reset' ? 'Nova senha' : 'Senha';
  $('accountPassword').setAttribute('autocomplete', newPassword ? 'new-password' : 'current-password');
  $('cloudStatus').hidden = accountView !== 'profile';
  $('accountSubmit').textContent = accountBusy ? 'Aguarde…' : view.submit;
  $('accountSubmit').disabled = accountBusy;
  $('accountSubmit').classList.toggle('danger', accountView === 'delete');
  accountLinkTargets = view.links.map(([target]) => target);
  [$('accountLink1'), $('accountLink2')].forEach((link, i) => {
    link.hidden = !view.links[i];
    link.textContent = view.links[i]?.[1] || '';
  });
}
// Welcome screen before the first sign-in. Shown until the person signs in or chooses to continue
// without an account; the choice is kept outside the city schema.
const WELCOME_KEY = 'cidade-em-foco-boas-vindas';
function showWelcome() {
  let seen = true;
  try {
    seen = localStorage.getItem(WELCOME_KEY) === 'visto';
  } catch {}
  if (account || seen) return;
  const scene = [
    ['welcome-left', 'sobrado'],
    ['welcome-right', 'padaria'],
    ['welcome-front', 'casa']
  ].map(([place, id]) => {
    const spot = document.createElement('div'),
      art = document.createElement('div');
    spot.className = 'welcome-building ' + place;
    paintSprite(art, catalog.find(t => t.id === id));
    spot.append(art);
    return spot;
  });
  $('welcomeScene').replaceChildren(...scene);
  $('welcomeSignup').hidden = !CLOUD;
  $('welcomeSignin').hidden = !CLOUD;
  $('welcomeSkip').textContent = CLOUD ? 'Continuar sem conta' : 'Começar a construir';
  $('welcomeSkip').className = CLOUD ? 'link-button' : 'primary';
  $('welcomeStep3').textContent = CLOUD
    ? 'Guarde sua cidade na conta e continue em outro celular'
    : 'Sua cidade fica guardada neste aparelho';
  if (!$('welcome').open) $('welcome').showModal();
}
function closeWelcome() {
  try {
    localStorage.setItem(WELCOME_KEY, 'visto');
  } catch {}
  if ($('welcome').open) {
    $('welcome').close();
    $('start').focus();
  }
}
function openAccount(view) {
  accountView = account ? 'profile' : view || 'signin';
  setAccountMessage('');
  renderAccount();
  if (!$('account').open) $('account').showModal();
  if (account) syncCloud({ full: true });
}
async function accountAction(work) {
  if (accountBusy) return;
  accountBusy = true;
  setAccountMessage('');
  renderAccount();
  try {
    await work();
  } catch (error) {
    setAccountMessage(error.message, true);
  } finally {
    accountBusy = false;
    renderAccount();
  }
}
function signedIn(data) {
  saveAccount(accountFrom(data));
  closeWelcome();
  $('accountPassword').value = '';
  $('accountCode').value = '';
  accountView = 'profile';
  lastCloudJson = '';
  setAccountMessage('Conta conectada.');
  renderAccount();
  return syncCloud({ full: true });
}
function accountFields() {
  accountEmail = $('accountEmail').value.trim().toLowerCase() || accountEmail;
  return { email: accountEmail, password: $('accountPassword').value, token: $('accountCode').value.trim() };
}
function submitAccount() {
  const { email, password, token } = accountFields();
  const needs = ACCOUNT_VIEWS[accountView].fields;
  if (needs.includes('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return setAccountMessage('Digite um e-mail válido.', true);
  if (needs.includes('password') && password.length < (accountView === 'signin' ? 1 : 6))
    return setAccountMessage(
      accountView === 'signin' ? 'Digite sua senha.' : CLOUD_ERRORS.weak_password,
      true
    );
  if (needs.includes('code') && !/^\d{6,10}$/.test(token))
    return setAccountMessage('Digite o código de 6 dígitos do e-mail.', true);
  return accountAction(async () => {
    if (accountView === 'signin') {
      const data = await cloudRequest('/auth/v1/token?grant_type=password', {
        method: 'POST',
        body: { email, password }
      });
      return signedIn(data);
    }
    if (accountView === 'signup') {
      const data = await cloudRequest('/auth/v1/signup', { method: 'POST', body: { email, password } });
      if (data?.access_token) return signedIn(data);
      accountView = 'confirm';
      return setAccountMessage('Código enviado. Confira também a caixa de spam.');
    }
    if (accountView === 'confirm') {
      const data = await cloudRequest('/auth/v1/verify', {
        method: 'POST',
        body: { type: 'signup', email, token }
      });
      return signedIn(data);
    }
    if (accountView === 'forgot') {
      await cloudRequest('/auth/v1/recover', { method: 'POST', body: { email } });
      accountView = 'reset';
      return setAccountMessage('Se existir uma conta com este e-mail, o código chegará em instantes.');
    }
    if (accountView === 'reset') {
      const data = await cloudRequest('/auth/v1/verify', {
        method: 'POST',
        body: { type: 'recovery', email, token }
      });
      saveAccount(accountFrom(data));
      await cloudRequest('/auth/v1/user', { method: 'PUT', auth: true, body: { password } });
      await signedIn({ ...data, access_token: account.access, refresh_token: account.refresh });
      return setAccountMessage('Senha alterada. Conta conectada.');
    }
    if (accountView === 'profile') return syncCloud({ full: true });
    if (accountView === 'delete') {
      await cloudRequest('/rest/v1/rpc/delete_my_account', { method: 'POST', auth: true, body: {} });
      saveAccount(null);
      lastCloudJson = '';
      accountView = 'signin';
      $('account').close();
      showToast('Conta excluída. Sua cidade continua neste aparelho.');
    }
  });
}
function accountLink(target) {
  setAccountMessage('');
  if (target === 'resend')
    return accountAction(async () => {
      await cloudRequest('/auth/v1/resend', { method: 'POST', body: { type: 'signup', email: accountEmail } });
      setAccountMessage('Enviamos um novo código.');
    });
  if (target === 'signout')
    return accountAction(async () => {
      // The server-side logout is best effort; this device forgets the account either way.
      await cloudRequest('/auth/v1/logout', { method: 'POST', auth: true }).catch(() => {});
      saveAccount(null);
      lastCloudJson = '';
      accountView = 'signin';
      $('account').close();
      showToast('Você saiu da conta. Sua cidade continua neste aparelho.');
    });
  accountView = target;
  renderAccount();
}

// Backup file: { app, version, exportedAt, data: {buildings, minutes, days, goal} }.
// The running session is never exported or restored.
const BACKUP_APP = 'cidade-em-foco',
  BACKUP_VERSION = 1,
  INVALID_BACKUP = 'Este arquivo não é um backup válido do PomoCity.',
  BUSY_RESTORE = 'Termine ou abandone a sessão atual antes de restaurar um backup.';
let pendingRestore = null;
function exportBackup() {
  sync();
  const data = cityData();
  const backup = {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: new Date(Date.now()).toISOString(),
    data
  };
  const text = JSON.stringify(backup, null, 2),
    name = 'cidade-em-foco-backup-' + dayKey(Date.now()) + '.json';
  if (native?.Filesystem && native?.Share) return shareBackup(text, name, data.buildings);
  if (window.compartilharArquivo?.(text, name)) return;
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Backup baixado: ' + count(data.buildings, 'construção', 'construções') + '.');
}
// Writes the file to the app cache and opens Android's share sheet (Drive, e-mail, Files…).
function shareBackup(text, name, buildings) {
  return native.Filesystem.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' })
    .then(({ uri }) =>
      native.Share.share({
        title: 'Backup do PomoCity',
        text: 'Backup com ' + count(buildings, 'construção', 'construções') + '.',
        files: [uri],
        dialogTitle: 'Guardar o backup da cidade'
      })
    )
    .then(
      () => showToast('Backup pronto: ' + count(buildings, 'construção', 'construções') + '.'),
      error => {
        if (!/cancel/i.test(String(error?.message))) showToast('Não foi possível criar o backup agora.');
      }
    );
}
function prepareRestore(text) {
  let backup = null,
    exportedAt = NaN;
  try {
    const b = JSON.parse(text),
      d = b?.data;
    if (b?.app === BACKUP_APP && b.version === BACKUP_VERSION && d && typeof d === 'object') {
      backup = cleanSave({
        buildings: d.buildings,
        minutes: d.minutes,
        session: null,
        days: d.days,
        goal: d.goal,
        catalogStart: d.catalogStart,
        expansionStart: d.expansionStart,
        life: d.life
      });
      exportedAt = Date.parse(b.exportedAt);
    }
  } catch {}
  if (!backup) return showToast(INVALID_BACKUP);
  sync();
  if (session) return showToast(BUSY_RESTORE);
  pendingRestore = backup;
  const when = Number.isFinite(exportedAt)
    ? ', de ' +
      new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }).format(
        new Date(exportedAt)
      ) +
      ','
    : '';
  $('restoreSummary').textContent =
    'Sua cidade atual tem ' +
    count(saved.buildings, 'construção', 'construções') +
    ' e ' +
    formatMinutes(saved.minutes) +
    ' de foco. O backup' +
    when +
    ' tem ' +
    count(backup.buildings, 'construção', 'construções') +
    ' e ' +
    formatMinutes(backup.minutes) +
    '. A cidade atual será substituída.';
  $('restoreConfirm').showModal();
}
function applyRestore() {
  $('restoreConfirm').close();
  const backup = pendingRestore;
  pendingRestore = null;
  if (!backup) return;
  sync();
  // Another tab may have started a session while the dialog was open.
  if (session) return showToast(BUSY_RESTORE);
  adoptCity(backup);
  showToast('Backup restaurado: ' + count(saved.buildings, 'construção', 'construções') + '.');
}
$('exportBackup').onclick = exportBackup;
$('importBackup').onclick = () => $('backupFile').click();
$('backupFile').onchange = () => {
  const file = $('backupFile').files?.[0];
  $('backupFile').value = '';
  if (!file) return;
  if (file.size > 1e6) return showToast(INVALID_BACKUP);
  file.text().then(prepareRestore, () => showToast(INVALID_BACKUP));
};
$('restoreKeep').onclick = () => {
  pendingRestore = null;
  $('restoreConfirm').close();
};
$('restoreApply').onclick = applyRestore;
$('accountButton').onclick = () => openAccount();
$('welcomeSignup').onclick = () => openAccount('signup');
$('welcomeSignin').onclick = () => openAccount('signin');
$('welcomeSkip').onclick = closeWelcome;
// Escape must not skip the choice by accident; the buttons decide.
$('welcome').oncancel = event => event.preventDefault();
$('accountForm').onsubmit = event => {
  event.preventDefault();
  submitAccount();
};
$('accountLink1').onclick = () => accountLink(accountLinkTargets[0]);
$('accountLink2').onclick = () => accountLink(accountLinkTargets[1]);
$('accountClose').onclick = () => $('account').close();
$('cloudUse').onclick = useCloudCity;
$('cloudKeep').onclick = keepDeviceCity;
$('start').onclick = () => {
  prepareAlerts();
  if (!start().started) return;
  $('toast').hidden = true;
  // With the intention open the button sits below the clock: bring the countdown back.
  $('dial').scrollIntoView?.({ block: 'center', behavior: 'smooth' });
};
$('sound').onclick = toggleSound;
$('focusMode').onclick = () => setMode('focus');
$('breakMode').onclick = () => setMode('break');
$('duration').onchange = () => {
  duration = Number($('duration').value);
  saveUi();
  renderTimer();
};
$('cancel').onclick = () => $('confirm').showModal();
$('keep').onclick = () => $('confirm').close();
$('abandon').onclick = () => {
  sync();
  session = null;
  persist();
  cancelNativeAlert();
  $('confirm').close();
  renderCity();
  renderTimer();
  $('start').focus();
  showToast('Sessão abandonada. Você pode recomeçar quando quiser.');
};
$('previous').onclick = () => {
  district = Math.max(0, district - 1);
  renderCity();
};
$('next').onclick = () => {
  district = Math.min(Math.floor(visiblePlots().total / 16), district + 1);
  renderCity();
};
$('goal').onchange = () => {
  const goal = Number($('goal').value);
  sync();
  saved.goal = goal;
  persist();
  renderCity();
};
$('cityTitleSelect').onchange=()=>chooseCityTitle($('cityTitleSelect').value);
$('editorToggle').onclick=()=>{
  sync(); if(session)return;
  editorOpen=!editorOpen; editorHistory.clear();
  if(editorOpen)viewObjective='all';
  renderCity();
};
$('mapExpand').onclick = toggleMapDialog;
$('mapDialog').oncancel = event => {
  event.preventDefault();
  if (camera.pan) setPan(false);
  else if (buildingDrag || roadStroke) cancelMapGesture();
  else toggleMapDialog();
};
$('zoomIn').onclick = () => zoomMap(25);
$('zoomOut').onclick = () => zoomMap(-25);
$('mapReset').onclick = resetCamera;
$('mapPan').onclick = () => setPan(!camera.pan);
function canNavigate() {
  return camera.pan || ($('mapDialog').open && !editorOpen);
}

$('cityStage').onpointerdown = event => {
  if ((!canNavigate() && (editorOpen || event.pointerType !== 'mouse')) ||
      event.button !== 0 || event.target.closest('.map-toolbar') || camera.touches.size >= 2) return;
  stopGlide();
  measureCamera();
  $('cityStage').setPointerCapture(event.pointerId);
  camera.touches.set(event.pointerId, {
    x: event.clientX, y: event.clientY, time: event.timeStamp, vx: 0, vy: 0
  });
};
$('cityStage').onpointermove = event => {
  const point = camera.touches.get(event.pointerId);
  if (!point) return;
  const old = camera.touches.size === 2 && pinchGeometry();
  const dx = event.clientX - point.x, dy = event.clientY - point.y;
  const dt = Math.max(8, event.timeStamp - point.time || 16);
  point.x = event.clientX;
  point.y = event.clientY;
  point.time = event.timeStamp;
  if (old) {
    const next = pinchGeometry();
    scaleCamera(camera.zoom * next.span / old.span, old.x, old.y, next.x, next.y);
    return;
  }
  const speed = (previous, distance) =>
    Math.max(-2, Math.min(2, previous * 0.45 + distance / dt * 0.55));
  point.vx = speed(point.vx, dx);
  point.vy = speed(point.vy, dy);
  camera.home = false;
  camera.x += dx;
  camera.y += dy;
  paintCamera();
};
function endCameraPointer(event, coast) {
  const point = camera.touches.get(event.pointerId);
  if (!point) return;
  camera.touches.delete(event.pointerId);
  for (const other of camera.touches.values()) {
    other.vx = other.vy = 0;
    other.time = event.timeStamp;
  }
  if (coast && !camera.touches.size && event.timeStamp - point.time < 85)
    glideCamera(point.vx, point.vy);
}
$('cityStage').onpointerup = event => endCameraPointer(event, true);
$('cityStage').onpointercancel = $('cityStage').onlostpointercapture =
  event => endCameraPointer(event, false);
$('cityStage').onwheel = event => {
  if (!canNavigate() || event.ctrlKey || !event.deltaY || camera.touches.size) return;
  event.preventDefault();
  stopGlide();
  measureCamera();
  const delta = Math.max(-160, Math.min(160, event.deltaY * (event.deltaMode ? 32 : 1)));
  scaleCamera(camera.zoom * Math.exp(-delta / 600),
    event.clientX - camera.cx, event.clientY - camera.cy);
};
$('mapPan').onkeydown = event => {
  if (!camera.pan) return;
  const step = { ArrowLeft: [-32, 0], ArrowRight: [32, 0], ArrowUp: [0, -32], ArrowDown: [0, 32] };
  if (!Object.hasOwn(step, event.key)) return;
  event.preventDefault();
  stopGlide();
  camera.home = false;
  camera.x += step[event.key][0];
  camera.y += step[event.key][1];
  paintCamera();
};
function resizeCamera() {
  stopPan();
  measureCamera();
  if (camera.home) goHome();
  else paintCamera();
}
window.addEventListener('resize', resizeCamera);
if (window.ResizeObserver) new window.ResizeObserver(resizeCamera).observe($('cityStage'));
document.addEventListener('visibilitychange', stopPan);
window.addEventListener('blur', stopPan);
$('exactAlerts').onclick = allowExactAlerts;
$('exactLater').onclick = () => $('exactOffer').close();
$('privacyOpen').onclick = () => $('privacy').showModal();
$('privacyClose').onclick = () => $('privacy').close();
$('exactAllow').onclick = () => {
  $('exactOffer').close();
  return allowExactAlerts();
};
$('map').onpointermove = event => buildingDrag ? previewBuilding(event) : traceRoad(event);
$('map').onpointerup = event => buildingDrag ? finishBuildingDrag(event) : finishRoad(event);
$('map').onpointercancel = $('map').onlostpointercapture = event => {
  if ((buildingDrag || roadStroke)?.pointer === event.pointerId) cancelMapGesture();
};
window.addEventListener('blur', cancelMapGesture);
window.addEventListener('keydown', event => {
  if ($('mapDialog').open) return;
  if (event.key === 'Escape' && camera.pan) setPan(false);
  if (event.key === 'Escape' && buildingDrag) cancelMapGesture();
});
$('editorTool').onchange=()=>{setPan(false);editorTool=$('editorTool').value;$('editorStatus').textContent='';renderEditor();};
$('editorDecoration').onchange=()=>{editorDecoration=$('editorDecoration').value;};
$('editorBuilding').onchange=()=>{editorBuilding=Number($('editorBuilding').value);};
$('editorCell').onchange=()=>{editorCell=Number($('editorCell').value);renderEditableMap();};
$('editorApply').onclick=()=>applyEditorAction(Number($('editorCell').value));
$('editorUndo').onclick = () => replayEditorAction(false);
$('editorRedo').onclick = () => replayEditorAction(true);
Object.entries(OBJECTIVES).forEach(([id, name]) => {
  $('focusObjective').add(new Option(name, id));
  $('viewObjective').add(new Option(name, id));
});
$('queueForm').onsubmit = event => { event.preventDefault(); addTask(); };
Object.entries(OBJECTIVES).forEach(([id, name]) => $('queueObjective').add(new Option(name, id)));
$('weeklyGoal').onchange = () => {
  const goal = Number($('weeklyGoal').value);
  if (![5, 10, 15, 20].includes(goal)) return;
  sync(); ensureLife().weeklyGoal = goal; persist(); renderWeek();
};
$('focusTask').oninput = () => {
  if (session?.mode === 'focus') return;
  draftPlan.task = $('focusTask').value.slice(0, 80);
  delete draftPlan.taskId;
  saveUi();
};
$('focusObjective').onchange = () => {
  updatePlan();
  viewObjective = draftPlan.objective;
  district = Math.floor(saved.buildings / 16);
  renderCity();
};
$('sessionAction').onchange = () => { updatePlan(); renderCity(); };
$('upgradeTarget').onchange = () => { updatePlan(); renderCity(); };
$('viewObjective').onchange = () => {
  editorOpen=false; editorHistory.clear();
  viewObjective = $('viewObjective').value === 'all' ? 'all' : objectiveId($('viewObjective').value);
  district = 0;
  renderCity();
};
$('storyBuilding').onchange = () => {
  storyIndex = $('storyBuilding').value === '' ? null : Number($('storyBuilding').value);
  renderStory();
};
$('weather').onchange = () => {
  const value = $('weather').value;
  sync();
  if (WEATHER_CYCLE.includes(value)) ensureLife().weather = value;
  else if (saved.life) delete saved.life.weather;
  persist();
  renderAppearance();
};
$('lighting').onchange = () => {
  const value = $('lighting').value;
  sync();
  ensureLife().lighting = ['auto', 'day', 'night'].includes(value) ? value : 'auto';
  persist();
  renderAppearance();
};
$('cityMotion').onchange = () => {
  const value = $('cityMotion').checked;
  sync();
  ensureLife().motion = value;
  persist();
  renderAppearance();
  refreshTraffic();
};
// Google Play Billing through RevenueCat (@revenuecat/purchases-capacitor). It verifies
// purchases on its servers, so the app ships only the public SDK key from store-config.js.
const STORE = window.POMOCITY_STORE || {};
let storeProduct = null,
  storeReady = false,
  storeBusy = false,
  storeMessage = '';
function loadStoreOwned() {
  try {
    const value = JSON.parse(localStorage.getItem(STORE_KEY));
    return value?.[JAPAN_PACK] === true ? { [JAPAN_PACK]: true } : {};
  } catch {
    return {};
  }
}
function purchases() {
  return STORE.revenueCatKey && STORE.japanProduct ? native?.Purchases || null : null;
}
function applyCustomerInfo(info) {
  const active = !!info?.entitlements?.active?.[STORE.japanEntitlement || JAPAN_PACK];
  if (active === !!storeOwned[JAPAN_PACK]) return;
  storeOwned = active ? { [JAPAN_PACK]: true } : {};
  try {
    if (active) localStorage.setItem(STORE_KEY, JSON.stringify(storeOwned));
    else localStorage.removeItem(STORE_KEY);
  } catch {}
  renderCity();
}
async function initStore() {
  const P = purchases();
  if (!P) return renderStore();
  try {
    await P.configure({ apiKey: STORE.revenueCatKey });
    P.addCustomerInfoUpdateListener?.(applyCustomerInfo);
    applyCustomerInfo((await P.getCustomerInfo()).customerInfo);
    const { products } = await P.getProducts({ productIdentifiers: [STORE.japanProduct], type: 'NON_SUBSCRIPTION' });
    storeProduct = products?.find(p => p.identifier === STORE.japanProduct) || null;
    storeReady = true;
  } catch {
    storeMessage = 'A loja do Google Play não respondeu. Tente de novo mais tarde.';
  }
  renderStore();
}
function purchaseError(error) {
  const code = String(error?.code ?? '');
  if (code === '1' || error?.userCancelled) return 'Compra cancelada. Nada foi cobrado.';
  if (code === '20') return 'Pagamento pendente. O pacote é liberado assim que o Google Play confirmar.';
  return 'Não foi possível concluir a compra. Nada foi liberado; tente de novo.';
}
async function buyJapan() {
  const P = purchases();
  if (!P || !storeProduct || storeBusy || storeOwned[JAPAN_PACK]) return;
  storeBusy = true;
  storeMessage = 'Abrindo o Google Play…';
  renderStore();
  try {
    applyCustomerInfo((await P.purchaseStoreProduct({ product: storeProduct })).customerInfo);
    storeMessage = storeOwned[JAPAN_PACK]
      ? 'Pacote Japão liberado! Use o botão abaixo para escolher em qual bairro aplicar.'
      : 'Recebemos o pedido. O pacote é liberado assim que o Google Play confirmar o pagamento.';
  } catch (error) {
    storeMessage = purchaseError(error);
  }
  storeBusy = false;
  renderStore();
}
async function restorePurchases() {
  const P = purchases();
  if (!P || storeBusy) return;
  storeBusy = true;
  storeMessage = 'Procurando compras nesta conta do Google Play…';
  renderStore();
  try {
    applyCustomerInfo((await P.restorePurchases()).customerInfo);
    storeMessage = storeOwned[JAPAN_PACK] ? 'Compra restaurada. O Pacote Japão está liberado.' : 'Nenhuma compra encontrada nesta conta do Google Play.';
  } catch {
    storeMessage = 'Não foi possível consultar suas compras agora. Tente de novo mais tarde.';
  }
  storeBusy = false;
  renderStore();
}
function toggleJapanStyle() {
  if (!storeOwned[JAPAN_PACK]) return;
  sync();
  const life = ensureLife(),
    styles = { ...(life.styles || {}) };
  if (styles[district] === JAPAN_PACK) delete styles[district];
  else styles[district] = JAPAN_PACK;
  if (Object.keys(styles).length) life.styles = styles;
  else delete life.styles;
  persist();
  renderCity();
}
function renderStore() {
  const owned = !!storeOwned[JAPAN_PACK],
    page = 'Bairro ' + String(district + 1).padStart(2, '0');
  // Without a store key nobody can buy the pack, so the Android app does not show it.
  $('japanPack').hidden = !!native && !STORE.revenueCatKey && !owned;
  $('japanBadge').textContent = owned ? 'Comprado' : 'Pago';
  if (!$('japanGrid').children.length)
    $('japanGrid').replaceChildren(
      ...JAPAN.map((type, jp) => {
        const item = document.createElement('article'),
          art = document.createElement('div'),
          name = document.createElement('h3'),
          description = document.createElement('p');
        item.className = 'collection-item available';
        paintSprite(art, { ...type, jp });
        art.setAttribute('aria-hidden', 'true');
        name.textContent = type.name;
        description.textContent = type.description;
        item.append(art, name, description);
        return item;
      })
    );
  const P = purchases();
  $('japanBuy').hidden = owned;
  $('japanBuy').disabled = !P || !storeProduct || storeBusy;
  $('japanBuy').textContent = storeProduct
    ? 'Comprar por ' + storeProduct.priceString
    : !native
      ? 'Disponível no app Android'
      : P && !storeReady && !storeMessage
        ? 'Carregando a loja…'
        : 'Loja indisponível no momento';
  $('japanRestore').hidden = !P || owned;
  $('japanRestore').disabled = storeBusy;
  $('japanStyle').hidden = !owned;
  $('japanStyle').textContent = japanDistrict(district) ? 'Voltar o ' + page + ' ao estilo Aurora' : 'Usar o estilo japonês no ' + page;
  $('japanStyle').setAttribute('aria-pressed', String(japanDistrict(district)));
  $('japanMessage').textContent = storeMessage;
}
$('japanBuy').onclick = buyJapan;
$('japanRestore').onclick = restorePurchases;
$('japanStyle').onclick = toggleJapanStyle;
GOALS.forEach(v => $('goal').add(new Option(v + (v === 1 ? ' sessão' : ' sessões'), v)));
openTab('foco');
if (session) adopt(session);
else setMode(mode, duration);
renderSound();
renderCity();
renderAccount();
function startTicking() {
  tick();
  setInterval(tick, 500);
  if (account) syncCloud({ full: true });
}
// On Android the native copy is read first, so the first tick never awards from stale data.
if (native) {
  document.body.inert = nativeRestoring;
  renderTimer();
  restoreNative().then(() => {
    nativeRestoring = false;
    document.body.inert = false;
    setupNative();
    startTicking();
    showWelcome();
  });
} else {
  startTicking();
  showWelcome();
}
initStore();
document.addEventListener('visibilitychange', onVisible);
document.addEventListener('visibilitychange', refreshTraffic);
quietMotion?.addEventListener('change', refreshTraffic);
if (window.IntersectionObserver) {
  new window.IntersectionObserver(([entry]) => {
    trafficVisible = entry.isIntersecting;
    refreshTraffic();
  }).observe($('cityStage'));
}
window.addEventListener('online', () => account && syncCloud({ full: true }));
window.addEventListener('storage', e => {
  if (e.key === SOUND_KEY) {
    muted = e.newValue === 'off';
    renderSound();
  }
  if (e.key === KEY || e.key === null) sync();
  if (e.key === STORE_KEY || e.key === null) {
    storeOwned = loadStoreOwned();
    renderCity();
  }
});
if (document.modelContext?.registerTool) {
  const life = new AbortController();
  for (const tool of [
    {
      name: 'read_city_progress',
      description:
        'Ler construções, minutos de foco, sessões de hoje, meta diária, sequência de dias e sessão atual.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true },
      execute: () => ({
        buildings: saved.buildings,
        focusMinutes: saved.minutes,
        todaySessions: saved.days[dayKey(Date.now())] || 0,
        dailyGoal: saved.goal,
        streakDays: streakDays(),
        session
      })
    },
    {
      name: 'start_focus_session',
      description: 'Iniciar uma sessão de foco que ganha uma construção ao terminar.',
      inputSchema: {
        type: 'object',
        properties: { minutes: { type: 'integer', enum: DURATIONS.focus } },
        required: ['minutes'],
        additionalProperties: false
      },
      annotations: { readOnlyHint: false },
      execute: input => {
        if (!input || !DURATIONS.focus.includes(input.minutes)) throw new Error('Duração inválida');
        if (nativeRestoring) throw new Error('Aguarde a recuperação da sua cidade.');
        sync();
        if (session) throw new Error('Há uma sessão em andamento');
        draftPlan.action = 'build';
        draftPlan.target = null;
        setMode('focus');
        duration = input.minutes;
        $('duration').value = duration;
        return start();
      }
    }
  ]) {
    try {
      Promise.resolve(document.modelContext.registerTool(tool, { signal: life.signal })).catch(
        () => {}
      );
    } catch {}
  }
  window.addEventListener('pagehide', () => life.abort(), { once: true });
}




