// Seção "O que eu uso": colore os trechos de código e troca a tecnologia aberta.
(() => {
  const CHAVES = {
    delphi: 'procedure var begin end for in do if then raise',
    sql: 'SELECT TOP SUM AS FROM JOIN ON WHERE GROUP BY ORDER DESC DATEADD DAY GETDATE',
    go: 'func var if return nil',
    cs: 'var new',
    dart: 'int var while return',
    py: 'import as print',
    js: 'const while for of if continue',
  };
  const NOTA = { sql: '--[^\\n]*', py: '#[^\\n]*' };
  const seguro = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

  document.querySelectorAll('pre[data-lingua]').forEach((pre) => {
    const lingua = pre.dataset.lingua, chaves = new Set(CHAVES[lingua].split(' '));
    const partes = new RegExp(`(${NOTA[lingua] || '//[^\\n]*'})|("[^"\\n]*"|'[^'\\n]*')|\\b(\\d+)\\b|([A-Za-zÀ-ú_]\\w*)`, 'g');
    const colorir = (linha) => {
      let html = '', fim = 0;
      for (const m of linha.matchAll(partes)) {
        const classe = m[1] ? 'nota' : m[2] ? 'texto-cod' : m[3] ? 'numero' : chaves.has(m[4]) ? 'chave' : '';
        html += seguro(linha.slice(fim, m.index)) + (classe ? `<span class="${classe}">${seguro(m[0])}</span>` : seguro(m[0]));
        fim = m.index + m[0].length;
      }
      return html + seguro(linha.slice(fim));
    };
    pre.innerHTML = pre.textContent.split('\n').map((l, i) => `<span data-n="${i + 1}" style="--l:${i}">${colorir(l) || ' '}</span>`).join('');
  });

  const itens = [...document.querySelectorAll('.lista-uso li')], largo = matchMedia('(min-width: 861px)');
  function abrir(item) {
    itens.forEach((i) => {
      i.classList.toggle('ativo', i === item);
      i.firstElementChild.setAttribute('aria-expanded', i === item);
    });
  }
  itens.forEach((item) => {
    const botao = item.firstElementChild;
    botao.addEventListener('click', () => {
      const topo = botao.getBoundingClientRect().top;
      abrir(!largo.matches && item.classList.contains('ativo') ? null : item);
      // No celular, o painel de cima fecha: mantém o nome tocado no mesmo lugar.
      if (!largo.matches) {
        const inicio = performance.now();
        const segurar = () => { scrollBy({ top: botao.getBoundingClientRect().top - topo, behavior: 'instant' }); if (performance.now() - inicio < 450) requestAnimationFrame(segurar); };
        segurar();
      }
    });
    botao.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && largo.matches) abrir(item); });
  });
  largo.addEventListener('change', () => { if (largo.matches && !document.querySelector('.lista-uso .ativo')) abrir(itens[0]); });
})();
