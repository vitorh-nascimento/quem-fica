// Mostra quais sites conseguem usar a chave web do Firebase. Rode com: npm run test:chave
// Só lê: pede a configuração pública do login, manda uma renovação de login falsa (sempre negada) e baixa a descrição
// pública da API do Firestore. Não cria conta e não abre o banco. Fica fora do "npm test" porque fala com o Google de verdade.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const KEY = /apiKey: '([^']+)'/.exec(readFileSync(join(import.meta.dirname, '..', 'web', 'firebase-config.js'), 'utf8'))[1];
const APIS = {
  'Identity Toolkit': [`https://identitytoolkit.googleapis.com/v1/projects?key=${KEY}`],
  'Token Service': [`https://securetoken.googleapis.com/v1/token?key=${KEY}`, { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: 'invalido' }) }],
  'Cloud Firestore': [`https://firestore.googleapis.com/$discovery/rest?version=v1&key=${KEY}`],
};
const SITES = [
  ['https://quem-fica-app.vercel.app/', true], // endereços antigos: hoje só desviam pro novo
  ['https://quem-fica-mu.vercel.app/', true],
  ['https://quem-fica.firebaseapp.com/', true],
  ['https://quem-fica.web.app/', true], // o app
  ['http://localhost:5173/', true],
  ['https://www.example.com/', false], // site desconhecido
  ['', false], // pedido sem dizer de que site vem
];

async function pede([url, opts], site) {
  const res = await fetch(url, { ...opts, headers: site ? { Referer: site } : {}, signal: AbortSignal.timeout(15000) });
  const corpo = await res.json().catch(() => ({})), motivo = corpo.error?.message || '';
  if (res.ok || motivo === 'INVALID_REFRESH_TOKEN') return 'aceito'; // a chave passou; o login falso é que não vale
  if (res.status === 403) return 'recusado';
  return `sem resposta clara (${res.status} ${motivo})`;
}

let erros = 0;
for (const [site, deve] of SITES) for (const [api, pedido] of Object.entries(APIS)) {
  const r = await pede(pedido, site).catch(e => `sem resposta clara (${e.message})`);
  const certo = r === (deve ? 'aceito' : 'recusado');
  if (!certo) erros++;
  console.log(`${certo ? 'certo ' : 'ERRADO'}  ${(site || '(sem site)').padEnd(36)} ${api.padEnd(17)} ${r}`);
}
console.log(erros ? `\n${erros} resultado(s) diferente(s) do esperado. Veja "Limitar a chave" em docs/FIREBASE.md.` : '\nA chave só aceita os endereços do app.');
process.exitCode = erros ? 1 : 0;
