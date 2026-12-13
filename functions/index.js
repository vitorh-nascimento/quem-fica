/* Avisos no celular do Quem Fica (Firebase Cloud Messaging). Precisa do plano Blaze.
   Publicar: npx.cmd firebase-tools deploy --only functions (passo a passo em docs/FIREBASE.md).
   Cada pessoa guarda os tokens dos aparelhos em usuarios/{uid}.fcm (o app grava quando ela toca em "Avisar no celular"). */
const { onDocumentUpdated, onDocumentWritten } = require('firebase-functions/v2/firestore');
const { setGlobalOptions } = require('firebase-functions/v2');
const admin = require('firebase-admin');

admin.initializeApp();
setGlobalOptions({ region: 'southamerica-east1' });
const db = admin.firestore();

const DOWL = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const dm = d => d.split('-').reverse().slice(0, 2).join('/'); // 2026-12-10 -> 10/12
const hoje = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }); // AAAA-MM-DD
const hrs = t => { const [h, m] = String(t).split(':'); return (+h) + 'h' + (m && m !== '00' ? m : ''); }; // 19:00 -> 19h (igual ao app)
const quando = e => e.rep ? `${e.dow % 6 === 0 ? 'Todo' : 'Toda'} ${DOWL[e.dow]}, ${hrs(e.t)}` : `${dm(e.date)}, ${hrs(e.t)}`;
/* quem fica sabendo do jogo: a galera toda; visitante, só do jogo dele */
const quem = (g, e) => (g.membros || []).filter(u => { const p = (g.perfis || {})[u] || {}; return !p.visitante || p.jogo === e.id; });

async function avisa(uids, title, body) {
  for (const uid of new Set(uids)) {
    const ref = db.doc(`usuarios/${uid}`), tokens = ((await ref.get()).data() || {}).fcm || [];
    if (!tokens.length) continue;
    // só "data": quem mostra a notificação é o web/sw.js
    const r = await admin.messaging().sendEachForMulticast({ tokens, data: { title, body, url: '/' }, webpush: { headers: { Urgency: 'high' } } });
    const mortos = tokens.filter((t, i) => !r.responses[i].success && ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'].includes(r.responses[i].error.code));
    if (mortos.length) await ref.update({ fcm: admin.firestore.FieldValue.arrayRemove(...mortos) });
  }
}

/* jogo novo e jogo cancelado: mudanças em grupos/{gid}.dados.evs */
exports.avisaJogos = onDocumentUpdated('grupos/{gid}', async ev => {
  const a = ev.data.before.data(), g = ev.data.after.data(), t = hoje();
  const antes = new Map(((a.dados || {}).evs || []).map(e => [e.id, e]));
  for (const e of (g.dados || {}).evs || []) {
    const old = antes.get(e.id), uids = quem(g, e).filter(u => u !== e.by); // quem criou não precisa de aviso
    if (!old) { if (e.rep || e.date >= t) await avisa(uids, `Jogo novo: ${e.n}`, `${quando(e)}. Abra o Quem Fica pra confirmar.`); continue; }
    for (const d of (e.cx || []).filter(d => d >= t && !(old.cx || []).includes(d)))
      await avisa(uids, `${e.n} foi cancelado`, `O jogo de ${dm(d)} não vai rolar.`);
  }
});

/* cópia do derive() do web/app.js (quem está confirmado e quem espera): se mudar lá, mude aqui */
function fila(e, r, players) {
  const L = Object.entries(r || {}).map(([pid, v]) => ({ pid: +pid, s: v.s, at: v.at || 0 })).filter(x => players.some(p => p.id === x.pid)).sort((a, b) => a.at - b.at);
  const vai = L.filter(x => x.s === 'vai').map(x => x.pid), lim = e.vagas > 0 ? e.vagas : 1e9;
  const mensal = id => (players.find(p => p.id === id) || {}).mensal;
  let conf = vai.slice(0, lim);
  if (e.pay === 'mensal' && vai.length > lim) { const keep = new Set([...vai.filter(mensal), ...vai.filter(id => !mensal(id))].slice(0, lim)); conf = vai.filter(id => keep.has(id)); }
  return { conf, wait: vai.filter(id => !conf.includes(id)) };
}

/* abriu vaga: alguém saiu e quem estava na lista de espera entrou (grupos/{gid}/presencas/{jogo@data}) */
exports.avisaVaga = onDocumentWritten('grupos/{gid}/presencas/{occ}', async ev => {
  const [id, d] = ev.params.occ.split('@');
  if (d < hoje()) return;
  const g = (await db.doc(`grupos/${ev.params.gid}`).get()).data() || {};
  const e = ((g.dados || {}).evs || []).find(x => x.id === id), players = (g.dados || {}).players || [];
  if (!e || (e.cx || []).includes(d)) return;
  const r = s => (s && s.exists ? s.data().r : null) || {};
  const antes = fila(e, r(ev.data.before), players), depois = fila(e, r(ev.data.after), players);
  const entrou = antes.wait.filter(pid => depois.conf.includes(pid));
  const uids = quem(g, e).filter(u => entrou.includes((g.perfis[u] || {}).pid));
  await avisa(uids, `Abriu vaga: ${e.n}`, `Saiu alguém e você entrou. Te esperamos ${dm(d)}, ${hrs(e.t)}!`);
});
