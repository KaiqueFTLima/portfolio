// Só na versão pelo navegador: sem aviso agendado, a tela fica acesa para o som do fim tocar na hora.
(() => {
  'use strict';
  let trava = null;
  async function ajustar() {
    const focando = document.body.classList.contains('in-session') && document.visibilityState === 'visible';
    try {
      if (focando && !trava) {
        trava = await navigator.wakeLock.request('screen');
        trava.addEventListener('release', () => { trava = null; });
        if (!document.body.classList.contains('in-session')) ajustar();
      } else if (!focando && trava) await trava.release();
    } catch { trava = null; }
  }
  if (navigator.wakeLock) {
    new MutationObserver(ajustar).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', ajustar);
    ajustar();
  }
})();

// Backup: no celular, o menu de compartilhar tem "Salvar em Arquivos".
window.compartilharArquivo = (texto, nome) => {
  const dados = { files: [new File([texto], nome, { type: 'application/json' })] };
  if (!matchMedia('(pointer: coarse)').matches || !navigator.canShare?.(dados)) return false;
  navigator.share(dados).catch(() => {});
  return true;
};
