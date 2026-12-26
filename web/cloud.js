/* Quem Fica na nuvem: login com Google (Firebase Auth) e dados do grupo no Firestore.
   Só liga se web/firebase-config.js tiver a configuração, ou em localhost com ?emu (emuladores).
   Conversa com o app.js por window.QF_CLOUD (comandos) e pelo evento 'qfcloud' (avisos). */
const V = '13.4.0', CDN = `https://www.gstatic.com/firebasejs/${V}/`;
const EMU = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('emu');
const CFG = EMU ? { apiKey: 'demo-key', projectId: 'demo-quemfica', authDomain: location.host, appId: 'demo' } : window.QF_FIREBASE;

/* campos do estado que são só deste aparelho (não sobem) */
const HOME = EMU ? '/?emu' : '/';
const LOCAL = ['tab', 'evOpen', 'step', 'toast', 'noInstall', 'sf', 'stat', 'sp', 'evForm'];
const clean = o => JSON.parse(JSON.stringify(o));

const C = window.QF_CLOUD = {
  on: !!CFG, status: CFG ? 'loading' : 'off', user: null, gid: null, group: null, invite: null, error: '',
  isAdmin: () => !!(C.user && C.group && C.group.admins.includes(C.user.uid)),
  isOwner: () => !!(C.user && C.group && C.group.dono === C.user.uid),
  isVisitor: () => !!(C.user && C.group && (C.group.perfis[C.user.uid] || {}).visitante),
  myGame: () => (C.user && C.group && C.group.perfis[C.user.uid] && C.group.perfis[C.user.uid].jogo) || null,
  myPid: () => (C.user && C.group && C.group.perfis[C.user.uid] && C.group.perfis[C.user.uid].pid) || null,
  inviteUrl: () => C.group ? `${location.origin}/?c=${C.group.convite}${EMU ? '&emu' : ''}` : '',
};
const emit = (type, detail) => window.dispatchEvent(new CustomEvent('qfcloud', { detail: { type, ...detail } }));
const setStatus = (s, extra) => { Object.assign(C, { status: s }, extra || {}); emit('status'); };

if (CFG) boot().catch(e => { console.error(e); setStatus('error', { error: 'Não deu pra conectar. Confira a internet e tente de novo.' }); });

async function boot() {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(CDN + 'firebase-app.js'), import(CDN + 'firebase-auth.js'), import(CDN + 'firebase-firestore.js')]);
  const app = initializeApp(CFG);
  const auth = A.getAuth(app);
  const db = F.initializeFirestore(app, {
    ignoreUndefinedProperties: true,
    localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }),
  });
  if (EMU) { A.connectAuthEmulator(auth, `http://${location.hostname}:9099`, { disableWarnings: true }); F.connectFirestoreEmulator(db, location.hostname, 8080); }
  const { doc, collection, getDoc, setDoc, updateDoc, deleteDoc, onSnapshot, arrayUnion, arrayRemove, deleteField, writeBatch, runTransaction } = F;

  const params = new URLSearchParams(location.search);
  const token = params.get('c');
  let unsub = [], last = { core: {}, dias: {} };

  /* ---------- login ---------- */
  const mobile = /iPhone|iPad|iPod|Android/.test(navigator.userAgent) || matchMedia('(display-mode: standalone)').matches;
  C.signIn = async () => {
    const p = new A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    try {
      if (mobile && !EMU) await A.signInWithRedirect(auth, p);
      else await A.signInWithPopup(auth, p);
    } catch (e) {
      if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(e.code)) return A.signInWithRedirect(auth, p);
      if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') { C.error = 'Não deu pra entrar com o Google. Tente de novo.'; emit('status'); }
    }
  };
  /* sem conta Google: login anônimo do Firebase com o nome digitado; entra direto como visitante do jogo do link.
     O uid anônimo vive só neste navegador (limpar os dados ou "Sair" perde a presença).
     Dava pra virar conta Google depois com A.linkWithPopup (mesmo uid, a presença fica), mas ainda não tem botão pra isso. */
  C.signInAnon = async opts => {
    C.anon = opts;
    try { const { user } = await A.signInAnonymously(auth); await A.updateProfile(user, { displayName: opts.nome }); }
    catch (e) {
      console.error(e); C.anon = null;
      C.error = ['auth/operation-not-allowed', 'auth/admin-restricted-operation'].includes(e.code) ? 'Entrar só com o nome ainda não está ligado. Entre com o Google por enquanto.' : 'Não deu pra entrar. Confira a internet e tente de novo.';
      emit('status');
    }
  };
  C.signOut = async () => { stop(); await A.signOut(auth); location.replace(HOME); };
  A.getRedirectResult(auth).catch(() => { C.error = 'Não deu pra entrar com o Google. Tente de novo.'; emit('status'); });

  A.onAuthStateChanged(auth, async u => {
    stop();
    if (!u) { C.user = null; C.group = null; C.gid = null; return setStatus('signedOut', { invite: token ? await peekInvite(token) : null }); }
    C.user = { uid: u.uid, semConta: u.isAnonymous, nome: u.displayName || (C.anon && C.anon.nome) || (u.email || '').split('@')[0] || 'Sem nome', email: u.email || '', foto: u.photoURL || '' };
    const me = await getDoc(doc(db, 'usuarios', u.uid)).then(s => s.data() || {}).catch(() => ({}));
    C.grupos = me.grupos || []; C.nomes = me.nomes || {};
    if (token) {
      const inv = await peekInvite(token);
      if (inv && C.grupos.includes(inv.gid)) {
        // pode ter sido tirado do grupo: aí o convite vale de novo
        if (await removed(inv.gid)) await forget(inv.gid);
        else { history.replaceState(history.state, '', HOME); return open(inv.gid); }
      }
      if (inv && u.isAnonymous && C.anon) { C.invite = inv; C.status = 'invite'; return C.join( // se falhar, cai na tela do convite (Entrar só neste jogo)
        { visitante: true, ...C.anon }); }
      if (inv) return setStatus('invite', { invite: inv });
      history.replaceState(history.state, '', HOME);
      C.error = 'Esse convite não vale mais. Peça um link novo pra quem organiza.';
    }
    if (me.atual && C.grupos.includes(me.atual)) return open(me.atual);
    if (C.grupos.length) return open(C.grupos[0]);
    setStatus('noGroup');
  });

  const removed = gid => getDoc(doc(db, 'grupos', gid)).then(() => false, e => e.code === 'permission-denied');
  /* tira o grupo da minha lista (fui removido ou ele não existe mais) */
  async function forget(gid) {
    C.grupos = (C.grupos || []).filter(g => g !== gid);
    await setDoc(doc(db, 'usuarios', C.user.uid), { grupos: arrayRemove(gid), atual: deleteField(), nomes: { [gid]: deleteField() } }, { merge: true }).catch(e => console.error(e));
  }
  async function lost(gid) {
    const nome = (C.nomes || {})[gid];
    stop();
    await forget(gid);
    C.error = nome ? `Você não faz mais parte do grupo ${nome}.` : 'Você não faz mais parte desse grupo.';
    if (C.grupos.length) return open(C.grupos[0]);
    C.newGroupScreen();
  }

  async function peekInvite(t) {
    try { const s = await getDoc(doc(db, 'convites', t)); return s.exists() && !s.data().desativado ? { token: t, ...s.data() } : null; }
    catch (e) { return null; }
  }

  /* ---------- grupos ---------- */
  const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(15)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
  const perfil = extra => ({ nome: C.user.nome, foto: C.user.foto, pid: null, ...(C.user.semConta ? { semConta: true } : {}), ...(extra || {}) });

  C.createGroup = async (nome, S) => {
    const uid = C.user.uid, gref = doc(collection(db, 'grupos')), convite = rnd();
    const parts = split(S);
    await setDoc(gref, { nome, dono: uid, admins: [uid], membros: [uid], perfis: { [uid]: perfil() }, convite, criadoEm: Date.now(), dados: parts.core });
    const b = writeBatch(db);
    b.set(doc(db, 'convites', convite), { gid: gref.id, nome });
    for (const [d, v] of Object.entries(parts.dias)) b.set(doc(gref, 'dias', d), v);
    for (const [k, r] of Object.entries(S.pres || {})) b.set(doc(gref, 'presencas', k), { r });
    b.set(doc(db, 'usuarios', uid), { grupos: arrayUnion(gref.id), atual: gref.id, nomes: { [gref.id]: nome } }, { merge: true });
    await b.commit();
    C.grupos = [...(C.grupos || []), gref.id];
    return open(gref.id);
  };

  /* opts.visitante: entra só pra um jogo (opts.jogo), sem ver o resto do app */
  C.join = async opts => {
    const inv = C.invite; if (!inv) return;
    const uid = C.user.uid, gref = doc(db, 'grupos', inv.gid);
    try {
      await updateDoc(gref, { membros: arrayUnion(uid), [`perfis.${uid}`]: perfil({ ...(opts && opts.visitante ? { visitante: true, jogo: String(opts.jogo || '').slice(0, 40) } : {}), ...(opts && opts.nome && opts.nome !== C.user.nome ? { apelido: opts.nome.slice(0, 24) } : {}) }), ultimoConvite: inv.token });
      await setDoc(doc(db, 'usuarios', uid), { grupos: arrayUnion(inv.gid), atual: inv.gid, nomes: { [inv.gid]: inv.nome } }, { merge: true });
      C.grupos = [...(C.grupos || []), inv.gid];
      history.replaceState(history.state, '', HOME);
      C.justJoined = true;
      if (opts && opts.visitante) C.autoAdd = { v: true, vev: String(opts.jogo || '').slice(0, 40), d: opts.d || '', ...(opts.nome ? { n: opts.nome.slice(0, 24) } : {}) };
      open(inv.gid);
    } catch (e) { console.error(e); C.error = 'Não deu pra entrar no grupo. O link pode ter sido trocado.'; emit('status'); }
  };
  C.declineInvite = () => { history.replaceState(history.state, '', HOME); C.invite = null; setStatus(C.grupos && C.grupos.length ? 'loading' : 'noGroup'); if (C.grupos && C.grupos.length) open(C.grupos[0]); };
  C.newGroupScreen = () => { stop(); C.group = null; C.gid = null; setStatus('noGroup'); };
  C.switchGroup = gid => open(gid);
  /* meus grupos, com quantas pessoas tem e se eu organizo */
  C.listGroups = () => Promise.all((C.grupos || []).map(gid => getDoc(doc(db, 'grupos', gid)).then(s => {
    const g = s.data(); return g && { gid, nome: g.nome, pessoas: (g.membros || []).length, organizo: (g.admins || []).includes(C.user.uid) };
  }).catch(() => null))).then(l => l.filter(Boolean));
  C.addEvent = ev => C.addEventTo(C.gid, ev);
  C.addEventTo = (gid, ev) => {
    const gref = doc(db, 'grupos', gid);
    return runTransaction(db, async t => {
      const d = (await t.get(gref)).data().dados || {};
      t.update(gref, { 'dados.evs': [...(d.evs || []), clean(ev)] });
    });
  };

  /* quem criou o jogo (sem ser organizador) grava só aquele jogo; e = null exclui. drop: presenças a apagar junto.
     jogoPos diz às regras qual item da lista mudou (regra não procura na lista) */
  C.saveEv = (id, e, drop) => {
    const gref = doc(db, 'grupos', C.gid);
    return runTransaction(db, async t => {
      const evs = ((await t.get(gref)).data().dados || {}).evs || [], i = evs.findIndex(x => x.id === id);
      if (i < 0) throw new Error('jogo não existe mais');
      const { conf, wait, no, ...novo } = e || {};
      t.update(gref, { 'dados.evs': e ? evs.map((x, j) => j === i ? clean(novo) : x) : evs.filter((x, j) => j !== i), jogoPos: i });
      (drop || []).forEach(k => t.delete(doc(gref, 'presencas', k)));
    });
  };
  /* organizador: apaga as presenças que ficaram de um jogo excluído ou que mudou de dia */
  C.dropPres = keys => { const b = writeBatch(db); keys.forEach(k => b.delete(doc(db, 'grupos', C.gid, 'presencas', k))); return b.commit(); };

  /* perfil do próprio usuário: quem eu sou na lista */
  /* quem não está na lista entra sozinho, com o próprio nome (as regras só deixam acrescentar a si mesmo) */
  C.addMe = (extra) => {
    const gref = doc(db, 'grupos', C.gid), uid = C.user.uid, n = (((C.group.perfis[uid] || {}).apelido) || C.user.nome).slice(0, 24);
    return runTransaction(db, async t => {
      const d = (await t.get(gref)).data().dados, id = d.nid;
      t.update(gref, {
        'dados.players': [...d.players, { id, n, l: 3, p: '', g: '', fx: false, mensal: false, mok: true, furos: 0, ...(extra || {}) }],
        'dados.nid': id + 1,
        [`perfis.${uid}.pid`]: id,
      });
    });
  };
  /* cada um preenche nível, posição e fixo por esporte no próprio perfil (membro comum não grava na lista de jogadores) */
  C.setEsp = esp => updateDoc(doc(db, 'grupos', C.gid), { [`perfis.${C.user.uid}.esp`]: esp });
  C.setNick = apelido => updateDoc(doc(db, 'grupos', C.gid), { [`perfis.${C.user.uid}.apelido`]: apelido || deleteField() });
  /* qualquer pessoa do grupo pode pegar o placar; quem estava marcando é avisada e passa a só ver */
  /* aviso no celular: pede permissão (só pelo botão), pega o token do Firebase Cloud Messaging e guarda em usuarios/{uid}.fcm,
     que só a própria pessoa lê. Quem envia é a função em functions/ (plano Blaze). */
  C.pushOn = async () => {
    // pede primeiro, ainda dentro do toque (o iPhone exige); já liberado, só renova o token (o app chama a cada abertura)
    if (Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') return false;
    const M = await import(CDN + 'firebase-messaging.js');
    if (!(await M.isSupported())) return false;
    const token = await M.getToken(M.getMessaging(app), { vapidKey: window.QF_VAPID, serviceWorkerRegistration: await navigator.serviceWorker.ready });
    await setDoc(doc(db, 'usuarios', C.user.uid), { fcm: arrayUnion(token) }, { merge: true });
    return true;
  };
  C.takeScore = () => updateDoc(doc(db, 'grupos', C.gid), { marcador: C.user.uid, marcadorEm: Date.now() });
  /* só organizador: visitante vira da galera */
  C.promote = uid => updateDoc(doc(db, 'grupos', C.gid), { [`perfis.${uid}.visitante`]: deleteField(), [`perfis.${uid}.jogo`]: deleteField() });
  C.pickPid = pid => updateDoc(doc(db, 'grupos', C.gid), { [`perfis.${C.user.uid}.pid`]: pid });
  /* só organizador */
  C.linkPid = (uid, pid) => updateDoc(doc(db, 'grupos', C.gid), { [`perfis.${uid}.pid`]: pid });
  C.setAdmin = (uid, on) => updateDoc(doc(db, 'grupos', C.gid), { admins: on ? arrayUnion(uid) : arrayRemove(uid) });
  /* tira a pessoa e troca o convite no mesmo envio: com o link antigo ela voltaria */
  C.removeMember = uid => trocaConvite({ membros: arrayRemove(uid), admins: arrayRemove(uid), [`perfis.${uid}`]: deleteField() });
  C.rename = nome => updateDoc(doc(db, 'grupos', C.gid), { nome }).then(() => setDoc(doc(db, 'convites', C.group.convite), { gid: C.gid, nome }));
  C.newInvite = () => trocaConvite({});
  async function trocaConvite(mais) {
    const old = C.group.convite, convite = rnd(), b = writeBatch(db);
    b.update(doc(db, 'grupos', C.gid), { ...mais, convite });
    b.set(doc(db, 'convites', convite), { gid: C.gid, nome: C.group.nome });
    // o antigo fica marcado, sem o nome do grupo: apagado, o código dele ficaria livre pra outro grupo
    b.set(doc(db, 'convites', old), { gid: C.gid, desativado: true });
    await b.commit();
  }
  C.leave = async () => {
    const uid = C.user.uid, gid = C.gid;
    stop(); // para de escutar antes de sair, senão a perda de acesso vira aviso de erro
    try {
      await updateDoc(doc(db, 'grupos', gid), { membros: arrayRemove(uid), [`perfis.${uid}`]: deleteField() });
      await setDoc(doc(db, 'usuarios', uid), { grupos: arrayRemove(gid), atual: deleteField() }, { merge: true });
    } catch (e) {
      console.error(e); C.error = 'Não deu pra sair do grupo. Confira a internet e tente de novo.';
      return open(gid);
    }
    C.grupos = C.grupos.filter(g => g !== gid);
    if (C.grupos.length) return open(C.grupos[0]);
    C.newGroupScreen();
  };

  function stop() { unsub.forEach(f => f()); unsub = []; last = { core: {}, dias: {} }; }

  async function open(gid) {
    stop();
    C.gid = gid; C.group = null;
    setStatus('loading');
    setDoc(doc(db, 'usuarios', C.user.uid), { atual: gid }, { merge: true }).catch(() => {});
    const gref = doc(db, 'grupos', gid);
    let got = { g: false, d: false, p: false }, dias = {}, pres = {};
    const ready = () => got.g && got.d && got.p;
    const fire = what => { if (ready()) { if (C.status !== 'ready') setStatus('ready'); emit('data', { what }); } };

    unsub.push(onSnapshot(gref, s => {
      if (!s.exists()) return s.metadata.fromCache ? undefined : lost(gid);
      const g = s.data();
      C.group = { nome: g.nome, dono: g.dono, admins: g.admins || [], membros: g.membros || [], perfis: g.perfis || {}, convite: g.convite, marcador: g.marcador || null };
      C.core = g.dados || {};
      if ((C.nomes = C.nomes || {})[gid] !== g.nome) { C.nomes[gid] = g.nome; setDoc(doc(db, 'usuarios', C.user.uid), { nomes: { [gid]: g.nome } }, { merge: true }).catch(() => {}); }
      got.g = true; fire('core');
    }, err => {
      console.error(err);
      if (err.code === 'permission-denied') return lost(gid);
      C.error = 'Não deu pra abrir o grupo. Confira a internet e tente de novo.'; C.newGroupScreen();
    }));

    unsub.push(onSnapshot(collection(gref, 'dias'), q => {
      dias = {}; q.forEach(d => { dias[d.id] = d.data(); });
      C.dias = dias; got.d = true; fire('dias');
    }, err => console.error(err)));

    unsub.push(onSnapshot(collection(gref, 'presencas'), q => {
      pres = {}; q.forEach(d => { const r = d.data().r || {}; if (Object.keys(r).length) pres[d.id] = r; });
      C.presencas = pres; got.p = true; fire('pres');
    }, err => console.error(err)));
  }

  /* ---------- estado do app <-> documentos ---------- */
  function split(S) {
    const core = {};
    for (const k in S) if (!LOCAL.includes(k) && !['ev', 'h', 'pres'].includes(k)) core[k] = S[k];
    // o apelido é só de exibição: o cadastro continua com o nome original
    if (core.players) core.players = core.players.map(({ n0, espM, ...p }) => n0 === undefined ? p : { ...p, n: n0 });
    core.evs = (S.evs || []).map(({ conf, wait, no, ...e }) => e);
    const dias = {};
    for (const e of S.ev || []) (dias[e.d] = dias[e.d] || { ev: [], h: [] }).ev.push(e);
    for (const h of S.h || []) (dias[h.d] = dias[h.d] || { ev: [], h: [] }).h.push(h);
    return { core: clean(core), dias: clean(dias) };
  }
  /* o app chama depois de aplicar o que veio da nuvem, pra não reenviar a mesma coisa */
  const jsonKeys = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)]));
  C.mark = S => { const p = split(S); last.core = jsonKeys(p.core); last.dias = {}; for (const d in p.dias) last.dias[d] = JSON.stringify(p.dias[d]); };
  /* campos da partida em andamento: é só o que quem marca o placar (sem ser organizador) pode gravar */
  const PLACAR = ['A', 'B', 'Q', 'st', 'm', 'clk'];
  /* o app chama a cada save(): sobe só o que mudou. Organizador sobe tudo; quem marca o placar, só a partida */
  C.push = S => {
    if (C.status !== 'ready') return;
    const adm = C.isAdmin(), marca = !!C.group && C.group.marcador === C.user.uid;
    if (!adm && !marca) return;
    const gref = doc(db, 'grupos', C.gid), p = split(S), up = {};
    for (const k in p.core) {
      if (!adm && !PLACAR.includes(k)) continue;
      const j = JSON.stringify(p.core[k]);
      if (j !== last.core[k]) { last.core[k] = j; up['dados.' + k] = p.core[k]; }
    }
    if (Object.keys(up).length) updateDoc(gref, up).catch(err);
    for (const d in p.dias) {
      const j = JSON.stringify(p.dias[d]);
      if (j !== last.dias[d]) { last.dias[d] = j; setDoc(doc(gref, 'dias', d), p.dias[d]).catch(err); }
    }
    if (adm) for (const d in last.dias) if (!p.dias[d]) { delete last.dias[d]; deleteDoc(doc(gref, 'dias', d)).catch(err); }
  };
  /* presença: cada um grava a própria; organizador grava de qualquer um */
  C.pres = (k, pid, v) => {
    if (C.status !== 'ready') return;
    const ref = doc(db, 'grupos', C.gid, 'presencas', k);
    // mergeFields troca a resposta inteira do jogador; com merge: true a marca de falta tirada (nf/late) ficava no servidor
    setDoc(ref, { r: { [pid]: v ? clean(v) : deleteField() } }, { mergeFields: ['r.' + pid] }).catch(err);
  };
  function err(e) { console.error(e); C.error = e.code === 'permission-denied' ? 'Só quem organiza pode mudar isso.' : 'Não deu pra salvar agora. Vai tentar de novo quando a internet voltar.'; emit('status'); }
}
