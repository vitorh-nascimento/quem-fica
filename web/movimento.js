/* Quem Fica: animações e sons. O app chama QF_GESTO(nome, detalhe) depois de um toque, e aqui só sai o enfeite:
   se este arquivo não carregar, o app funciona igual.
   - Trocar de aba não anima de propósito: acontece o jogo todo.
   - Som só responde a um toque neste aparelho (ou ao fim do tempo). O que chega dos outros pela nuvem não faz barulho.
   - Quem pediu menos movimento no celular não vê animação; o som tem o próprio botão, no Placar. */
{
  const SAI = 'cubic-bezier(.23, 1, .32, 1)', $$ = s => [...document.querySelectorAll(s)];
  const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- som: gerado na hora, sem arquivo ---------- */
  const CHAVE = 'quemfica.som';
  let ligado = true, ctx = null;
  try { ligado = localStorage.getItem(CHAVE) !== '0'; } catch (e) { /* fica ligado */ }
  function audio() {
    // no iPhone: respeita o modo silencioso e não para a música que já está tocando
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* navegador antigo */ }
    ctx ||= new AudioContext();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return ctx;
  }
  /* uma nota: frequência, quando começa, quanto dura (s), volume, timbre e frequência final */
  function nota(f, em, dur, vol, tipo = 'triangle', fim = f) {
    const t = ctx.currentTime + em, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(fim, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  /* apito de juiz: um tom agudo que treme, por causa da bolinha */
  function apito(em, dur) {
    const t = ctx.currentTime + em, o = ctx.createOscillator(), bola = ctx.createOscillator(), treme = ctx.createGain(), g = ctx.createGain();
    o.frequency.value = 2250; bola.frequency.value = 38; treme.gain.value = 130;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.015);
    g.gain.setValueAtTime(0.09, t + dur - 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    bola.connect(treme); treme.connect(o.frequency); o.connect(g); g.connect(ctx.destination);
    for (const x of [o, bola]) { x.start(t); x.stop(t + dur + 0.02); }
  }
  const SOM = {
    ponto: s => { nota(s === 'a' ? 587 : 698, 0, 0.09, 0.16); nota(s === 'a' ? 784 : 932, 0.07, 0.16, 0.16); },
    autor: x => { if (x.vira) SOM.ponto(x.lado); nota(1047, x.vira ? 0.2 : 0, 0.14, 0.12); },
    menos: () => nota(440, 0, 0.16, 0.12, 'triangle', 294),
    fim: () => { apito(0, 0.16); apito(0.24, 0.16); apito(0.48, 0.5); },
    nova: () => { nota(260, 0, 0.05, 0.14, 'square', 120); nota(260, 0.09, 0.05, 0.14, 'square', 120); },
    sorteio: n => { for (let i = 0; i < Math.min(n, 12); i++) nota(520 + i * 40, i * 0.045, 0.05, 0.09); },
    moeda: () => { nota(1760, 0, 0.35, 0.07, 'sine'); nota(2640, 0, 0.3, 0.04, 'sine'); nota(1320, 0.86, 0.4, 0.08, 'sine'); nota(1980, 0.86, 0.3, 0.04, 'sine'); },
    presenca: () => nota(660, 0, 0.07, 0.1, 'triangle', 880),
    tempo: () => apito(0, 0.9),
  };
  function tocar(nome, x) {
    if (!ligado || !SOM[nome]) return;
    try { audio(); SOM[nome](x); } catch (e) { /* sem som, o aviso na tela continua */ }
  }

  /* ---------- movimento ---------- */
  let passou = 0; // se a tela foi redesenhada no meio, a animação continua de onde estava
  function anima(no, quadros, ms, mais) {
    if (!no || calmo()) return;
    const a = no.animate(quadros, { duration: ms, easing: SAI, fill: 'backwards', ...mais });
    if (passou) a.currentTime = passou;
  }
  /* a plaquinha do placar vira, como na logo */
  const vira = (no, deCima = true, atraso = 0) => anima(no, { transform: [`perspective(400px) rotateX(${deCima ? '' : '-'}80deg)`, 'perspective(400px) rotateX(0)'], transformOrigin: [deCima ? 'top' : 'bottom', deCima ? 'top' : 'bottom'], opacity: [0.2, 1] }, 320, { delay: atraso });
  const MOVE = {
    // o lado acende e a plaquinha vira
    ponto: s => {
      anima(document.querySelector(`.side.${s}`), { filter: ['brightness(1.6)', 'brightness(1)'] }, 520);
      vira(document.querySelector(`.side.${s} .big`));
      anima(document.querySelector(`.side.${s} .bola.troca`), { transform: [`translateX(${s === 'a' ? 40 : -40}px) rotate(${s === 'a' ? '' : '-'}200deg)`, 'none'], opacity: [0, 1] }, 420); // o saque mudou de lado
    },
    // quem fez: o nome sobe pelo lado do time e o botão da pessoa pulsa
    autor: x => {
      if (x.vira) MOVE.ponto(x.lado);
      anima(document.querySelector(`.pl[data-act="pl:${x.id}"]`), { transform: ['scale(1.08)', 'none'], boxShadow: ['0 0 0 4px #c8f43a', '0 0 0 0 #c8f43a00'] }, 900);
      const lado = document.querySelector(`.side.${x.lado}`);
      if (passou || calmo() || !lado || document.querySelector('#sheet.on')) return; // a folha de fim já está na frente
      const b = lado.getBoundingClientRect(), n = document.createElement('b');
      n.className = 'autor'; n.setAttribute('aria-hidden', 'true'); n.textContent = `${x.n} +${x.v}`;
      n.style.cssText = `left:${b.left + b.width / 2}px;top:${b.top + b.height / 2}px;max-width:${b.width - 12}px`;
      document.body.append(n);
      n.animate({ transform: ['translate(-50%, 40px) scale(.7)', 'translate(-50%, -50%) scale(1.08)', 'translate(-50%, -50%)', 'translate(-50%, -50%)', 'translate(-50%, -90px)'], opacity: [0, 1, 1, 1, 0], offset: [0, 0.18, 0.28, 0.75, 1] }, { duration: 1300, easing: 'ease-out' }).onfinish = () => n.remove();
    },
    menos: s => vira(document.querySelector(`.side.${s} .big`), false),
    nova: () => $$('.side .big').forEach((n, i) => vira(n, true, i * 90)),
    presenca: id => anima(document.querySelector(`.check.on[data-act="pres:${id}"]`), { transform: ['scale(.7)', 'scale(1.12)', 'none'] }, 260),
    fim: () => {
      anima(document.querySelector('#sheet h3'), { transform: ['scale(.9)', 'none'], opacity: [0, 1] }, 360, { delay: 60 });
      $$('#sheet .rot2 > .rr').forEach((n, i) => anima(n, { transform: ['translateY(16px)', 'none'], opacity: [0, 1] }, 360, { delay: 140 + i * 70 }));
    },
    // cada nome chega pelo lado do seu time, um de cada vez
    sorteio: () => ['a', 'b'].forEach((s, t) => $$(`#sheet .teams .card.${s} li`).forEach((n, i) =>
      anima(n, { transform: [`translateX(${t ? 24 : -24}px)`, 'none'], opacity: [0, 1] }, 300, { delay: (i * 2 + t) * 45 }))),
    moeda: w => {
      const fim = w === 'a' ? 1800 : 1980;
      anima(document.querySelector('#sheet .disco'), { transform: ['translateY(0) rotateX(0)', `translateY(-46px) rotateX(${fim * 0.55}deg)`, `translateY(0) rotateX(${fim}deg)`] }, 900, { easing: 'ease-in-out' });
      anima(document.querySelector('#sheet .moedares'), { transform: ['translateY(8px)', 'none'], opacity: [0, 1] }, 260, { delay: 860 });
    },
  };

  let ultimo = null;
  window.QF_GESTO = (nome, x) => {
    // o app chama antes de redesenhar: espera o toque terminar
    queueMicrotask(() => { tocar(nome, x); ultimo = { nome, x, em: performance.now() }; passou = 0; MOVE[nome]?.(x); });
  };
  /* a nuvem confirma a gravação logo em seguida e a tela é redesenhada: retoma o que estava no meio */
  const NA_TELA = ['ponto', 'menos', 'nova', 'presenca', 'autor'];
  window.QF_REFEZ = () => {
    if (!ultimo || !NA_TELA.includes(ultimo.nome)) return;
    passou = performance.now() - ultimo.em;
    if (passou > 0 && passou < 420) MOVE[ultimo.nome](ultimo.x);
    passou = 0;
  };
  window.QF_SOM = {
    ligado: () => ligado,
    prepara: () => { if (ligado) try { audio(); } catch (e) { /* sem som */ } }, // o fim do tempo toca sem toque: o som precisa já estar liberado
    troca: () => { ligado = !ligado; try { localStorage.setItem(CHAVE, ligado ? '1' : '0'); } catch (e) { /* vale até fechar */ } if (ligado) tocar('ponto', 'a'); },
  };
}
