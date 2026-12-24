// Desenha o teclado e a impressora que aparecem nos aparelhos. Nada aqui se mexe.
(() => {
  // Largura de cada tecla, linha por linha
  const comuns = (n) => new Array(n).fill(1);
  const linhas = [comuns(13), comuns(13), [1.4, ...comuns(12)], [1.7, ...comuns(11)], [2.1, ...comuns(10), 2.1], [1, 1, 1, 5.4, 1, 1, 1]];
  document.querySelectorAll('.teclado').forEach((teclado) => {
    teclado.innerHTML = linhas.map((linha) => `<div>${linha.map((l) => `<i style="flex-grow:${l}"></i>`).join('')}</div>`).join('');
  });

  // Impressora: o vaso é uma pilha de elipses, uma por camada
  const CAMADAS = 48, base = 160, passo = 2.15;
  const raio = (i) => { const t = i / CAMADAS; return 34 + 17 * Math.sin(t * 5 + 0.35) - 5 * t; };
  document.querySelectorAll('.impressora').forEach((svg, n) => {
    const pronta = svg.classList.contains('pronta'), topo = pronta ? CAMADAS - 1 : 33, y = base - topo * passo, r = raio(topo);
    let html = `<defs><linearGradient id="fio${n}"><stop offset="0" stop-color="#0c4a33"/><stop offset=".3" stop-color="#2fa877"/><stop offset=".46" stop-color="#a5f0cf"/><stop offset=".62" stop-color="#2c9c6e"/><stop offset="1" stop-color="#093a28"/></linearGradient></defs>`;
    for (let i = -6; i <= 6; i++) html += `<line x1="${100 + i * 9}" y1="146" x2="${100 + i * 15}" y2="184" stroke="var(--linha)" stroke-width=".7"/>`;
    for (let i = 0; i <= 5; i++) { const y = 146 + 38 * (i / 5) ** 1.3, w = 54 + 36 * (y - 146) / 38; html += `<line x1="${100 - w}" x2="${100 + w}" y1="${y}" y2="${y}" stroke="var(--linha)" stroke-width=".7"/>`; }
    html += `<ellipse cx="100" cy="${base + 2}" rx="${raio(0) + 9}" ry="${(raio(0) + 9) * 0.24}" fill="#2fa877" opacity=".35"/>`;
    for (let i = 0; i <= topo; i++) html += `<ellipse cx="100" cy="${base - i * passo}" rx="${raio(i)}" ry="${raio(i) * 0.24}" fill="url(#fio${n})" stroke="#062d1e" stroke-opacity=".55" stroke-width=".55"/>`;
    html += `<ellipse cx="100" cy="${y}" rx="${r - 3.5}" ry="${(r - 3.5) * 0.24}" fill="#06291c" opacity=".8"/>`;
    if (!pronta) html += `<g transform="translate(${100 + r * 0.6} ${y + r * 0.19})"><rect x="-200" y="-34" width="400" height="5" rx="2" fill="#7d8284"/><rect x="-200" y="-33" width="400" height="1.2" fill="#c9cdcf"/><rect x="-13" y="-40" width="26" height="25" rx="3.500" fill="#2b2d2f" stroke="#6a6e70" stroke-width=".8"/><circle cx="0" cy="-28" r="6.500" fill="#101112" stroke="#5a5e60" stroke-width=".8"/><path d="M-7-15H7L2-3h-4z" fill="#b9bdbf"/><circle cx="0" cy="-1" r="2.600" fill="#d9ffee"/></g>`;
    svg.innerHTML = html;
    if (!pronta) svg.parentNode.style.setProperty('--feito', (topo + 1) / CAMADAS);
  });
})();
