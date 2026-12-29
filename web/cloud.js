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
/* versão atual dos termos (vem do app.js). Sem ela, o app.js guardado no aparelho é antigo e não tem a tela do aceite: não pede */
const TERMOS = window.QF_TERMOS || '';
/* aceite marcado antes do login: espera aqui a volta do Google, que no celular recarrega a página */
const ACEITE = 'quemfica.aceite';
const guardaAceite = aceitou => { if (aceitou && TERMOS) sessionStorage.setItem(ACEITE, TERMOS); };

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
  const { doc, collection, getDoc, getDocFromServer, setDoc, updateDoc, deleteDoc, onSnapshot, arrayUnion, arrayRemove, deleteField, serverTimestamp, writeBatch, runTransaction } = F;

  const params = new URLSearchParams(location.search);
  const token = params.get('c');
  let unsub = [], last = { core: {}, dias: {} };

  /* ---------- login ---------- */
  const mobile = /iPhone|iPad|iPod|Android/.test(navigator.userAgent) || matchMedia('(display-mode: standalone)').matches;
  /* aceitou: a pessoa marcou a caixa dos termos */
  C.signIn = async aceitou => {
    guardaAceite(aceitou);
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
  C.signInAnon = async (opts, aceitou) => {
    C.anon = opts; guardaAceite(aceitou);
    try { const { user } = await A.signInAnonymously(auth); await A.updateProfile(user, { displayName: opts.nome }); }
    catch (e) {
      console.error(e); C.anon = null;
      C.error = ['auth/operation-not-allowed', 'auth/admin-restricted-operation'].includes(e.code) ? 'Entrar só com o nome ainda não está ligado. Entre com o Google por enquanto.' : 'Não deu pra entrar. Confira a internet e tente de novo.';
      emit('status');
    }
  };
  C.signOut = async () => { stop(); await A.signOut(auth); location.replace(HOME); };
  /* última vez que a pessoa confirmou o login nesta visita (exclusão de conta) */
  let confirmou = 0;
  const voltaLogin = A.getRedirectResult(auth).then(r => { if (r && r.operationType === 'reauthenticate') confirmou = Date.now(); }).catch(() => { C.error = 'Não deu pra entrar com o Google. Tente de novo.'; emit('status'); });

  A.onAuthStateChanged(auth, async u => {
    stop();
    if (!u) { C.user = null; C.group = null; C.gid = null; return setStatus('signedOut', { invite: token ? await peekInvite(token) : null }); }
    C.user = { uid: u.uid, semConta: u.isAnonymous, nome: u.displayName || (C.anon && C.anon.nome) || (u.email || '').split('@')[0] || 'Sem nome', email: u.email || '', foto: u.photoURL || '' };
    const lido = await getDoc(doc(db, 'usuarios', u.uid)).catch(() => null), me = (lido && lido.data()) || {};
    C.grupos = me.grupos || []; C.nomes = me.nomes || {};
    const marcou = sessionStorage.getItem(ACEITE), antes = (me.termos || {}).v || '';
    sessionStorage.removeItem(ACEITE);
    // "menor que", e não "diferente": um app antigo aberto em outro aparelho não pede de novo o que já foi aceito
    if (antes < TERMOS) {
      if (marcou === TERMOS) gravaAceite();
      // só pede se o servidor respondeu: sem internet ou com erro, fica pra próxima vez.
      // Quem voltou do Google pra excluir a conta também passa: não precisa aceitar pra sair
      else if (lido && !lido.metadata.fromCache && !sessionStorage.getItem('quemfica.excluir')) {
        C.aceitar = () => { gravaAceite(); return entra(u, me); };
        return setStatus('aceite', { termosMudaram: !!antes });
      }
    }
    return entra(u, me);
  });
  /* não espera a resposta: sem internet o Firestore guarda e envia depois. Se o servidor negar, o app pede de novo na próxima vez */
  const gravaAceite = () => { setDoc(doc(db, 'usuarios', C.user.uid), { termos: { v: TERMOS, em: serverTimestamp() } }, { merge: true }).catch(e => console.error(e)); };
  /* depois do login e do aceite: convite, grupo ou tela de criar grupo */
  async function entra(u, me) {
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
  }

  const removed = gid => getDoc(doc(db, 'grupos', gid)).then(() => false, e => e.code === 'permission-denied');
  /* tira o grupo da minha lista (fui removido ou ele não existe mais) */
  async function forget(gid) {
    C.grupos = (C.grupos || []).filter(g => g !== gid);
    // updateDoc não recria o documento: a conta pode ter sido excluída em outro aparelho
    await updateDoc(doc(db, 'usuarios', C.user.uid), { grupos: arrayRemove(gid), atual: deleteField(), [`nomes.${gid}`]: deleteField() }).catch(e => console.error(e));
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
  C.saveEv = (id, e, drop) => gravaEv(C.gid, id, e, drop);
  const gravaEv = (gid, id, e, drop) => {
    const gref = doc(db, 'grupos', gid);
    return runTransaction(db, async t => {
      const evs = ((await t.get(gref)).data().dados || {}).evs || [], i = evs.findIndex(x => x.id === id);
      if (i < 0) throw new Error('jogo não existe mais');
      const { conf, wait, no, ...novo } = e || {};
      t.update(gref, { 'dados.evs': e ? evs.map((x, j) => j === i ? clean(novo) : x) : evs.filter((x, j) => j !== i), jogoPos: i });
      (drop || []).forEach(k => t.delete(doc(gref, 'presencas', k)));
    });
  };
  /* organizador: apaga o endereço de jogo antigo (venceu = quais, vem do app.js). Lê do servidor antes de gravar:
     a cópia do aparelho pode estar velha e apagaria um jogo que outra pessoa acabou de criar */
  C.limpaEnderecos = venceu => {
    const gref = doc(db, 'grupos', C.gid);
    return runTransaction(db, async t => {
      const evs = ((await t.get(gref)).data().dados || {}).evs || [];
      if (evs.some(venceu)) t.update(gref, { 'dados.evs': evs.map(e => venceu(e) ? { ...e, addr: '' } : e) });
    });
  };
  /* organizador: apaga o Pix de jogo que já passou (passou = quais olhar, venceu = quais apagar, vazio = os campos em branco; vêm do app.js).
     Jogo, pagamentos e respostas vêm do servidor: pela cópia do aparelho, dava pra apagar com gente ainda devendo */
  C.limpaPix = (passou, venceu, vazio) => {
    const gref = doc(db, 'grupos', C.gid);
    return runTransaction(db, async t => {
      const d = (await t.get(gref)).data().dados || {}, evs = d.evs || [], fora = [];
      for (const e of evs) if (passou(e) && venceu(e, ((await t.get(doc(gref, 'presencas', `${e.id}@${e.date}`))).data() || {}).r || {}, d.players || [])) fora.push(e.id);
      if (fora.length) t.update(gref, { 'dados.evs': evs.map(e => passou(e) && fora.includes(e.id) ? { ...e, ...vazio } : e) });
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
      // sai também da lista de quem organiza: senão continuaria podendo gravar no grupo
      await updateDoc(doc(db, 'grupos', gid), { membros: arrayRemove(uid), admins: arrayRemove(uid), [`perfis.${uid}`]: deleteField() });
      await setDoc(doc(db, 'usuarios', uid), { grupos: arrayRemove(gid), atual: deleteField() }, { merge: true });
    } catch (e) {
      console.error(e); C.error = 'Não deu pra sair do grupo. Confira a internet e tente de novo.';
      return open(gid);
    }
    C.grupos = C.grupos.filter(g => g !== gid);
    if (C.grupos.length) return open(C.grupos[0]);
    C.newGroupScreen();
  };

  /* ---------- excluir a conta ---------- */
  /* o Firebase só apaga o login de quem entrou há menos de 5 minutos. Quem entrou só com o nome não tem como entrar de novo */
  const entrouAgora = async u => u.isAnonymous || Date.now() - confirmou < 4 * 60e3
    || Date.now() - new Date((await u.getIdTokenResult()).authTime) < 4 * 60e3;
  C.reauth = () => {
    const p = new A.GoogleAuthProvider(), u = auth.currentUser; p.setCustomParameters({ login_hint: C.user.email });
    // no celular a página recarrega: o app.js reabre a tela de exclusão quando voltar, e nada é apagado sem confirmar de novo
    const vai = () => { sessionStorage.setItem('quemfica.excluir', '1'); return A.reauthenticateWithRedirect(u, p); };
    if (mobile && !EMU) return vai();
    return A.reauthenticateWithPopup(u, p).then(() => { confirmou = Date.now(); }, e => { if (e.code === 'auth/popup-blocked') return vai(); throw e; });
  };
  /* sempre direto do servidor: sem internet dá erro na hora, antes de apagar qualquer coisa.
     null: não faço mais parte do grupo ou ele não existe */
  const leGrupo = gid => F.getDocFromServer(doc(db, 'grupos', gid)).then(s => s.data() || null, e => { if (e.code === 'permission-denied') return null; throw e; });
  /* o que vai acontecer com cada grupo. { entrar: true } = precisa confirmar o login antes */
  C.deletePlan = async () => {
    await voltaLogin;
    const u = auth.currentUser, uid = u.uid;
    if (!(await entrouAgora(u))) return { entrar: true };
    const me = (await F.getDocFromServer(doc(db, 'usuarios', uid))).data() || {}, grupos = [];
    for (const gid of new Set([...(me.grupos || []), ...(C.grupos || [])])) {
      const g = await leGrupo(gid); if (!g) continue;
      const dono = g.dono === uid, perfis = g.perfis || {}, nome = x => (perfis[x] || {}).apelido || (perfis[x] || {}).nome || '?';
      grupos.push({ gid, nome: g.nome, dono, outros: g.membros.length - 1,
        // as mesmas condições do passaDono() em firestore.rules
        herdeiros: dono ? g.membros.filter(x => x !== uid && perfis[x] && !perfis[x].visitante && !perfis[x].semConta).map(x => ({ uid: x, nome: nome(x), adm: g.admins.includes(x) })) : [],
        // jogo criado por organizador não guarda quem criou: não dá pra saber de quem é a chave
        pix: g.admins.includes(uid) && ((g.dados || {}).evs || []).some(e => e.pix && !e.by) });
    }
    return { grupos };
  };
  /* destino: { gid: uid de quem fica com o grupo, ou '' pra apagar pra todo mundo }, só dos grupos meus que têm mais gente.
     Dá pra repetir se parar no meio: o que já saiu não aparece no plano de novo, e o login é o último a sumir. */
  C.deleteAccount = async destino => {
    const u = auth.currentUser, uid = u.uid; let falta = 'Não deu pra excluir tudo. Confira a internet e tente de novo.';
    try {
      const plano = await C.deletePlan();
      if (plano.entrar) { falta = 'Confirme sua conta de novo pra excluir.'; throw new Error('login antigo'); }
      if (plano.grupos.some(g => g.dono && g.outros && !(g.gid in destino))) { falta = 'Entrou gente num grupo seu. Confira de novo antes de excluir.'; throw new Error('grupo mudou'); }
      stop(); setStatus('loading'); // para de escutar: a perda de acesso viraria aviso e regravaria usuarios/{uid}
      for (const g of plano.grupos) await (g.dono && !destino[g.gid] ? apagaGrupo(g.gid) : saiDeVez(g.gid, g.dono ? destino[g.gid] : null));
      await deleteDoc(doc(db, 'usuarios', uid));
      falta = 'Seus dados já foram apagados, mas falta o login. Toque em Excluir minha conta mais uma vez.';
      if (u.isAnonymous) await A.updateProfile(u, { displayName: '' });
      await A.deleteUser(u).catch(e => { if (u.isAnonymous && e.code === 'auth/requires-recent-login') return A.signOut(auth); throw e; }); // sobra só um código sem nome
    } catch (e) {
      console.error(e); C.error = falta;
      if (C.status !== 'loading') { emit('status'); return false; }
      C.grupos = await F.getDocFromServer(doc(db, 'usuarios', uid)).then(s => (s.data() || {}).grupos || [], () => C.grupos || []);
      if (C.grupos.length) open(C.grupos[0]); else C.newGroupScreen();
      return false;
    }
    // a cópia do grupo guardada neste aparelho. Com o app aberto em outra aba não dá: fica até a pessoa limpar os dados do site
    await F.terminate(db).then(() => F.clearIndexedDbPersistence(db)).catch(e => console.error(e));
    return true;
  };
  /* em lotes pequenos: cada gravação passa pelas regras */
  async function emLotes(docs, faz) {
    for (let i = 0; i < docs.length; i += 20) { const b = writeBatch(db); docs.slice(i, i + 20).forEach(d => faz(b, d.ref)); await b.commit(); }
  }
  /* sai apagando o que é meu: Pix dos jogos que criei, minhas presenças e meu nome na lista. herdeiro: quem vira dono */
  async function saiDeVez(gid, herdeiro) {
    const uid = C.user.uid, gref = doc(db, 'grupos', gid), g = await leGrupo(gid); if (!g) return;
    const pid = ((g.perfis || {})[uid] || {}).pid;
    for (const e of (g.dados || {}).evs || []) if (e.by === uid && (e.pix || e.pixn || e.pixc)) await gravaEv(gid, e.id, { ...e, pix: '', pixn: '', pixc: '' });
    let faltas = [];
    if (pid != null) {
      const minhas = (await F.getDocsFromServer(collection(gref, 'presencas'))).docs.filter(d => (d.data().r || {})[pid]), falta = d => { const r = d.data().r[pid]; return r.nf || r.late; };
      await emLotes(minhas.filter(d => !falta(d)), (b, ref) => b.update(ref, { [`r.${pid}`]: deleteField() }));
      faltas = minhas.filter(falta); // com falta: as regras só deixam apagar no mesmo envio da saída
    }
    await runTransaction(db, async t => {
      const g = (await t.get(gref)).data(), adm = g.admins.includes(uid), ps = (g.dados || {}).players || [], i = pid == null ? -1 : ps.findIndex(p => p.id === pid);
      t.update(gref, {
        membros: arrayRemove(uid), [`perfis.${uid}`]: deleteField(), excluidos: arrayUnion(uid), // excluidos: esta conta não entra mais neste grupo
        ...(i >= 0 ? { 'dados.players': ps.filter((p, j) => j !== i), jogadorPos: i } : {}), // jogadorPos: ver tiraMeuNome() nas regras
        ...(adm ? { admins: [...new Set([...g.admins.filter(a => a !== uid), ...(herdeiro ? [herdeiro] : [])])] } : {}),
        ...(adm && g.marcador === uid ? { marcador: null } : {}),
        ...(herdeiro ? { dono: herdeiro } : {}),
      });
      faltas.forEach(d => t.update(d.ref, { [`r.${pid}`]: deleteField() }));
    });
  }
  /* primeiro tira todo mundo e desativa o convite, pra ninguém gravar nada novo no meio; o grupo é o último, porque sem ele as regras não deixam apagar o resto */
  async function apagaGrupo(gid) {
    const uid = C.user.uid, gref = doc(db, 'grupos', gid), g = await leGrupo(gid); if (!g) return;
    const b = writeBatch(db);
    b.update(gref, { membros: [uid], admins: [uid], perfis: { [uid]: { nome: '', foto: '', pid: null } } });
    if (g.convite) b.set(doc(db, 'convites', g.convite), { gid, desativado: true });
    await b.commit();
    for (const c of ['presencas', 'dias']) await emLotes((await F.getDocsFromServer(collection(gref, c))).docs, (b, ref) => b.delete(ref));
    await deleteDoc(gref);
  }

  function stop() { unsub.forEach(f => f()); unsub = []; last = { core: {}, dias: {} }; }

  async function open(gid) {
    stop();
    C.gid = gid; C.group = null;
    setStatus('loading');
    setDoc(doc(db, 'usuarios', C.user.uid), { atual: gid }, { merge: true }).catch(() => {});
    const gref = doc(db, 'grupos', gid);
    let limpou = false, got = { g: false, d: false, p: false }, dias = {}, pres = {};
    const ready = () => got.g && got.d && got.p;
    const fire = what => { if (ready()) { if (C.status !== 'ready') setStatus('ready'); emit('data', { what }); } };

    unsub.push(onSnapshot(gref, s => {
      if (!s.exists()) return s.metadata.fromCache ? undefined : lost(gid);
      const g = s.data();
      C.group = { nome: g.nome, dono: g.dono, admins: g.admins || [], membros: g.membros || [], perfis: g.perfis || {}, convite: g.convite, marcador: g.marcador || null };
      C.core = g.dados || {};
      // versões antigas deixavam em admins quem saiu do grupo: com o convite, a pessoa voltaria como organizadora
      const sobra = d => (d.admins || []).filter(a => !(d.membros || []).includes(a));
      if (sobra(g).length && C.isAdmin() && !limpou) {
        limpou = true; // confere no servidor: o que veio agora pode ser a cópia guardada no aparelho
        getDocFromServer(gref).then(r => { const x = sobra(r.data()); if (x.length) return updateDoc(gref, { admins: arrayRemove(...x) }); }).catch(e => { limpou = false; console.error(e); });
      }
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
