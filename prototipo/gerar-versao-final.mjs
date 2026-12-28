// Junta o app de web/ num arquivo só, sem login e com dados inventados: prototipo/versao-final.html.
// Uso: node prototipo/gerar-versao-final.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const WEB = join(import.meta.dirname, '..', 'web'), ler = f => readFileSync(join(WEB, f), 'utf8').replace(/\r\n/g, '\n');
const css = ler('styles.css').replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync(join(WEB, f), 'base64')})`);
let app = ler('app.js').trimEnd();
app = app.slice(0, app.lastIndexOf('}')) + 'window.QF_PROTOTIPO=d=>{closeSheet();S=d;migrate();render();$("view").scrollTop=0};\n}'; // o app vive num bloco fechado
app = app.replaceAll('</script', '<\\/script');
const corpo = /<section class="app"[\s\S]*<\/section>/.exec(ler('index.html'))[0];
const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Quem Fica: protótipo da versão final</title>
<meta name="claude:search" content="Protótipo que funciona do app Quem Fica, para organizar jogos entre amigos. A pessoa testa tirar alguém do sorteio, jogar melhor de 3, zerar o placar e comparar um visual novo do placar. Tela de celular com placar laranja e azul, e botões de situações prontas. Jogadores inventados.">
<style>${css}
/* só do protótipo */
html,body{overflow:auto}
body{background:#d9430d;display:grid;grid-template-columns:minmax(0,400px) minmax(0,390px);gap:56px;justify-content:center;align-items:center;min-height:100vh;padding:24px}
.app{height:min(844px,calc(100vh - 48px));height:min(844px,calc(100dvh - 48px));border-radius:28px;border:8px solid #10131a}
.pt{color:#fff;display:grid;gap:14px}
.pt h1{font:700 48px/1 'Barlow Condensed',sans-serif;margin:0;text-wrap:balance}
.pt p{margin:0;font-size:17px;max-width:42ch}
.pt div{display:grid;gap:8px}
.pt button{min-height:52px;padding:8px 16px;border-radius:12px;background:#f6f3ed;color:#10131a;text-align:left;font-weight:600;line-height:1.25}
.pt button small{display:block;font-weight:400;font-size:14px}
.pt button[aria-pressed=true]{background:#1740d8;color:#fff}
.pt .nota{font-size:14px}
@media(max-width:820px){body{grid-template-columns:minmax(0,1fr);gap:14px;padding:14px 10px;align-items:start}.pt h1{font-size:30px}.pt p:not(.nota){font-size:15px}.pt div{grid-template-columns:1fr 1fr}.app{height:min(760px,calc(100dvh - 20px))}}
/* visual proposto: etapas numa linha e placar pra ler de longe */
body.novo .steps{display:flex;overflow-x:auto;scrollbar-width:none;margin-inline:-16px;padding-inline:16px}
body.novo .steps button{flex:none;padding-inline:14px}
body.novo .board .big{font-size:128px;line-height:.95}
body.novo .board .pts button{min-height:64px;font-size:26px}
body.novo .board .side{padding-block:16px}
</style>
</head>
<body>
<aside class="pt">
  <h1>Teste a versão final</h1>
  <p>É o app de verdade, sem login. Escolha uma situação e mexa à vontade.</p>
  <div>
    <button data-caso="sair">Alguém quer parar<small>Diego jogou 1 e quer sair</small></button>
    <button data-caso="fim">Falta 1 ponto<small>Marque +1 e o fim aparece</small></button>
    <button data-caso="md3">Melhor de 3<small>Laranja já ganhou o 1º jogo</small></button>
    <button data-caso="zero">Primeira visita<small>Como abre pra quem vem do post</small></button>
  </div>
  <button id="novo" aria-pressed="false">Ver o visual proposto do placar<small>Número maior e etapas numa linha. Ainda é só ideia.</small></button>
  <p class="nota">Jogadores inventados. Nada do que você fizer aqui chega ao app em uso.</p>
</aside>
${corpo}
<script>window.QF_FIREBASE=null;window.QF_VAPID=null;
for(const n of ['localStorage','sessionStorage']){let ok=1;try{window[n].length}catch(e){ok=0}
  if(!ok){const m={};Object.defineProperty(window,n,{value:{getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]},clear(){for(const k in m)delete m[k]}}})}}</script>
<script>${ler('movimento.js')}</script>
<script>${app}</script>
<script>{
const nomes=['Ana','Bruno','Carla','Diego','Elisa','Felipe','Gabi','Hugo','Iris'];
const d2=n=>String(n).padStart(2,'0'),dt=new Date(),hoje=dt.getFullYear()+'-'+d2(dt.getMonth()+1)+'-'+d2(dt.getDate());
const base=mais=>({players:nomes.map((n,i)=>({id:i+1,n,l:3,p:'',g:'',fx:false,mensal:false,mok:true,furos:0})),nid:10,eid:1,sp:'volei',per:3,rule:'fila',max:3,
  tgt:{volei:15,futebol:2,basquete:15,futevolei:18},by2:{volei:true},dur:{volei:0},md:{},house:{},pairs:[],mix:false,m:2,st:{a:1,b:0},clk:{left:0,run:false,at:0},ev:[],
  evs:[{id:'e1',n:'Vôlei da turma',sp:'volei',rep:true,dow:dt.getDay(),date:'',t:'19:00',f:'21:00',loc:'Quadra da praça',addr:'',vagas:0,pay:'free',val:0,mval:0,prazo:2,min:6,paid:{}}],
  pres:{['e1@'+hoje]:Object.fromEntries(nomes.map((n,i)=>[i+1,{s:'vai',at:i+1}]))},live:'e1',dia:hoje,tab:'agenda',evOpen:'e1',step:'placar',sf:'hoje',stat:'pt',noInstall:true,fora:[],
  present:[1,2,3,4,5,6,7,8,9],A:[1,2,3],B:[4,5,6],Q:[7,8,9],h:[{m:1,sp:'volei',a:[1,2,3],b:[4,7,8],sa:15,sb:11,w:'a',q:[5,6,9],d:hoje,t:'19:20',jg:'e1'}],...mais});
const pontos=(a,b)=>[...Array(a).fill('a'),...Array(b).fill('b')].map((side,i)=>({id:i+1,m:2,sp:'volei',d:hoje,side,k:'pt',v:1,sc:1,pid:null,t:'19:30',jg:'e1'}));
const casos={sair:()=>base({ev:pontos(3,2),eid:6}),fim:()=>base({ev:pontos(14,10),eid:25}),
  md3:()=>base({md:{volei:3},st:{a:0,b:0},h:[{m:1,sp:'volei',a:[1,2,3],b:[4,5,6],sa:15,sb:11,w:'a',q:[7,8,9],d:hoje,t:'19:20',jg:'e1'}],ev:pontos(9,14),eid:24}),
  zero:()=>base({players:[],nid:1,evs:[],pres:{},present:[],A:[],B:[],Q:[],h:[],live:null,evOpen:null})};
document.querySelectorAll('[data-caso]').forEach(b=>b.onclick=()=>{QF_PROTOTIPO(casos[b.dataset.caso]());
  document.querySelectorAll('[data-caso]').forEach(x=>x.setAttribute('aria-pressed',x===b));if(innerWidth<=820)document.getElementById('app').scrollIntoView({block:'center'})});
const novo=document.getElementById('novo');novo.onclick=()=>novo.setAttribute('aria-pressed',document.body.classList.toggle('novo'));
QF_PROTOTIPO(casos.sair());document.querySelector('[data-caso]').setAttribute('aria-pressed',true);
}</script>
</body>
</html>`;
writeFileSync(join(import.meta.dirname, 'versao-final.html'), html);
