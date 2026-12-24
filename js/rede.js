// Rede de pontos em 3D, desenhada em canvas 2D. A "transmissão" sai de um ponto
// e avança uma ligação por vez, pela distância calculada em largura (BFS).
function criarRede(canvas) {
  const TOTAL = 74, ALCANCE = 0.46, INICIO = 30;
  const pontos = [], ligacoes = [];
  for (let i = 0; i < TOTAL; i++) {
    const y = 1 - 2 * (i + 0.5) / TOTAL, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    const k = 0.8 + 0.2 * Math.abs(Math.sin(i * 7.3));
    pontos.push([Math.cos(a) * r * k, y * k, Math.sin(a) * r * k]);
  }
  const longe = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (let i = 0; i < TOTAL; i++) {
    for (let j = i + 1; j < TOTAL; j++) if (longe(pontos[i], pontos[j]) < ALCANCE) ligacoes.push([i, j]);
  }
  const vizinhos = pontos.map((_, i) => ligacoes.filter((l) => l.includes(i)).map(([a, b]) => (a === i ? b : a)));
  let alcance = [], comeco = 0, ultimaTela = [];
  function comecarEm(origem) {
    const distancia = pontos.map(() => Infinity);
    const fila = [origem];
    distancia[origem] = 0;

    while (fila.length) {
      const atual = fila.shift();
      for (const v of vizinhos[atual]) {
        if (distancia[v] < Infinity) continue;
        distancia[v] = distancia[atual] + 1;
        fila.push(v);
      }
    }
    alcance = distancia;
  }
  comecarEm(INICIO);
  let agora = 0;
  // Quem toca em um ponto escolhe onde a transmissão começa.
  canvas.addEventListener('click', (e) => {
    let melhor = -1, menor = 44;
    ultimaTela.forEach(([x, y, fundo], i) => { const d = Math.hypot(x - e.offsetX, y - e.offsetY) - fundo * 6; if (d < menor) { menor = d; melhor = i; } });
    if (melhor < 0) return;
    comecarEm(melhor);
    comeco = agora - 0.75;
  });
  const limitar = (v) => Math.max(0, Math.min(1, v));

  return (segundos, cores, parado) => {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (!w) return;
    agora = segundos;
    const W = Math.round(w * d), H = Math.round(h * d);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const g = canvas.getContext('2d'), raio = Math.min(w, h) * 0.414;
    const giro = segundos * 0.195, cos = Math.cos(giro), sen = Math.sin(giro);
    const onda = parado ? 4 : ((segundos - comeco) * 1.33) % 12;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);

    const tela = pontos.map(([x, y, z]) => {
      const X = x * cos + z * sen, Z = -x * sen + z * cos;
      const Y = y * 0.95 - Z * 0.3, fundo = Z * 0.95 + y * 0.3, k = 2.8 / (2.8 - fundo);
      return [w / 2 + X * raio * k, h / 2 + Y * raio * k, fundo];
    });
    ultimaTela = tela;
    const aceso = (i) => limitar(onda - alcance[i]) * limitar(12 - onda);

    for (const [i, j] of ligacoes) {
      const perto = 0.28 + 0.36 * ((tela[i][2] + tela[j][2]) / 2 + 1), luz = Math.min(aceso(i), aceso(j));
      g.strokeStyle = luz > 0.02 ? `rgba(${cores.verde},${(0.25 + 0.75 * luz) * perto})` : `rgba(${cores.fio},${cores.forca * perto})`;
      g.lineWidth = 1 + luz * 1.4;
      g.beginPath(); g.moveTo(tela[i][0], tela[i][1]); g.lineTo(tela[j][0], tela[j][1]); g.stroke();
    }
    tela.map((p, i) => [p, i]).sort((a, b) => a[0][2] - b[0][2]).forEach(([p, i]) => {
      const perto = (p[2] + 1) / 2, luz = aceso(i);
      const cor = (luz > 0.02 ? cores.verde : cores.ponto).map((v) => Math.round(cores.fundo + (v - cores.fundo) * (0.4 + 0.6 * perto)));
      g.fillStyle = `rgb(${cor})`;
      g.beginPath(); g.arc(p[0], p[1], (3 + 5 * perto) * (1 + 0.45 * luz), 0, 7); g.fill();
    });
  };
}
