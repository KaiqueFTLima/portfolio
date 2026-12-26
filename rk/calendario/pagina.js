// Recebe a rotina depois do # do endereço, que o navegador não envia ao servidor.
(async () => {
  'use strict';
  const $ = id => document.getElementById(id);
  // Só as linhas que o RK escreve. Um link feito por outra pessoa não traz convites, anexos nem links escondidos.
  const LINHA = /^(BEGIN:(VCALENDAR|VEVENT|VALARM)|END:(VCALENDAR|VEVENT|VALARM)|VERSION:2\.0|PRODID:-\/\/RK\/\/Rotina\/\/PT|UID:rk-[\d-]+|DTSTAMP:\d{8}T\d{6}Z|SEQUENCE:\d+|(DTSTART|EXDATE):\d{8}T\d{6}|DURATION:PT15M|RRULE:FREQ=(DAILY|WEEKLY|MONTHLY)[A-Z0-9=;,-]*|SUMMARY:.{1,300}|DESCRIPTION:.{1,300}|ACTION:DISPLAY|TRIGGER:PT0S)$/;

  function ler() {
    const dados = location.hash.slice(1);
    if (!dados || dados.length > 400000) return null;
    try {
      const bytes = Uint8Array.from(atob(dados.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      const texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      const linhas = texto.replace(/\r\n /g, '').split('\r\n').filter(Boolean);
      return linhas[0] === 'BEGIN:VCALENDAR' && linhas.at(-1) === 'END:VCALENDAR' && linhas.every(l => LINHA.test(l)) ? { texto, linhas } : null;
    } catch { return null; }
  }

  const rotina = ler();
  if (!rotina) { $('erro').hidden = false; return; }

  let hora = '';
  for (const l of rotina.linhas) {
    if (l.startsWith('DTSTART:')) hora = l.slice(17, 19) + ':' + l.slice(19, 21);
    if (!l.startsWith('SUMMARY:')) continue;
    const li = document.createElement('li'), nome = document.createElement('span'), quando = document.createElement('span');
    nome.textContent = l.slice(8).replace(/\\(.)/g, '$1');
    quando.textContent = hora;
    li.append(nome, quando);
    $('lista').append(li);
  }

  const arquivo = URL.createObjectURL(new Blob([rotina.texto], { type: 'text/calendar;charset=utf-8' }));
  $('baixar').href = arquivo;
  $('baixar').download = 'rotina-rk.ics';
  $('abrir').href = arquivo;
  // O Calendário do iPhone abre melhor uma resposta de endereço comum. O service worker faz esse papel sem servidor.
  try {
    const registro = await navigator.serviceWorker.register('sw.js');
    const sw = registro.active || registro.waiting || registro.installing;
    if (sw.state !== 'activated') await new Promise((ok, falha) => {
      setTimeout(falha, 4000);
      sw.addEventListener('statechange', () => { if (sw.state === 'activated') ok(); });
    });
    if (!navigator.serviceWorker.controller) await new Promise((ok, falha) => {
      setTimeout(falha, 4000);
      navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true });
    });
    const cache = await caches.open('calendario-rk');
    await cache.put('rotina.ics', new Response(rotina.texto, { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="rotina-rk.ics"' } }));
    $('abrir').href = 'rotina.ics?' + Date.now();
  } catch { /* Sem service worker, o botão usa o arquivo direto. */ }
  $('pronto').hidden = false;
})();
