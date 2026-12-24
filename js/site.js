const $ = (seletor) => document.querySelector(seletor);
const raiz = document.documentElement;
const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');

// O que cada tema muda nos desenhos em canvas. O resto fica no CSS.
const TEMAS = {
  escuro: { barra: '#111111', claro: false, rede: { verde: [79, 214, 155], fio: '172,172,172', forca: 0.3, ponto: [134, 134, 134], fundo: 24 } },
  claro: { barra: '#f2f2f2', claro: true, rede: { verde: [10, 132, 84], fio: '70,70,70', forca: 0.42, ponto: [120, 120, 120], fundo: 231 } },
};
const tema = () => TEMAS[raiz.dataset.tema] || TEMAS.escuro;

// Animação ----------------------------------------------------------------
const anel = $('#anel'), anelContato = $('#anel-contato'), rede = $('#rede');
const desenharAnel = criarAnel(anel), desenharRede = criarRede(rede);

let tempo = 20, ultimo = 0;
const alvo = { x: 9, y: 9, giroX: 0, giroY: 0 }, agoraEm = { x: 9, y: 9, giroX: 0, giroY: 0 };
addEventListener('pointermove', (e) => {
  const x = e.clientX / innerWidth * 2 - 1, y = 1 - e.clientY / innerHeight * 2;
  Object.assign(alvo, { x, y, giroX: -y * 0.22, giroY: x * 0.28 });
  if (agoraEm.x === 9) Object.assign(agoraEm, { x, y });
});

const visivel = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };

// No contato o mesmo anel aparece ampliado, nascendo embaixo como um horizonte.
function copiarAnel() {
  const w = anelContato.clientWidth, h = anelContato.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
  if (!w || !anel.width) return;
  const W = Math.round(w * d), H = Math.round(h * d);
  if (anelContato.width !== W || anelContato.height !== H) { anelContato.width = W; anelContato.height = H; }
  const g = anelContato.getContext('2d'), k = w < 700 ? 1.5 : 1.2, larg = W * k, alt = larg * anel.height / anel.width;
  g.clearRect(0, 0, W, H);
  g.drawImage(anel, (W - larg) / 2, H - alt * (w < 700 ? 0.5 : 0.5), larg, alt);
}

function desenhar() {
  const contato = visivel(anelContato), t = tema();
  if (desenharAnel && (contato || visivel(anel))) {
    const balanco = { giroX: -0.42 + agoraEm.giroX + 0.1 * Math.sin(tempo * 0.17), giroY: agoraEm.giroY + 0.14 * Math.sin(tempo * 0.13) };
    desenharAnel({ tempo, ...balanco, mouseX: contato ? 9 : agoraEm.x, mouseY: contato ? 9 : agoraEm.y, claro: t.claro, qualidade });
    if (contato) copiarAnel();
  }
  if (visivel(rede)) desenharRede(tempo, t.rede, semMovimento.matches);
}
// Se o aparelho não acompanha, o anel usa menos pontos em vez de travar.
let qualidade = 1, medidos = 0, soma = 0;
function medir(ms) {
  if (qualidade <= 0.3 || ms > 400 || !visivel(anel)) return;
  soma += ms;
  if (++medidos < 40) return;
  if (soma / medidos > 24) qualidade = Math.max(0.3, qualidade * 0.6);
  medidos = soma = 0;
}

function quadro(agora) {
  if (ultimo) medir(agora - ultimo);
  tempo += Math.min(0.1, (agora - (ultimo || agora)) / 1000);
  ultimo = agora;
  for (const k in alvo) agoraEm[k] += (alvo[k] - agoraEm[k]) * 0.06;
  desenhar();
  if (!semMovimento.matches) requestAnimationFrame(quadro);
}
requestAnimationFrame(quadro);
semMovimento.addEventListener('change', () => { if (!semMovimento.matches) requestAnimationFrame(quadro); });
['resize', 'scroll'].forEach((ev) => addEventListener(ev, () => { if (semMovimento.matches) desenhar(); }, { passive: true }));

// Entradas ao rolar --------------------------------------------------------
if (!semMovimento.matches) {
  const olho = new IntersectionObserver((itens) => itens.forEach((item) => {
    if (item.isIntersecting) { item.target.classList.remove('fechado'); olho.unobserve(item.target); }
  }), { threshold: 0.25 });
  document.querySelectorAll('.anima').forEach((secao) => {
    if (secao.getBoundingClientRect().top > innerHeight * 0.75) { secao.classList.add('fechado'); olho.observe(secao); }
  });
}

// Topo e contato -----------------------------------------------------------
const marcarTopo = () => $('.topo').classList.toggle('rolou', scrollY > 40);
addEventListener('scroll', marcarTopo, { passive: true });
marcarTopo();
$('.copiar').addEventListener('click', async (e) => {
  const botao = e.currentTarget;
  try { await navigator.clipboard.writeText($('.email').textContent.trim()); botao.textContent = 'E-mail copiado'; }
  catch (erro) { getSelection().selectAllChildren($('.email')); botao.textContent = 'E-mail selecionado'; }
  setTimeout(() => { botao.textContent = 'Copiar e-mail'; }, 2200);
});

// Tema ---------------------------------------------------------------------
const pintarBarra = () => { $('meta[name="theme-color"]').content = tema().barra; };
$('.tema').addEventListener('click', () => {
  raiz.dataset.tema = raiz.dataset.tema === 'claro' ? 'escuro' : 'claro';
  try { localStorage.setItem('tema', raiz.dataset.tema); } catch (e) { /* navegação privada */ }
  pintarBarra();
  desenhar();
});
pintarBarra();
