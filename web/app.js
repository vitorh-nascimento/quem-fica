{
const SP={
  volei:{n:'Vôlei',unit:'pontos',btn:[1],tgt:25,by2:true,stats:[['pt','Ponto',1],['ace','Ace'],['blk','Bloqueio'],['def','Defesa'],['err','Erro']],hl:['pt','blk','def']},
  futebol:{n:'Futebol',unit:'gols',btn:[1],tgt:2,clock:600,stats:[['gol','Gol',1],['ast','Assistência'],['sav','Defesa do goleiro'],['des','Desarme']],hl:['gol','ast','sav']},
  basquete:{n:'Basquete',unit:'pontos',btn:[1,2,3],tgt:15,stats:[['pts','Pontos',1],['reb','Rebote'],['ast','Assistência'],['toc','Toco'],['rou','Roubo']],hl:['pts','reb','toc']},
  futevolei:{n:'Futevôlei',unit:'pontos',btn:[1],tgt:18,by2:true,stats:[['pt','Ponto',1],['blk','Bloqueio'],['def','Defesa'],['err','Erro']],hl:['pt','blk','def']}
};
const SIDE={a:'Laranja',b:'Azul'};
const SHORT={pt:'Pts',ace:'Aces',blk:'Bloq.',def:'Def.',err:'Erros',gol:'Gols',ast:'Assist.',sav:'Def. gol',des:'Desarm.',pts:'Pts',reb:'Reb.',toc:'Tocos',rou:'Roubos'};
const HOUSE={
  volei:['Saque por baixo liberado','Bola na linha é dentro','Toque na rede é ponto do adversário','Quem chega entra no fim da fila'],
  futebol:['Goleiro revezando a cada gol','Sem carrinho','Lateral cobrado com o pé','Quem chega entra no fim da fila'],
  basquete:['Quem sofre a falta pede, sem discussão','Cesta de fora do arco vale 3','Quem faz a cesta mantém a posse','Quem chega entra no fim da fila'],
  futevolei:['Bola na linha é dentro','Sem cabeça no saque','Máximo de 3 toques por lado','Quem chega entra no fim da fila']
};
/* Como se joga. Conferido nos livros de regras em 29/12/2026; as fontes estão em docs/ARQUITETURA.md.
   lances = [o que aconteceu, resposta curta, explicação]; ponto e muda = frases; falta = [nome, explicação]; pena = o que acontece depois da falta */
const COMO={
  volei:{
    lances:[
      ['Ataquei, o outro time encostou e a bola foi pra fora','Ponto nosso.','Se ainda tiverem toques, eles podem salvar a bola antes de ela cair.'],
      ['Ataquei e a bola foi pra fora sem ninguém encostar','Ponto deles.',''],
      ['Ataquei, bateu no bloqueio e caiu direto fora','Ponto nosso.','Vale dos dois lados da rede.'],
      ['Ataquei, bateu no bloqueio e caiu dentro da nossa quadra','Ponto deles.',''],
      ['A bola caiu em cima da linha','Foi dentro.','Basta encostar na linha.'],
      ['O saque encostou na rede e passou','O jogo segue.',''],
      ['A bola bateu no pé ou na perna','O jogo segue.','Vale usar qualquer parte do corpo. Só o saque é com a mão ou o braço.']],
    ponto:['Todo lance vale 1 ponto, não importa quem sacou.','Quem faz o ponto saca. Se o saque era do outro time, quem ganhou roda uma posição.','Cada time dá até 3 toques pra devolver a bola. O bloqueio não conta como toque.','Na regra oficial, cada set vai até 25, com 2 pontos de diferença.'],
    falta:[
      ['Dar 4 toques','O máximo é 3 por time.'],
      ['Tocar duas vezes seguidas','A mesma pessoa não pode, a não ser logo depois de bloquear.'],
      ['Segurar ou carregar a bola','O toque precisa ser rápido.'],
      ['Encostar na rede','É falta de quem está na jogada.'],
      ['Invadir por baixo da rede','Não pode passar o pé inteiro nem atrapalhar o outro time.'],
      ['Pisar na linha no saque','Só pode depois de bater na bola.'],
      ['Bloquear o saque','O bloqueio só vale nos ataques.']],
    pena:'Depois da falta: 1 ponto e o saque pro outro time.',
    muda:['Na areia',['O bloqueio conta como 1 dos 3 toques.','Pode passar por baixo da rede, se não atrapalhar o outro time.','Na regra oficial, cada set vai até 21.']]},
  futebol:{
    intro:'Aqui vale a regra do society. O que muda no campo e no futsal está mais abaixo.',
    lances:[
      ['Chutei, o outro time desviou e a bola saiu pela lateral','Lateral nosso.','No society, a cobrança é com as mãos.'],
      ['Chutei, o outro time desviou e a bola saiu pela linha de fundo deles','Escanteio nosso.','No society, também é com as mãos.'],
      ['Chutei pra fora, pela linha de fundo deles, sem ninguém encostar','Bola deles.','Sai da área deles.'],
      ['A bola parou em cima da linha do gol','Não foi gol.','Ela precisa passar inteira.'],
      ['A bola bateu na trave e voltou','O jogo segue.',''],
      ['Cobraram o lateral e a bola entrou direto no gol','Não valeu.','Outra pessoa, sem ser o goleiro, precisa tocar na bola antes.']],
    ponto:['Cada gol vale 1. A bola precisa passar inteira pela linha, entre as traves.','Gol contra vale pro outro time.','Gol de pênalti também vale 1.'],
    falta:[
      ['Empurrar, segurar, chutar ou derrubar alguém',''],
      ['Dar carrinho','No society, é falta sempre que tem disputa de bola.'],
      ['Usar a mão ou o braço','Só o goleiro pode, dentro da área dele.'],
      ['Levantar o pé ou a sola perto de alguém','É perigoso, mesmo sem encostar.'],
      ['Recuar pro goleiro pegar com a mão','Ele não pode pegar a bola que um colega passou de propósito. De cabeça, pode.']],
    pena:'Depois da falta: o outro time cobra. Se alguém empurrou, derrubou, deu carrinho ou usou a mão dentro da própria área, é pênalti. Recuo pro goleiro e pé alto sem encostar não são pênalti.',
    muda:['No campo e no futsal',['Lateral: no campo é com as mãos. No futsal é com o pé.','Escanteio: nos dois é com o pé.','Impedimento: só existe no campo.','Carrinho: nos dois, só é falta se atingir alguém ou for perigoso.','Recuo: nos dois, o goleiro só não pode pegar com a mão a bola que um colega passou com o pé ou cobrou no lateral.','Goleiro no futsal: depois de soltar a bola, só pode receber de novo no próprio lado da quadra se o outro time encostar nela.']]},
  basquete:{
    lances:[
      ['O outro time encostou por último e a bola saiu','Bola nossa.',''],
      ['A bola encostou na linha da quadra','Já saiu.','Pisar na linha com a bola também conta como fora.'],
      ['Arremessei de três com o pé na linha','Vale 2.',''],
      ['Sofri falta no arremesso e a bola entrou','A cesta vale.','E ainda tem 1 lance livre.'],
      ['Uma pessoa de cada time segurou a bola ao mesmo tempo','Reveza.','Uma vez a bola é de um time, na próxima é do outro.']],
    ponto:['Cesta de dentro do arco vale 2.','Cesta de fora do arco vale 3.','Lance livre vale 1.','Depois da cesta, a bola é do outro time.','No 3x3 oficial, a cesta de dentro do arco vale 1 e a de fora vale 2.'],
    falta:[
      ['Bater, empurrar ou segurar alguém',''],
      ['Trombar ou colocar o pé na frente','']],
    pena:'Depois da falta: a bola é de quem sofreu, na lateral ou no fundo. Se foi no arremesso e a bola não entrou, são 2 lances livres, ou 3 se era de três. No jogo oficial, quando um time faz muitas faltas, as outras também dão lance livre.',
    muda:['Não é falta, mas perde a bola',['Dar mais de 2 passos sem quicar.','Parar de quicar e começar de novo.','Chutar a bola de propósito.']]},
  futevolei:{
    lances:[
      ['Ataquei, o outro time encostou e a bola foi pra fora','Ponto nosso.','Se ainda tiverem toques, eles podem salvar a bola antes de ela cair.'],
      ['Ataquei e a bola foi pra fora sem ninguém encostar','Ponto deles.',''],
      ['A bola bateu no braço ou na mão','Ponto do outro time.','Mesmo sem querer.'],
      ['A bola bateu no ombro','O jogo segue.','Pé, coxa, peito, ombro e cabeça valem.'],
      ['A bola caiu em cima da linha','Foi dentro.',''],
      ['O saque encostou na rede e passou','O jogo segue.','']],
    ponto:['Todo lance vale 1 ponto, não importa quem sacou.','Quem faz o ponto saca.','Cada time dá até 3 toques pra devolver a bola. O bloqueio não conta como toque.','Na regra oficial, o jogo vai até 18, com 2 pontos de diferença.'],
    falta:[
      ['Usar a mão ou o braço','Nem o antebraço pode.'],
      ['Dar 4 toques','O máximo é 3 por time.'],
      ['Tocar duas vezes seguidas','A mesma pessoa não pode, a não ser logo depois de bloquear.'],
      ['Prender ou carregar a bola','O toque precisa ser rápido.'],
      ['Encostar na rede','É falta mesmo longe da bola. Não conta se foi só o cabelo ou se a bola empurrou a rede em você.'],
      ['Errar o saque','É com o pé, com a bola na areia, atrás da linha do fundo.'],
      ['Bloquear o saque','O bloqueio só vale nos ataques.']],
    pena:'Depois da falta: 1 ponto e o saque pro outro time.'}
};
const KEY='quemfica.v1';
/* versão dos termos e da política de privacidade: é a data dos textos. Mudou algo importante neles? Troque aqui e em termos.html, e o app pede o aceite de novo */
window.QF_TERMOS='2026-12-28';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>ymd(new Date());
const BRL=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const brl=v=>BRL.format(+v||0);
const money=v=>(+v||0).toFixed(2).replace('.',',');
const parseMoney=x=>{x=String(x).trim().replace(/[^\d,.]/g,'');if(x.includes(','))x=x.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(x))x=x.replace(/\./g,'');return Math.max(0,+x||0)};
const hrs=t=>{const[h,m]=String(t).split(':');return(+h)+'h'+(m&&m!=='00'?m:'')};
const dd=n=>String(n).padStart(2,'0');
const dmy=d=>dd(d.getDate())+'/'+dd(d.getMonth()+1);
const toDMY=x=>x.split('-').reverse().join('/');
const parseDMY=x=>{const m=String(x).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(!m)return null;const d=new Date(+m[3],m[2]-1,+m[1]);return d.getMonth()===m[2]-1&&d.getDate()===+m[1]?ymd(d):null};
const cap=x=>x.charAt(0).toUpperCase()+x.slice(1);
const byName=(a,b)=>a.n.localeCompare(b.n,'pt-BR');
const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const TIMES=[];for(let h=5;h<24;h++)for(const m of['00','10','20','30','40','50'])TIMES.push(dd(h)+':'+m);
const tsel=(id,v)=>`<select id="${id}">${TIMES.map(t=>`<option value="${t}" ${t===v?'selected':''}>${hrs(t)}</option>`).join('')}</select>`;
const hm=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
let S,pending=null,grpSeg='pessoas',grpSp='volei';

function emptyState(){const s=sample();Object.assign(s,{pres:{},players:[],present:[],A:[],B:[],Q:[],st:{a:0,b:0},m:1,ev:[],h:[],evs:[],fora:[],saiu:{d:'',m:{},p:null},md:{},pairs:[],mix:false,house:{},live:null,step:'presenca',tab:'agenda',toast:'',nid:1,eid:1,dia:today()});return s}
/* exemplo inventado, só pra quem tocar em "Carregar exemplo"; o primeiro uso começa vazio */
function exemplo(){
  const s=emptyState();delete s.pres;
  s.players=['Ana','Bruno','Carla','Diego','Elisa','Felipe'].map((n,i)=>({id:i+1,n,l:3,p:'',g:'',fx:false,mensal:false,mok:true,furos:0}));
  s.nid=7;s.per=3;s.sp='volei';
  s.evs=[{id:'e1',n:'Vôlei na areia',sp:'volei',rep:false,dow:new Date().getDay(),date:today(),t:'18:20',f:'20:00',loc:'Quadra de areia',addr:'',vagas:12,pay:'free',val:0,mval:0,prazo:2,min:6,paid:{},conf:[1,2,3,4,5,6],no:[],wait:[]}];
  return s;
}
function sample(){
  const P=[['Dudu',4,'Levantador'],['Rafa',5,'Ponteiro'],['Japa',3,'Líbero'],['Biel',4,'Oposto'],['Tati',5,'Central'],['Mari',3,'Ponteira'],['Caio',2,'Coringa'],['Nando',4,'Central'],['Bia',3,'Levantadora'],['Gui',2,'Coringa'],['Paulinha',4,'Ponteira'],['Thiago',3,'Oposto'],['Ju',3,'Líbero'],['Pedrão',5,'Central'],['Lu',2,'Coringa'],['Marcão',3,'Coringa']].map((x,i)=>({id:i+1,n:x[0],l:x[1],p:x[2],g:['Tati','Mari','Bia','Paulinha','Ju','Lu'].includes(x[0])?'F':x[0]==='Você'?'':'M',fx:['Dudu','Bia'].includes(x[0]),mensal:[1,2,4,5,8,11].includes(i+1),mok:i+1!==8,furos:{6:1,13:2,10:1}[i+1]||0}));
  const s={sp:'volei',per:5,rule:'sorteio',max:2,tgt:{volei:25,futebol:2,basquete:15,futevolei:18},players:P,present:[2,5,1,8,11,4,6,9,12,3,7,14,10],A:[2,5,1,6,7],B:[8,11,4,9,3],Q:[12,14,10],st:{a:1,b:0},m:3,ev:[],h:[],clk:{left:600,run:false,at:0},tab:'agenda',sf:'hoje',stat:'pt',nid:18,eid:1,toast:'',evs:sampleEvs(),evOpen:null,evForm:false,mix:false,pairs:[{a:6,b:9,t:'j'}],dur:{volei:0,futebol:10,basquete:0,futevolei:0},by2:{volei:true,futebol:false,basquete:false,futevolei:true},house:{volei:['Saque por baixo liberado','Quem chega entra no fim da fila']}};
  const old=new Date();old.setDate(old.getDate()-7);
  const gen=(m,a,b,sa,sb,d,extra)=>{
    for(let i=0;i<sa+sb;i++){const side=i<sa?'a':'b',t=side==='a'?a:b;s.ev.push({id:s.eid++,m,sp:'volei',d,side,k:'pt',v:1,sc:1,pid:rnd()<.85?t[Math.floor(rnd()*t.length)]:null,t:''})}
    for(let i=0;i<extra;i++){const side=rnd()<.5?'a':'b',t=side==='a'?a:b,k=['ace','blk','def','def','blk','err'][Math.floor(rnd()*6)];s.ev.push({id:s.eid++,m,sp:'volei',d,side,k,v:1,sc:0,pid:t[Math.floor(rnd()*t.length)],t:''})}
  };
  gen(-1,[1,2,3,4,5],[6,8,9,11,14],25,22,ymd(old),18);
  s.h.push({m:-1,sp:'volei',a:[1,2,3,4,5],b:[6,8,9,11,14],sa:25,sb:22,w:'a',d:ymd(old)});
  gen(1,[2,5,1,6,10],[8,11,4,9,3],21,25,today(),14);
  gen(2,[8,11,4,9,3],[2,5,1,6,7],25,19,today(),16);
  gen(3,[2,5,1,6,7],[8,11,4,9,3],17,15,today(),9);
  s.h.unshift({m:1,sp:'volei',a:[2,5,1,6,10],b:[8,11,4,9,3],sa:21,sb:25,w:'b',d:today()});
  s.h.unshift({m:2,sp:'volei',a:[8,11,4,9,3],b:[2,5,1,6,7],sa:25,sb:19,w:'a',d:today()});
  s.ev.forEach(e=>{if(e.m===3)e.t=hm()});
  return s;
}
function load(){try{const r=localStorage.getItem(KEY);if(r)return JSON.parse(r)}catch(e){}return null}
const EMU=['localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).has('emu');
const HAS_CLOUD=!!(window.QF_FIREBASE||EMU);
/* O app abre sempre na Agenda, com os dados do aparelho. Conta e grupo são opcionais:
   inGroup  = o estado S é o do grupo (nuvem)
   wantAccount = a pessoa pediu pra entrar ou criar grupo
   invited  = abriu um link de convite */
let inGroup=false,wantAccount=sessionStorage.getItem('quemfica.conta')==='1',invited=new URLSearchParams(location.search).has('c');
/* link de um jogo (?c=...&j=...): guarda pra abrir o jogo depois do login */
const JOGO='quemfica.jogo';
{const j=new URLSearchParams(location.search).get('j');if(j&&/^e\w+$/.test(j))sessionStorage.setItem(JOGO,j);else if(invited)sessionStorage.removeItem(JOGO)}
function askAccount(on){wantAccount=on;try{on?sessionStorage.setItem('quemfica.conta','1'):sessionStorage.removeItem('quemfica.conta')}catch(e){}}
const hadGroup=()=>localStorage.getItem('quemfica.grupo')==='1';
const LOCAL_KEYS=['tab','evOpen','step','noInstall','sf','stat','sp','evForm'];
const QF=()=>window.QF_CLOUD;
const ready=()=>inGroup&&QF().status==='ready';
const admin=()=>!inGroup||(ready()&&QF().isAdmin());
const member=()=>ready()&&!QF().isAdmin();
const visitor=()=>ready()&&QF().isVisitor();
const isV=p=>!!p.v;
/* quem pode mexer no placar: sem nuvem, todo mundo; com nuvem, quem pegou a marcação (ou, se ninguém pegou, quem organiza) */
const canScore=()=>{if(!ready())return true;const C=QF(),m=C.group.marcador;return m?m===C.user.uid:C.isAdmin()};
const SCORE='add minus who pl st undo moeda fin finq finok finso finmix remix fw fok su sst clk clkr hed hw hst hok hapaga hapagaok finde finrod zplacar zplacarok'.split(' ');
function save(){
  if(!inGroup){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}return}
  const ui={};LOCAL_KEYS.forEach(k=>ui[k]=S[k]);try{localStorage.setItem('quemfica.ui',JSON.stringify(ui))}catch(e){}
  if(ready()){QF().push(S);guardaVisto()}
}
/* Novidades: sem servidor. Compara o grupo com o que este aparelho viu da última vez.
   Só roda quando chegam dados da nuvem; o save() guarda o que a própria pessoa mudou, pra não virar novidade. */
let novas=[];
/* lado da quadra: só muda o desenho neste aparelho, os times e o histórico não mudam */
/* animações e sons ficam em movimento.js; sem ele, nada muda no app */
const gesto=(nome,x)=>{if(window.QF_GESTO)QF_GESTO(nome,x)};
const botaoSom=()=>window.QF_SOM?`<button class="btn sm" data-act="som">Som: ${QF_SOM.ligado()?'sim':'não'}</button>`:'';
const LADO='quemfica.lado';
const trocado=on=>document.body.classList.toggle('inv',on);
trocado(localStorage.getItem(LADO)==='1');
const vistoK=()=>'quemfica.visto.'+QF().gid;
function guardaVisto(){
  const pid=QF().myPid();S.evs.forEach(derive);
  try{localStorage.setItem(vistoK(),JSON.stringify({ids:S.evs.map(e=>e.id),cx:S.evs.filter(isCx).map(occ),w:S.evs.filter(e=>pid&&e.wait.includes(pid)).map(occ)}))}catch(e){}
}
function novidades(){
  let v=null;try{v=JSON.parse(localStorage.getItem(vistoK()))}catch(e){}
  if(v){
    const pid=QF().myPid(),t=today(),add=x=>{if(!novas.includes(x))novas.push(x)};
    for(const e of S.evs){
      const k=occ(e),quando=`${DOWL[nextDate(e).getDay()]}, ${dmy(nextDate(e))}`;
      if(ymd(nextDate(e))<t||visitor()&&e.id!==QF().myGame())continue;
      if(isCx(e)){if(!v.cx.includes(k))add(`${e.n} de ${quando} foi cancelado.`);continue}
      if(pid&&v.w.includes(k)&&e.conf.includes(pid))add(`Abriu vaga no ${e.n} de ${quando} e você entrou!`);
      if(!v.ids.includes(e.id)&&e.by!==QF().user.uid)add(`Jogo novo: ${e.n}, ${whenTxt(e)}.`);
    }
  }
  guardaVisto();
}
/* aviso no celular: só aparece com o push configurado (QF_VAPID) e num navegador que aceita (no iPhone, só instalado) */
/* aviso já liberado: renova o token uma vez por abertura (o FCM troca de vez em quando) */
let pushOk=false;
function renovaPush(){if(!pushOk&&window.QF_VAPID&&window.Notification&&Notification.permission==='granted'&&QF().pushOn){pushOk=true;QF().pushOn().catch(console.error)}}
const pushPode=()=>ready()&&window.QF_VAPID&&'PushManager' in window&&window.Notification&&Notification.permission==='default'&&!localStorage.getItem('quemfica.nopush');
function gated(){
  if(!HAS_CLOUD)return false;
  const st=QF()?QF().status:'loading';
  if(inGroup)return st!=='ready';
  if(st==='ready')return false;
  if(wantAccount||invited||st==='aceite'&&QF().grupos.length)return true;
  return hadGroup()&&(st==='loading'||st==='error');
}
/* ninguém entrou na conta: mostra o Entrar no cabeçalho e na Agenda vazia. No 'loading' não, pra não piscar pra quem já entrou */
const deslogado=()=>HAS_CLOUD&&!inGroup&&!gated()&&!!QF()&&['signedOut','error'].includes(QF().status);
/* volta pros dados do aparelho */
function useDevice(){
  inGroup=false;novas=[];localStorage.removeItem('quemfica.grupo');
  S=load()||emptyState();S.tab='agenda';S.evOpen=null;migrate();
}
const apelido=m=>m&&typeof m.apelido==='string'?m.apelido.trim().slice(0,24):'';
const nomeDe=m=>apelido(m)||String((m&&m.nome)||'?');
/* o que veio da nuvem vira o estado do app; campos de tela continuam os deste aparelho */
function applyCloud(){
  const C=QF(),ui={},toast=S.toast;LOCAL_KEYS.forEach(k=>ui[k]=S[k]);
  S=Object.assign(emptyState(),JSON.parse(JSON.stringify(C.core||{})),ui);
  S.ev=[];S.h=[];
  for(const d of Object.keys(C.dias||{}).sort()){S.ev.push(...(C.dias[d].ev||[]));S.h.push(...(C.dias[d].h||[]))}
  S.ev.sort((a,b)=>a.id-b.id);S.h.sort((a,b)=>b.d.localeCompare(a.d)||b.m-a.m);
  // quem marca sem ser organizador não grava eid: o próximo lance segue o maior número que já existe
  S.eid=S.ev.reduce((n,e)=>Math.max(n,(+e.id||0)+1),+S.eid||1);
  S.pres=JSON.parse(JSON.stringify(C.presencas||{}));
  // apelido escolhido por cada pessoa aparece no lugar do nome; n0 guarda o do cadastro (não é regravado)
  for(const m of Object.values((C.group&&C.group.perfis)||{})){const p=m&&apelido(m)&&S.players.find(p=>p.id===m.pid);if(p){p.n0=p.n;p.n=apelido(m)}}
  // características que a própria pessoa preencheu (espM não volta pra nuvem)
  for(const m of Object.values((C.group&&C.group.perfis)||{})){const p=m&&m.esp&&S.players.find(p=>p.id===m.pid);if(p)p.espM=m.esp}
  migrate();S.toast=toast;
  // quem excluiu a conta sai da lista de jogadores, mas não consegue se tirar dos times e da fila
  const existe=id=>S.players.some(p=>p.id===id);
  ['present','A','B','Q','fora'].forEach(k=>S[k]=S[k].filter(existe));S.pairs=S.pairs.filter(r=>existe(r.a)&&existe(r.b));
  C.mark(S);
}
/* excluir a conta: EXCLUIR marca a ida ao Google pra confirmar o login; TCHAU mostra o aviso depois que a página recarrega */
const EXCLUIR='quemfica.excluir',TCHAU='quemfica.tchau';
function openDelete(){
  openSheet('Excluir minha conta','<div id="del"><h3>Excluir minha conta</h3><p role="status">Vendo seus grupos…</p><button class="btn" style="width:100%" data-act="close">Cancelar</button></div>');
  const tela=$('del'); // se fechar ou abrir outra coisa enquanto carrega, não reabre
  QF().deletePlan().then(p=>{if($('del')===tela)tela.innerHTML=delHtml(p)})
    .catch(e=>{console.error(e);if($('del')===tela)tela.innerHTML='<h3>Excluir minha conta</h3><p>Não deu pra ver seus grupos. Nada foi apagado. Confira a internet e tente de novo.</p><button class="btn" style="width:100%" data-act="close">Fechar</button>'});
}
function delHtml(p){
  if(p.entrar)return`<h3>Excluir minha conta</h3><p>Antes, confirme que é você: o Google vai pedir sua conta de novo. Nada é apagado agora.</p><p id="del-e" role="alert"></p><div class="grid2"><button class="btn" data-act="close">Cancelar</button><button class="btn gbtn" data-act="delauth">${GICON}Confirmar com Google</button></div>`;
  const pes=n=>n+(n===1?' pessoa':' pessoas'),L=localCount();
  const item=g=>`<li><b>${esc(g.nome)}</b>${!g.dono?'<small>Você sai do grupo. Seu nome na lista e suas presenças são apagados.</small>'
    :!g.outros?'<small>Só você está neste grupo. Ele é apagado inteiro.</small>'
    :`<small>Você é dono e tem mais ${pes(g.outros)} no grupo.${g.herdeiros.length?'':' Ninguém pode ficar no seu lugar, porque entraram só pra um jogo.'}</small>
      <label class="w">O que fazer com o grupo<select data-gid="${esc(g.gid)}" required><option value="">Escolha</option>${g.herdeiros.map(h=>`<option value="u:${esc(h.uid)}">Passar para ${esc(h.nome)}${h.adm?' (adm)':''}</option>`).join('')}<option value="apaga">Apagar o grupo pra todo mundo</option></select></label>`}</li>`;
  return`<h3>Excluir minha conta</h3><p>Não dá pra desfazer. Seu login e seus dados nos grupos são apagados.</p>
  <form class="evf" id="delf">${p.grupos.length?`<ul class="list w dgs">${p.grupos.map(item).join('')}</ul><p class="w">Num grupo que continua, as partidas em que você jogou ficam no histórico sem seu nome.</p>`:''}
  ${p.grupos.some(g=>g.pix)?'<p class="w"><b>Pix:</b> tem jogo com chave Pix cadastrada por quem organiza, e o app não sabe de quem ela é. Se for sua, cancele e tire a chave em Editar jogo antes de excluir.</p>':''}
  ${L?`<label class="ck w"><input type="checkbox" id="del-l"> Apagar também o que está só neste aparelho (${L.p} jogador${L.p===1?'':'es'}, ${L.e} jogo${L.e===1?'':'s'})</label>`:''}
  <p class="w"><a href="/privacidade#excluir">O que é apagado e o que fica</a></p>
  <div class="acts"><button class="btn" type="button" data-act="close">Cancelar</button><button class="btn dark" type="submit">Excluir de vez</button></div></form>`;
}
function excluiConta(f){
  const destino={},local=!!($('del-l')&&$('del-l').checked);
  f.querySelectorAll('select[data-gid]').forEach(s=>destino[s.dataset.gid]=s.value==='apaga'?'':s.value.slice(2));
  $('del').innerHTML='<h3>Excluindo…</h3><p role="status">Não feche o app. Pode levar alguns segundos.</p>';
  QF().deleteAccount(destino).then(ok=>{
    if(!ok){closeSheet();render();return}
    if(inGroup)useDevice();
    if(local)S=emptyState(); // o save() ao sair da página grava o estado vazio
    Object.keys(localStorage).filter(k=>/^quemfica\.(grupo|ui|nopush|visto\..*)$/.test(k)).forEach(k=>localStorage.removeItem(k));
    save();sessionStorage.clear();sessionStorage.setItem(TCHAU,'1');location.replace(EMU?'/?emu':'/');
  });
}
let sheetRefresh=null,askedPick=false,viewDirty=false;
let jogoTimer=0;
/* visitante sem jogo marcado e sem partida jogada some da lista no "novo dia" */
/* o "hoje" (presença, times, fila, sequência) zera sozinho quando vira o dia; quem organiza é quem grava */
function autoDia(){
  const t=today();
  if(inGroup&&!(ready()&&QF().isAdmin()))return false;
  if(!S.dia){S.dia=t;return true}
  if(S.dia===t)return false;
  dropVisitors();S.present=[];S.fora=[];S.A=[];S.B=[];S.Q=[];S.st={a:0,b:0};S.live=null;newMatch();S.dia=t;return true;
}
function dropVisitors(){
  const used=new Set();
  S.h.forEach(h=>{h.a.forEach(i=>used.add(i));h.b.forEach(i=>used.add(i))});
  S.ev.forEach(e=>used.add(e.pid));
  S.evs.forEach(e=>{[...e.conf,...e.wait,...e.no].forEach(i=>used.add(i))});
  const ids=new Set(S.players.filter(p=>isV(p)&&!used.has(p.id)&&!ownerOfPid(p.id)).map(p=>p.id));
  if(ids.size)S.players=S.players.filter(p=>!ids.has(p.id));
}
function autoAddVisitor(){
  const C=QF(),x=C.autoAdd;if(!x||C.myPid())return;C.autoAdd=null;
  askedPick=true; // já está entrando: sem isto, o aviso da nuvem chamaria joinList() e gravaria a pessoa de novo
  C.addMe(x).catch(e=>{console.error(e);S.toast='Não deu pra te colocar na lista do jogo. Abra o link de novo.';render()});
}
function openLinked(){
  const j=sessionStorage.getItem(JOGO);if(!j||!ready())return;
  const e=evById(j);
  if(!e){ // pode ser dado antigo do aparelho: espera a nuvem antes de desistir
    if(!jogoTimer)jogoTimer=setTimeout(()=>{jogoTimer=0;if(sessionStorage.getItem(JOGO)===j&&ready()&&!evById(j)){sessionStorage.removeItem(JOGO);S.toast='Esse jogo não existe mais. Veja os próximos aqui na Agenda.';render()}},5000);
    return;
  }
  sessionStorage.removeItem(JOGO);S.tab='agenda';S.evOpen=j;S.step='presenca';$('view').scrollTop=0;
}
window.addEventListener('qfcloud',ev=>{
  const C=QF(),t=ev.detail.type;
  const out=C.status==='signedOut'||C.status==='noGroup';
  if(C.status!=='signedOut')aceito=false;
  if(t==='data'){inGroup=true;invited=false;askAccount(false);localStorage.setItem('quemfica.grupo','1');applyCloud();apagaEnderecos();apagaPix();novidades();renovaPush();if(autoDia()){save();render()}autoAddVisitor();openLinked()}
  else if(out){
    if(inGroup)useDevice();else localStorage.removeItem('quemfica.grupo');
    if(C.status==='noGroup')invited=false;
  }
  if(C.error&&(ready()||!gated())){S.toast=esc(C.error);C.error=''}
  // voltou do Google depois de confirmar a conta pra excluir
  if((C.status==='ready'||C.status==='noGroup')&&sessionStorage.getItem(EXCLUIR)){sessionStorage.removeItem(EXCLUIR);openDelete()}
  const f=document.activeElement;
  if(t==='data'&&f&&$('view').contains(f)&&/INPUT|TEXTAREA|SELECT/.test(f.tagName))viewDirty=true;else render();
  if(t==='data'&&sheetRefresh)sheetRefresh();
  // só depois dos dados chegarem: sem nome livre na lista, entra direto; senão pergunta quem é
  if(t==='data'&&C.status==='ready'&&!askedPick&&!C.myPid()&&!sheet.classList.contains('on')){
    askedPick=true;if(!C.isAdmin()&&!freePlayers().length)joinList();else openPickMe();
  }
});
document.addEventListener('focusout',()=>{if(viewDirty){viewDirty=false;setTimeout(render,0)}});
const P=id=>S.players.find(p=>p.id===id)||{n:'(saiu)',l:1,p:''};
const nm=id=>esc(P(id).n);
const sp=()=>SP[S.sp];
const durS=()=>((S.dur&&S.dur[S.sp])||0)*60;
const by2=()=>!!(S.by2&&S.by2[S.sp]);
const scoreK=()=>sp().stats[0][0];
const statN=k=>(sp().stats.find(x=>x[0]===k)||[k,k])[1];
const sc=side=>S.ev.filter(e=>e.m===S.m&&e.sc&&e.side===side).reduce((t,e)=>t+e.v,0);
const doJogo=()=>S.live?{jg:S.live}:{};
const liveEv=()=>S.live&&evById(S.live);
const sideOf=id=>S.A.includes(id)?'a':S.B.includes(id)?'b':null;
/* posição e fixo por esporte: o que a pessoa preencheu (espM) > o que o organizador cadastrou (esp) > o cadastro antigo */
/* o cadastro antigo (uma posição só) vale pro esporte principal do grupo: o dos jogos da agenda, ou vôlei */
const mainSp=()=>{const n={};(S.evs||[]).forEach(e=>n[e.sp]=(n[e.sp]||0)+1);return Object.keys(n).sort((a,b)=>n[b]-n[a])[0]||'volei'};
const ft=(id,k)=>{const p=typeof id==='object'?id:P(id);k=k||S.sp;const m=(p.espM||{})[k]||{},e=(p.esp||{})[k]||{},old=k===mainSp()?p:{},pick=f=>m[f]!==undefined?m[f]:e[f]!==undefined?e[f]:old[f];
  return{p:String(pick('p')||''),fx:!!pick('fx')}};
function clockLeft(){const c=S.clk;return c.run?Math.max(0,c.left-(Date.now()-c.at)/1000):c.left}
const fmt=s=>{s=Math.ceil(s);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
/* quem já bateu a pontuação da regra com este placar */
const bateu=(a,b)=>{const t=S.tgt[S.sp],v2=by2();return!(t>0)?null:a>=t&&(!v2||a-b>=2)?'a':b>=t&&(!v2||b-a>=2)?'b':null};
function winner(){
  const a=sc('a'),b=sc('b'),r=bateu(a,b);
  if(r)return r;
  if(durS()&&clockLeft()<=0&&a!==b)return a>b?'a':'b';
  return null;
}
function drawScore(a,b){
  /* o que a galera configurou (fixos, times mistos, duplas) */
  const cnt=(t,f)=>t.filter(id=>f(P(id))).length;
  let sc=0;
  sc+=Math.max(0,Math.abs(cnt(a,p=>ft(p).fx)-cnt(b,p=>ft(p).fx))-1)*3;
  if(S.mix)sc+=Math.max(0,Math.abs(cnt(a,p=>p.g==='F')-cnt(b,p=>p.g==='F'))-1)*2;
  (S.pairs||[]).forEach(r=>{const ina=t=>t.includes(r.a)&&t.includes(r.b);const both=[...a,...b];if(!both.includes(r.a)||!both.includes(r.b))return;const tog=ina(a)||ina(b);if(r.t==='j'&&!tog)sc+=.6;if(r.t==='s'&&tog)sc+=3});
  return sc;
}
/* partidas de hoje, da mais nova pra mais velha. `atual`: conta também a que está em quadra e ainda não foi salva */
const jogosHoje=atual=>[...(atual?[{a:S.A,b:S.B,q:S.Q}]:[]),...S.h.filter(h=>h.d===today())];
/* sorteio: entre 700 divisões ao acaso, vale nesta ordem: regras da galera, não sair igual a `antes`,
   repetir menos parceiros de hoje (os da última partida pesam mais). Empate é sorte. */
function balance(ids,n,antes=[],atual=false){
  const k=Math.min(n,Math.ceil(ids.length/2)),key=t=>[...t].sort().join(),ja=key(antes),junto={};
  jogosHoje(atual).forEach((h,i)=>[h.a,h.b].forEach(t=>t.forEach(x=>t.forEach(y=>{if(x<y)junto[x+'-'+y]=(junto[x+'-'+y]||0)+(i?1:3)}))));
  const repete=t=>{let v=0;t.forEach(x=>t.forEach(y=>{if(x<y)v+=junto[x+'-'+y]||0}));return v};
  let best=null,bs=null;
  for(let i=0;i<700;i++){
    const sh=shuffle(ids),a=sh.slice(0,k),b=sh.slice(k,k+n);
    const v=[drawScore(a,b),key(a)===ja||key(b)===ja?1:0,repete(a)+repete(b)],d=bs?v.findIndex((x,j)=>x!==bs[j]):0;
    if(!bs||d>=0&&v[d]<bs[d]){bs=v;best=[a,b]}
  }
  return best||[[],[]];
}
function drawNotes(){
  const a=S.A,b=S.B,f=t=>t.filter(id=>P(id).g==='F').length,x=t=>t.filter(id=>ft(id).fx).map(nm);
  const out=[];
  if(x(a).length||x(b).length)out.push(`Fixos separados: ${x(a).join(', ')||'—'} × ${x(b).join(', ')||'—'}`);
  if(S.mix)out.push(`Times mistos: ${f(a)} × ${f(b)} mulheres`);
  (S.pairs||[]).forEach(r=>{const all=[...a,...b];if(!all.includes(r.a)||!all.includes(r.b))return;const tog=(a.includes(r.a)&&a.includes(r.b))||(b.includes(r.a)&&b.includes(r.b));out.push(`${nm(r.a)} e ${nm(r.b)} ${r.t==='j'?(tog?'juntos ✓':'separados dessa vez'):(tog?'juntos ✗':'separados ✓')}`)});
  return out;
}
function newMatch(){S.m++;S.clk={left:durS(),run:false,at:0}}
/* placar de uma partida; vazio quando só foi marcado o vencedor */
const placar=(sa,sb,u)=>sa||sb?`${sa} × ${sb}${u==='set'?(Math.max(sa,sb)>1?' sets':' set'):''}`:'';
/* sorteia de novo quem está em quadra, tentando não repetir os mesmos times */
const mixTeams=(ids,antes,atual)=>balance(ids,Math.ceil(ids.length/2),antes,atual);

/* ritmo de cada um hoje: seg = jogos seguidos sem descansar (negativo: partidas seguidas esperando; 0: acabou de chegar), tot = jogos no dia */
function ritmo(id,jogos){
  const fez=h=>h.a.includes(id)||h.b.includes(id)?1:(h.q||[]).includes(id)?-1:0;
  const f=jogos.length?fez(jogos[0]):0;let seg=0;
  if(f)while(seg<jogos.length&&fez(jogos[seg])===f)seg++;
  return{seg:seg*f,tot:jogos.filter(h=>fez(h)===1).length};
}
/* rodízio justo: quem deve jogar vem primeiro. Primeiro quem espera há mais tempo, por último quem está há mais jogos
   seguidos em quadra. Empatou, joga quem jogou menos hoje; empatou de novo, é sorte. */
function porDescanso(ids,atual=false){
  const js=jogosHoje(atual),r={};ids.forEach(id=>r[id]=ritmo(id,js));
  return shuffle(ids).sort((x,y)=>r[x].seg-r[y].seg||r[x].tot-r[y].tot);
}
/* nomes com o motivo de sair: "Zeca (3 jogos seguidos)" */
function nomesRitmo(ids,atual){
  const js=jogosHoje(atual);
  return ids.map(id=>{const n=ritmo(id,js).seg;return nm(id)+(n>1?` <small>(${n} jogos seguidos)</small>`:'')}).join(', ')||'ninguém';
}

let plan=null;
const quadra=()=>JSON.stringify([S.A,S.B,S.Q]);
/* com o fim da partida aberto, outro celular pode ter encerrado a partida ou mudado os times: o plano antigo não vale mais */
function planoVale(){
  if(plan.m!==S.m){plan=null;closeSheet();S.toast='Essa partida já foi encerrada em outro celular.';render();return false}
  if(plan.base===quadra())return true;
  const{w,sa,sb,u,rodizio,saem,hoje}=plan,ta=x=>S.present.includes(x);
  plan=Object.assign(makePlan(w,saem.filter(ta),hoje.filter(ta)),{sa,sb,u,rodizio});openFinish(plan);
  sheet.querySelector('h3').insertAdjacentHTML('afterend','<p role="status"><b>Os times mudaram em outro celular. Confira de novo.</b></p>');return false;
}
/* saem: quem fica fora da próxima partida. A que acabou é salva com eles; a próxima é montada sem eles.
   Descansar 1 partida é ir pro fim da fila sem poder ser chamado agora. hoje: quem deles parou pelo resto do dia.
   A ordem da fila e a conta de descanso dos outros não mudam. */
function makePlan(w,saem=[],hoje=[]){
  const fica=x=>!saem.includes(x),l=w==='a'?'b':'a',N=S.per,T={a:S.A.filter(fica),b:S.B.filter(fica)},st={...S.st};st[w]++;st[l]=0;
  let wait=S.Q.filter(fica);const losers=T[l],winners=T[w],vaga=(w==='a'?S.A:S.B).length-winners.length;
  const pick=n=>{const got=S.rule==='sorteio'?porDescanso(wait,true).slice(0,n):wait.slice(0,n);wait=wait.filter(x=>!got.includes(x));return got};
  const p={w,l,saem,hoje,m:S.m,base:quadra(),sa:sc('a'),sb:sc('b'),streak:st[w],both:false,out:[],inn:[],back:[],sub:[]};
  if(!wait.length){ // ninguém esperando: não há rodízio
    Object.assign(p,{noq:true,A:T.a,B:T.b,Q:[],st,msg:`${SIDE[w]} venceu. Mesmos times na próxima.`});
  }else if(S.max>0&&st[w]>=S.max){
    let nw=pick(2*N);const extra=porDescanso(losers.concat(winners),true),back=[];
    while(nw.length<2*N&&extra.length){const x=extra.shift();back.push(x);nw.push(x)}
    const [x,y]=S.rule==='sorteio'?balance(nw,N,S.A,true):[nw.slice(0,N),nw.slice(N)];
    Object.assign(p,{both:true,A:x,B:y,Q:wait.concat(losers.filter(x=>!back.includes(x)),winners.filter(x=>!back.includes(x))),st:{a:0,b:0}});
    p.msg=`${SIDE[w]} chegou a ${S.max} vitórias seguidas e saiu junto. Times novos ${S.rule==='sorteio'?'sorteados':'pela fila'}.`;
  }else{
    // alguém do time que venceu parou: a vaga dele é preenchida antes, pela mesma regra de quem entra
    let sub=pick(vaga);if(sub.length<vaga)sub=sub.concat(porDescanso(losers,true).slice(0,vaga-sub.length));
    const resto=losers.filter(x=>!sub.includes(x));T[w]=winners.concat(sub);
    let nw=pick(N),back=[];
    if(nw.length<N){back=porDescanso(resto,true).slice(0,N-nw.length);nw=nw.concat(back)}
    const out=resto.filter(x=>!back.includes(x)),inn=nw.filter(x=>!back.includes(x));
    T[l]=nw;Object.assign(p,{A:T.a,B:T.b,Q:wait.concat(S.rule==='sorteio'?shuffle(out):out),st,out,inn,back,sub});
    p.msg=`${SIDE[w]} fica (${st[w]}ª seguida). Entram: ${[...sub,...inn].map(nm).join(', ')||'ninguém'}.`+(back.length?` Continuam do ${SIDE[l]}: ${back.map(nm).join(', ')}.`:'');
  }
  // saiu tanta gente que um time ficou com 2 a menos (ou mais): divide de novo quem ficou em quadra
  if(saem.length&&Math.abs(p.A.length-p.B.length)>1){
    const q=[...p.A,...p.B];[p.A,p.B]=balance(q,Math.ceil(q.length/2),S.A,true);p.refeito=true;p.st={a:0,b:0};p.msg='Times divididos de novo com quem ficou.';
  }
  p.Q=[...p.Q,...saem.filter(x=>!hoje.includes(x))];
  return p;
}
/* anota em que partida cada um saiu (ver serie()) */
function marcaSaida(ids){
  if(member())return; // quem só marca o placar não pode gravar este campo
  if(S.saiu.d!==today())S.saiu={d:today(),m:{},p:null};
  ids.forEach(id=>S.saiu.m[id]=S.m);
}
/* tira do jogo de hoje quem parou. Não é falta: a confirmação continua. */
function paraHoje(ids){S.present=S.present.filter(x=>!ids.includes(x));S.fora=[...S.fora.filter(x=>!ids.includes(x)),...ids]}
/* quem já estava esperando e pediu pra descansar: não entra na próxima, que é montada quando esta partida acabar */
const pediu=(p,m)=>S.saiu.d===today()&&p&&p.m===m&&Array.isArray(p.ids)?p.ids.filter(x=>S.present.includes(x)):[];
const descansam=()=>pediu(S.saiu.p,S.m);
/* quem o sorteio e o Completar não chamam agora: quem descansa nesta partida (S.saiu.r, ou quem pediu na anterior) e quem pediu pra pular a próxima */
const pausa=()=>[...new Set([...pediu(S.saiu.r,S.m),...pediu(S.saiu.p,S.m-1),...descansam()])].filter(x=>!sideOf(x));
function pausar(ids){if(ids.length&&!member())S.saiu.r={m:S.m,ids:[...new Set([...pediu(S.saiu.r,S.m),...ids])]}}
/* a partida recomeça sem ter sido jogada: o descanso continua valendo. ja: os times mudaram, então a próxima é esta */
function recomeca(ja){
  const p=ja?[]:descansam(),r=pausa().filter(x=>!p.includes(x));newMatch();
  if(member())return;
  S.saiu.p=p.length?{m:S.m,ids:p}:null;pausar(r);
}
const estaDesc=ids=>`${ids.map(nm).join(', ')} ${ids.length>1?'estão':'está'} descansando`;
/* sai no meio da partida: a vaga em quadra é de quem entraria pela regra (1º da fila ou sorteio). Quem só descansa vai pro fim da fila.
   Devolve [quem saiu, quem entrou] */
function sai(ids,hoje){
  const trocas=[];S.Q=S.Q.filter(x=>!ids.includes(x));
  ['A','B'].forEach(k=>{S[k]=S[k].flatMap(id=>{
    if(!ids.includes(id))return[id];
    const x=S.rule==='sorteio'?porDescanso(S.Q,true)[0]:S.Q[0];trocas.push([id,x,k]);
    if(!x)return[];
    S.Q=S.Q.filter(q=>q!==x);return[x]})});
  const um=ids.filter(x=>!hoje.includes(x));marcaSaida(ids);paraHoje(hoje);S.Q.push(...um);pausar(um);return trocas;
}
function saiuTxt(ids,hoje){
  const um=ids.filter(x=>!hoje.includes(x)),l=[];
  if(um.length)l.push(`${um.map(nm).join(', ')} ${um.length>1?'descansam':'descansa'} 1 partida e ${um.length>1?'voltam':'volta'} pra fila.`);
  if(hoje.length)l.push(`${hoje.map(nm).join(', ')} ${hoje.length>1?'pararam':'parou'} por hoje. Não conta falta.`);
  return l.join(' ');
}
const trocaTxt=l=>l.map(([,x,k])=>x?` ${nm(x)} entrou no ${SIDE[k.toLowerCase()]}.`:` O ${SIDE[k.toLowerCase()]} ficou com um a menos: não tem ninguém na fila.`).join('');
/* entre uma partida e outra: tira quem pediu e, se um time ficou com 2 a menos (ou mais), divide de novo. Devolve o aviso */
function saiEntre(ids,hoje){
  if(!ids.length)return'';
  let t=trocaTxt(sai(ids,hoje));
  if(Math.abs(S.A.length-S.B.length)>1){const q=[...S.A,...S.B];[S.A,S.B]=balance(q,Math.ceil(q.length/2),S.A);S.st={a:0,b:0};t=' Times divididos de novo com quem ficou.'}
  return' '+saiuTxt(ids,hoje)+t;
}
/* melhor de 3: um time precisa vencer 2 jogos. Liga em Regras, por esporte */
const md3=()=>S.md[S.sp]===3;
/* jogos ganhos por estes mesmos times, em seguida, hoje. Sai do histórico: quem marca o placar sem organizar não grava campo novo.
   Quem parou de jogar no meio não quebra a contagem, nem se voltar depois: S.saiu guarda em que partida cada um parou. Na melhor de 3, recomeça quando alguém chega a 2. */
function serie(){
  const seq=[],parou=S.saiu.d===today()?S.saiu.m:{},igual=(era,t,m)=>era.some(x=>t.includes(x))&&era.every(x=>t.includes(x)||m<=parou[x]);
  for(const h of S.h){if(h.d!==today()||h.sp!==S.sp||h.u==='set'||(h.jg||null)!==(S.live||null)||!igual(h.a,S.A,h.m)||!igual(h.b,S.B,h.m))break;seq.unshift(h)}
  let r={a:0,b:0};seq.forEach(h=>{if(md3()&&Math.max(r.a,r.b)>1)r={a:0,b:0};r[h.w]++});
  return md3()&&Math.max(r.a,r.b)>1?{a:0,b:0}:r;
}
const serieCom=w=>{const r=serie();r[w]++;return r};
const serieTxt=r=>`${SIDE.a} ${r.a} × ${r.b} ${SIDE.b}`;
/* mesma partida (mesmo número, dia, times e placar) nunca entra duas vezes: toque duplo ou 2 celulares finalizando juntos */
const mesma=(x,y)=>x.d===y.d&&x.m===y.m&&x.sp===y.sp&&x.w===y.w&&(x.sa||0)===(y.sa||0)&&(x.sb||0)===(y.sb||0)&&[...x.a].sort().join()===[...y.a].sort().join()&&[...x.b].sort().join()===[...y.b].sort().join();
const saveMatch=p=>{const h={m:S.m,sp:S.sp,a:[...S.A],b:[...S.B],sa:p.sa,sb:p.sb,w:p.w,q:[...S.Q],d:today(),t:hm(),...(p.u?{u:p.u}:{}),...doJogo()};if(!S.h.some(x=>mesma(x,h)))S.h.unshift(h)};
function applyPlan(p){
  saveMatch(p);
  S.A=p.A;S.B=p.B;S.Q=p.Q;S.st=p.st;S.toast=p.msg;if(p.saem.length){marcaSaida(p.saem);paraHoje(p.hoje);S.toast+=' '+saiuTxt(p.saem,p.hoje)}newMatch();pausar(p.saem.filter(x=>!p.hoje.includes(x)));gesto('nova');
}
function finish(w){plan=makePlan(w,descansam());openFinish(plan);gesto('fim')}
/* fechou o "Quem fez?": se esse ponto decidiu a partida, já mostra o fim. Nada é salvo antes do toque */
function fechaQuem(){const era=pending!==null;closeSheet();if(!era)return;save();render();const w=winner();if(w&&canScore())finish(w)}
function addScore(side,v){
  const k=scoreK();S.ev.push({id:S.eid++,m:S.m,sp:S.sp,d:today(),side,k,v,sc:1,pid:null,t:hm(),...doJogo()});
  pending=S.eid-1;save();render();openWho(side);gesto('ponto',side);
}
function addStat(pid,k,v){
  const side=sideOf(pid),isSc=k===scoreK()&&side;
  S.ev.push({id:S.eid++,m:S.m,sp:S.sp,d:today(),side,k,v,sc:isSc?1:0,pid,t:hm(),...doJogo()});
  save();closeSheet();render();
  if(isSc)gesto('autor',{id:pid,lado:side,n:P(pid).n,v,vira:true});
  const w=isSc&&winner();if(w)finish(w);
}
function togglePres(id){
  const N=S.per;
  if(S.present.includes(id)){['present','A','B','Q'].forEach(k=>S[k]=S[k].filter(x=>x!==id))}
  else{chegou(id);const t=S.A.length<=S.B.length?['A','B']:['B','A'],k=t.find(k=>S[k].length<N);S[k||'Q'].push(id);gesto('presenca',id)}
  save();render();
}
/* marca presente no jogo de hoje (e na resposta do jogo, tirando a falta) */
function chegou(id){
  const e=liveEv();if(e){derive(e);if(!e.conf.includes(id)&&!e.wait.includes(id))setPres(e,id,'vai');setNf(occ(e),id,false)}
  S.present.push(id);S.fora=S.fora.filter(x=>x!==id);
}
/* times na mão: rascunho {id:'a'|'b'}; só vale ao tocar em "Usar esses times" */
let mao={};
function openMao(){
  const el=sheet.firstElementChild,aberto=el&&el.getAttribute('aria-label')==='Montar times';
  const na=k=>Object.values(mao).filter(v=>v===k).length,a=na('a'),b=na('b');
  const linha=p=>`<li><span>${esc(p.n)}${S.present.includes(p.id)?'':' <small>não marcado</small>'}</span>${['a','b'].map(k=>`<button class="btn sm ${mao[p.id]===k?'win-'+k:''}" data-act="mt:${p.id}:${k}" aria-pressed="${mao[p.id]===k}" aria-label="${esc(p.n)}: ${SIDE[k]}">${SIDE[k]}</button>`).join('')}</li>`;
  const todos=[...S.present.map(P),...S.players.filter(p=>!isV(p)&&!S.present.includes(p.id)).sort(byName)];
  const html=`<h3>Montar os times</h3><p>Toque no time de cada um. Quem ficar sem time espera na fila.</p>
  <ul class="list mao">${todos.map(linha).join('')||'<li class="empty">Cadastre a galera na aba Grupo primeiro.</li>'}</ul>
  <p class="explain" style="margin:10px 0">${SIDE.a}: ${a} · ${SIDE.b}: ${b}</p>
  <div class="grid2"><button class="btn" data-act="close">Cancelar</button><button class="btn dark" data-act="maook" ${a&&b?'':'disabled'}>Usar esses times</button></div>`;
  // já aberto: troca só o miolo, sem repetir a animação nem perder a rolagem
  if(aberto){const y=el.scrollTop;el.innerHTML=html;el.scrollTop=y}else openSheet('Montar times',html);
}
function usarMao(){
  const ids=S.players.map(p=>p.id).filter(id=>mao[id]),mesmo=(x,y)=>[...x].sort().join()===[...y].sort().join(),antes=[S.A,S.B];
  ids.filter(id=>!S.present.includes(id)).forEach(chegou);
  S.A=S.present.filter(id=>mao[id]==='a');S.B=S.present.filter(id=>mao[id]==='b');
  const fora=S.present.filter(id=>!mao[id]);
  S.Q=[...S.Q.filter(id=>fora.includes(id)),...fora.filter(id=>!S.Q.includes(id))];
  S.per=Math.max(S.A.length,S.B.length);
  if(!mesmo(antes[0],S.A)||!mesmo(antes[1],S.B)){S.st={a:0,b:0};recomeca(true)} // times novos, placar do zero
}

/* muda o tamanho dos times e redistribui quem está presente */
function setSize(n){
  S.per=Math.min(11,Math.max(1,n));
  if(!S.present.length)return;
  const[a,b]=balance(S.present.slice(0,2*S.per),S.per);S.A=a;S.B=b;S.Q=S.present.slice(2*S.per);S.st={a:0,b:0};
}

/* views */
/* faixa do placar: quem está marcando e como assumir (só com grupo na nuvem) */
function markerBar(){
  if(!ready())return'';
  const C=QF(),g=C.group,m=g.marcador,me=C.user.uid;
  if(m===me)return'<div class="note ok"><span>Você está marcando o placar.</span></div>';
  if(m){const nome=g.perfis[m]?nomeDe(g.perfis[m]):'Outra pessoa';return`<div class="note"><span><b>${esc(nome)}</b> está marcando o placar.</span><button class="btn sm lime" data-act="marcar">Eu marco</button></div>`}
  return C.isAdmin()?'':`<div class="note"><span>Ninguém está marcando o placar.</span><button class="btn sm lime" data-act="marcar">Eu marco o placar</button></div>`;
}
function vJogo(){
  const a=sc('a'),b=sc('b'),w=winner(),t=S.tgt[S.sp],cur=S.ev.filter(e=>e.m===S.m),jogos=serie(),temJogos=jogos.a||jogos.b||md3();
  /* vôlei, como na TV: quem fez o ponto saca, jogos vencidos ao lado dos pontos e aviso de ponto do jogo */
  const volei=S.sp==='volei',fez=cur.filter(e=>e.sc&&e.side),saca=volei&&!w&&fez.length?fez.at(-1).side:null,trocou=fez.length>1&&fez.at(-2).side!==saca;
  const decide=s=>volei&&!w&&bateu(a+(s==='a'),b+(s==='b'))===s;
  const side=s=>`<div class="side ${s}"><h3>${SIDE[s]}${saca===s?`<span class="saque"><i class="bola${trocou?' troca':''}"></i>saque</span>`:''}</h3>${volei&&temJogos?`<div class="jogos"><b>${jogos[s]}</b>${jogos[s]===1?'jogo':'jogos'}</div>`:''}<div class="streak">${decide(s)?'<b class="decide">Ponto do jogo</b>':S.st[s]?S.st[s]+(S.st[s]>1?' vitórias seguidas':' vitória seguida'):'sem vitória ainda'}</div><div class="big">${s==='a'?a:b}</div><div class="pts">${sp().btn.map(v=>`<button data-act="add:${s}:${v}">+${v}</button>`).join('')}<button class="minus" data-act="minus:${s}" aria-label="Tirar ponto do ${SIDE[s]}">−</button></div></div>`;
  const rule=t>0?`${sp().n} até ${t} ${sp().unit}${by2()?', vira de 2':''}`:`${sp().n}, placar livre`,md=volei&&md3()?' · melhor de 3':'';
  const cnt=id=>{const n=cur.filter(e=>e.pid===id).length;return n?n+(n>1?' lances':' lance'):''};
  const team=s=>`<ul class="${s}">${(s==='a'?S.A:S.B).map(id=>`<li><button class="pl" data-act="pl:${id}"><span>${nm(id)}</span><em>${cnt(id)}</em></button></li>`).join('')||'<li class="empty">Sem jogadores</li>'}</ul>`;
  return `${S.toast?`<div class="note"><span>${S.toast}</span><button class="btn sm" data-act="toast">Ok</button></div>`:''}
  ${markerBar()}
  <div class="board">${side('a')}${side('b')}</div>
  <div class="lados"><button class="btn sm" data-act="lado">⇄ Trocar de lado</button><button class="btn sm moeda" data-act="moeda">Cara ou coroa</button>${botaoSom()}${botaoComo('sm')}</div>
  ${durS()?`<div class="clock"><b id="clk">${fmt(clockLeft())}</b><button class="btn sm dark" data-act="clk">${S.clk.run?'Pausar':'Iniciar'}</button><button class="btn sm" data-act="clkr">Zerar</button></div>`:''}
  <div class="meta"><span>${rule}${durS()?` ou ${S.dur[S.sp]} min`:''}${md}</span><span>Partida ${S.h.filter(h=>h.d===today()).length+1} de hoje</span></div>
  ${temJogos&&!volei?`<p class="serie"><b>${md3()?'Melhor de 3':'Jogos com estes times'}</b> ${serieTxt(jogos)}</p>`:''}
  ${w?`<div class="win"><b>${SIDE[w]} venceu ${Math.max(a,b)} × ${Math.min(a,b)}</b><button class="btn" data-act="fin:${w}">Confirmar resultado</button></div>`:
  `<div class="row"><button class="btn lime big-btn" data-act="finq">Terminar partida</button>${a||b?'<button class="btn big-btn" data-act="zplacar">Zerar placar</button>':''}</div>`}
  <h2>Em quadra <small class="adm"><button class="btn sm" data-act="sair">Alguém vai descansar?</button></small></h2>
  <div class="court">${team('a')}${team('b')}</div>
  ${cur.length?`<h2>Lances <small><button class="btn sm" data-act="undo">Desfazer último</button></small></h2>
  <ul class="list feed">${cur.slice(-4).reverse().map(e=>`<li><span><span class="tag ${e.side||'q'}">${e.side?SIDE[e.side]:'—'}</span> ${esc(statN(e.k))}${e.v>1?' +'+e.v:''} · ${e.pid?nm(e.pid):'sem autor'}</span><span>${esc(e.t)}</span></li>`).join('')}</ul>`:''}`;
}
function vTimes(){
  const N=S.per,today_=S.h.filter(h=>h.d===today()&&h.sp===S.sp),n=S.present.length,cabe=Math.floor(n/2),desc=pausa(),sizes=[...new Set([2,3,4,5,6,N])].sort((a,b)=>a-b);
  return `${S.toast?`<div class="note"><span>${S.toast}</span><button class="btn sm" data-act="toast">Ok</button></div>`:''}
  <h2 class="adm" style="margin-top:0">Times</h2>
  <div class="adm thead"><label for="tsize">Times de</label><select id="tsize">${sizes.map(v=>`<option value="${v}" ${v===N?'selected':''}>${v}x${v}</option>`).join('')}</select></div>
  ${cabe>=2&&cabe<N?`<div class="note adm"><span>${n} presentes: dá ${cabe}x${cabe}.</span><button class="btn sm lime" data-act="size:${cabe}">Jogar ${cabe}x${cabe}</button></div>`:''}
  <div class="teams">${teamCard('a')}${teamCard('b')}</div>
  <div class="row adm" style="margin-top:10px"><button class="btn dark" data-act="draw">Sortear times</button><button class="btn" data-act="mao">Montar na mão</button>${S.Q.length?'<button class="btn" data-act="fill">Completar com a fila</button>':''}</div>
  ${n?'<button class="btn adm" style="width:100%;margin-top:8px" data-act="sair">Alguém vai descansar?</button>':''}
  ${foraBlock()}
  ${S.Q.length?`<h2>Fila <small>${S.Q.length} esperando</small></h2><ul class="list q">${S.Q.map((id,i)=>`<li class="${i<N&&!desc.includes(id)?'next':''}"><b>${i+1}</b><span>${nm(id)}</span>${desc.includes(id)?'<small class="pos">descansando</small>':''}</li>`).join('')}</ul>`:''}
  ${today_.length?`<h2>Partidas de hoje <small>${today_.length}</small></h2>
  <p class="explain">Errou o resultado? Toque na partida pra corrigir.</p>
  <ul class="list feed hist">${today_.map((h,i)=>`<li><button data-act="hed:${S.h.indexOf(h)}"><span>${today_.length-i}. ${h.t?`<small class="hora">${esc(h.t)}</small> `:''}<span class="tag a">${SIDE.a}</span> ${placar(h.sa,h.sb,h.u)||'×'} <span class="tag b">${SIDE.b}</span></span><span>venceu ${SIDE[h.w]} <em aria-hidden="true">✎</em></span></button></li>`).join('')}</ul>`:''}`;
}
const GICON='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg>';
const PRIV='<p class="explain c" style="margin-top:12px"><a href="/guia">Como usar</a> · <a href="/termos">Termos de uso</a> · <a href="/privacidade">Política de privacidade</a></p>';
/* aceite dos termos. Os links abrem em outra aba: na mesma, a volta perderia o link do convite */
const DOCS='<a href="/termos" target="_blank" rel="noopener">Termos de uso</a> e a <a href="/privacidade" target="_blank" rel="noopener">Política de privacidade</a>';
let aceito=false; // a tela de entrada é redesenhada a cada aviso da nuvem: a caixa continua como estava
const aceiteCk=()=>`<label class="ck w"><input type="checkbox" id="ac" aria-describedby="ac-e" ${aceito?'checked':''}><span>Li e aceito os ${DOCS}</span></label><p class="erro w" id="ac-e" role="alert"></p>`;
function faltaAceite(){
  const c=$('ac');if(c.checked)return false;
  c.setAttribute('aria-invalid','true');$('ac-e').textContent='Marque a caixa pra continuar.';c.focus();return true;
}
/* palavrão: a lista e o filtro ficam em palavroes.js; sem ele, o app salva normalmente.
   barra(id, id...) para no primeiro campo com palavrão: avisa embaixo, põe o foco nele, mantém o texto e devolve true.
   Campo novo de texto num formulário: é só pôr o id em TEXTOS. */
const POSICOES=Object.keys(SP).map(k=>'pf-p-'+k);
const TEXTOS={an:['an-n'],gf:['gf-n'],nk:['nk-n'],evf:['ef-n','ef-loc','ef-addr','ef-pixn','ef-pixc'],hf:['hf-t'],vf:['vf-n'],gst:['gst-n'],pf:['pf-n',...POSICOES],mef:POSICOES};
// campo cheio: a última palavra pode estar cortada (Santos Cunha vira Santos Cu), então não conta
const cabe=c=>c.maxLength>0&&c.value.length>=c.maxLength?c.value.replace(/\s+\S+$/,''):c.value;
// endereço: não conta o link do Maps (não aparece na tela e tem letras ao acaso), número e código de lote (P1-C4) nem Crl. de coronel
// nome e cidade do Pix: jogo sem custo esconde os campos e não salva o que ficou neles
const lido=c=>/^ef-pix/.test(c.id)&&$('ef-pay').value==='free'?'':c.id==='ef-addr'?addrTxt({addr:cabe(c)}).replace(/\b[a-z]?\d+\b|\bcrl\./gi,' nº '):cabe(c);
function barra(...ids){
  const i=window.QF_PALAVRAO&&ids.map($).find(c=>c&&QF_PALAVRAO(lido(c)));if(!i)return false;
  const eid=i.id+'-feio',spp=i.closest('.spp'),dono=i.closest('form,.evf:not(.in)');
  if(spp&&spp.hidden)document.querySelector(`[data-act="pfsp:${spp.dataset.k}"]`).click(); // a posição é de outro esporte: mostra
  if(dono)dono.querySelectorAll('.explain[role=alert]').forEach(p=>p.textContent=''); // aviso de uma tentativa anterior
  let p=$(eid);
  if(!p){p=document.createElement('p');p.id=eid;const l=i.closest('label');p.className='erro w'+(l&&l.matches('.cpix')?' cpix':'');p.setAttribute('role','alert');if(l)l.after(p);else i.form.append(p);
    i.addEventListener('input',()=>{p.remove();i.classList.remove('feio');i.removeAttribute('aria-invalid');i.removeAttribute('aria-describedby')},{once:true})}
  p.textContent='Troque essa palavra: o Quem Fica é pra todas as idades.';
  i.classList.add('feio');i.setAttribute('aria-invalid','true');i.setAttribute('aria-describedby',eid);
  i.focus();p.scrollIntoView({block:'nearest'});return true;
}
const first=n=>esc(String(n||'').split(' ')[0]);
function localCount(){const L=load();return L&&L.players&&L.players.length?{p:L.players.length,e:(L.evs||[]).length}:null}
function vGate(){
  const C=QF(),st=C?C.status:'loading';
  const hero=t=>`<div class="hero"><img src="/icons/icon.svg" alt="" width="76" height="76"><h1>Quem fica<i>.</i></h1>${t?`<p>${t}</p>`:''}</div>`;
  const err=C&&C.error?`<div class="note"><span>${esc(C.error)}</span></div>`:'';
  if(!C||st==='loading')return hero('Carregando…');
  if(st==='error')return hero(esc(C.error||'Sem conexão.'))+`<div class="gate-acts"><button class="btn dark" data-act="reload">Tentar de novo</button><button class="btn" data-act="uselocal">Voltar pra Agenda</button></div>`;
  const soNome=C.invite&&sessionStorage.getItem(JOGO); // sem conta só com link de um jogo: sem jogo o visitante não teria o que ver
  if(st==='signedOut')return hero(!C.invite&&invited?'Esse link de convite não vale mais. Peça um link novo pra quem organiza.':C.invite?`Você foi chamado pro grupo <b>${esc(C.invite.nome)}</b>. ${soNome?'Confirme presença só com seu nome ou entre com o Google.':'Entre com sua conta Google pra confirmar presença nos jogos.'}`:'Agenda, presença, sorteio de times e placar da resenha, com a galera toda no mesmo grupo.')+err+
    (soNome?`<form class="evf gname" id="an"><label class="w">Seu nome<input id="an-n" maxlength="24" placeholder="Ex.: Vitão" autocomplete="off" enterkeyhint="done"></label><p class="explain w" id="an-e" role="alert"></p>${aceiteCk()}<div class="acts" style="grid-template-columns:1fr"><button class="btn lime" type="submit">Confirmar só com meu nome</button></div></form>`:`<div class="evf gname">${aceiteCk()}</div>`)+
    `<div class="gate-acts"><button class="btn gbtn" data-act="signin">${GICON}Entrar com Google</button><button class="btn" data-act="uselocal">Agora não</button></div><p class="explain c">${soNome?'Sem conta, só dá pra mudar sua resposta neste celular. ':''}O app usa só seu nome, e-mail e foto da conta Google.</p>`;
  if(st==='aceite')return hero(`Oi, ${first(C.user.nome)}! ${C.termosMudaram?'Nossos textos mudaram.':'Falta só um passo.'} Leia os ${DOCS} pra continuar.`)+err+
    `<div class="gate-acts"><button class="btn lime" data-act="aceitar">Aceitar e continuar</button><button class="btn" data-act="signout">Sair da conta</button></div><p class="explain c">Ao tocar em Aceitar e continuar, você confirma que leu e aceita os dois. ${C.user.semConta?'Você entrou só com o nome: se sair, não dá mais pra mudar sua resposta. ':''}Prefere excluir ${C.user.semConta?'seus dados':'sua conta'}? <a href="/privacidade#sem-acesso" target="_blank" rel="noopener">Veja como</a>.</p>`;
  if(st==='invite')return hero(`Oi, ${first(C.user.nome)}! Você foi chamado pro grupo <b>${esc(C.invite.nome)}</b>.`)+err+
    `<div class="evf gname"><label class="w">Como você quer ser chamado?<input id="vn" maxlength="24" value="${esc(C.user.nome.slice(0,24))}" autocomplete="off" enterkeyhint="done"></label><p class="explain w">É assim que seu nome aparece nos jogos, times e placar.</p></div>`+(sessionStorage.getItem(JOGO)?`<div class="gate-acts"><button class="btn lime" data-act="joinjogo">Entrar só neste jogo</button>${C.user.semConta?'':'<button class="btn" data-act="join">Entrar no grupo todo</button>'}<button class="btn" data-act="nojoin">Agora não</button></div><p class="explain" style="text-align:center">Só neste jogo: você confirma presença e vê o placar, sem ver a lista da galera.</p>`:`<div class="gate-acts"><button class="btn lime" data-act="join">Entrar no grupo</button><button class="btn" data-act="nojoin">Agora não</button></div>`);
  if(st==='noGroup'){const L=localCount();return hero(`Oi, ${first(C.user.nome)}! Crie o grupo da sua resenha e depois mande o link de convite pra galera.`)+err+
    `<form class="evf" id="gf"><label class="w">Nome do grupo<input id="gf-n" required maxlength="40" placeholder="Ex.: Vôlei de quinta" autocomplete="off" enterkeyhint="done"></label>
    ${L?`<label class="ck w"><input type="checkbox" id="gf-imp" checked> Levar o que já está neste aparelho (${L.p} jogador${L.p===1?'':'es'}, ${L.e} jogo${L.e===1?'':'s'})</label>`:''}
    <div class="acts" style="grid-template-columns:1fr"><button class="btn lime" type="submit">Criar grupo</button></div></form>
    <p class="explain c">Foi convidado? Abra o link que mandaram no WhatsApp.</p>
    <div class="gate-acts">${(C.grupos||[]).length?`<button class="btn" data-act="grps">Voltar pra um grupo meu</button>`:''}<button class="btn" data-act="uselocal">Voltar pra Agenda</button><button class="btn" data-act="signout">Sair da conta${C.user.email?` (${esc(C.user.email)})`:''}</button><button class="btn" data-act="delacc">Excluir minha conta</button></div>${PRIV}`}
  return hero('');
}
const takenPids=()=>new Set(Object.entries(QF().group.perfis).filter(([u,p])=>u!==QF().user.uid&&p&&p.pid).map(([u,p])=>p.pid));
/* visitante não assume nome da lista (as regras não deixam): entra com o próprio */
const freePlayers=()=>{if(visitor())return[];const t=takenPids();return S.players.filter(p=>!isV(p)&&!t.has(p.id)).sort(byName)};
/* quem só joga entra na lista com o nome do Google, sem precisar de quem organiza */
function joinList(){
  QF().addMe(...(visitor()?[{v:true,vev:QF().myGame()||'',d:today()}]:[])).then(()=>{S.toast='Pronto, você está na lista de jogadores. Quer um apelido? Aba Grupo › Ajustes.';render()})
    .catch(e=>{console.error(e);S.toast='Não deu pra te colocar na lista. Confira a internet e toque em “Entrar na lista”.';render()});
}
function openPickMe(){
  const C=QF(),cur=C.myPid(),free=freePlayers(),eu=esc((apelido(C.group.perfis[C.user.uid]||{})||C.user.nome).slice(0,24));
  openSheet('Quem é você',`<h3>${free.length?'Seu nome já está aqui?':'Entre na lista'}</h3><p>${free.length?'Se quem organiza já te cadastrou, toque no seu nome.':'Assim você confirma presença e entra no ranking.'}</p>
  ${cur?'':`<button class="btn lime" style="width:100%;margin-bottom:12px" data-act="addme">${free.length?'Não estou aqui: entrar como ':'Entrar como '}${eu}</button>`}
  ${free.length?`<ul class="list ci">${free.map(p=>`<li><button class="mk ${p.id===cur?'vai':''}" data-act="pickpid:${p.id}"><span>${esc(p.n)}</span><em>${p.id===cur?'Sou eu':'Sou esse'}</em></button></li>`).join('')}</ul>`:''}
  <button class="btn" style="width:100%;margin-top:8px" data-act="close">Agora não</button>`);
}
const joinNote=()=>member()&&!QF().myPid()?'<div class="note"><span>Você ainda não está na lista de jogadores.</span><button class="btn sm lime" data-act="pickme">Entrar na lista</button></div>':'';
function openNick(erro){
  const atual=apelido(QF().group.perfis[QF().user.uid]);
  openSheet('Meu nome',`<h3>${visitor()?'Meu nome':'Meu apelido'}</h3><p>É como você aparece ${visitor()?'neste jogo: na lista, nos times e no placar':'neste grupo: nos jogos, times e ranking'}. Deixe vazio pra usar o nome da sua conta.</p>
  <form class="evf" id="nk"><label class="w">${visitor()?'Nome':'Apelido'}<input id="nk-n" maxlength="24" value="${esc(atual)}" placeholder="Ex.: Vitão" autocomplete="off" enterkeyhint="done"></label>
  <p class="explain w" id="nk-e" role="alert">${erro||''}</p>
  <div class="acts"><button class="btn" type="button" data-act="close">Cancelar</button><button class="btn lime" type="submit">Salvar</button></div></form>${visitor()?`<button class="btn" style="width:100%" data-act="delacc">${QF().user.semConta?'Excluir meus dados':'Excluir minha conta'}</button>${PRIV}`:''}`);
}
function saveNick(v){
  const C=QF(),me=C.user.uid,low=v.toLocaleLowerCase('pt-BR');
  const usado=v&&(S.players.some(p=>p.id!==C.myPid()&&p.n.toLocaleLowerCase('pt-BR')===low)||Object.entries(C.group.perfis).some(([u,m])=>u!==me&&apelido(m).toLocaleLowerCase('pt-BR')===low));
  if(usado){$('nk-e').textContent='Já tem alguém no grupo com esse nome. Escolha outro.';return}
  closeSheet();
  C.setNick(v).then(()=>{S.toast=(v?`Pronto: agora você aparece como ${esc(v)}.`:'Pronto: você aparece com seu nome.')+(C.myPid()?'':' Pra valer nos jogos, toque em “Quem sou eu”.');render()})
    .catch(e=>{console.error(e);S.toast='Não deu pra salvar o apelido. Confira a internet e tente de novo.';render()});
}
/* zera faltas, ranking, partidas e estatísticas; jogadores, jogos e presenças ficam */
function zerarRanking(){
  S.players.forEach(p=>p.furos=0);S.h=[];S.ev=[];S.st={a:0,b:0};
  for(const k in (S.pres||{}))for(const id in S.pres[k]){
    const o=S.pres[k][id];if(!o.nf&&!o.late)continue;
    delete o.nf;delete o.late;
    const vazio=!o.s&&!o.pg;if(vazio)delete S.pres[k][id];
    if(inGroup)QF().pres(k,+id,vazio?null:o);
    if(!Object.keys(S.pres[k]).length)delete S.pres[k];
  }
}
/* apaga um jogador da lista, dos times e das presenças; partidas antigas continuam guardadas */
function delPlayer(id){
  S.players=S.players.filter(p=>p.id!==id);
  ['present','A','B','Q','fora'].forEach(k=>S[k]=S[k].filter(v=>v!==id));
  S.pairs=(S.pairs||[]).filter(r=>r.a!==id&&r.b!==id);
  S.evs.forEach(e=>{if(e.paid)delete e.paid[id]});
  for(const k in (S.pres||{}))if(S.pres[k][id]){delete S.pres[k][id];if(!Object.keys(S.pres[k]).length)delete S.pres[k];if(inGroup)QF().pres(k,id,null)}
}
/* qual pessoa do grupo está ligada a esse jogador */
const ownerOfPid=id=>inGroup&&ready()?QF().group.membros.find(u=>(QF().group.perfis[u]||{}).pid===id):undefined;
function furoBox(id){
  const n=furosOf(id);if(!n)return'';
  return`<div class="note" style="margin-top:8px"><span><b>${n} falta${n>1?'s':''}</b> (não veio ou desistiu depois do prazo)</span><button class="btn sm" type="button" data-act="furomenos:${id}">Tirar uma</button></div>`;
}
function removeButton(id){
  const u=ownerOfPid(id);
  if(!u||u===QF().user.uid)return`<button class="btn" style="width:100%;margin-top:8px" data-act="delp:${id}">Tirar da lista de jogadores</button>`;
  if(u===QF().group.dono)return'<p class="explain" style="margin-top:8px">É quem criou o grupo: não dá pra tirar.</p>';
  return`<button class="btn" style="width:100%;margin-top:8px" data-act="kick:${u}">Tirar do grupo</button>`;
}
/* convidado: "Tirar" direto na lista. Quem entrou pelo link do jogo sai também do grupo */
function tiraBtn(id,ev){
  const u=ownerOfPid(id);
  return`<button class="btn sm" data-act="${u&&u!==QF().user.uid?'kick:'+u:`delp:${id}${ev?':'+ev:''}`}" aria-label="Tirar ${nm(id)}">Tirar</button>`;
}
/* mesmo nome no mesmo jogo é o mesmo convidado de antes, a não ser que ele já esteja em `ocupados` (aí é outra pessoa) */
function addGuest(n,ev,ocupados){
  const k=s=>s.trim().toLocaleLowerCase('pt-BR');
  const velho=S.players.find(p=>isV(p)&&p.vev===ev&&k(p.n)===k(n)&&!ocupados.includes(p.id)&&!ownerOfPid(p.id));
  if(velho)return velho.id;
  const id=S.nid++;S.players.push({id,n,l:3,p:'',g:'',fx:false,mensal:false,mok:true,furos:0,v:true,vev:ev,d:today()});return id;
}
function openKick(uid){
  const m=QF().group.perfis[uid]||{},pid=m.pid&&S.players.some(p=>p.id===m.pid)?m.pid:0;
  openSheet('Tirar do grupo',`<h3>Tirar ${esc(nomeDe(m))}?</h3><p>Essa pessoa deixa de ver os jogos do grupo. O link de convite muda, e o antigo para de funcionar.</p>
  ${pid?`<button class="btn dark" style="width:100%" data-act="kickok:${uid}:1">Tirar do grupo e da lista de jogadores</button>
  <button class="btn" style="width:100%;margin-top:8px" data-act="kickok:${uid}:0">Tirar só do grupo (o nome fica na lista)</button>`:`<button class="btn dark" style="width:100%" data-act="kickok:${uid}:0">Tirar do grupo</button>`}
  <button class="btn" style="width:100%;margin-top:8px" data-act="close">Cancelar</button>`);
}
function openMember(uid){
  const C=QF(),g=C.group,m=g.perfis[uid]||{nome:'?'},isA=g.admins.includes(uid);
  openSheet('Gerenciar',`<h3>${esc(nomeDe(m))}</h3><p>${isA?'É adm do grupo: pode mudar tudo.':'Joga: confirma presença e vê tudo, mas não muda nada.'}</p>
  <form class="evf" id="mf"><input type="hidden" id="mf-u" value="${esc(uid)}"><label class="w">Na lista de jogadores é<select id="mf-p"><option value="">Ninguém</option>${[...S.players].sort(byName).map(p=>`<option value="${p.id}" ${p.id===m.pid?'selected':''}>${esc(p.n)}</option>`).join('')}</select></label>
  <div class="acts"><button class="btn" type="button" data-act="close">Cancelar</button><button class="btn lime" type="submit">Salvar</button></div></form>
  <div class="grid2"><button class="btn" data-act="admin:${uid}:${isA?0:1}">${isA?'Tirar adm':'Tornar adm'}</button><button class="btn" data-act="kick:${uid}">Tirar do grupo</button></div>${m.pid&&S.players.some(p=>p.id===m.pid)?`<button class="btn" style="width:100%;margin-top:8px" data-act="editp:${m.pid}">Editar posição, mensalidade e faltas</button>`:''}`);
}
function accountBox(){
  const C=QF();
  if(C&&C.user)return`<h2>Grupo</h2><p class="explain" style="margin-bottom:8px">Num grupo, cada um confirma presença pelo próprio celular.</p><div class="row">${(C.grupos||[]).length?'<button class="btn sm" data-act="grps">Meus grupos</button>':'<button class="btn sm dark" data-act="newgrp">Criar um grupo</button>'}<button class="btn sm" data-act="signout">Sair da conta</button><button class="btn sm" data-act="delacc">Excluir minha conta</button></div>`;
  return`<h2>Grupo <small>opcional</small></h2><p class="explain" style="margin-bottom:8px">Entre com o Google pra criar um grupo e a galera confirmar presença pelo próprio celular.</p><button class="btn gbtn" style="width:100%" data-act="gocloud">${GICON}Entrar com Google</button>`;
}
const where=id=>{const s=sideOf(id);if(s)return`<span class="tag ${s}">${SIDE[s]}</span>`;const q=S.Q.indexOf(id);return q>=0?`<span class="tag q">fila ${q+1}º</span>`:''};
const presRow=p=>{const on=S.present.includes(p.id),ord=S.present.indexOf(p.id)+1;return`<li><button class="check ${on?'on':''}" data-act="pres:${p.id}" aria-pressed="${on}" aria-label="${on?'Marcar ausente':'Marcar presente'}: ${esc(p.n)}">${on?ord+'º':''}</button><button class="nm" data-act="editp:${p.id}">${esc(p.n)} ${on?where(p.id):''}<small>${[p.v?'convidado':'',esc(ft(p).p),ft(p).fx?'fixo':'',p.mensal?'mensalista':''].filter(Boolean).join(' · ')}</small></button></li>`};
/* quem parou por hoje, com a volta em um toque */
const foraBlock=()=>S.fora.length?`<div class="adm"><h2>Pararam por hoje <small>${S.fora.length}</small></h2><ul class="list pairs">${S.fora.map(id=>`<li><span>${nm(id)}</span><button class="btn sm" data-act="pres:${id}" aria-label="${nm(id)} voltou a jogar">Voltou</button></li>`).join('')}</ul></div>`:'';
/* quem está no jogo de hoje: passo Chamada */
function presBlock(){
  const pres=S.present.map(P),abs=S.players.filter(p=>!isV(p)&&!S.present.includes(p.id)&&!S.fora.includes(p.id)).sort(byName);
  return`<div class="adm"><h2 style="margin-top:0">Quem está no jogo <small>${pres.length}</small></h2>
  <ul class="list who">${pres.map(presRow).join('')||`<li class="empty">${S.players.length?'Ninguém marcado ainda. Toque em quem chegou aqui embaixo.':'Ninguém cadastrado ainda.'}</li>`}</ul>
  <details class="more" id="chegou"${pres.length?'':' open'}><summary>Chegou mais alguém?${abs.length?` <small>${abs.length} do grupo</small>`:''}</summary>
  ${abs.length?`<ul class="list who">${abs.map(presRow).join('')}</ul>`:''}
  <button class="btn" style="width:100%;margin-top:8px" data-act="newp:1">+ Pessoa nova</button></details>
  <button class="btn" style="width:100%;margin-top:8px" data-act="guest">+ Convidado (não é do grupo)</button>
  ${pres.length?'<button class="btn" style="width:100%;margin-top:8px" data-act="sair">Alguém vai descansar?</button>':''}</div>${foraBlock()}`;
}
/* pontos do ranking: vitória +3, dia que jogou +1, falta -2. Com jg, conta só aquele jogo */
function pontos(jg){
  return S.players.filter(p=>jg||!isV(p)).map(p=>{
    const hs=S.h.filter(h=>(!jg||h.jg===jg)&&(h.a.includes(p.id)||h.b.includes(p.id)));
    const v=hs.filter(h=>h[h.w].includes(p.id)).length,dias=new Set(hs.map(h=>(h.jg||'')+h.d)).size;
    const f=jg?presKeys(jg).filter(k=>temFalta(k,p.id)).length:furosOf(p.id);
    return{n:p.n,v,dias,f,t:v*3+dias-f*2};
  }).filter(r=>r.dias||r.f).sort((a,b)=>b.t-a.t||a.f-b.f||a.n.localeCompare(b.n,'pt-BR'));
}
function tabelaPontos(jg){
  const l=pontos(jg);
  return`<div class="scroll" tabindex="0" role="region" aria-label="Pontos"><table><thead><tr><th>Jogador</th><th>Pontos</th><th>Vitórias</th><th>Dias</th><th>Faltas</th></tr></thead><tbody>${l.map((r,i)=>`<tr><td>${i+1}. ${esc(r.n)}</td><td><b>${r.t}</b></td><td>${r.v}</td><td>${r.dias}</td><td>${r.f?`<span class="furo">${r.f}</span>`:0}</td></tr>`).join('')||'<tr><td colspan="5" class="empty">Aparece depois da primeira partida.</td></tr>'}</tbody></table></div>
  <p class="explain" style="margin-top:6px">Vitória vale 3, cada dia jogado vale 1, falta tira 2.</p>`;
}
/* aba Grupo, no jeito do WhatsApp: pessoas com etiqueta de adm, ranking e ajustes */
function grupoPessoas(){
  const nuvem=ready(),C=nuvem?QF():null,g=nuvem?C.group:null,adm=!member(),meu=nuvem?C.myPid():0;
  const contaDe=id=>nuvem?ownerOfPid(id):undefined;
  const peso=u=>!u?3:u===g.dono?0:g.admins.includes(u)?1:2;
  const selo=u=>!u?'<span></span>':u===g.dono?'<span class="tag q">criador · adm</span>':g.admins.includes(u)?'<span class="tag q">adm</span>':'<span></span>';
  const linha=(inicial,titulo,sub,act,tag)=>`<li><i>${esc(inicial)}</i>${act?`<button class="nm" data-act="${act}">`:'<span class="nm">'}<b>${titulo}</b><small>${sub}</small>${act?'</button>':'</span>'}${tag}</li>`;
  const todos=S.players.filter(p=>!isV(p)).sort((a,b)=>(nuvem?peso(contaDe(a.id))-peso(contaDe(b.id)):0)||byName(a,b));
  const itens=todos.map(p=>{const u=contaDe(p.id),eu=p.id===meu,f=ft(p,mainSp()),fu=furosOf(p.id);
    const sub=[nuvem&&!u?'ainda sem conta no app':'',esc(f.p),f.fx?'fixo':'',adm&&p.mensal?'mensalista':'',adm&&fu?`<span class="furo">${fu} falta${fu>1?'s':''}</span>`:''].filter(Boolean).join(' · ');
    // adm toca pra gerenciar quem tem conta, ou editar o cadastro; quem só joga, só o próprio nome
    const act=adm?(u&&u!==C.user.uid&&u!==g.dono?'memb:'+u:'editp:'+p.id):eu?'meu':'';
    return linha(p.n.charAt(0),esc(p.n)+(eu?' (você)':''),sub,act,nuvem?selo(u):'<span></span>')});
  // entrou pelo convite e ainda não está ligado a um nome da lista
  if(nuvem)g.membros.filter(u=>!todos.some(p=>p.id===(g.perfis[u]||{}).pid)&&!(g.perfis[u]||{}).visitante).forEach(u=>{const n=nomeDe(g.perfis[u]),eu=u===C.user.uid;
    itens.push(linha(n.charAt(0),esc(n)+(eu?' (você)':''),'sem jogador ligado',eu?'pickme':adm&&u!==g.dono?'memb:'+u:'',selo(u)))});
  // convidados não são do grupo: só quem organiza vê, pra poder tirar
  const conv=adm?S.players.filter(isV).sort(byName).map(p=>{const e=evById(p.vev),fu=furosOf(p.id);
    return linha(p.n.charAt(0),esc(p.n),[e?esc(e.n):'jogo que não existe mais',fu?`<span class="furo">${fu} falta${fu>1?'s':''}</span>`:''].filter(Boolean).join(' · '),'editp:'+p.id,tiraBtn(p.id))}):[];
  const msg=nuvem?`Entra no grupo ${g.nome} no Quem Fica pra confirmar presença nos jogos: ${C.inviteUrl()}`:'';
  return`${joinNote()}${nuvem&&adm?`<div class="grid2"><button class="btn" data-act="copylink">Copiar link</button><a target="_blank" rel="noopener" class="btn lime" href="https://wa.me/?text=${encodeURIComponent(msg)}">Convidar no WhatsApp</a></div>`:''}
  ${adm?'<button class="btn dark" style="width:100%;margin-top:8px" data-act="newp">+ Novo jogador</button>':''}
  <ul class="list mem roster" style="margin-top:10px">${itens.join('')||`<li class="empty">${adm?'Ninguém cadastrado ainda. Toque em “+ Novo jogador”.':'Quem organiza ainda não cadastrou ninguém.'}</li>`}</ul>
  <p class="explain" style="margin-top:8px">${adm?(nuvem?'Toque numa pessoa pra editar, dar ou tirar adm, ou remover.':'Toque numa pessoa pra editar ou remover.'):'Toque no seu nome pra mudar sua posição em cada esporte.'}</p>
  ${conv.length?`<h2>Convidados <small>${conv.length}</small></h2><p class="explain">Entraram só pra um jogo. Não vem mais? Toque em Tirar.</p><ul class="list mem convs" style="margin-top:10px">${conv.join('')}</ul>`:''}`;
}
function grupoRanking(){
  const sp0=S.sp;S.sp=grpSp;const stats=vStats();S.sp=sp0;
  return`<h2 style="margin-top:0">Pontos</h2>${tabelaPontos()}<h2>Estatísticas</h2>
  <div class="chips">${Object.entries(SP).map(([k,v])=>`<button class="chip ${grpSp===k?'on':''}" data-act="grpsp:${k}">${v.n}</button>`).join('')}</div>${stats}`;
}
/* histórico: todas as partidas do grupo ou só as de uma pessoa, por dia e jogo */
let histP=0;
function grupoPartidas(){
  const jogou=new Set(S.h.flatMap(h=>[...h.a,...h.b])),gente=S.players.filter(p=>jogou.has(p.id)).sort(byName),meu=ready()?QF().myPid():0;
  if(histP&&!jogou.has(histP))histP=0;
  const lado=(h,id)=>h.a.includes(id)?'a':h.b.includes(id)?'b':null;
  const hs=[...S.h].filter(h=>!histP||lado(h,histP)).sort((x,y)=>y.d.localeCompare(x.d)||y.m-x.m),v=hs.filter(h=>lado(h,histP)===h.w).length;
  if(!S.h.length)return'<p class="empty">As partidas aparecem aqui depois da primeira finalizada.</p>';
  const dias=new Map();hs.forEach(h=>{const k=h.d+'|'+(h.jg||h.sp);dias.set(k,[...(dias.get(k)||[]),h])});
  const rep_=h=>S.h.some(x=>x!==h&&mesma(x,h)),
  linha=h=>`<li><p>${h.t?`<span class="hora">${esc(h.t)}</span>`:''}<span class="tag a">${SIDE.a}</span> <b>${placar(h.sa,h.sb,h.u)||'×'}</b> <span class="tag b">${SIDE.b}</span><em>${histP?(lado(h,histP)===h.w?'Venceu':'Perdeu'):'venceu '+SIDE[h.w]}</em></p>${rep_(h)?`<p class="dup">⚠ Parece repetida: igual a outra partida.${member()?'':' Toque em Editar e apague uma.'}</p>`:''}<small>${SIDE.a}: ${names(h.a)}<br>${SIDE.b}: ${names(h.b)}</small><button class="btn sm adm" data-act="hed:${S.h.indexOf(h)}">Editar ou apagar</button></li>`;
  return`<div class="thead"><label for="histp">Ver de</label><select id="histp"><option value="0">Todo o grupo</option>${gente.map(p=>`<option value="${p.id}" ${p.id===histP?'selected':''}>${esc(p.n)}${p.id===meu?' (você)':''}</option>`).join('')}</select></div>
  <p class="explain">${histP?`${hs.length} partida${hs.length===1?'':'s'} · ${v} vitória${v===1?'':'s'} · ${hs.length-v} derrota${hs.length-v===1?'':'s'}`:`${hs.length} partida${hs.length===1?'':'s'}`}</p>
  ${[...dias.values()].map((l,i)=>{const h=l[0],d=new Date(h.d+'T12:00'),e=h.jg&&evById(h.jg);return`<details class="more"${i?'':' open'}><summary>${cap(DOW[d.getDay()])}, ${dmy(d)} · ${esc(e?e.n:SP[h.sp].n)} <small>${l.length}</small></summary><ul class="list partidas">${l.map(linha).join('')}</ul></details>`}).join('')}`;
}
function grupoAjustes(){
  const nav=(act,t,s)=>`<button class="navrow" data-act="${act}"><span><b>${t}</b>${s?`<small>${s}</small>`:''}</span><i>›</i></button>`;
  if(ready()){const C=QF(),adm=C.isAdmin();
    return`${C.myPid()?nav('meu','Meu perfil','Sua posição em cada esporte'):''}
    ${nav('nick','Meu apelido','Como você aparece no grupo')}
    ${adm||!C.myPid()?nav('pickme','Quem sou eu','Qual nome da lista é você'):''}
    ${nav('grps','Meus grupos','Trocar ou criar outro')}
    ${adm?nav('newinv','Trocar link de convite','O link antigo para de funcionar')+nav('backup','Salvar backup','Baixa um arquivo com tudo')+nav('zerar','Zerar faltas e ranking','Começar a contagem de novo'):''}
    ${C.isOwner()?'':nav('leave','Sair do grupo','')}
    ${nav('signout','Sair da conta','')}
    ${nav('delacc','Excluir minha conta','Apaga seu login e seus dados')}${PRIV}`}
  return`${HAS_CLOUD?accountBox():''}
  <h2>Dados do app <small>só neste aparelho</small></h2>
  <div class="row"><button class="btn sm" data-act="backup">Salvar backup</button><button class="btn sm" data-act="restore">Restaurar backup</button></div>
  <div class="row" style="margin-top:8px"><button class="btn sm" data-act="demo">Carregar exemplo</button><button class="btn sm" data-act="wipe">Apagar tudo</button></div>
  <div class="row" style="margin-top:8px"><button class="btn sm" data-act="zerar">Zerar faltas e ranking</button></div>
  ${PRIV}<input type="file" id="restore" accept="application/json,.json" hidden>`;
}
function vGalera(){
  const toast=S.toast&&S.tab==='galera'?`<div class="note"><span>${S.toast}</span><button class="btn sm" data-act="toast">Ok</button></div>`:'';
  return`${toast}<h2 style="margin-top:0">${ready()?esc(QF().group.nome):'Galera deste aparelho'} <small>${S.players.filter(p=>!isV(p)).length} jogadores</small></h2>
  <div class="seg gseg">${[['pessoas','Pessoas'],['ranking','Ranking'],['partidas','Partidas'],['ajustes','Ajustes']].map(([k,t])=>`<button class="${grpSeg===k?'on':''}" data-act="grpseg:${k}">${t}</button>`).join('')}</div>
  ${{pessoas:grupoPessoas,ranking:grupoRanking,partidas:grupoPartidas,ajustes:grupoAjustes}[grpSeg]()}`;
}
let pendingRestore=null;
function exportBackup(){
  const d=new Date(),name=`quemfica-backup-${ymd(d)}.json`,blob=new Blob([JSON.stringify(S)],{type:'application/json'});
  const file=new File([blob],name,{type:'application/json'});
  if(navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file],title:'Backup do Quem Fica'}).catch(()=>{});return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
}
document.addEventListener('change',ev=>{
  if(ev.target.id!=='restore'||!ev.target.files[0])return;
  ev.target.files[0].text().then(t=>{
    let d=null;try{d=JSON.parse(t)}catch(e){}
    ev.target.value='';
    if(!d||!Array.isArray(d.players)||!Array.isArray(d.evs)){openConfirm('Arquivo inválido','Esse arquivo não é um backup do Quem Fica.','close','Ok');return}
    pendingRestore=d;
    openConfirm('Restaurar backup?',`${d.players.length} jogadores e ${d.evs.length} jogos. O que está no app agora é substituído.`,'restoreok','Restaurar');
  });
});
function vStats(jg){
  const scope=x=>(S.sf!=='hoje'||x.d===today())&&(!jg||x.jg===jg);
  const ev=S.ev.filter(e=>e.sp===S.sp&&e.pid&&scope(e)),hs=S.h.filter(h=>h.sp===S.sp&&scope(h));
  const keys=sp().stats.map(x=>x[0]);
  const rows=S.players.map(p=>{const r={id:p.id,n:p.n,j:0,v:0};keys.forEach(k=>r[k]=0);ev.filter(e=>e.pid===p.id).forEach(e=>r[e.k]+=e.v);hs.forEach(h=>{const s=h.a.includes(p.id)?'a':h.b.includes(p.id)?'b':null;if(s){r.j++;if(h.w===s)r.v++}});return r}).filter(r=>r.j||keys.some(k=>r[k]));
  if(!keys.includes(S.stat))S.stat=keys[0];
  const top=k=>{const r=[...rows].sort((x,y)=>y[k]-x[k])[0];return r&&r[k]?r:null};
  const lead=[...rows].sort((x,y)=>y[S.stat]-x[S.stat]).filter(r=>r[S.stat]>0).slice(0,6),mx=lead[0]?lead[0][S.stat]:1;
  const mostW=[...rows].sort((x,y)=>y.v-x.v)[0];
  return `<div class="row" style="justify-content:space-between"><span class="seg"><button class="${S.sf==='hoje'?'on':''}" data-act="sf:hoje">Hoje</button><button class="${S.sf==='geral'?'on':''}" data-act="sf:geral">Geral</button></span><span class="explain">${hs.length} partida${hs.length===1?'':'s'} de ${sp().n.toLowerCase()}</span></div>
  <h2>Destaques</h2>
  <div class="hl">${sp().hl.slice(0,2).map(k=>{const r=top(k);return`<div><small>${statN(k)}</small><b>${r?r[k]:0}</b><span>${r?esc(r.n):'—'}</span></div>`}).join('')}<div><small>Vitórias</small><b>${mostW&&mostW.v?mostW.v:0}</b><span>${mostW&&mostW.v?esc(mostW.n):'—'}</span></div></div>
  <h2>Ranking</h2>
  <div class="chips">${sp().stats.map(([k,n])=>`<button class="chip ${S.stat===k?'on':''}" data-act="stat:${k}">${n}</button>`).join('')}</div>
  <ul class="list bars" style="margin-top:8px">${lead.map((r,i)=>`<li><b style="text-align:left;color:var(--mute)">${i+1}</b><div class="bar"><i style="width:${(r[S.stat]/mx*100).toFixed(0)}%"></i><span>${esc(r.n)}</span></div><b>${r[S.stat]}</b></li>`).join('')||'<li class="empty">Ninguém registrou isso ainda.</li>'}</ul>
  <h2>Tabela <small>J = jogos · V = vitórias</small></h2>
  <div class="scroll" tabindex="0" role="region" aria-label="Tabela do ranking"><table><thead><tr><th>Jogador</th><th>J</th><th>V</th>${sp().stats.map(([k,n])=>`<th title="${n}">${SHORT[k]||n}</th>`).join('')}</tr></thead><tbody>${rows.sort((x,y)=>y[keys[0]]-x[keys[0]]).map(r=>`<tr><td>${esc(r.n)}</td><td>${r.j}</td><td>${r.v}</td>${keys.map(k=>`<td>${r[k]}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${keys.length+3}" class="empty">Sem dados ainda.</td></tr>`}</tbody></table></div>`;
}

function vRegras(){
  const N=S.per,s=sp(),t=S.tgt[S.sp],mins=(S.dur[S.sp]||0),house=S.house[S.sp]||[];
  const sugg=(HOUSE[S.sp]||[]).filter(x=>!house.includes(x));
  const expl=S.rule==='fila'?`Perdedor vai pro fim da fila e entram os próximos ${N} por ordem de chegada.`:`Quem perde sai, e o próximo time é sorteado entre quem está esperando, começando por quem espera há mais tempo.`;
  return `${botaoComo('','width:100%;margin-bottom:16px')}
  <h2 style="margin-top:0">Partida</h2>
  <div class="card set">
    <div><span>Placar pra vencer<small class="sub">em ${s.unit}; zero é placar livre</small></span><span class="step"><button data-act="tgt:-1" aria-label="Menos">−</button><output>${t||'livre'}</output><button data-act="tgt:1" aria-label="Mais">+</button></span></div>
    ${S.sp==='futebol'?'':`<div><span>Vira de 2<small class="sub">precisa abrir 2 de vantagem</small></span><span class="seg"><button class="${by2()?'':'on'}" data-act="by2:0">Não</button><button class="${by2()?'on':''}" data-act="by2:1">Sim</button></span></div>`}
    <div><span>Tempo de partida<small class="sub">em minutos; zero é sem tempo</small></span><span class="step"><button data-act="dur:-1" aria-label="Menos">−</button><output>${mins||'sem'}</output><button data-act="dur:1" aria-label="Mais">+</button></span></div>
  </div>
  <div class="card set" style="margin-top:8px">
    <div><span>Cada confronto<small class="sub">melhor de 3: vence quem ganhar 2 jogos</small></span><span class="seg"><button class="${md3()?'':'on'}" data-act="md:1">1 jogo</button><button class="${md3()?'on':''}" data-act="md:3">Melhor de 3</button></span></div>
  </div>
  <h2>Rodízio</h2>
  <div class="card set">
    <div><span>Quem entra</span><span class="seg"><button class="${S.rule==='fila'?'on':''}" data-act="rule:fila">Fila</button><button class="${S.rule==='sorteio'?'on':''}" data-act="rule:sorteio">Sorteio</button></span></div>
    <p class="explain">${expl} Se a fila tiver menos de ${N}, alguns do time que perdeu continuam pra completar. Sai primeiro quem está há mais jogos seguidos sem descansar.</p>
    <div><span>Jogadores por time</span><span class="step"><button data-act="per:-1" aria-label="Menos">−</button><output>${N}</output><button data-act="per:1" aria-label="Mais">+</button></span></div>
    <div><span>Vitórias seguidas<small class="sub">depois disso os dois times saem</small></span><span class="step"><button data-act="max:-1" aria-label="Menos">−</button><output>${S.max||'∞'}</output><button data-act="max:1" aria-label="Mais">+</button></span></div>
  </div>
  <h2>Sorteio</h2>
  <div class="card set">
    <div><span>Times mistos<small class="sub">equilibra homens e mulheres</small></span><span class="seg"><button class="${S.mix?'':'on'}" data-act="mix:0">Não</button><button class="${S.mix?'on':''}" data-act="mix:1">Sim</button></span></div>
    <p class="explain">Goleiro, levantador ou quem estiver marcado como fixo cai um em cada time. Fora isso é sorte, evitando juntar quem já jogou no mesmo time hoje.</p>
    <div><span>Duplas<small class="sub">quem joga junto ou separado</small></span><button class="btn sm dark" data-act="pairnew">+ Regra</button></div>
    <ul class="list pairs">${(S.pairs||[]).map((r,i)=>`<li><span>${nm(r.a)} ${r.t==='j'?'+':'×'} ${nm(r.b)} <span class="tag q">${r.t==='j'?'juntos se der':'sempre separados'}</span></span><button class="btn sm" data-act="pairdel:${i}" aria-label="Remover regra">Remover</button></li>`).join('')||'<li class="empty">Nenhuma regra de dupla.</li>'}</ul>
  </div>
  <h2>Regras da casa <small>${house.length}</small></h2>
  <ul class="list pairs house">${house.map((r,i)=>`<li><span>${esc(r)}</span><button class="btn sm" data-act="hdel:${i}" aria-label="Remover regra">Remover</button></li>`).join('')||'<li class="empty">Nenhuma ainda. Escreva abaixo ou toque numa sugestão.</li>'}</ul>
  <form class="add adm" id="hf" style="margin-top:10px"><input id="hf-t" maxlength="80" placeholder="Ex.: saque por baixo liberado" enterkeyhint="done" autocomplete="off"><button class="btn dark" type="submit">Adicionar</button></form>
  ${sugg.length?`<div class="sugg adm">${sugg.map((x,i)=>`<button class="chip" data-act="hadd:${i}">+ ${esc(x)}</button>`).join('')}</div>`:''}
  <button class="btn lime" style="width:100%;margin-top:18px" data-act="rshare">Mandar regras no WhatsApp</button>`;
}
/* Como se joga: abre no esporte do jogo. Trocar de esporte aqui só muda a leitura, nunca o S.sp */
const botaoComo=(cls,estilo)=>`<button class="btn ${cls}"${estilo?` style="${estilo}"`:''} data-act="como:${S.sp}">Como se joga</button>`;
function openComo(s){
  const c=COMO[s],casa=Array.isArray(S.house[s])?S.house[s]:[],frases=l=>`<ul>${l.map(x=>`<li>${x}</li>`).join('')}</ul>`;
  openSheet('Como se joga '+SP[s].n.toLowerCase(),`<div class="como"><h3>Como se joga ${SP[s].n.toLowerCase()}</h3>
  <div class="seg espseg" role="group" aria-label="Esporte">${Object.keys(SP).map(k=>`<button class="${k===s?'on':''}" aria-pressed="${k===s}" data-act="como:${k}">${SP[k].n}</button>`).join('')}</div>
  <p>${c.intro?c.intro+' ':''}<b>O que o grupo combinou vale mais.</b>${casa.length?' Veja as regras da casa no fim.':''}</p>
  <h2>De quem é ${s==='futebol'||s==='basquete'?'a bola':'o ponto'}?</h2>
  <ul class="lances">${c.lances.map(([q,r,x])=>`<li><span>${q}</span><div><b>${r}</b>${x?' '+x:''}</div></li>`).join('')}</ul>
  <h2>Como conta ponto</h2>${frases(c.ponto)}
  <h2>O que é falta</h2><ul>${c.falta.map(([n,x])=>`<li><b>${n}.</b>${x?' '+x:''}</li>`).join('')}</ul>
  <div class="pena">${c.pena}</div>
  ${c.muda?`<h2>${c.muda[0]}</h2>${frases(c.muda[1])}`:''}
  <h2>Regras da casa</h2>${casa.length?`<ul>${casa.map(r=>`<li>${esc(r)}</li>`).join('')}</ul><p>O combinado do grupo vale mais que as regras acima.</p>`:'<p>O grupo ainda não combinou nenhuma. Quando combinar, aparece aqui e vale mais que as regras acima.</p>'}
  <h2>E a falta do ranking?</h2><p>É outra coisa: é quem confirmou e não apareceu, ou desistiu depois do prazo. Falta no jogo não tira ponto do ranking.</p>
  <div class="preso"><button class="btn dark" style="width:100%" data-act="close">Fechar</button></div></div>`);
}
function rulesTxt(){
  const s=sp(),t=S.tgt[S.sp],m=S.dur[S.sp]||0,house=S.house[S.sp]||[];
  const L=[`*Regras da resenha de ${s.n.toLowerCase()}*`,
    `• Partida: ${t?`até ${t} ${s.unit}${by2()?', vira de 2':''}`:'placar livre'}${m?`, ou ${m} min`:''}${md3()?'; melhor de 3 jogos':''}`,
    `• Times de ${S.per}; ${S.rule==='fila'?'quem perde vai pro fim da fila':'quem perde sai e o próximo time é sorteado'}`,
    `• ${S.max?`Máximo de ${S.max} vitórias seguidas`:'Sem limite de vitórias seguidas'}`];
  house.forEach(r=>L.push('• '+r));
  return L.join('\n');
}
function openRules(){
  const txt=rulesTxt();
  openSheet('Regras',`<h3>Mandar as regras</h3><p>Fixa no grupo do WhatsApp e acaba a discussão na quadra.</p>
  <div class="bubble"><span style="white-space:pre-wrap">${esc(txt).replace(/\*([^*]+)\*/g,'<b>$1</b>')}</span><small>${hm()}</small></div>
  <div class="grid2"><button class="btn" data-act="rcopy">Copiar texto</button><a target="_blank" rel="noopener" class="btn lime" href="https://wa.me/?text=${encodeURIComponent(txt)}">Enviar no WhatsApp</a></div>
  <button class="btn" style="width:100%;margin-top:8px" data-act="close">Fechar</button>`);
}

/* sheets */
const sheet=$('sheet');
function openWho(side){
  const t=side==='a'?S.A:S.B;
  sheet.innerHTML=`<div role="dialog" aria-label="Quem fez o ponto"><h3>Quem fez? <span class="tag ${side}">${SIDE[side]}</span></h3><p>O ponto já contou. Toque em quem fez: entra no ranking.</p><div class="grid2">${t.map(id=>`<button class="btn" data-act="who:${id}">${nm(id)}</button>`).join('')}<button class="btn dark" data-act="close">Não sei / erro do outro time</button></div></div>`;
  sheet.classList.add('on');
}
function openPl(id){
  const p=P(id),s=sideOf(id),k0=scoreK();
  const btns=sp().stats.map(([k,n])=>k===k0&&sp().btn.length>1?sp().btn.map(v=>`<button class="btn" data-act="st:${id}:${k}:${v}">${n} +${v}</button>`).join(''):`<button class="btn" data-act="st:${id}:${k}:1">+1 ${n}</button>`).join('');
  sheet.innerHTML=`<div role="dialog" aria-label="Lançar estatística"><h3>${esc(p.n)} ${s?`<span class="tag ${s}">${SIDE[s]}</span>`:''}</h3><p>${[esc(ft(p).p),s?'ponto aqui também conta no placar':''].filter(Boolean).join(' · ')}</p><div class="grid2">${btns}<button class="btn dark" data-act="close">Fechar</button></div></div>`;
  sheet.classList.add('on');
}
function closeSheet(){sheet.classList.remove('on');sheet.innerHTML='';pending=null;sheetRefresh=null}
function openSheet(label,html){sheet.innerHTML=`<div role="dialog" aria-modal="true" aria-label="${label}">${html}</div>`;sheet.classList.add('on')}
const names=ids=>ids.length?ids.map(nm).join(', '):'ninguém';
function openEvForm(o){
  openSheet(o?'Editar jogo':'Novo jogo',`<h3>${o?'Editar jogo':'Novo jogo'}</h3><p>${o?'Se mudar o dia, as confirmações começam do zero e a galera confirma de novo.':'Fixo toda semana ou avulso. Depois é só marcar quem vai.'}</p><form class="evf" id="evf" data-rep="sem" data-pay="free" data-edit="${o?o.id:''}">
    ${o?'':inGroup&&member()?`<p class="explain w">${convTxt(QF().group.nome,QF().group.membros.length)}</p>`:inGroup?`<label class="w">Grupo<select id="ef-grupo"><option value="${esc(QF().gid)}">${esc(QF().group.nome)}</option></select></label>
    <p class="explain w" id="ef-conv">${convTxt(QF().group.nome,QF().group.membros.length)}</p>`:'<p class="explain w">Esse jogo fica só neste aparelho. Pra convidar todo mundo de uma vez, crie um grupo em Grupo › Ajustes.</p>'}
    <label class="w">Nome<input id="ef-n" required maxlength="32" placeholder="Ex.: Vôlei de terça"></label>
    <label>Esporte<select id="ef-sp">${Object.entries(SP).map(([k,v])=>`<option value="${k}" ${k===S.sp?'selected':''}>${v.n}</option>`).join('')}</select></label>
    <label>Repete<select id="ef-rep"><option value="sem">Toda semana</option><option value="uma">Uma vez</option></select></label>
    <label class="weekly">Dia<select id="ef-dow">${DOWL.map((d,i)=>`<option value="${i}" ${i===4?'selected':''}>${cap(d)}</option>`).join('')}</select></label>
    <label class="once">Data<input id="ef-date" inputmode="numeric" maxlength="10" placeholder="dd/mm/aaaa" value="${toDMY(today())}"></label>
    <label class="w">Local<input id="ef-loc" maxlength="40" placeholder="Ex.: Quadra da praça"></label>
    <label class="w">Endereço<input id="ef-addr" maxlength="500" placeholder="Rua e número, ou cole o link do Maps" autocomplete="off"><small class="dica">Use o da quadra e evite o de casa: ${inGroup?'todo o grupo vê':'ele vai no convite'}.<span class="once"> Ele é apagado 30 dias depois do jogo.</span></small></label>
    <div class="w"><a id="ef-maps" class="btn linkb" target="_blank" rel="noopener" href="https://www.google.com/maps">Procurar no Maps</a><small>Ache o lugar, toque em Compartilhar, copie o link e cole no Endereço.</small></div>
    <label>Começa${tsel('ef-t',o?o.t:'19:00')}</label>
    <label>Termina${tsel('ef-f',o?o.f:'21:00')}</label>
    <label>Limite de vagas <small>(vazio = sem limite)</small><input id="ef-v" type="number" min="2" max="99" placeholder="Sem limite" inputmode="numeric"></label>
    <label>Mínimo pra acontecer<input id="ef-min" type="number" min="2" max="60" value="8" inputmode="numeric"></label>
    <label class="w">Cobrança<select id="ef-pay"><option value="free">Sem custo (quadra pública ou já paga)</option><option value="per">Por jogo, cada um paga</option><option value="mensal">Mensalistas + avulsos</option></select></label>
    <label class="cpay">Avulso (R$)<input id="ef-val" inputmode="decimal" value="15,00"></label>
    <label class="cmen">Mensalidade (R$)<input id="ef-mval" inputmode="decimal" value="60,00"></label>
    <label class="w cpix">Chave Pix de quem recebe <small>(opcional)</small><input id="ef-pix" maxlength="77" placeholder="CPF, e-mail, celular com +55 ou aleatória" autocomplete="off"><small class="dica">${inGroup?'O grupo todo pode ver a chave. A aleatória é a mais discreta':'A chave aleatória é a mais discreta'}: não mostra CPF, celular nem e-mail.<span class="once"> A chave é apagada depois do jogo, quando todos pagarem, ou em 30 dias.</span></small></label>
    <label class="cpix">Nome de quem recebe<input id="ef-pixn" maxlength="25" placeholder="Como está no banco" autocomplete="off"></label>
    <label class="cpix">Cidade<input id="ef-pixc" maxlength="15" placeholder="Ex.: Fortaleza" autocomplete="off"></label>
    <label>Desistir até<select id="ef-prazo"><option value="0">A hora do jogo</option><option value="2">2h antes</option><option value="6" selected>6h antes</option><option value="24">1 dia antes</option></select></label>
    <div class="acts"><button class="btn" type="button" data-act="close">Cancelar</button><button class="btn lime" type="submit">${o?'Salvar':'Criar jogo'}</button></div></form>`);
  if(o){const f=$('evf'),m=v=>(+v||0).toFixed(2).replace('.',',');
    Object.entries({n:o.n,sp:o.sp,rep:o.rep?'sem':'uma',dow:o.dow,date:toDMY(o.date||today()),loc:o.loc,addr:o.addr||'',v:o.vagas||'',min:o.min,pay:o.pay,val:m(o.val),mval:m(o.mval),pix:o.pix||'',pixn:o.pixn||'',pixc:o.pixc||'',prazo:o.prazo}).forEach(([k,v])=>$('ef-'+k).value=v);
    f.dataset.rep=$('ef-rep').value;f.dataset.pay=$('ef-pay').value;return}
  if(inGroup&&!member())fillGroups();
}
const convTxt=(nome,n)=>`Todo mundo do grupo ${esc(nome)} já fica convidado: o jogo aparece na agenda de ${n===1?'1 pessoa':n+' pessoas'}.`;
let myGroups=[];
function fillGroups(){
  QF().listGroups().then(l=>{
    const sel=$('ef-grupo');if(!sel)return;myGroups=l.filter(g=>g.organizo);
    const cur=sel.value;sel.innerHTML=myGroups.map(g=>`<option value="${esc(g.gid)}" ${g.gid===cur?'selected':''}>${esc(g.nome)}</option>`).join('');
  }).catch(e=>console.error(e));
}
function openInvite(e){
  openSheet('Convite',`<h3>Convidar pro ${esc(e.n)}</h3><p>${inGroup?'Quem é do grupo já vê esse jogo no app. Como o app não manda notificação, avise no WhatsApp.':'Manda no grupo do WhatsApp e depois marque aqui quem respondeu que vai.'}${inGroup&&e.addr?' O endereço não vai na mensagem: só quem entra vê.':''}</p>
  <div class="bubble">${esc(inviteTxt(e))}<small>${hm()}</small></div>
  <div class="grid2"><button class="btn" data-act="evcopy:${e.id}">Copiar texto</button><a target="_blank" rel="noopener" class="btn lime" href="https://wa.me/?text=${encodeURIComponent(inviteTxt(e))}">Enviar no WhatsApp</a></div>
  <button class="btn" style="width:100%;margin-top:8px" data-act="close">Fechar</button>`);
}
function openCheckin(e){
  const todos=[...e.conf,...e.wait],came=todos.filter(x=>!ciOff.includes(x));
  openSheet('Chamada',`<h3>Chamada na quadra</h3><p>Toque em quem disse que vinha e não apareceu: fica anotado como falta.${e.wait.length?' Quem estava na espera e veio, toque pra marcar como “Chegou”.':''}</p>
  <ul class="list ci">${todos.map((id,i)=>{const off=ciOff.includes(id),esp=e.wait.includes(id);return`<li><button class="cib ${off?'off':''}" data-act="ci:${e.id}:${id}"><b>${i+1}</b><span>${nm(id)}${esp?' <small>(na espera)</small>':''}</span><em>${off?(esp?'Não veio':'Faltou'):'Chegou'}</em></button></li>`}).join('')}</ul>
  <div class="grid2" style="margin-top:12px"><button class="btn" data-act="close">Cancelar</button><button class="btn dark" data-act="ciok:${e.id}">Começar com ${came.length}</button></div>`);
}
function openGuest(){
  openSheet('Convidado',`<h3>Convidado</h3><p>Entra só neste jogo, no fim da fila.</p><form class="evf" id="gst"><label class="w">Nome<input id="gst-n" required maxlength="24" autocomplete="off" enterkeyhint="done"></label><div class="acts"><button class="btn" type="button" data-act="close">Cancelar</button><button class="btn lime" type="submit">Adicionar</button></div></form>`);
}
function openPair(){
  const opts=sel=>S.players.map(p=>`<option value="${p.id}" ${p.id===sel?'selected':''}>${esc(p.n)}</option>`).join('');
  openSheet('Regra de dupla',`<h3>Regra de dupla</h3><p>“Juntos” vale quando der (por causa dos fixos e dos times mistos); “separados” vale sempre.</p>
  <form class="evf" id="prf"><label>Jogador<select id="pr-a">${opts(S.players[0].id)}</select></label><label>Com<select id="pr-b">${opts(S.players[1].id)}</select></label>
  <label class="w">Regra<select id="pr-t"><option value="j">Juntos se der</option><option value="s">Sempre separados</option></select></label>
  <div class="acts"><button class="btn" type="button" data-act="close">Cancelar</button><button class="btn lime" type="submit">Salvar regra</button></div></form>`);
}
function markState(e,id){return e.conf.includes(id)?'vai':e.wait.includes(id)?'espera':e.no.includes(id)?'nao':''}
function openMark(e){
  sheetRefresh=()=>{const e2=evById(e.id);if(e2&&sheet.classList.contains('on')){derive(e2);openMark(e2)}};
  const lab={vai:'Vai',espera:'Na espera',nao:'Não vai','':'Sem resposta'},keep=sheet.firstElementChild?sheet.firstElementChild.scrollTop:0;
  openSheet('Marcar presença',`<h3>Quem vai no ${esc(e.n)}?</h3><p>Toque pra alternar entre vai, não vai e sem resposta. ${e.vagas>0?`Lotou? Vai pra espera. ${e.conf.length} de ${e.vagas} confirmados.`:`${e.conf.length} confirmados, sem limite de vagas.`}</p>
  <form class="evf" id="vf" style="margin-bottom:10px"><input type="hidden" id="vf-e" value="${e.id}"><label class="w">Convidado (quem não é do grupo)<input id="vf-n" maxlength="24" placeholder="Nome do convidado" autocomplete="off"></label><div class="acts"><button class="btn lime" type="submit">Adicionar convidado</button></div></form>
  ${S.players.length?`<ul class="list ci">${[...S.players].filter(p=>!isV(p)||p.vev===e.id).sort(byName).map(p=>{const st=markState(e,p.id);return`<li${isV(p)?' class="cv"':''}><button class="mk ${st}" data-act="mk:${e.id}:${p.id}"><span>${esc(p.n)}${isV(p)?' <small>convidado</small>':''}</span><em>${lab[st]}</em></button>${isV(p)?tiraBtn(p.id,e.id):''}</li>`}).join('')}</ul>`:'<p class="empty">Cadastre a galera na aba Grupo primeiro.</p>'}
  <button class="btn dark" style="width:100%;margin-top:12px" data-act="close">Pronto</button>`);
  if(sheet.firstElementChild)sheet.firstElementChild.scrollTop=keep;
}
function openConfirm(title,txt,act,label){
  openSheet(title,`<h3>${title}</h3><p>${txt}</p><div class="grid2"><button class="btn" data-act="close">Cancelar</button><button class="btn dark" data-act="${act}">${label}</button></div>`);
}
/* posição e fixo de cada esporte */
const FXN={volei:'levantador',futebol:'goleiro',basquete:'armador',futevolei:'levantador'};
function espFields(p,nota){
  return`<div class="w"><p style="margin:0 0 6px"><b>Em cada esporte</b></p><div class="seg espseg">${Object.entries(SP).map(([k,v])=>`<button type="button" class="${k===S.sp?'on':''}" data-act="pfsp:${k}">${v.n}</button>`).join('')}</div></div>
  ${Object.keys(SP).map(k=>{const f=p?ft(p,k):{p:'',fx:false},self=p&&(p.espM||{})[k];return`<div class="spp w" data-k="${k}" ${k===S.sp?'':'hidden'}>
    ${self&&nota?`<p class="explain">${nota}</p>`:''}
    <div class="evf in"><label class="w">Posição<input id="pf-p-${k}" maxlength="20" value="${esc(f.p)}" placeholder="Coringa"></label>
    <label class="ck w"><input type="checkbox" id="pf-fx-${k}" ${f.fx?'checked':''}> Fixo: ${FXN[k]||'posição fixa'} (um em cada time)</label></div></div>`}).join('')}`;
}
const readEsp=()=>Object.fromEntries(Object.keys(SP).map(k=>[k,{p:$('pf-p-'+k).value.trim().slice(0,20),fx:$('pf-fx-'+k).checked}]));
/* membro: cada um muda as próprias características (grava no perfil dele no grupo) */
function openMe(){
  const C=QF(),pid=C.myPid();if(!pid)return openPickMe();
  const p=P(pid);
  openSheet('Meu perfil',`<h3>Meu perfil</h3><p>Sua posição em cada esporte. Quem é fixo (goleiro, levantador) cai um em cada time no sorteio.</p>
  <form class="evf" id="mef">${espFields(p,'')}
  <div class="acts"><button class="btn" type="button" data-act="close">Cancelar</button><button class="btn lime" type="submit">Salvar</button></div></form>
  <button class="btn" style="width:100%;margin-top:8px" data-act="nick">${apelido(C.group.perfis[C.user.uid])?'Mudar meu apelido':'Escolher meu apelido'}</button>`);
}
let newHere=false;
function openPlayer(id,here){
  const p=id?P(id):{n:'',l:3,p:''};newHere=!id&&!!here;
  openSheet(id?'Editar jogador':'Novo jogador',`<h3>${id?'Editar jogador':'Novo jogador'}</h3><p>${id?'Posição e fixo de cada esporte. O sorteio é aleatório, só separa os fixos.':(here?'Entra no grupo e já fica no jogo de hoje, no fim da fila.':'Entra na lista do grupo.')}</p>
  <form class="evf" id="pf"><input type="hidden" id="pf-id" value="${id||''}">
    <label class="w">${p.n0!==undefined?'Nome no cadastro':'Nome ou apelido'}<input id="pf-n" required maxlength="24" value="${esc(p.n0??p.n)}" autocomplete="off"></label>
    ${p.n0!==undefined?`<p class="explain w">Essa pessoa escolheu o apelido “${esc(p.n)}”, e é ele que aparece.</p>`:''}
    ${espFields(id?p:null,id&&p.espM?`${esc(p.n)} preencheu o próprio perfil nesse esporte, e é ele que vale.`:'')}
    <label>Times mistos<select id="pf-g"><option value="">Não informar</option><option value="F" ${p.g==='F'?'selected':''}>Mulher</option><option value="M" ${p.g==='M'?'selected':''}>Homem</option></select></label>
    <label class="ck"><input type="checkbox" id="pf-m" ${p.mensal?'checked':''}> Mensalista</label>
    <div class="acts"><button class="btn" type="button" data-act="close">Cancelar</button><button class="btn lime" type="submit">${id?'Salvar':'Adicionar'}</button></div></form>${id&&p.v?`<button class="btn" style="width:100%;margin-top:8px" data-act="vprom:${id}">Passar pra galera (deixa de ser convidado)</button>`:''}${id?furoBox(id)+removeButton(id):''}`);
}
function teamCard(s){const t=s==='a'?S.A:S.B,N=S.per;return`<div class="card ${s}"><h3>${SIDE[s]}</h3><p>${S.st[s]?S.st[s]+(S.st[s]>1?' seguidas':' seguida'):'sem vitória ainda'}${t.length<N&&S.Q.length?` · ${N-t.length>1?'faltam':'falta'} ${N-t.length}`:''}</p><ul class="list">${t.map(id=>`<li><span>${nm(id)}</span>${ft(id).p?`<small class="pos">${esc(ft(id).p)}</small>`:''}</li>`).join('')||'<li class="empty">vazio</li>'}</ul></div>`}
function openDrawChoice(){
  const desc=pausa(),n=S.present.length-desc.length,vagas=2*S.per;
  const impar=n===vagas+1;
  openSheet('Quem entra no sorteio',`<h3>Quem entra no sorteio?</h3><p>${desc.length?`<b>${estaDesc(desc)}.</b> `:''}São ${n} ${desc.length?'pra sortear em':'presentes pra'} ${vagas} vagas.${impar?` Dá pra todo mundo jogar, com um time de ${S.per+1} e outro de ${S.per}, ou 1 fica esperando.`:` ${n-vagas} ficam esperando.`}</p>
  ${impar?`<button class="btn dark" style="width:100%;margin-bottom:8px" data-act="draw:all">Todo mundo joga: ${S.per+1} contra ${S.per}</button>`:''}
  <button class="btn ${impar?'':'dark'}" style="width:100%" data-act="draw:todos">${impar?`Sortear quem fica de fora`:desc.length?`Todos os ${n}`:`Todos os ${n} presentes`}</button>
  <button class="btn" style="width:100%;margin-top:8px" data-act="draw:primeiros">Só os ${vagas} que chegaram primeiro</button>
  <button class="btn" style="width:100%;margin-top:8px" data-act="close">Cancelar</button>`);
}
/* sem quem descansa, falta gente pros dois times: quem organiza escolhe */
function openFaltaGente(){
  const desc=pausa(),n=S.present.length-desc.length,chama=desc.slice(0,2*S.per-n);
  openSheet('Falta gente',`<h3>Falta gente pra completar</h3><p>${estaDesc(desc)}.</p>
  ${n>1?`<button class="btn dark" style="width:100%" data-act="draw:sem">Deixar descansar: ${Math.ceil(n/2)} contra ${Math.floor(n/2)}</button>`:''}
  <button class="btn ${n>1?'':'dark'}" style="width:100%;margin-top:8px" data-act="draw:chama">Chamar ${chama.map(nm).join(', ')} pra jogar</button>
  <button class="btn" style="width:100%;margin-top:8px" data-act="close">Cancelar</button>`);
}
/* cara ou coroa: quem ganha escolhe começar com a bola ou o lado */
function openMoeda(w){
  openSheet('Cara ou coroa',`<h3>Cara ou coroa</h3><p>${SIDE.a} é cara, ${SIDE.b} é coroa. Quem ganhar escolhe: a bola ou o lado da quadra.</p>
  ${w?`<div class="disco ${w}" aria-hidden="true"><i class="a">Cara</i><i class="b">Coroa</i></div><p class="moedares" role="status">Deu ${w==='a'?'cara':'coroa'}! <span class="tag ${w}">${SIDE[w]}</span> escolhe.</p>`:''}
  <div class="grid2"><button class="btn ${w?'':'dark'}" data-act="moeda:joga">${w?'Jogar de novo':'Jogar a moeda'}</button><button class="btn ${w?'dark':''}" data-act="close">Pronto</button></div>`);
}
function openDrawn(modo){
  const desc=pausa(),fila=S.Q.filter(x=>!desc.includes(x)),fica=`${fila.length} ${fila.length===1?'fica':'ficam'} na fila`;
  openSheet('Times sorteados',`<h3>Times sorteados</h3><p>${modo==='mix'?`De fora agora: ${nomesRitmo(S.Q)}.`:fila.length?(modo==='todos'?`Sorteio entre todos. ${fica}: ${names(fila)}.`:`Entre os ${S.A.length+S.B.length} primeiros da lista. ${fica}.`):`${desc.length?'Times':'Todo mundo joga'}: ${S.A.length} contra ${S.B.length}.`}${desc.length&&modo!=='mix'?` <b>${estaDesc(desc)}.</b>`:''}</p><ul class="notes">${drawNotes().map(t=>`<li>${t}</li>`).join('')}</ul>
  <div class="teams" style="margin-bottom:12px">${teamCard('a')}${teamCard('b')}</div>
  <button class="btn" style="width:100%;margin-bottom:8px" data-act="moeda">Cara ou coroa: quem escolhe a bola</button>
  <div class="grid2"><button class="btn" data-act="${modo==='mix'?'remix':'draw'+(modo?':'+modo:'')}">${modo==='mix'?'Misturar de novo':'Sortear de novo'}</button><button class="btn dark" data-act="step:placar">Bora jogar</button></div>`);
}
function openFinish(p){
  const res=placar(Math.max(p.sa,p.sb),Math.min(p.sa,p.sb),p.u),titulo=`${SIDE[p.w]} venceu${res?' '+res:''}`;
  const larg='style="width:100%;margin-top:8px"',um=p.saem.filter(x=>!p.hoje.includes(x)),saem=(um.length?`<div class="rr"><b>${um.length>1?'Descansam':'Descansa'} 1 partida</b><span>${names(um)}</span></div>`:'')+(p.hoje.length?`<div class="rr"><b>${p.hoje.length>1?'Param':'Para'} por hoje</b><span>${names(p.hoje)}</span></div>`:'');
  const quemSai=member()?'':`<button class="btn" ${larg} data-act="sair:fim">${p.saem.length?'Mudar quem vai descansar':'Alguém vai descansar?'}</button>`;
  const jogos=serieCom(p.w),fechou=md3()&&p.u!=='set'&&jogos[p.w]>1;
  if(md3()&&p.u!=='set'&&!fechou&&!p.rodizio)return openSheet('Fim do jogo',`<h3>${titulo}</h3><p>Melhor de 3: <b>${serieTxt(jogos)}</b>. Vence quem ganhar 2 jogos.</p>${saem?`<div class="rot2">${saem}</div>`:''}
  <button class="btn dark big-btn" style="width:100%" data-act="finde">Próximo jogo, mesmos times</button>${quemSai}
  <button class="btn" ${larg} data-act="finrod">Parar por aqui e trocar os times</button>
  <button class="btn" ${larg} data-act="close">Voltar sem salvar</button>`);
  const sub=fechou?`Fechou a melhor de 3: ${serieTxt(jogos)}. `:'';
  if(p.noq)return openSheet('Fim de partida',`<h3>${titulo}</h3><p>${sub}${p.saem.length?'Ninguém na fila.':'Todo mundo está jogando.'} Como vai ser a próxima?</p>${saem||p.refeito?`<div class="rot2">${saem}${p.refeito?`<div class="rr"><b>Novo ${SIDE.a}</b><span>${names(p.A)}</span></div><div class="rr"><b>Novo ${SIDE.b}</b><span>${names(p.B)}</span></div>`:''}</div>`:''}
  <div class="grid2"><button class="btn" data-act="finmix">Misturar times</button><button class="btn dark" data-act="finok">${p.refeito?'Jogar assim':'Revanche'}</button></div>${quemSai}
  <button class="btn" ${larg} data-act="finso">Só finalizar, sem próxima partida</button>
  <button class="btn" ${larg} data-act="close">Voltar sem salvar</button>`);
  const rows=p.both||p.refeito?`${p.both?`<div class="rr"><b>Campeão</b><span><span class="tag ${p.w}">${SIDE[p.w]}</span> chegou a ${S.max} vitórias seguidas: os dois times saem.</span></div>`:''}
    <div class="rr"><b>Novo ${SIDE.a}</b><span>${names(p.A)}</span></div><div class="rr"><b>Novo ${SIDE.b}</b><span>${names(p.B)}</span></div>`
    :`<div class="rr"><b>Fica</b><span><span class="tag ${p.w}">${SIDE[p.w]}</span> ${p.streak}ª vitória seguida</span></div>
    ${p.sub.length?`<div class="rr"><b>Completa o ${SIDE[p.w]}</b><span>${names(p.sub)}</span></div>`:''}
    <div class="rr"><b>Saem</b><span>${p.back.length?nomesRitmo(p.out,true):names(p.out)}</span></div><div class="rr"><b>Entram</b><span>${names(p.inn)}</span></div>
    ${p.back.length?`<div class="rr"><b>Continuam</b><span>${names(p.back)} <small>(do ${SIDE[p.l]})</small></span></div>`:''}`;
  openSheet('Fim de partida',`<h3>${titulo}</h3><p>${sub}Confira o rodízio antes da próxima partida.</p><div class="rot2">${saem}${rows}<div class="rr"><b>Fila</b><span>${names(p.Q)}</span></div></div>
  <div class="grid2"><button class="btn" data-act="close">Voltar ao jogo</button><button class="btn dark" data-act="finok">Confirmar rodízio</button></div>${quemSai}
  <button class="btn" ${larg} data-act="finde">Salvar e manter os mesmos times</button>
  ${p.both?'':`<button class="btn" ${larg} data-act="finok:mix">Sortear quem sai e os times</button><p class="explain" style="margin-top:6px">Vale pra todos, até quem ganhou. Sai quem está há mais jogos seguidos sem descansar.</p>`}`);
}
/* quem vai descansar: {id: false = 1 partida, true = o resto do dia}. No fim da partida, só muda o plano; fora dali, sai na hora */
let saem={},noFim=false;
const saemIds=()=>Object.keys(saem).map(Number),saemHoje=()=>saemIds().filter(id=>saem[id]);
function openSair(){
  const el=sheet.firstElementChild,aberto=el&&el.getAttribute('aria-label')==='Quem vai descansar';
  const ids=[...S.A,...S.B,...S.Q],todos=[...ids,...S.present.filter(x=>!ids.includes(x))],n=saemIds().length;
  const html=`<h3>Quem vai descansar?</h3><p>Fica fora de 1 partida e volta sozinho pro fim da fila. Não conta falta.</p>
  <ul class="list ci sair">${todos.map(id=>{const on=id in saem,dia=saem[id];return`<li><button class="mk ${on?'vai':''}" data-act="saix:${id}" aria-pressed="${on}"><span>${nm(id)} ${where(id)}</span><em>${on?'✓':''}</em></button>${on?`<span class="seg"><button class="${dia?'':'on'}" data-act="said:${id}:0" aria-pressed="${!dia}">1 partida</button><button class="${dia?'on':''}" data-act="said:${id}:1" aria-pressed="${!!dia}">Parou por hoje</button></span>`:''}</li>`}).join('')}</ul>
  <div class="grid2 preso"><button class="btn" data-act="${noFim?'sairvolta':'close'}">Voltar</button><button class="btn dark" data-act="sairok" ${n||noFim||descansam().length?'':'disabled'}>Pronto</button></div>`;
  if(aberto){const y=el.scrollTop;el.innerHTML=html;el.scrollTop=y}else openSheet('Quem vai descansar',html);
}

/* corrigir uma partida que já terminou: vencedor e placar */
let hd=null;
function openHist(){
  const h=S.h[hd.i];if(!h)return closeSheet();
  const unit=hd.u==='set'?'sets':SP[h.sp].unit;
  const row=k=>`<div class="srow"><span class="tag ${k}">${SIDE[k]}</span><span class="step"><button data-act="hst:${k}:-1" aria-label="Menos um para o ${SIDE[k]}">−</button><input id="hs-${k}" inputmode="numeric" maxlength="3" value="${hd[k]}" aria-label="Placar do ${SIDE[k]}"><button data-act="hst:${k}:1" aria-label="Mais um para o ${SIDE[k]}">+</button></span></div>`;
  openSheet('Corrigir partida',`<h3>Corrigir partida</h3><p>${SIDE.a}: ${names(h.a)}.<br>${SIDE.b}: ${names(h.b)}.</p>
  <p style="margin-bottom:6px"><b>Quem venceu?</b></p>
  <div class="grid2" style="margin-bottom:12px"><button class="btn ${hd.w==='a'?'win-a':''}" data-act="hw:a">${SIDE.a}${hd.w==='a'?' ✓':''}</button><button class="btn ${hd.w==='b'?'win-b':''}" data-act="hw:b">${SIDE.b}${hd.w==='b'?' ✓':''}</button></div>
  <p style="margin-bottom:6px"><b>Placar</b> <small>(em ${unit}; deixe 0 × 0 se não anotou)</small></p>
  ${row('a')}${row('b')}
  <p style="margin:12px 0 6px"><b>Horário</b> <small>(quando terminou)</small></p>
  <input id="hs-t" type="time" value="${esc(hd.t||'')}" aria-label="Horário da partida" style="width:100%">
  <div class="grid2" style="margin-top:12px"><button class="btn" data-act="close">Cancelar</button><button class="btn dark" id="hs-ok" data-act="hok"></button></div>
  <button class="btn" style="width:100%;margin-top:8px" data-act="hapaga">Apagar esta partida</button>`);
  histLabel();
}
function histLabel(){
  const ok=$('hs-ok');if(!ok)return;const{a,b}=hd,emp=a===b&&a>0;ok.disabled=emp;ok.textContent=emp?'Empate não vale':'Salvar';
}
function setHd(k,v){hd[k]=Math.min(999,Math.max(0,v|0));if(hd.a!==hd.b)hd.w=hd.a>hd.b?'a':'b';openHist()}
/* terminar partida: quem venceu e, se quiser, o placar (sets no vôlei e futevôlei, pontos ou gols nos outros) */
const temSets=()=>S.sp==='volei'||S.sp==='futevolei';
let draft=null;
function openScore(){
  if(!draft)draft={u:'',a:sc('a'),b:sc('b'),w:null};
  const row=k=>`<div class="srow"><span class="tag ${k}">${SIDE[k]}</span><span class="step"><button data-act="sst:${k}:-1" aria-label="Menos um para o ${SIDE[k]}">−</button><input id="sc-${k}" inputmode="numeric" maxlength="3" value="${draft[k]}" aria-label="Placar do ${SIDE[k]}"><button data-act="sst:${k}:1" aria-label="Mais um para o ${SIDE[k]}">+</button></span></div>`;
  openSheet('Terminar partida',`<h3>Quem venceu?</h3><div class="grid2" style="margin-bottom:12px"><button class="btn" id="fw-a" data-act="fw:a">${SIDE.a}</button><button class="btn" id="fw-b" data-act="fw:b">${SIDE.b}</button></div>
  <p style="margin-bottom:6px"><b>Placar</b> <small>(se quiser; pode deixar 0 × 0)</small></p>
  ${temSets()?`<div class="seg" style="margin-bottom:8px"><button class="${draft.u==='set'?'on':''}" data-act="su:set">Sets</button><button class="${draft.u==='set'?'':'on'}" data-act="su:pt">Pontos</button></div>`:''}
  ${row('a')}${row('b')}
  <div class="grid2" style="margin-top:12px"><button class="btn" data-act="close">Voltar ao jogo</button><button class="btn dark" id="sc-ok" data-act="fok">Salvar</button></div>`);
  scoreLabel();
}
/* placar digitado escolhe o vencedor; 0 × 0 precisa do toque num dos times */
function scoreLabel(){
  const{a,b}=draft;if(a!==b)draft.w=a>b?'a':'b';
  const empate=a===b&&a>0,ok=$('sc-ok');
  for(const k of['a','b']){const x=$('fw-'+k),on=!empate&&draft.w===k;x.className='btn'+(on?' win-'+k:'');x.textContent=SIDE[k]+(on?' ✓':'')}
  ok.disabled=empate||!draft.w;ok.textContent=empate?'Empate não vale':'Salvar';
}
function setDraft(k,v){draft[k]=Math.min(999,Math.max(0,v|0));$('sc-'+k).value=draft[k];scoreLabel()}

/* agenda */
const DOW=['dom','seg','ter','qua','qui','sex','sáb'],DOWL=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
function sampleEvs(){
  const d=new Date();d.setDate(d.getDate()+12);
  return[
    {id:'e1',n:'Vôlei de quinta',sp:'volei',rep:true,dow:4,date:'',t:'19:00',f:'22:00',loc:'Quadra do clube',addr:'Rua das Palmeiras, 120 · Centro',vagas:14,pay:'mensal',val:15,mval:60,prazo:6,min:10,paid:{6:'ok',9:'ok',12:'avisou'},conf:[2,5,1,8,11,4,6,9,12,3],no:[15],wait:[]},
    {id:'e2',n:'Futevôlei de sábado',sp:'futevolei',rep:true,dow:6,date:'',t:'08:00',f:'11:00',loc:'Arena da praia',addr:'Av. Beira-Mar, 2.300 · quiosque 14',vagas:8,pay:'per',val:20,mval:0,prazo:12,min:4,paid:{2:'ok',5:'ok',11:'avisou',14:'ok'},conf:[2,5,11,14,4,9,1,12],no:[],wait:[6,3]},
    {id:'e3',n:'Racha de basquete',sp:'basquete',rep:false,dow:0,date:ymd(d),t:'10:00',f:'12:00',loc:'Quadra pública da praça',addr:'Praça da Matriz, s/n · ao lado do coreto',vagas:10,pay:'free',val:0,mval:0,prazo:2,min:6,paid:{},conf:[8,14,7,10],no:[16],wait:[]}
  ];
}
function nextDate(e){
  if(!e.rep){const[y,m,dd]=e.date.split('-').map(Number);return new Date(y,m-1,dd)}
  const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+((e.dow-d.getDay()+7)%7));return d;
}
function whenTxt(e){
  const d=nextDate(e),t0=new Date();t0.setHours(0,0,0,0);const df=Math.round((d-t0)/864e5);
  const dm=dmy(d),hr=', '+hrs(e.t)+' às '+hrs(e.f);
  if(e.rep)return(e.dow%6===0?'Todo ':'Toda ')+DOWL[e.dow]+' · próximo '+(df===0?'hoje':df===1?'amanhã':dm)+hr;
  return(df===0?'Hoje':df===1?'Amanhã':cap(DOWL[d.getDay()])+', '+dm)+hr;
}
const evById=id=>S.evs.find(e=>e.id===id);
/* quem pode editar, cancelar e excluir: organizador (ou sem grupo) e quem criou o jogo */
const ownEv=e=>!!e&&(!member()||e.by===QF().user.uid);
const EVOWN='evedit evcx evcxok evuncx evdel evdelok'.split(' ');
const presKeys=id=>Object.keys(S.pres||{}).filter(k=>k.startsWith(id+'@'));
/* jogo mudou (e = null: excluído). drop: presenças que deixam de valer. Organizador grava pelo save(); quem criou grava só o jogo */
function evSync(id,e,drop){
  drop.forEach(k=>delete S.pres[k]);
  if(member())QF().saveEv(id,e,drop).catch(err=>{console.error(err);S.toast='Não deu pra salvar o jogo. Confira a internet e tente de novo.';render()});
  else if(ready()&&drop.length)QF().dropPres(drop).catch(err=>console.error(err));
}
const MAPS=/https:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|(?:www\.)?google\.com(?:\.br)?\/maps|maps\.google\.com(?:\.br)?|maps\.apple(?:\.com)?)(?=[\/?])\S*/i;
const mapLink=e=>((e.addr||'').match(MAPS)||[])[0]; // link colado do Maps abre o ponto exato
const addrTxt=e=>(e.addr||'').replace(MAPS,'').trim();
const fullAddr=e=>addrTxt(e)?`${e.loc}, ${addrTxt(e)}`:e.loc;
const mapUrl=e=>mapLink(e)||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(fullAddr(e).replace(' · ',', '));
/* jogo de "Uma vez" que passou há 30 dias ou mais: o endereço é apagado e o nome do local fica. O semanal ainda vai acontecer.
   migrate() tira do que está na tela e no aparelho; no banco do grupo, quem apaga é o app de quem organiza, ao abrir. */
const passou30=e=>{const d=new Date();d.setDate(d.getDate()-30);return!e.rep&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&e.date<=ymd(d)};
const enderecoVencido=e=>!!e.addr&&passou30(e);
let apagando=false;
function apagaEnderecos(){
  const C=QF();
  if(apagando||!C.limpaEnderecos||!C.isAdmin()||!((C.core||{}).evs||[]).some(enderecoVencido))return;
  apagando=true;C.limpaEnderecos(enderecoVencido).catch(e=>console.error(e)).finally(()=>{apagando=false}); // sem internet, tenta de novo na próxima vez
}
/* Pix de jogo de "Uma vez": chave, nome e cidade são apagados a partir do dia seguinte, se todo mundo da lista estiver como Pago,
   ou 30 dias depois. r = respostas daquele jogo, ps = jogadores: no grupo, vêm do servidor na hora de apagar. */
const SEMPIX={pix:'',pixn:'',pixc:''};
const pixPassou=e=>!!(e.pix||e.pixn||e.pixc)&&!e.rep&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&e.date<today();
function todosPagaram(e,r,ps){
  const {conf}=lista(e,r,ps),pago=p=>e.pay==='mensal'&&p.mensal?p.mok:(e.paid||{})[p.id]==='ok';
  // confirmou e saiu da lista de jogadores (visitante some no dia seguinte): sem Pago, ainda deve
  const saiuDevendo=Object.entries(r).some(([id,v])=>v.s==='vai'&&!ps.some(p=>p.id===+id)&&(e.paid||{})[id]!=='ok');
  return conf.length>0&&!saiuDevendo&&conf.every(id=>pago(ps.find(p=>p.id===id)));
}
const pixVencido=(e,r,ps)=>pixPassou(e)&&(passou30(e)||todosPagaram(e,r,ps));
/* no banco do grupo, uma vez por abertura e não a cada mudança: marcou Pago por engano, ainda dá tempo de desmarcar */
let pixVisto='';
function apagaPix(){
  const C=QF(),gid=C.gid;
  if(pixVisto===gid||!C.limpaPix||!C.isAdmin())return;
  pixVisto=gid;if(!((C.core||{}).evs||[]).some(pixPassou))return;
  C.limpaPix(pixPassou,pixVencido,SEMPIX).catch(e=>{console.error(e);if(pixVisto===gid)pixVisto=''}); // sem internet, tenta de novo na próxima vez
}
function payTxt(e){return e.pay==='free'?'Sem custo':e.pay==='per'?brl(e.val)+' por pessoa':'Mensalistas '+brl(e.mval)+'/mês · avulso '+brl(e.val)}
function payOf(e,pid){
  if(e.pay==='free')return null;
  const p=P(pid),pg=(presOf(e)[pid]||{}).pg; // "Já paguei" fica na presença do próprio jogador: vale só como aviso, quem organiza confirma
  if(e.pay==='mensal'&&p.mensal)return p.mok?['mensal','Mensalista em dia','ok']:['atraso',pg?'Avisou que pagou':'Mensalidade atrasada',pg?'warn':'bad'];
  const paid=e.paid||{},st=pid in paid?paid[pid]:pg?'avisou':'';
  return st==='ok'?['ok','Pago','ok']:st==='avisou'?['avisou','Avisou que pagou','warn']:['pend','Pendente','bad'];
}
/* Pix copia e cola: BR Code estático do Banco Central (campos ID + tamanho + valor, fecha com CRC16-CCITT) */
function crc16(s){let c=0xFFFF;for(const ch of s){c^=ch.charCodeAt(0)<<8;for(let i=0;i<8;i++)c=c&0x8000?((c<<1)^0x1021)&0xFFFF:(c<<1)&0xFFFF}return c.toString(16).toUpperCase().padStart(4,'0')}
const ascii=s=>String(s||'').normalize('NFD').replace(/[^\x20-\x7E]/g,'');
function pixCode(chave,nome,cidade,valor){
  const f=(id,v)=>id+String(v.length).padStart(2,'0')+v;
  const s=f('00','01')+f('26',f('00','br.gov.bcb.pix')+f('01',chave))+f('52','0000')+f('53','986')+(valor>0?f('54',(+valor).toFixed(2)):'')+f('58','BR')+f('59',ascii(nome).slice(0,25))+f('60',ascii(cidade).slice(0,15))+f('62',f('05','***'))+'6304';
  return s+crc16(s);
}
/* chave no formato do Pix ou null: CPF/CNPJ só números, celular +55, e-mail e aleatória em minúsculas */
function pixKey(k){
  k=k.trim();const d=k.replace(/[.\-\/\s]/g,''),t=k.replace(/[\s()\-]/g,'');
  if(/^(\d{11}|\d{14})$/.test(d))return d;
  if(/^\+55\d{10,11}$/.test(t))return t;
  if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(k)||/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(k))return k.toLowerCase();
  return null;
}
/* chave escondida em parte. O pedaço do CPF que aparece é um dos que o banco também mostra, pra dar pra comparar */
function pixMask(k){
  k=String(k||'');
  if(/^\d{11}$/.test(k))return'***.***.'+k.slice(6,9)+'-**';
  if(/^\d{14}$/.test(k))return'**.***.'+k.slice(5,8)+'/'+k.slice(8,12)+'-**';
  if(/^\+55\d{10,11}$/.test(k))return'+55 ('+k.slice(3,5)+') *****-'+k.slice(-4);
  if(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(k))return'aleatória, final '+k.slice(-4);
  const [u,d]=k.split('@');return d?(u.length>2?u[0]:'')+'***@'+d:'***';
}
const pixVal=(e,pid)=>e.pay==='mensal'&&P(pid).mensal?e.mval:e.val;
function openPix(e){
  const pid=QF().myPid(),v=pixVal(e,pid);
  openSheet('Pagar com Pix',`<h3>Pagar com Pix</h3><p>${e.pay==='mensal'&&P(pid).mensal?'Mensalidade':'Valor'}: <b>${brl(v)}</b> pra ${esc(e.pixn)}<br>Chave: ${esc(pixMask(e.pix))}</p>
  <p class="explain">Toque em Copiar Pix, abra o app do seu banco, escolha Pix copia e cola e cole o código.</p>
  <p class="note"><span><b>Antes de pagar, confira no banco:</b> o nome ${esc(e.pixn)} e o valor ${brl(v)}. Se vier diferente, não pague e avise o grupo.</span></p>
  <p class="erro" id="pix-e" role="alert"></p>
  <details class="more" id="pixver"><summary>Ver o código inteiro</summary><textarea id="pixcode" class="pixcode" readonly rows="4" aria-label="Código Pix copia e cola">${esc(pixCode(e.pix,e.pixn,e.pixc,v))}</textarea></details>
  <div class="grid2"><button class="btn lime" data-act="pixcopy">Copiar Pix</button><button class="btn" data-act="pixok:${e.id}">Já paguei</button></div>
  <button class="btn dark" style="width:100%;margin-top:8px" data-act="close">Fechar</button>`);
}
const settled=(e,pid)=>{const x=payOf(e,pid);return !x||x[2]==='ok'};
function evStart(e){const d=nextDate(e),[h,m]=e.t.split(':').map(Number);d.setHours(h,m,0,0);return d}
function pastDeadline(e){return e.prazo>0&&Date.now()>evStart(e)-e.prazo*36e5}
function deadlineTxt(e){if(!e.prazo)return'Pode desistir até a hora do jogo';const d=new Date(evStart(e)-e.prazo*36e5);return`Dá pra desistir sem levar falta até ${DOW[d.getDay()]}, ${hrs(dd(d.getHours())+':'+dd(d.getMinutes()))}`}
/* Presença: cada resposta é um registro com horário; quem vai, espera e não vai saem dele.
   A chave é a ocorrência (jogo@data), então jogo semanal começa zerado toda semana. */
const occ=e=>e.id+'@'+ymd(nextDate(e));
/* jogo cancelado: guarda a data da ocorrência em e.cx (no semanal, só aquela semana) */
const isCx=e=>(e.cx||[]).includes(ymd(nextDate(e)));
const cxTxt=e=>`Aviso: o ${e.n} de ${DOWL[nextDate(e).getDay()]}, ${dmy(nextDate(e))}, foi cancelado.${e.rep?' Semana que vem tem de novo.':''}`;
function presOf(e){return (S.pres&&S.pres[occ(e)])||{}}
function derive(e){Object.assign(e,lista(e,presOf(e),S.players))}
/* r = respostas da ocorrência, ps = jogadores */
function lista(e,r,ps){
  const L=Object.entries(r).map(([pid,v])=>({pid:+pid,s:v.s,at:v.at||0})).filter(x=>ps.some(p=>p.id===x.pid)).sort((a,b)=>a.at-b.at);
  const vai=L.filter(x=>x.s==='vai').map(x=>x.pid);
  const lim=e.vagas>0?e.vagas:1e9;
  let conf=vai.slice(0,lim);
  if(e.pay==='mensal'&&vai.length>lim){const men=id=>ps.find(p=>p.id===id).mensal,keep=new Set([...vai.filter(men),...vai.filter(id=>!men(id))].slice(0,lim));conf=vai.filter(id=>keep.has(id))}
  return{conf,wait:vai.filter(id=>!conf.includes(id)),no:L.filter(x=>x.s==='nao').map(x=>x.pid)};
}
function setPres(e,pid,st,late){
  const k=occ(e);S.pres=S.pres||{};const r=S.pres[k]=S.pres[k]||{};
  const o=r[pid]||{};
  if(!st){if(o.late||o.nf)r[pid]={s:'',at:o.at||0,...(o.late?{late:true}:{}),...(o.nf?{nf:1}:{})};else delete r[pid]} // limpar a resposta não apaga a falta
  else r[pid]={s:st,at:Date.now(),...(late||o.late?{late:true}:{}),...(o.nf?{nf:1}:{}),...(o.pg?{pg:1}:{})};
  if(!Object.keys(r).length)delete S.pres[k];
  if(inGroup)QF().pres(k,pid,r[pid]||null); // sem grupo (ou offline, sem o Firebase carregado) a presença fica só no aparelho
}
/* faltas: as antigas (no cadastro) + em cada ocorrência, quem não veio (nf) ou desistiu depois do prazo (late); conta 1 por jogo */
/* jogo cancelado não dá falta: a marca fica guardada e volta a valer se desfizerem o cancelamento */
function temFalta(k,pid){const v=S.pres[k][pid],i=k.lastIndexOf('@'),e=evById(k.slice(0,i));return!!v&&!!(v.late||v.nf)&&!(e&&(e.cx||[]).includes(k.slice(i+1)))}
function furosOf(pid){let n=P(pid).furos||0;for(const k in (S.pres||{}))if(temFalta(k,pid))n++;return n}
/* grava ou tira a marca de "não veio" na resposta do jogo; refazer a chamada não conta de novo */
function setNf(k,pid,on){
  const r=(S.pres||{})[k],o=r&&r[pid];if(!o||!!o.nf===on)return;
  if(on)o.nf=1;else delete o.nf;
  if(inGroup)QF().pres(k,pid,o);
}
function gcal(e){
  const d=nextDate(e),ds=ymd(d).replace(/-/g,''),tt=x=>x.replace(':','')+'00';
  const q=new URLSearchParams({action:'TEMPLATE',text:e.n,dates:`${ds}T${tt(e.t)}/${ds}T${tt(e.f)}`,location:fullAddr(e).replace(' · ',', '),details:`${SP[e.sp].n}${e.vagas>0?' · '+e.vagas+' vagas':''}${e.val?' · '+brl(e.val)+' por pessoa':''}. Confirme presença no Quem Fica.${mapLink(e)?' Mapa: '+mapLink(e):''}`});
  if(e.rep)q.set('recur','RRULE:FREQ=WEEKLY');
  return'https://calendar.google.com/calendar/render?'+q.toString();
}
/* no grupo a mensagem leva só o local: o endereço fica no app, pra quem entrar. Sem grupo ela é o único jeito de passar o endereço */
function inviteTxt(e){const g=inGroup&&ready();return`Bora pro ${e.n}! ${whenTxt(e)}, ${e.loc}${g?'':(addrTxt(e)?' ('+addrTxt(e)+')':'')+(mapLink(e)?' Mapa: '+mapLink(e):'')}. ${e.vagas>0?(e.vagas-e.conf.length>0?'Faltam '+(e.vagas-e.conf.length)+' vagas':'Lotado, entra na lista de espera'):(e.conf.length?'Já tem '+e.conf.length+' confirmados, vem também':'Bora confirmar')}. ${e.pay==='free'?'Sem custo.':payTxt(e)+'.'} ${deadlineTxt(e)}. ${g?(e.addr?'Confirme e veja o endereço no app: ':'Confirme no app: ')+QF().inviteUrl()+'&j='+e.id:'Responde aqui se vai!'}`}
function meRow(e){
  const pid=QF().myPid();if(!pid)return`<button class="btn" data-act="pickme">Entrar na lista pra confirmar</button>`;
  const st=markState(e,pid);
  return`<div class="evb"><button class="btn ${st==='vai'||st==='espera'?'lime':''}" data-act="me:${e.id}:vai">${st==='vai'?'Vou ✓':st==='espera'?'Na espera':'Vou'}</button><button class="btn ${st==='nao'?'dark':''}" data-act="me:${e.id}:nao">${st==='nao'?'Não vou ✓':'Não vou'}</button></div>`;
}
function ecard(e,open){
  const d=nextDate(e),c=e.conf.length,pct=Math.min(100,c/(e.vagas>0?e.vagas:Math.max(e.min,c,1))*100);
  const cx=isCx(e);
  return`<div class="ecard${cx?' cx':''}"><button class="ehead" ${open?'':`data-act="evo:${e.id}"`}><span class="evd"><b>${DOW[d.getDay()].toUpperCase()}</b>${d.getDate()}</span><span><b>${esc(e.n)}</b><small>${esc(whenTxt(e))} · ${esc(e.loc)}</small></span><span class="tag ${cx?'cxt':'spt sp-'+e.sp}">${cx?'Cancelado':SP[e.sp].n}</span></button>
  ${cx?`<p class="cxmsg">Esse jogo foi cancelado${e.rep?' nesta semana. Semana que vem tem de novo':''}.</p></div>`:''}
  ${cx?'':`<div class="evbar"><i style="width:${pct.toFixed(0)}%"></i></div>
  <div class="evv"><span>${e.vagas>0?`${c} de ${e.vagas} confirmados`:`${c} confirmados`}</span><span class="${c<e.min?'warnt':'okt'}">${c<e.min?`faltam ${e.min-c} pro mínimo`:'jogo garantido'}</span></div>
  ${e.pay==='free'?'':`<div class="evv"><span>${payTxt(e)}</span><span>${e.conf.filter(x=>settled(e,x)).length} de ${c} pagos</span></div>`}
  ${ready()?meRow(e):''}${member()?'':`<div class="evb"><button class="btn" data-act="mark:${e.id}">${ready()?'Marcar por alguém':'Marcar presença'}</button><button class="btn" data-act="evinv:${e.id}">Convidar a galera</button></div>`}
  ${e.wait.length?`<small class="evw">${e.wait.length} na lista de espera</small>`:''}</div>`}`;
}
function vPresenca(e){
    const chip=id=>{const x=payOf(e,id);return x?`<button class="pchip ${x[2]}" data-act="paytog:${e.id}:${id}" title="Toque pra marcar como pago">${x[1]}</button>`:''};
    const lst=(ids,num,pay)=>ids.length?`<ol class="olist" ${num?'':'style="list-style:none;padding-left:0"'}>${ids.map(id=>`<li><span>${nm(id)}${!member()&&ready()&&(QF().group.perfis[ownerOfPid(id)]||{}).semConta?' <span class="tag q">sem conta</span>':''}${P(id).mensal&&e.pay==='mensal'?' <span class="tag q">mensalista</span>':''}${furosOf(id)?` <span class="furo">${furosOf(id)} falta${furosOf(id)>1?'s':''}</span>`:''}</span>${pay?chip(id):''}</li>`).join('')}</ol>`:'<p class="empty">Ninguém.</p>';
    return`${ecard(e,true)}
    <div class="addr"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg><span><b>${esc(e.loc)}</b>${esc(addrTxt(e)||(mapLink(e)?'Ponto salvo no Maps':passou30(e)?'Endereço de jogo antigo não fica guardado':'Sem endereço cadastrado'))}</span><a target="_blank" rel="noopener" class="btn sm" href="${esc(mapUrl(e))}">Abrir no mapa</a></div>
    ${(()=>{const pid=ready()&&QF().myPid(),x=e.pix&&!isCx(e)&&pid&&e.conf.includes(pid)&&payOf(e,pid);return x&&x[2]!=='ok'?`<button class="btn lime" style="width:100%;margin-top:10px" data-act="pix:${e.id}">Pagar com Pix</button>`:''})()}
    ${!ownEv(e)?'':isCx(e)?`<div class="grid2" style="margin-top:10px"><button class="btn" data-act="evuncx:${e.id}">Desfazer cancelamento</button><a target="_blank" rel="noopener" class="btn lime" href="https://wa.me/?text=${encodeURIComponent(cxTxt(e))}">Avisar no WhatsApp</a></div>`
    :`<button class="btn dark adm" style="width:100%;margin-top:10px" data-act="evstart:${e.id}">Fazer a chamada e começar o jogo</button>
    <div class="grid2" style="margin-top:8px"><button class="btn" data-act="evedit:${e.id}">Editar jogo</button><button class="btn" data-act="evcx:${e.id}">Cancelar jogo</button></div>`}
    <h2>Confirmados <small>${e.conf.length}</small></h2>${lst(e.conf,1,e.pay!=='free')}
    ${e.wait.length?`<h2>Lista de espera <small>${e.wait.length}</small></h2>${lst(e.wait,1)}`:''}
    ${e.no.length?`<h2>Não vão <small>${e.no.length}</small></h2>${lst(e.no,0)}`:''}
    ${inGroup?(()=>{const sem=S.players.filter(p=>!isV(p)&&!markState(e,p.id)).sort(byName).map(p=>p.id);return sem.length?`<h2>Sem resposta <small>${sem.length}</small></h2>${lst(sem,0)}`:''})():''}
    <details class="more"><summary>Agenda, regras e mais</summary>
    <a target="_blank" rel="noopener" class="btn linkb" style="margin-top:10px" href="${esc(gcal(e))}">Adicionar ao Google Agenda</a>
    <div class="rulesbox"><span>${deadlineTxt(e)}. Depois disso conta como falta.</span><span>Mínimo de ${e.min} pra acontecer.</span>${e.pay==='mensal'?'<span>Quando lota, mensalista tem prioridade na vaga.</span>':''}</div>
    ${ownEv(e)?`<button class="btn" style="width:100%;margin-top:12px" data-act="evdel:${e.id}">Excluir este jogo</button>`:''}
    </details>`;
}
const STEPS=[['presenca','1. Presença'],['chamada','2. Chamada'],['times','3. Times'],['placar','4. Placar'],['ranking','Ranking'],['regras','Regras']];
const prox=(s,t)=>`<button class="btn dark big-btn" style="width:100%;margin-top:18px" data-act="step:${s}">${t} →</button>`;
const semChamada=e=>`<p class="explain">${liveEv()?`Tem outro jogo rolando: <b>${esc(liveEv().n)}</b>.`:'A chamada deste jogo ainda não foi feita.'}</p>${member()||isCx(e)?'':`<button class="btn dark big-btn" style="width:100%;margin-top:10px" data-act="evstart:${e.id}">Fazer a chamada deste jogo</button>`}`;
function vEvento(e){
  const on=S.live===e.id,step=S.step,temToast=(step==='times'||step==='placar')&&on;
  let c;
  if(step==='chamada')c=!on?semChamada(e):member()?`<h2 style="margin-top:0">Quem está no jogo <small>${S.present.length}</small></h2><ul class="list feed">${S.present.map(id=>`<li><span>${nm(id)}</span></li>`).join('')}</ul>`:presBlock()+prox('times','Montar os times');
  else if(step==='times')c=!on?semChamada(e):vTimes()+(S.A.length?prox('placar','Ir pro placar'):'');
  else if(step==='placar')c=on?vJogo():semChamada(e);
  else if(step==='ranking')c=`<h2 style="margin-top:0">Ranking deste jogo</h2>${tabelaPontos(e.id)}<h2>Estatísticas</h2>${vStats(e.id)}`;
  else if(step==='regras')c=`<p class="explain" style="margin-bottom:10px">Regras do ${SP[e.sp].n.toLowerCase()}. Valem pra todo jogo desse esporte.</p>${vRegras()}`;
  else c=vPresenca(e);
  return`<div class="evhead"><button class="btn sm" data-act="evback">← Jogos</button><span><b>${esc(e.n)}</b></span>${visitor()?'<button class="btn sm" data-act="nick">Meu nome</button>':''}</div>
  <div class="steps">${STEPS.map(([k,t])=>`<button class="${step===k?'on':''}" data-act="step:${k}">${t}</button>`).join('')}</div>
  ${S.toast&&!temToast?`<div class="note"><span>${S.toast}</span><button class="btn sm" data-act="toast">Ok</button></div>`:''}${c}`;
}
function vAgenda(){
  const e=S.evOpen&&evById(S.evOpen);
  if(e)return vEvento(e);
  const t0=new Date();t0.setHours(0,0,0,0);
  const all=S.evs.filter(e=>!visitor()||e.id===QF().myGame()).sort((a,b)=>nextDate(a)-nextDate(b)),evs=all.filter(e=>e.rep||nextDate(e)>=t0),past=all.filter(e=>!e.rep&&nextDate(e)<t0).reverse();
  return`${joinNote()}${installNote()}${novas.length?`<div class="note nov"><span><b>Novidades</b>${novas.map(t=>`<br>• ${esc(t)}`).join('')}</span><button class="btn sm" data-act="novok">Ok</button></div>`:''}
  ${pushPode()?`<div class="note"><span>Quer aviso no celular quando cancelarem um jogo, abrir vaga pra você ou tiver jogo novo?</span><span class="row" style="flex-wrap:nowrap"><button class="btn sm dark" data-act="push">Avisar no celular</button><button class="btn sm" data-act="nopush" aria-label="Dispensar">×</button></span></div>`:''}${S.toast?`<div class="note"><span>${S.toast}</span><button class="btn sm" data-act="toast">Ok</button></div>`:''}
  <h2 style="margin-top:0">Próximos jogos <small>${visitor()?'':'<button class="btn sm dark" data-act="evnew">+ Novo jogo</button>'}${visitor()?'<button class="btn sm" data-act="nick">Meu nome</button>':''}</small></h2>
  <div class="list" style="display:grid;gap:10px">${evs.map(e=>ecard(e,false)).join('')||(member()?'<p class="empty">Nenhum jogo marcado ainda. Quando marcarem, aparece aqui.</p>':S.players.length?(past.length?'<p class="empty">Nenhum jogo marcado. Crie o próximo.</p>':'<p class="empty">Nenhum jogo marcado. Crie o primeiro.</p>'):(deslogado()?`<div class="note" style="display:block"><b>Já tem grupo?</b> Entre com a mesma conta Google de antes pra ver seus jogos.<button class="btn gbtn" style="width:100%;margin-top:10px" data-act="gocloud">${GICON}Entrar com Google</button></div>`:'')+'<div class="note"><span>'+(deslogado()?'Vai usar sem conta? ':'')+'Comece cadastrando a galera na aba Grupo, depois crie o primeiro jogo aqui.'+(inGroup?'':' Pra ver como funciona, use o exemplo.')+'</span></div>'+(inGroup?'':'<button class="btn dark" data-act="demo">Ver com um exemplo</button>'))}</div>
  ${past.length?`<h2>Já rolaram <small>${past.length}</small></h2><div class="list past" style="display:grid;gap:10px">${past.map(e=>ecard(e,false)).join('')}</div>`:''}`;
}
let ciOff=[];
let installEv=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
window.addEventListener('beforeinstallprompt',ev=>{ev.preventDefault();installEv=ev;if(S&&S.tab==='agenda')render()});
window.addEventListener('appinstalled',()=>{installEv=null;S.noInstall=true;save();render()});
function installNote(){
  if(standalone()||S.noInstall)return'';
  if(installEv)return`<div class="note"><span>Instale o Quem Fica no celular: abre como app e funciona sem internet.</span><span class="row" style="flex-wrap:nowrap"><button class="btn sm dark" data-act="install">Instalar</button><button class="btn sm" data-act="noinstall" aria-label="Dispensar">×</button></span></div>`;
  if(isIOS)return`<div class="note"><span>No iPhone, toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>. Assim ele abre como app e o iPhone não apaga seus dados.</span><button class="btn sm" data-act="noinstall" aria-label="Dispensar">×</button></div>`;
  return'';
}
function startEv(e,came){
  const miss=e.conf.filter(x=>!came.includes(x)),k=occ(e);
  [...e.conf,...e.wait].forEach(id=>setNf(k,id,miss.includes(id)));
  S.sp=e.sp;S.stat=SP[e.sp].stats[0][0];
  S.present=[...came];S.fora=[];S.A=[];S.B=[];S.Q=[...came];S.st={a:0,b:0};S.dia=today();newMatch();
  S.toast=`${came.length} de “${esc(e.n)}” chegaram.`+(miss.length?` Falta anotada: ${miss.map(nm).join(', ')}.`:'')+' Chegou mais alguém? Marque aqui embaixo. Depois é só sortear.';
  S.live=e.id;S.evOpen=e.id;S.tab='agenda';S.step='chamada';
}

function render(){
  const gate=gated();
  $('app').classList.toggle('gate',gate);$('app').classList.toggle('fora',deslogado());document.body.classList.toggle('member',member());document.body.classList.toggle('visitor',visitor());document.body.classList.toggle('noscore',ready()&&!canScore());
  if(visitor()&&S.tab==='galera')S.tab='agenda';
  const aberto=S.tab==='agenda'&&S.evOpen&&evById(S.evOpen);if(aberto)S.sp=aberto.sp; // o esporte é o do jogo aberto
  document.body.dataset.sp=S.sp||'volei'; // cada esporte tem sua cor (cabeçalho, botões do esporte)
  if(gate){$('view').innerHTML=vGate();return}
  S.evs.forEach(derive);
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.act==='tab:'+S.tab));
  const chegou=$('chegou')&&$('chegou').open; // marcando quem chegou, a lista continua aberta
  $('view').innerHTML=(S.tab==='galera'?vGalera:vAgenda)();
  if(chegou&&$('chegou'))$('chegou').open=true;
  if(window.QF_REFEZ)QF_REFEZ();
}

document.addEventListener('click',ev=>{
  const el=ev.target.closest('[data-act]');
  if(!el){if(ev.target===sheet)fechaQuem();return}
  const [a,x,y,z]=el.dataset.act.split(':');
  const N=S.per;
  if(ready()&&SCORE.includes(a)&&!canScore()){S.toast=QF().group.marcador?'Outra pessoa está marcando o placar. Toque em “Eu marco” pra assumir.':'Toque em “Eu marco o placar” pra marcar.';closeSheet();render();return}
  if(member()&&!SCORE.includes(a)&&!(EVOWN.includes(a)&&ownEv(evById(x)))&&!'evnew tab evo evback step grpseg grpsp close toast sf stat evinv evcopy como rshare rcopy install noinstall novok push nopush me pickme pickpid addme nick signin signout uselocal gocloud join nojoin pix pixcopy pixok grps grp newgrp leave leaveok reload copylink grupo gback marcar joinjogo vnew vprom meu pfsp lado som delacc delauth'.split(' ').includes(a)){S.toast='Só quem organiza pode mudar isso.';closeSheet();render();return}
  if(plan&&(['finok','finmix','finso','finde','finrod','sairvolta'].includes(a)||a==='sairok'&&noFim&&plan.m!==S.m)&&!planoVale())return;
  switch(a){
    case'signin':if(!faltaAceite())QF().signIn(true);return;
    case'aceitar':el.disabled=true;askAccount(true);QF().aceitar();return;
    case'signout':QF().signOut();return;
    case'delacc':openDelete();return;
    case'delauth':el.disabled=true;QF().reauth().then(openDelete).catch(e=>{console.error(e);el.disabled=false;const p=$('del-e');if(p)p.textContent=e.code==='auth/user-mismatch'?'Essa é outra conta. Escolha a mesma que você usa aqui.':'Não deu pra confirmar com o Google. Tente de novo.'});return;
    case'uselocal':{ // sair da tela de conta/grupo e ficar na Agenda
      askAccount(false);invited=false;aceito=false;sessionStorage.removeItem(JOGO);history.replaceState(history.state,'',location.pathname+(EMU?'?emu':''));
      const C=QF();if(C&&C.status==='noGroup'&&C.grupos&&C.grupos.length){C.switchGroup(C.grupos[0]);return}
      if(inGroup||!C||C.status!=='signedOut')useDevice();
      S.tab='agenda';closeSheet();render();return}
    case'gocloud':askAccount(true);render();return;
    case'reload':location.reload();return;
    case'join':if(barra('vn'))return;el.disabled=true;QF().join({nome:(($('vn')||{}).value||'').trim()});return;
    case'marcar':QF().takeScore().then(()=>{S.toast='Agora é você que marca o placar.';render()}).catch(e=>{console.error(e);S.toast='Não deu pra assumir o placar. Confira a internet.';render()});return;
    case'vprom':{const p=P(+x);if(!p)return;const u=ownerOfPid(p.id);delete p.v;delete p.vev;delete p.d;if(u&&QF().promote)QF().promote(u).catch(console.error);closeSheet();S.toast=esc(p.n)+' agora é da galera.';save();render();return}
    case'joinjogo':if(barra('vn'))return;el.disabled=true;QF().join({visitante:true,jogo:sessionStorage.getItem(JOGO)||'',d:today(),nome:(($('vn')||{}).value||'').trim()});return;
    case'nojoin':sessionStorage.removeItem(JOGO);QF().declineInvite();return;
    case'grps':{const C=QF(),gs=C.grupos||[];openSheet('Meus grupos',`<h3>Meus grupos</h3><ul class="list ci">${gs.map(g=>`<li><button class="mk ${g===C.gid?'vai':''}" data-act="grp:${g}"><span>${esc((C.nomes||{})[g]||'Grupo')}</span><em>${g===C.gid?'Aberto':''}</em></button></li>`).join('')}</ul><button class="btn dark" style="width:100%;margin-top:12px" data-act="newgrp">Criar outro grupo</button><button class="btn" style="width:100%;margin-top:8px" data-act="close">Fechar</button>`);return}
    case'grp':closeSheet();if(x!==QF().gid){askedPick=false;novas=[];QF().switchGroup(x)}return;
    case'newgrp':closeSheet();askAccount(true);QF().newGroupScreen();render();return;
    case'leave':openConfirm('Sair do grupo?','Você deixa de ver os jogos desse grupo. Pra voltar, precisa de um convite novo.','leaveok','Sair');return;
    case'leaveok':closeSheet();QF().leave();return;
    case'copylink':try{navigator.clipboard.writeText(QF().inviteUrl()).catch(()=>{})}catch(err){}el.textContent='Copiado ✓';return;
    case'newinv':openConfirm('Trocar o link de convite?','O link antigo para de funcionar. Quem já está no grupo continua.','newinvok','Trocar');return;
    case'newinvok':closeSheet();QF().newInvite().then(()=>{S.toast='Link novo criado. Mande de novo no grupo.';render()});return;
    case'pickme':openPickMe();return;
    case'pickpid':closeSheet();QF().pickPid(+x).then(()=>{S.toast=`Pronto: você é ${nm(+x)} na lista.`;render()}).catch(e=>{console.error(e);S.toast='Não deu pra ligar você a esse nome. Peça pra quem organiza.';render()});return;
    case'addme':{closeSheet();const C=QF();
      if(!C.isAdmin()){joinList();return}
      const nid=S.nid++;S.players.push({id:nid,n:C.user.nome.slice(0,24),l:3,p:'',g:'',fx:false,mensal:false,mok:true,furos:0});save();C.pickPid(nid);S.toast='Você entrou na lista de jogadores.';break}
    case'memb':openMember(x);return;
    case'nick':openNick();return;
    case'admin':closeSheet();QF().setAdmin(x,y==='1');return;
    case'kick':sheetRefresh=null;openKick(x);return;
    case'kickok':{closeSheet();const m=QF().group.perfis[x]||{},nome=esc(nomeDe(m));
      if(y==='1'&&m.pid){delPlayer(m.pid);save()}
      QF().removeMember(x).then(()=>{S.toast=`${nome} saiu do grupo. O link de convite mudou: mande o novo pra quem ainda vai entrar.`;render()}).catch(e=>{console.error(e);S.toast='Não deu pra tirar do grupo. Confira a internet e tente de novo.';render()});return}
    case'delp':sheetRefresh=null;openConfirm('Tirar da lista?',`${nm(+x)} sai da lista, dos times, das presenças e do ranking. As partidas antigas continuam guardadas, mas sem esse nome. Não dá pra desfazer.`,`delpok:${x}${y?':'+y:''}`,'Tirar');return;
    case'delpok':{closeSheet();const id=+x,nome=nm(id);const u=ownerOfPid(id);if(u&&u===QF().user.uid)QF().pickPid(null);delPlayer(id);S.toast=`${nome} saiu da lista.`;
      const e=y&&evById(y);if(e){save();render();derive(e);openMark(e);return}break}
    case'me':{const e=evById(x),pid=QF().myPid();if(!e||!pid)break;if(isCx(e)){S.toast='Esse jogo foi cancelado.';break}derive(e);const cur=markState(e,pid);
      if(y==='vai'){if(cur==='vai'||cur==='espera')break;setPres(e,pid,'vai')}
      else{if(cur==='nao')break;const late=cur==='vai'&&pastDeadline(e);if(late)S.toast='Você desistiu depois do prazo: conta como falta.';setPres(e,pid,'nao',late)}
      break}
    case'tab':closeSheet();grpSeg='pessoas';if(x!==S.tab)S.toast='';S.tab=x;if(x==='agenda')S.evOpen=null;$('view').scrollTop=0;break;
    case'evo':S.evOpen=x;S.step=x===S.live?'chamada':'presenca';$('view').scrollTop=0;break;
    case'step':closeSheet();S.step=x;S.toast='';$('view').scrollTop=0;break;
    case'grpseg':grpSeg=x;S.toast='';$('view').scrollTop=0;break;
    case'grpsp':grpSp=x;break;
    case'guest':openGuest();return;
    case'evback':S.evOpen=null;break;
    case'evnew':openEvForm();return;
    case'newp':openPlayer(0,x==='1');return;
    case'editp':openPlayer(+x);return;
    case'finok':closeSheet();if(plan){const mix=x==='mix';
      if(mix){ // todo mundo em quadra pode sair; quem estava esperando entra primeiro
        const ordem=[...(S.rule==='fila'?S.Q:porDescanso(S.Q,true)),...porDescanso([...S.A,...S.B],true)].filter(id=>!plan.saem.includes(id));const pausa=plan.saem.filter(id=>!plan.hoje.includes(id));
        [plan.A,plan.B]=mixTeams(ordem.slice(0,2*N),S.A,true);plan.Q=[...ordem.slice(2*N),...pausa];plan.st={a:0,b:0};plan.msg='Times sorteados de novo.'}
      applyPlan(plan);plan=null;if(mix){save();render();openDrawn('mix');gesto('sorteio',S.A.length+S.B.length);return}}break;
    case'remix':[S.A,S.B]=mixTeams([...S.A,...S.B],S.A);save();render();openDrawn('mix');gesto('sorteio',S.A.length+S.B.length);return;
    case'finso':closeSheet();if(plan){const{saem:ids,hoje}=plan;saveMatch(plan);plan=null;S.st={a:0,b:0};newMatch();S.toast='Partida salva.'+(saiEntre(ids,hoje)||' Os times continuam como estão.')}break;
    case'finde':closeSheet();if(plan){const{saem:ids,hoje,w,l}=plan;
      // no meio da melhor de 3 a sequência espera o confronto acabar; fora dela, cada partida conta
      if(!(md3()&&plan.u!=='set'&&serieCom(w)[w]<2)){S.st[w]++;S.st[l]=0}
      saveMatch(plan);plan=null;newMatch();gesto('nova');S.toast='Partida salva, placar zerado.'+(saiEntre(ids,hoje)||' Os times são os mesmos.')}break;
    case'finrod':if(plan){plan.rodizio=true;openFinish(plan)}return;
    case'zplacar':openConfirm('Zerar o placar?','Volta pra 0 × 0 com os mesmos times. Esta partida não é salva. Os pontos já anotados de cada pessoa continuam nas estatísticas. Pra guardar o resultado, use Terminar partida.','zplacarok','Zerar placar');return;
    case'zplacarok':closeSheet();recomeca();gesto('nova');S.toast='Placar zerado. Os times são os mesmos.';break;
    case'sair':noFim=x==='fim'&&!!plan;saem={};(noFim?plan.saem:descansam()).forEach(id=>saem[id]=noFim&&plan.hoje.includes(id));openSair();return;
    case'saix':if(x in saem)delete saem[x];else saem[x]=false;openSair();return;
    case'said':saem[x]=y==='1';openSair();return;
    case'sairvolta':if(plan)openFinish(plan);return;
    case'sairok':{const ids=saemIds().filter(id=>S.present.includes(id)),hoje=saemHoje().filter(id=>ids.includes(id));
      if(noFim&&plan){const{sa,sb,u,w,rodizio}=plan;plan=Object.assign(makePlan(w,ids,hoje),{sa,sb,u,rodizio});openFinish(plan);return}
      closeSheet();saem={};
      const espera=ids.filter(id=>S.Q.includes(id)&&!hoje.includes(id)),t=trocaTxt(sai(ids,hoje));
      S.saiu.p={m:S.m,ids:espera};S.toast=ids.length?saiuTxt(ids,hoje)+t:'';break}
    case'md':S.md[S.sp]=+x;break;
    case'evcopy':{const e=evById(x);try{navigator.clipboard.writeText(inviteTxt(e)).catch(()=>{})}catch(err){}el.textContent='Copiado ✓';return}
    case'evdelok':closeSheet();if(!member())presKeys(x).forEach(k=>{for(const pid in S.pres[k]){const p=S.players.find(p=>p.id===+pid);if(p&&temFalta(k,pid))p.furos=(p.furos||0)+1}});S.evs=S.evs.filter(e=>e.id!==x);if(S.live===x)S.live=null;evSync(x,null,presKeys(x));S.evOpen=null;break;
    case'evedit':openEvForm(evById(x));return;
    case'pix':{const e=evById(x);if(e&&e.pix)openPix(e);return}
    case'pixcopy':{const t=$('pixcode'),falhou=()=>{if(!t.isConnected)return;$('pixver').open=true;$('pix-e').textContent='Não deu pra copiar. Selecione o código abaixo e copie.';t.focus();t.select()};
      try{navigator.clipboard.writeText(t.value).then(()=>{el.textContent='Copiado ✓';if(t.isConnected)$('pix-e').textContent=''},falhou)}catch(err){falhou()}return}
    case'pixok':{const e=evById(x),pid=QF().myPid();if(!e||!pid)break;const k=occ(e),r=(S.pres||{})[k]||{};if(!r[pid])break;
      r[pid]={...r[pid],pg:1};QF().pres(k,pid,r[pid]);closeSheet();S.toast='Pronto, avisamos que você pagou. Quem organiza confere e marca como pago.';break}
    case'paytog':{const e=evById(x),id=+y;if(!e)break;const st=payOf(e,id);if(!st)break;if(st[0]==='atraso')P(id).mok=true;else if(st[0]!=='mensal'){e.paid=e.paid||{};e.paid[id]=st[0]==='ok'?'':'ok'}break}
    case'ci':{const e=evById(x),id=+y;ciOff=ciOff.includes(id)?ciOff.filter(v=>v!==id):[...ciOff,id];if(e)openCheckin(e);return}
    case'ciok':{closeSheet();const e=evById(x);if(e)startEv(e,[...e.conf,...e.wait].filter(v=>!ciOff.includes(v)));ciOff=[];break}
    case'mix':S.mix=x==='1';break;
    case'install':if(installEv){installEv.prompt();installEv.userChoice.finally(()=>{installEv=null;render()})}return;
    case'noinstall':S.noInstall=true;break;
    case'novok':novas=[];break;
    case'nopush':localStorage.setItem('quemfica.nopush','1');break;
    case'push':el.disabled=true;QF().pushOn().then(ok=>{S.toast=ok?'Pronto! Os avisos vão chegar no seu celular.':'Sem permissão, o celular não mostra os avisos. Dá pra liberar nas configurações do navegador.'},e=>{console.error(e);S.toast='Não deu pra ligar os avisos agora. Tente de novo mais tarde.'}).then(render);return;
    case'backup':exportBackup();return;
    case'restore':$('restore').click();return;
    case'restoreok':closeSheet();if(pendingRestore){S=pendingRestore;pendingRestore=null;migrate();S.toast='Backup restaurado.'}break;
    case'by2':S.by2[S.sp]=x==='1';break;
    case'dur':S.dur[S.sp]=Math.min(90,Math.max(0,(S.dur[S.sp]||0)+ +x));if(!S.clk.run)S.clk={left:durS(),run:false,at:0};break;
    case'hadd':{const h=S.house[S.sp]=S.house[S.sp]||[];const sg=(HOUSE[S.sp]||[]).filter(r=>!h.includes(r));if(sg[+x])h.push(sg[+x]);break}
    case'hdel':(S.house[S.sp]||[]).splice(+x,1);break;
    case'como':if(Object.hasOwn(COMO,x))openComo(x);return;
    case'rshare':openRules();return;
    case'rcopy':try{navigator.clipboard.writeText(rulesTxt()).catch(()=>{})}catch(err){}el.textContent='Copiado ✓';return;
    case'pairnew':openPair();return;
    case'pairdel':S.pairs.splice(+x,1);break;
    case'evinv':{const e=evById(x);if(e)openInvite(e);return}
    case'evcx':{const e=evById(x);if(!e)return;const dt=dmy(nextDate(e));
      openSheet('Cancelar jogo',`<h3>Cancelar ${esc(e.n)}?</h3><p>${e.rep?`Cancela só o jogo de ${dt}. O jogo semanal continua nas próximas semanas.`:`O jogo de ${dt} fica marcado como cancelado na agenda de todo mundo.`} Depois é só avisar a galera no WhatsApp.</p>
      <button class="btn dark" style="width:100%" data-act="evcxok:${e.id}">${e.rep?`Cancelar só o de ${dt}`:'Cancelar o jogo'}</button>
      <button class="btn" style="width:100%;margin-top:8px" data-act="evdel:${e.id}">${e.rep?'Acabar com o jogo semanal (excluir)':'Excluir da agenda'}</button>
      <button class="btn" style="width:100%;margin-top:8px" data-act="close">Voltar</button>`);return}
    case'evcxok':{closeSheet();const e=evById(x);if(!e)break;const d=ymd(nextDate(e));e.cx=(e.cx||[]).filter(v=>v!==d).concat(d);evSync(e.id,e,[]);
      openSheet('Jogo cancelado',`<h3>Jogo cancelado</h3><p>Ele aparece como cancelado na agenda. Avise a galera:</p><div class="bubble">${esc(cxTxt(e))}<small>${hm()}</small></div>
      <div class="grid2"><button class="btn" data-act="close">Fechar</button><a target="_blank" rel="noopener" class="btn lime" href="https://wa.me/?text=${encodeURIComponent(cxTxt(e))}">Avisar no WhatsApp</a></div>`);save();render();return}
    case'evuncx':{const e=evById(x);if(e){const d=ymd(nextDate(e));e.cx=(e.cx||[]).filter(v=>v!==d);if(!e.cx.length)delete e.cx;evSync(e.id,e,[]);S.toast='O jogo está de pé de novo.'}break}
    case'evdel':{const e=evById(x);if(e)openConfirm('Excluir jogo?',`“${esc(e.n)}” sai da agenda de todo mundo e as confirmações somem.`,'evdelok:'+x,'Excluir');return}
    case'furomenos':{const id=+x,p=P(id);
      const k=Object.keys(S.pres||{}).filter(k=>temFalta(k,id)).sort((a,b)=>b.split('@')[1].localeCompare(a.split('@')[1]))[0];
      if(k){const o=S.pres[k][id];delete o.late;delete o.nf;if(inGroup)QF().pres(k,id,o)}else if(p.furos>0)p.furos--;
      save();openPlayer(id);render();return}
    case'evstart':{const e=evById(x);if(e){const r=presOf(e);ciOff=[...e.wait,...e.conf.filter(id=>r[id]&&r[id].nf)];openCheckin(e)}return}
    case'add':addScore(x,+y);return;
    case'minus':{const l=S.ev.filter(e=>e.m===S.m&&e.sc&&e.side===x).pop();if(l){S.ev=S.ev.filter(e=>e!==l);gesto('menos',x)}break}
    case'who':{const e=S.ev.find(e=>e.id===pending);if(e){e.pid=+x;gesto('autor',{id:e.pid,lado:e.side,n:P(e.pid).n,v:e.v})}fechaQuem();return}
    case'close':if(pending!==null){fechaQuem();return}closeSheet();break;
    case'pl':openPl(+x);return;
    case'st':addStat(+x,y,+z);return;
    case'undo':S.ev.pop();break;
    case'fin':finish(x);return;
    case'finq':draft=null;openScore();return;
    case'meu':openMe();return;
    case'pfsp':document.querySelectorAll('.spp').forEach(d=>d.hidden=d.dataset.k!==x);document.querySelectorAll('.espseg button').forEach(b=>b.classList.toggle('on',b.dataset.act==='pfsp:'+x));return;
    case'su':draft={u:x==='set'?'set':'',a:0,b:0,w:null};openScore();return;
    case'fw':if(!draft)return;draft.w=x; // escolheu o vencedor: se o placar diz o contrário, troca os números
      if(draft.a!==draft.b&&(draft.a>draft.b?'a':'b')!==x){[draft.a,draft.b]=[draft.b,draft.a];$('sc-a').value=draft.a;$('sc-b').value=draft.b}scoreLabel();return;
    case'fok':{const{a,b,u,w}=draft||{};if(!w||a===b&&a>0)return;plan=makePlan(w,descansam());Object.assign(plan,{sa:a,sb:b,u});openFinish(plan);gesto('fim');return}
    case'hed':{const h=S.h[+x];if(!h)return;if(member())return;hd={i:+x,w:h.w,a:h.sa||0,b:h.sb||0,u:h.u||'',t:h.t||''};openHist();return}
    case'hw':if(hd&&!member()){hd.w=x;if(hd.a!==hd.b&&(hd.a>hd.b?'a':'b')!==x)[hd.a,hd.b]=[hd.b,hd.a];openHist()}return;
    case'hst':if(hd&&!member())setHd(x,hd[x]+ +y);return;
    case'hok':{closeSheet();if(member())break;const h=hd&&S.h[hd.i];if(!h)break;const{a,b,w}=hd;if(a===b&&a>0)return;Object.assign(h,{w,sa:a,sb:b});if(hd.t)h.t=hd.t;else delete h.t;hd=null;S.toast='Partida corrigida.';break}
    case'hapaga':if(member())return;openConfirm('Apagar partida?','A partida sai do histórico e das vitórias no ranking. Os pontos anotados de cada jogador continuam.','hapagaok','Apagar');return;
    case'hapagaok':closeSheet();if(hd&&!member()){S.h.splice(hd.i,1);hd=null;S.toast='Partida apagada.'}break;
    case'sst':setDraft(x,draft[x]+ +y);return;
    case'finmix':closeSheet();if(plan){const antes=[...plan.A];[plan.A,plan.B]=mixTeams([...plan.A,...plan.B],antes,true);plan.st={a:0,b:0};plan.msg='Times misturados. Bora pra próxima.';applyPlan(plan);plan=null}break;
    case'size':setSize(+x);break;
    case'mao':mao={};S.A.forEach(i=>mao[i]='a');S.B.forEach(i=>mao[i]='b');openMao();return;
    case'mt':if(mao[+x]===y)delete mao[+x];else mao[+x]=y;openMao();return;
    case'maook':closeSheet();usarMao();S.toast='';break;
    case'toast':S.toast='';break;
    case'lado':{const on=!document.body.classList.contains('inv');trocado(on);try{localStorage.setItem(LADO,on?'1':'0')}catch(e){}return}
    case'moeda':{const w=x?(Math.random()<.5?'a':'b'):'';openMoeda(w);if(w)gesto('moeda',w);return}
    case'som':QF_SOM.troca();render();return;
    case'clk':{const c=S.clk;if(c.run){c.left=clockLeft();c.run=false}else{c.at=Date.now();c.run=true;if(window.QF_SOM)QF_SOM.prepara()}break}
    case'clkr':S.clk={left:durS(),run:false,at:0};break;
    case'pres':togglePres(+x);return;
    case'draw':{if(S.present.length<2){closeSheet();S.toast='Marque quem está no jogo antes de sortear.';break}
      const desc=pausa(),livres=S.present.filter(v=>!desc.includes(v));
      if(desc.length&&livres.length<2*N&&!['sem','chama'].includes(x)){openFaltaGente();return}
      if(!x&&livres.length>2*N){openDrawChoice();return}
      const todos=x==='todos',all=x==='all'||x==='sem',ids=all?livres:[...(todos?porDescanso(livres):livres),...(x==='chama'?desc:[])].slice(0,2*N),[p,q]=balance(ids,all?Math.ceil(ids.length/2):N,S.A);
      S.A=p;S.B=q;S.Q=[...livres,...desc].filter(v=>!ids.includes(v));S.st={a:0,b:0};recomeca(true);S.toast='';closeSheet();save();render();openDrawn(x);gesto('sorteio',S.A.length+S.B.length);return}
    case'fill':{const desc=pausa();S.toast='';
      ['A','B'].forEach(k=>{while(S[k].length<N){const v=S.Q.find(v=>!desc.includes(v));if(!v){if(desc.length)S.toast=estaDesc(desc)+'. Pra chamar agora, use Montar na mão.';break}S.Q=S.Q.filter(q=>q!==v);S[k].push(v)}});break}
    case'rule':S.rule=x;break;
    case'per':setSize(N+ +x);break;
    case'max':S.max=Math.min(9,Math.max(0,S.max+ +x));break;
    case'tgt':S.tgt[S.sp]=Math.max(0,S.tgt[S.sp]+ +x);break;
    case'sf':S.sf=x;break;
    case'stat':S.stat=x;break;
    case'demo':openConfirm('Carregar dados de exemplo?','Troca o que está no app por um exemplo inventado: 6 jogadores e um vôlei na areia hoje, das 18h20 às 20h.','demook','Carregar');return;
    case'demook':closeSheet();S=exemplo();migrate();break;
    case'zerar':openConfirm('Zerar faltas e ranking?','Faltas, pontos, vitórias, partidas e estatísticas de todo mundo voltam a zero. Jogadores e jogos ficam. Não dá pra desfazer.','zerarok','Zerar tudo');return;
    case'zerarok':closeSheet();zerarRanking();S.toast='Pronto, faltas e ranking zerados.';break;
    case'wipe':openConfirm('Apagar tudo?','Jogadores, jogos, partidas e estatísticas somem deste aparelho. Não dá pra desfazer.','wipeok','Apagar tudo');return;
    case'wipeok':closeSheet();S=emptyState();migrate();break;
    case'mark':{const e=evById(x);if(e)openMark(e);return}
    case'mk':{const e=evById(x),id=+y;if(!e)return;derive(e);const st=markState(e,id);
      if(st==='')setPres(e,id,'vai');
      else if(st==='nao')setPres(e,id,null);
      else{const late=st==='vai'&&pastDeadline(e);if(late)S.toast=`${nm(id)} desistiu depois do prazo: falta anotada.`;setPres(e,id,'nao',late)}
      save();render();openMark(e);return}
  }
  save();render();
});
document.addEventListener('click',ev=>{ // busca no Maps o que já foi digitado; o link é montado na hora do toque
  if(ev.target.id!=='ef-maps')return;
  const q=[$('ef-loc').value.trim(),addrTxt({addr:$('ef-addr').value})].filter((v,i,a)=>v&&a.indexOf(v)===i).join(', ');
  if(q)ev.target.href=mapUrl({loc:q});
});
document.addEventListener('change',ev=>{
  if(ev.target.id!=='ac')return;
  aceito=ev.target.checked;ev.target.removeAttribute('aria-invalid');$('ac-e').textContent='';
});
document.addEventListener('submit',ev=>{
  if(barra(...(TEXTOS[ev.target.id]||[]))){ev.preventDefault();return}
  if(ev.target.id==='an'){ev.preventDefault();const n=$('an-n').value.trim();if(!n){$('an-e').textContent='Escreva seu nome pra galera saber quem vai.';$('an-n').focus();return}
    $('an-e').textContent='';if(faltaAceite())return;
    ev.target.querySelector('button').disabled=true;QF().signInAnon({nome:n,jogo:sessionStorage.getItem(JOGO)||'',d:today()},true);return}
  if(ev.target.id==='gf'){ev.preventDefault();const n=$('gf-n').value.trim();if(!n)return;let base=emptyState();
    if($('gf-imp')&&$('gf-imp').checked){const L=load();if(L){const keep=S;S=L;migrate();base=S;S=keep}}
    ev.target.querySelector('[type=submit]').disabled=true;QF().createGroup(n,base).catch(e=>{console.error(e);S.toast='Não deu pra criar o grupo. Tente de novo.';render()});return}
  if(ev.target.id==='mf'){ev.preventDefault();const u=$('mf-u').value,pid=+$('mf-p').value||null;closeSheet();QF().linkPid(u,pid);return}
  if(ev.target.id==='nk'){ev.preventDefault();saveNick($('nk-n').value.trim().slice(0,24));return}
  if(ev.target.id==='mef'){ev.preventDefault();const esp=readEsp();closeSheet();
    QF().setEsp(esp).then(()=>{S.toast='Pronto, seu perfil foi salvo.';render()}).catch(e=>{console.error(e);S.toast='Não deu pra salvar seu perfil. Confira a internet e tente de novo.';render()});return}
  if(ev.target.id==='delf'){ev.preventDefault();excluiConta(ev.target);return}
  if(member()&&ev.target.id!=='evf'){ev.preventDefault();closeSheet();S.toast='Só quem organiza pode mudar isso.';render();return}
  if(ev.target.id==='evf'){
    ev.preventDefault();const g=id=>$(id).value.trim(),rep=g('ef-rep')==='sem';
    const bad=(id,msg)=>{const i=$(id);i.setCustomValidity(msg);i.reportValidity();i.addEventListener('input',()=>i.setCustomValidity(''),{once:true})};
    if(!rep&&!parseDMY(g('ef-date')))return bad('ef-date','Data no formato dd/mm/aaaa');
    const pix=g('ef-pay')!=='free'&&g('ef-pix')?pixKey(g('ef-pix')):'';
    if(pix===null)return bad('ef-pix','Chave Pix inválida. Use CPF, CNPJ, e-mail, celular com +55 ou chave aleatória.');
    if(pix&&!g('ef-pixn'))return bad('ef-pixn','Coloque o nome de quem recebe o Pix.');
    if(pix&&!g('ef-pixc'))return bad('ef-pixc','Coloque a cidade de quem recebe o Pix.');
    if(g('ef-addr').length>100)return bad('ef-addr','Texto longo demais. No Maps, toque em Compartilhar e cole o link curto.') // limite das firestore.rules
    const e={id:'e'+Date.now(),n:g('ef-n')||'Jogo',sp:g('ef-sp'),rep,dow:+g('ef-dow'),date:parseDMY(g('ef-date'))||today(),t:g('ef-t')||'19:00',f:g('ef-f')||'21:00',loc:g('ef-loc')||'Quadra',addr:g('ef-addr'),vagas:+g('ef-v')>0?Math.max(2,+g('ef-v')):0,pay:g('ef-pay'),val:parseMoney(g('ef-val')),mval:parseMoney(g('ef-mval')),prazo:+g('ef-prazo'),min:Math.max(2,+g('ef-min')||8),pix,pixn:pix?g('ef-pixn'):'',pixc:pix?g('ef-pixc'):'',paid:{}};
    if(e.pay==='free')e.val=0;
    const o=evById(ev.target.dataset.edit);
    if(ev.target.dataset.edit){ // editar: mantém id, quem criou, pagamentos e cancelamentos
      if(!ownEv(o)){closeSheet();return}
      const k0=occ(o),{id,paid,...campos}=e;Object.assign(o,campos);
      evSync(o.id,o,occ(o)!==k0&&S.pres&&S.pres[k0]?[k0]:[]);
      closeSheet();S.toast='Jogo atualizado.';save();render();return;
    }
    const gid=inGroup&&$('ef-grupo')?$('ef-grupo').value:'';
    if(gid&&gid!==QF().gid){ // jogo em outro grupo meu: grava lá e abre aquele grupo
      const g=myGroups.find(g=>g.gid===gid)||{nome:'escolhido'};ev.target.querySelector('[type=submit]').disabled=true;
      QF().addEventTo(gid,e).then(()=>{closeSheet();S.tab='agenda';S.evOpen=null;S.toast=`Jogo criado no grupo ${esc(g.nome)}. Todo mundo de lá já está convidado.`;askedPick=false;QF().switchGroup(gid)})
        .catch(err=>{console.error(err);closeSheet();S.toast='Não deu pra criar o jogo nesse grupo. Confira a internet e tente de novo.';render()});
      return;
    }
    if(member()){ // quem só joga também cria jogo: entra no fim da lista do grupo
      // o id leva a conta de quem criou (as regras exigem), em base 36 pra caber em 40 letras
      e.by=QF().user.uid;e.id=`e${Date.now().toString(36)}_${e.by}`;ev.target.querySelector('[type=submit]').disabled=true;
      QF().addEvent(e).then(()=>{closeSheet();S.tab='agenda';S.evOpen=e.id;S.step='presenca';S.toast='Jogo criado. Mande o convite pra galera.';render()})
        .catch(err=>{console.error(err);closeSheet();S.toast='Não deu pra criar o jogo. Confira a internet e tente de novo.';render()});
      return;
    }
    S.evs.push(e);closeSheet();S.evOpen=e.id;S.step='presenca';S.tab='agenda';save();render();return;
  }
  if(ev.target.id==='hf'){ev.preventDefault();const v=$('hf-t').value.trim();if(v)(S.house[S.sp]=S.house[S.sp]||[]).push(v);save();render();return}
  if(ev.target.id==='prf'){ev.preventDefault();const a=+$('pr-a').value,b=+$('pr-b').value,t=$('pr-t').value;closeSheet();if(a!==b){S.pairs=S.pairs||[];S.pairs.push({a,b,t})}save();render();return}
  if(ev.target.id==='vf'){ev.preventDefault();
    const n=$('vf-n').value.trim(),e=evById($('vf-e').value);if(!n||!e)return;
    derive(e);const nid=addGuest(n,e.id,[...e.conf,...e.wait]);
    setPres(e,nid,'vai');save();openMark(evById(e.id));return}
  if(ev.target.id==='gst'){ev.preventDefault();
    const n=$('gst-n').value.trim();if(!n||!liveEv())return;
    const id=addGuest(n,S.live,S.present);
    closeSheet();S.toast=`${esc(n)} entrou no jogo como convidado.`;togglePres(id);return}
  if(ev.target.id!=='pf')return;ev.preventDefault();
  const n=$('pf-n').value.trim();if(!n)return;
  const id=+$('pf-id').value,esp=readEsp(),ex={g:$('pf-g').value,mensal:$('pf-m').checked};
  closeSheet();
  if(id){const j=P(id);Object.assign(j,j.n0!==undefined?{n0:n}:{n},{esp},ex);save();render()}
  else{const nid=S.nid++,c=esp[S.sp];S.players.push({id:nid,n,l:3,p:c.p,fx:c.fx,esp,mok:true,furos:0,...ex});if(newHere){S.toast=`${esc(n)} entrou no jogo de hoje.`;togglePres(nid)}else{S.toast=`${esc(n)} entrou no grupo.`;save();render()}}
});
document.addEventListener('input',ev=>{
  if(ev.target.id==='hs-t'&&hd){hd.t=ev.target.value;return}
  const hm_=/^hs-([ab])$/.exec(ev.target.id);if(hm_&&hd){hd[hm_[1]]=Math.min(999,parseInt(ev.target.value.replace(/\D/g,''),10)||0);if(hd.a!==hd.b)hd.w=hd.a>hd.b?'a':'b';histLabel();return}
  const m=/^sc-([ab])$/.exec(ev.target.id);if(m){setDraft(m[1],parseInt(ev.target.value.replace(/\D/g,''),10)||0);return}
  if(ev.target.id==='ef-date'){const d=ev.target.value.replace(/\D/g,'').slice(0,8);ev.target.value=d.length>4?d.slice(0,2)+'/'+d.slice(2,4)+'/'+d.slice(4):d.length>2?d.slice(0,2)+'/'+d.slice(2):d}
});
document.addEventListener('change',ev=>{if(ev.target.id==='hs-t'&&hd){hd.t=ev.target.value;return}if(/^hs-[ab]$/.test(ev.target.id)&&hd){openHist();return}if(ev.target.id==='histp'){histP=+ev.target.value;render();return}if(ev.target.id==='tsize'){if(member())return;setSize(+ev.target.value);save();render();return}if(ev.target.id==='ef-grupo'){const g=myGroups.find(g=>g.gid===ev.target.value);if(g)$('ef-conv').innerHTML=convTxt(g.nome,g.pessoas)}if(ev.target.id==='ef-rep')$('evf').dataset.rep=ev.target.value;if(ev.target.id==='ef-pay')$('evf').dataset.pay=ev.target.value});
document.addEventListener('keydown',e=>{if(e.key==='Escape')fechaQuem()});
setInterval(()=>{const c=$('clk');if(c&&S.clk.run){c.textContent=fmt(clockLeft());if(clockLeft()<=0){S.clk.left=0;S.clk.run=false;save();render();if(canScore())gesto('tempo')}}},250);


document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S&&(!inGroup||ready())&&autoDia()){save();render()}});
function start(){
  S=load()||emptyState();S.tab='agenda';S.evOpen=null;
  const vencido=(S.evs||[]).some(e=>enderecoVencido(e)||pixPassou(e));migrate();if(!inGroup&&(autoDia()||vencido))save();
  if(sessionStorage.getItem(TCHAU)){sessionStorage.removeItem(TCHAU);S.toast='Pronto, sua conta foi excluída.'}
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/sw.js').catch(()=>{});
  const dt=new Date();$('day').textContent=cap(DOW[dt.getDay()])+', '+dt.getDate()+' de '+MES[dt.getMonth()];
  render();
}
/* Outra pessoa do grupo pode ter gravado qualquer coisa nestes campos, e eles vão pra dentro do HTML:
   número só fica se for número, horário só no formato 00:00, id sem símbolo, esporte só dos que existem. Vale pra nuvem, aparelho e backup. */
function limpa(){
  const num=v=>+v||0,hora=t=>typeof t==='string'&&/^\d{2}:\d{2}$/.test(t)?t:'',ids=l=>Array.isArray(l)?l.filter(Number.isInteger):[];
  const c=S.clk||{},st=S.st||{};
  const padrao=(o,d)=>{o=o&&typeof o==='object'?o:{};return Object.fromEntries(Object.keys(SP).map(k=>[k,Math.max(0,k in o?num(o[k]):d(k))]))};
  S.players=S.players.filter(p=>p&&Number.isInteger(p.id));S.players.forEach(p=>{p.furos=num(p.furos)});
  S.per=Math.min(11,Math.max(1,num(S.per)));S.tgt=padrao(S.tgt,k=>SP[k].tgt);S.dur=padrao(S.dur,()=>0);
  S.m=num(S.m);S.st={a:num(st.a),b:num(st.b)};S.clk={left:num(c.left),run:!!c.run,at:num(c.at)};
  ['A','B','Q','fora'].forEach(k=>S[k]=ids(S[k]));if(!S.md||typeof S.md!=='object')S.md={};
  if(!S.saiu||!S.saiu.m||typeof S.saiu.m!=='object')S.saiu={d:'',m:{},p:null};
  // versão antiga do app não conhece esta lista: não limpa quando vira o dia nem quando a pessoa volta
  S.fora=S.saiu.d===today()?S.fora.filter(id=>!(S.present||[]).includes(id)):[];
  if(S.h)S.h=S.h.filter(h=>h&&/^\d{4}-\d{2}-\d{2}$/.test(h.d)&&(h.w==='a'||h.w==='b'));
  (S.h||[]).forEach(h=>{h.a=ids(h.a);h.b=ids(h.b);['m','sa','sb'].forEach(k=>{if(k in h)h[k]=num(h[k])});if('t' in h)h.t=hora(h.t)});
  (S.ev||[]).forEach(e=>{e.v=num(e.v);if(e.side!=='a'&&e.side!=='b')e.side=null;if(!Number.isInteger(e.pid))e.pid=null;e.t=hora(e.t)});
  S.evs.forEach(e=>{e.id=String(e.id).replace(/[^\w-]/g,'');['vagas','min'].forEach(k=>e[k]=num(e[k]));e.dow=DOW[e.dow]?+e.dow:0;['t','f'].forEach(k=>e[k]=hora(e[k])||'00:00')});
  [S.evs,S.h||[],S.ev||[]].forEach(l=>l.forEach(x=>{if(!Object.hasOwn(SP,x.sp))x.sp='volei'}));
}
function migrate(){
  S.toast='';
  if(!S.evs){S.evs=[];S.evOpen=null}
  S.evs.forEach(e=>{if(e.addr===undefined)e.addr='';if(enderecoVencido(e))e.addr='';if(!e.pay){e.pay=e.val?'per':'free';e.mval=e.mval||0;e.prazo=e.prazo??6;e.min=e.min||Math.min(8,e.vagas||8);e.paid=e.paid||{}}});
  if(!S.pairs)S.pairs=[];if(S.mix===undefined)S.mix=false;
  if(S.live===undefined)S.live=null;if(!S.step)S.step='presenca';if(S.tab!=='galera')S.tab='agenda';
  if(!S.dur)S.dur={volei:0,futebol:10,basquete:0,futevolei:0};if(!S.by2)S.by2={volei:true,futebol:false,basquete:false,futevolei:true};if(!S.house)S.house={};
  S.players.forEach(p=>{if(p.furos===undefined){p.furos=0;p.mok=true}});
  if(!S.pres){S.pres={};const t=Date.now()-1e6;S.evs.forEach(e=>{const r={};let i=0;(e.conf||[]).concat(e.wait||[]).forEach(id=>{r[id]={s:'vai',at:t+i++}});(e.no||[]).forEach(id=>{r[id]={s:'nao',at:t+i++}});if(i)S.pres[occ(e)]=r;delete e.conf;delete e.wait;delete e.no})}
  limpa();S.evs.forEach(derive);
  // no grupo, o de quem já pagou só sai pelo apagaPix(): aqui tiraria da tela logo depois de marcar o último Pago
  S.evs.forEach(e=>{if(pixPassou(e)&&passou30(e)||!inGroup&&pixVencido(e,presOf(e),S.players))Object.assign(e,SEMPIX)});
}
/* Voltar do Android e do navegador: fecha o modal, sai do jogo aberto, volta pra Agenda; na Agenda deixa sair. */
history.replaceState({qf:0},'');history.pushState({qf:1},'');
window.addEventListener('popstate',()=>{
  if(sheet.classList.contains('on'))fechaQuem();
  else if(S.tab==='agenda'&&S.evOpen){S.evOpen=null;save();render()}
  else if(S.tab!=='agenda'){S.tab='agenda';$('view').scrollTop=0;save();render()}
  else return;
  history.pushState({qf:1},'');
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
start();
}
