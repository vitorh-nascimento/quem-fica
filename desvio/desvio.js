/* Endereço antigo do Quem Fica (Vercel): leva pro novo, com o mesmo link de convite ou de jogo.
   Só para na tela quem tem dados salvos sem conta neste aparelho, ou quem abriu pelo ícone instalado. /?backup mostra o aviso de novo. */
(() => {
  const $ = id => document.getElementById(id), KEY = 'quemfica.v1', VISTO = 'quemfica.mudou';
  const novo = 'https://quem-fica.web.app' + location.pathname + location.search + location.hash;
  // apaga a cópia do app antigo guardada pra funcionar sem internet; os dados da pessoa ficam no localStorage e não são tocados
  if (window.caches) caches.keys().then(ks => ks.filter(k => k.startsWith('qf-')).forEach(k => caches.delete(k))).catch(() => {});

  let texto = null, tem = false, visto = false;
  try {
    texto = localStorage.getItem(KEY); visto = localStorage.getItem(VISTO) === '1';
    const d = JSON.parse(texto); tem = !!d && ['players', 'evs', 'h'].some(k => Array.isArray(d[k]) && d[k].length);
  } catch (e) { /* sem dados, ou o navegador não deixa ler */ }
  const pediu = new URLSearchParams(location.search).has('backup');
  const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  $('ir').href = novo;
  if (!instalado && (!tem || (visto && !pediu))) { location.replace(novo); return; }

  $('instalado').hidden = !instalado;
  $('dados').hidden = !tem;
  $('ir').className = tem ? '' : 'forte';
  $('ir').addEventListener('click', () => { try { localStorage.setItem(VISTO, '1'); } catch (e) {} });
  $('salvar').addEventListener('click', async () => {
    const h = new Date(), nome = `quemfica-backup-${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}.json`;
    const file = new File([texto], nome, { type: 'application/json' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'Backup do Quem Fica' });
      else {
        const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = nome; document.body.append(a); a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      }
      $('salvo').textContent = 'Backup salvo. Agora abra o endereço novo.';
      $('salvar').className = ''; $('ir').className = 'forte';
    } catch (e) { $('salvo').textContent = 'O backup não foi salvo. Tente de novo.'; }
  });
})();
