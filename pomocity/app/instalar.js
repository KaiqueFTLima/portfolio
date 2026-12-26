// Versão pelo navegador: guarda o app para abrir sem internet e ensina a instalar.
(() => {
  'use strict';
  // Sem a barra final, a página fica fora do alcance do app instalado.
  if (!/\/(index\.html)?$/.test(location.pathname)) { location.replace(location.pathname + '/'); return; }
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  // Pede ao navegador para não descartar os dados quando faltar espaço.
  navigator.storage?.persist?.().catch(() => {});

  const instalado = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (instalado) return;

  function mostrar(texto, acao) {
    if (document.getElementById('instalar')) return;
    const caixa = document.createElement('dialog');
    caixa.id = 'instalar';
    caixa.setAttribute('aria-label', 'Instalar o app');
    const p = document.createElement('p');
    p.textContent = texto;
    const botoes = document.createElement('div');
    if (acao) {
      const b = document.createElement('button');
      b.textContent = 'Instalar';
      b.className = 'principal';
      b.onclick = () => { caixa.close(); acao(); };
      botoes.append(b);
    }
    const fechar = document.createElement('button');
    fechar.textContent = acao ? 'Agora não' : 'Entendi';
    fechar.onclick = () => caixa.close();
    botoes.append(fechar);
    caixa.append(p, botoes);
    // No iPhone os dados não passam para o app instalado, então este aviso vem antes de tudo.
    caixa.onclose = () => caixa.remove();
    document.body.append(caixa);
    caixa.showModal();
  }
  if (ios) addEventListener('load', () => mostrar('Para instalar, abra o menu Compartilhar do Safari e toque em “Adicionar à Tela de Início”. Instale antes de começar: o app instalado não recebe o que você fizer aqui.'));
  addEventListener('beforeinstallprompt', evento => {
    evento.preventDefault();
    mostrar('Instale para abrir em tela cheia e usar sem internet.', () => evento.prompt());
  });
})();
