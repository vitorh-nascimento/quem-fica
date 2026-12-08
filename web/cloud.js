/* Quem Fica na nuvem: login com Google (Firebase Auth) e dados do grupo no Firestore.
   Só liga se web/firebase-config.js tiver a configuração, ou em localhost com ?emu (emuladores).
   Conversa com o app.js por window.QF_CLOUD (comandos) e pelo evento 'qfcloud' (avisos). */
const V = '13.4.0', CDN = `https://www.gstatic.com/firebasejs/${V}/`;
const EMU = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('emu');
const CFG = EMU ? { apiKey: 'demo-key', projectId: 'demo-quemfica', authDomain: location.host, appId: 'demo' } : window.QF_FIREBASE;

/* campos do estado que são só deste aparelho (não sobem) */
const HOME = EMU ? '/?emu' : '/';
const LOCAL = ['tab', 'evOpen', 'toast', 'noInstall', 'sf', 'stat', 'sp', 'evForm'];
const clean = o => JSON.parse(JSON.stringify(o));

const C = window.QF_CLOUD = {
  on: !!CFG, status: CFG ? 'loading' : 'off', user: null, gid: null, group: null, invite: null, error: '',
  isAdmin: () => !!(C.user && C.group && C.group.admins.includes(C.user.uid)),
  isOwner: () => !!(C.user && C.group && C.group.dono === C.user.uid),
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
  let unsub = [], last = { core: '', dias: {} };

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
  C.signOut = async () => { stop(); await A.signOut(auth); location.replace(HOME); };
  A.getRedirectResult(auth).catch(() => { C.error = 'Não deu pra entrar com o Google. Tente de novo.'; emit('status'); });

  A.onAuthStateChanged(auth, async u => {
    stop();
    if (!u) { C.user = null; C.group = null; C.gid = null; return setStatus('signedOut', { invite: token ? await peekInvite(token) : null }); }
    C.user = { uid: u.uid, nome: u.displayName || (u.email || '').split('@')[0] || 'Sem nome', email: u.email || '', foto: u.photoURL || '' };
    const me = await getDoc(doc(db, 'usuarios', u.uid)).then(s => s.data() || {}).catch(() => ({}));
    C.grupos = me.grupos || []; C.nomes = me.nomes || {};
    if (token) {
      const inv = await peekInvite(token);
      if (inv && C.grupos.includes(inv.gid)) { history.replaceState(history.state, '', HOME); return open(inv.gid); }
      if (inv) return setStatus('invite', { invite: inv });
      history.replaceState(history.state, '', HOME);
      C.error = 'Esse convite não vale mais. Peça um link novo pra quem organiza.';
    }
    if (me.atual && C.grupos.includes(me.atual)) return open(me.atual);
    if (C.grupos.length) return open(C.grupos[0]);
    setStatus('noGroup');
  });

  async function peekInvite(t) {
    try { const s = await getDoc(doc(db, 'convites', t)); return s.exists() ? { token: t, ...s.data() } : null; }
    catch (e) { return null; }
  }

  /* ---------- grupos ---------- */
  const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(15)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
  const perfil = () => ({ nome: C.user.nome, foto: C.user.foto, pid: null });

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

  C.join = async () => {
    const inv = C.invite; if (!inv) return;
    const uid = C.user.uid, gref = doc(db, 'grupos', inv.gid);
    try {
      await updateDoc(gref, { membros: arrayUnion(uid), [`perfis.${uid}`]: perfil(), ultimoConvite: inv.token });
      await setDoc(doc(db, 'usuarios', uid), { grupos: arrayUnion(inv.gid), atual: inv.gid, nomes: { [inv.gid]: inv.nome } }, { merge: true });
      C.grupos = [...(C.grupos || []), inv.gid];
      history.replaceState(history.state, '', HOME);
      C.justJoined = true;
      open(inv.gid);
    } catch (e) { console.error(e); C.error = 'Não deu pra entrar no grupo. O link pode ter sido trocado.'; emit('status'); }
  };
  C.declineInvite = () => { history.replaceState(history.state, '', HOME); C.invite = null; setStatus(C.grupos && C.grupos.length ? 'loading' : 'noGroup'); if (C.grupos && C.grupos.length) open(C.grupos[0]); };
  C.newGroupScreen = () => { stop(); C.group = null; C.gid = null; setStatus('noGroup'); };
  C.switchGroup = gid => open(gid);

  /* perfil do próprio usuário: quem eu sou na lista */
  /* quem não está na lista entra sozinho, com o próprio nome (as regras só deixam acrescentar a si mesmo) */
  C.addMe = () => {
    const gref = doc(db, 'grupos', C.gid), uid = C.user.uid, n = C.user.nome.slice(0, 24);
    return runTransaction(db, async t => {
      const d = (await t.get(gref)).data().dados, id = d.nid;
      t.update(gref, {
        'dados.players': [...d.players, { id, n, l: 3, p: '', g: '', fx: false, mensal: false, mok: true, furos: 0 }],
        'dados.nid': id + 1,
        [`perfis.${uid}.pid`]: id,
      });
    });
  };
  C.setNick = apelido => updateDoc(doc(db, 'grupos', C.gid), { [`perfis.${C.user.uid}.apelido`]: apelido || deleteField() });
  C.pickPid = pid => updateDoc(doc(db, 'grupos', C.gid), { [`perfis.${C.user.uid}.pid`]: pid });
  /* só organizador */
  C.linkPid = (uid, pid) => updateDoc(doc(db, 'grupos', C.gid), { [`perfis.${uid}.pid`]: pid });
  C.setAdmin = (uid, on) => updateDoc(doc(db, 'grupos', C.gid), { admins: on ? arrayUnion(uid) : arrayRemove(uid) });
  C.removeMember = uid => updateDoc(doc(db, 'grupos', C.gid), { membros: arrayRemove(uid), admins: arrayRemove(uid), [`perfis.${uid}`]: deleteField() });
  C.rename = nome => updateDoc(doc(db, 'grupos', C.gid), { nome }).then(() => setDoc(doc(db, 'convites', C.group.convite), { gid: C.gid, nome }));
  C.newInvite = async () => {
    const old = C.group.convite, convite = rnd();
    await updateDoc(doc(db, 'grupos', C.gid), { convite });
    await setDoc(doc(db, 'convites', convite), { gid: C.gid, nome: C.group.nome });
    await deleteDoc(doc(db, 'convites', old)).catch(() => {});
  };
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

  function stop() { unsub.forEach(f => f()); unsub = []; last = { core: '', dias: {} }; }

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
      if (!s.exists()) { C.grupos = (C.grupos || []).filter(g => g !== gid); return C.newGroupScreen(); }
      const g = s.data();
      C.group = { nome: g.nome, dono: g.dono, admins: g.admins || [], membros: g.membros || [], perfis: g.perfis || {}, convite: g.convite };
      C.core = g.dados || {};
      if ((C.nomes = C.nomes || {})[gid] !== g.nome) { C.nomes[gid] = g.nome; setDoc(doc(db, 'usuarios', C.user.uid), { nomes: { [gid]: g.nome } }, { merge: true }).catch(() => {}); }
      got.g = true; fire('core');
    }, err => { console.error(err); C.grupos = (C.grupos || []).filter(g => g !== gid); C.error = 'Você não faz mais parte desse grupo.'; C.newGroupScreen(); }));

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
    if (core.players) core.players = core.players.map(({ n0, ...p }) => n0 === undefined ? p : { ...p, n: n0 });
    core.evs = (S.evs || []).map(({ conf, wait, no, ...e }) => e);
    const dias = {};
    for (const e of S.ev || []) (dias[e.d] = dias[e.d] || { ev: [], h: [] }).ev.push(e);
    for (const h of S.h || []) (dias[h.d] = dias[h.d] || { ev: [], h: [] }).h.push(h);
    return { core: clean(core), dias: clean(dias) };
  }
  /* o app chama depois de aplicar o que veio da nuvem, pra não reenviar a mesma coisa */
  C.mark = S => { const p = split(S); last.core = JSON.stringify(p.core); last.dias = {}; for (const d in p.dias) last.dias[d] = JSON.stringify(p.dias[d]); };
  /* o app chama a cada save(): sobe só o que mudou (e só se for organizador) */
  C.push = S => {
    if (C.status !== 'ready' || !C.isAdmin()) return;
    const gref = doc(db, 'grupos', C.gid), p = split(S), core = JSON.stringify(p.core);
    if (core !== last.core) { last.core = core; updateDoc(gref, { dados: p.core }).catch(err); }
    for (const d in p.dias) {
      const j = JSON.stringify(p.dias[d]);
      if (j !== last.dias[d]) { last.dias[d] = j; setDoc(doc(gref, 'dias', d), p.dias[d]).catch(err); }
    }
    for (const d in last.dias) if (!p.dias[d]) { delete last.dias[d]; deleteDoc(doc(gref, 'dias', d)).catch(err); }
  };
  /* presença: cada um grava a própria; organizador grava de qualquer um */
  C.pres = (k, pid, v) => {
    if (C.status !== 'ready') return;
    const ref = doc(db, 'grupos', C.gid, 'presencas', k);
    setDoc(ref, { r: { [pid]: v ? clean(v) : deleteField() } }, { merge: true }).catch(err);
  };
  function err(e) { console.error(e); C.error = e.code === 'permission-denied' ? 'Só quem organiza pode mudar isso.' : 'Não deu pra salvar agora. Vai tentar de novo quando a internet voltar.'; emit('status'); }
}
