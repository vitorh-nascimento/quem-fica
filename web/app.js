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
const KEY='quemfica.v1';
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
let S,pending=null,lastSide=null,galeraSub=false;

function emptyState(){const s=sample();Object.assign(s,{pres:{},players:[],present:[],A:[],B:[],Q:[],st:{a:0,b:0},m:1,ev:[],h:[],evs:[],pairs:[],mix:false,house:{},tab:'agenda',toast:'',nid:1,eid:1,dia:today()});return s}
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
const LOCAL_KEYS=['tab','evOpen','noInstall','sf','stat','sp','evForm'];
const QF=()=>window.QF_CLOUD;
const ready=()=>inGroup&&QF().status==='ready';
const admin=()=>!inGroup||(ready()&&QF().isAdmin());
const member=()=>ready()&&!QF().isAdmin();
const visitor=()=>ready()&&QF().isVisitor();
const isV=p=>!!p.v;
/* quem pode mexer no placar: sem nuvem, todo mundo; com nuvem, quem pegou a marcação (ou, se ninguém pegou, quem organiza) */
const canScore=()=>{if(!ready())return true;const C=QF(),m=C.group.marcador;return m?m===C.user.uid:C.isAdmin()};
const SCORE='add minus who pl st undo fin finq finok finmix score su sst sok clk clkr'.split(' ');
function save(){
  if(!inGroup){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}return}
  const ui={};LOCAL_KEYS.forEach(k=>ui[k]=S[k]);try{localStorage.setItem('quemfica.ui',JSON.stringify(ui))}catch(e){}
  if(ready())QF().push(S);
}
function gated(){
  if(!HAS_CLOUD)return false;
  const st=QF()?QF().status:'loading';
  if(inGroup)return st!=='ready';
  if(st==='ready')return false;
  if(wantAccount||invited)return true;
  return hadGroup()&&(st==='loading'||st==='error');
}
/* volta pros dados do aparelho */
function useDevice(){
  inGroup=false;localStorage.removeItem('quemfica.grupo');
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
  S.pres=JSON.parse(JSON.stringify(C.presencas||{}));
  // apelido escolhido por cada pessoa aparece no lugar do nome; n0 guarda o do cadastro (não é regravado)
  for(const m of Object.values((C.group&&C.group.perfis)||{})){const p=m&&apelido(m)&&S.players.find(p=>p.id===m.pid);if(p){p.n0=p.n;p.n=apelido(m)}}
  migrate();S.toast=toast;
  C.mark(S);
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
  dropVisitors();S.present=[];S.A=[];S.B=[];S.Q=[];S.st={a:0,b:0};newMatch();S.dia=t;return true;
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
  C.addMe(x).catch(e=>{console.error(e);S.toast='Não deu pra te colocar na lista do jogo. Abra o link de novo.';render()});
}
function openLinked(){
  const j=sessionStorage.getItem(JOGO);if(!j||!ready())return;
  const e=evById(j);
  if(!e){ // pode ser dado antigo do aparelho: espera a nuvem antes de desistir
    if(!jogoTimer)jogoTimer=setTimeout(()=>{jogoTimer=0;if(sessionStorage.getItem(JOGO)===j&&ready()&&!evById(j)){sessionStorage.removeItem(JOGO);S.toast='Esse jogo não existe mais. Veja os próximos aqui na Agenda.';render()}},5000);
    return;
  }
  sessionStorage.removeItem(JOGO);S.tab='agenda';S.evOpen=j;$('view').scrollTop=0;
}
window.addEventListener('qfcloud',ev=>{
  const C=QF(),t=ev.detail.type;
  const out=C.status==='signedOut'||C.status==='noGroup';
  if(t==='data'){inGroup=true;invited=false;askAccount(false);localStorage.setItem('quemfica.grupo','1');applyCloud();if(autoDia()){save();render()}autoAddVisitor();openLinked()}
  else if(out){
    if(inGroup)useDevice();else localStorage.removeItem('quemfica.grupo');
    if(C.status==='noGroup')invited=false;
  }
  if(C.error&&(ready()||!gated())){S.toast=C.error;C.error=''}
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
const sideOf=id=>S.A.includes(id)?'a':S.B.includes(id)?'b':null;
const stars=n=>'★'.repeat(n)+'☆'.repeat(5-n);
const avg=t=>t.length?(t.reduce((s,id)=>s+P(id).l,0)/t.length).toFixed(1).replace('.',','):'–';
function clockLeft(){const c=S.clk;return c.run?Math.max(0,c.left-(Date.now()-c.at)/1000):c.left}
const fmt=s=>{s=Math.ceil(s);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function winner(){
  const t=S.tgt[S.sp],a=sc('a'),b=sc('b'),v2=by2();
  if(t>0){if(a>=t&&(!v2||a-b>=2))return'a';if(b>=t&&(!v2||b-a>=2))return'b'}
  if(durS()&&clockLeft()<=0&&a!==b)return a>b?'a':'b';
  return null;
}
function drawScore(a,b){
  const sum=t=>t.reduce((x,id)=>x+P(id).l,0),cnt=(t,f)=>t.filter(id=>f(P(id))).length;
  let sc=Math.abs(sum(a)-sum(b));
  sc+=Math.max(0,Math.abs(cnt(a,p=>p.fx)-cnt(b,p=>p.fx))-1)*3;
  if(S.mix)sc+=Math.max(0,Math.abs(cnt(a,p=>p.g==='F')-cnt(b,p=>p.g==='F'))-1)*2;
  (S.pairs||[]).forEach(r=>{const ina=t=>t.includes(r.a)&&t.includes(r.b);const both=[...a,...b];if(!both.includes(r.a)||!both.includes(r.b))return;const tog=ina(a)||ina(b);if(r.t==='j'&&!tog)sc+=.6;if(r.t==='s'&&tog)sc+=3});
  return sc;
}
function balance(ids,n){
  const k=Math.min(n,Math.ceil(ids.length/2));let best=null,bs=1e9;
  for(let i=0;i<700;i++){const sh=shuffle(ids),a=sh.slice(0,k),b=sh.slice(k,k+n),v=drawScore(a,b)+Math.random()*.05;if(v<bs){bs=v;best=[a,b]}}
  return best||[[],[]];
}
function drawNotes(){
  const a=S.A,b=S.B,f=t=>t.filter(id=>P(id).g==='F').length,x=t=>t.filter(id=>P(id).fx).map(nm);
  const sum=t=>t.reduce((s,id)=>s+P(id).l,0);
  const out=[`Nível: ${sum(a)} × ${sum(b)} estrelas`];
  if(x(a).length||x(b).length)out.push(`Fixos separados: ${x(a).join(', ')||'—'} × ${x(b).join(', ')||'—'}`);
  if(S.mix)out.push(`Times mistos: ${f(a)} × ${f(b)} mulheres`);
  (S.pairs||[]).forEach(r=>{const all=[...a,...b];if(!all.includes(r.a)||!all.includes(r.b))return;const tog=(a.includes(r.a)&&a.includes(r.b))||(b.includes(r.a)&&b.includes(r.b));out.push(`${nm(r.a)} e ${nm(r.b)} ${r.t==='j'?(tog?'juntos ✓':'separados pra equilibrar'):(tog?'juntos ✗':'separados ✓')}`)});
  return out;
}
function newMatch(){S.m++;S.clk={left:durS(),run:false,at:0}}
/* placar de uma partida; vazio quando só foi marcado o vencedor */
const placar=(sa,sb,u)=>sa||sb?`${sa} × ${sb}${u==='set'?(Math.max(sa,sb)>1?' sets':' set'):''}`:'';
/* sorteia de novo quem está em quadra, tentando não repetir os mesmos times */
function mixTeams(ids,antes){
  const n=Math.ceil(ids.length/2),key=t=>[...t].sort().join();let r=balance(ids,n);
  for(let i=0;i<20&&(key(r[0])===key(antes)||key(r[1])===key(antes));i++)r=balance(ids,n);
  return r;
}

let plan=null;
function makePlan(w){
  const l=w==='a'?'b':'a',N=S.per,T={a:[...S.A],b:[...S.B]},st={...S.st};st[w]++;st[l]=0;
  let wait=[...S.Q];const losers=T[l],winners=T[w];
  const pick=n=>{const got=S.rule==='sorteio'?shuffle(wait).slice(0,n):wait.slice(0,n);wait=wait.filter(x=>!got.includes(x));return got};
  const p={w,l,sa:sc('a'),sb:sc('b'),streak:st[w],both:false,out:[],inn:[],back:[]};
  if(!wait.length){ // ninguém esperando: não há rodízio
    Object.assign(p,{noq:true,A:T.a,B:T.b,Q:[],st,msg:`${SIDE[w]} venceu. Mesmos times na próxima.`});
  }else if(S.max>0&&st[w]>=S.max){
    let nw=pick(2*N);const extra=shuffle(losers).concat(shuffle(winners)),back=[];
    while(nw.length<2*N&&extra.length){const x=extra.shift();back.push(x);nw.push(x)}
    const [x,y]=S.rule==='sorteio'?balance(nw,N):[nw.slice(0,N),nw.slice(N)];
    Object.assign(p,{both:true,A:x,B:y,Q:wait.concat(losers.filter(x=>!back.includes(x)),winners.filter(x=>!back.includes(x))),st:{a:0,b:0}});
    p.msg=`${SIDE[w]} chegou a ${S.max} vitórias seguidas e saiu junto. Times novos ${S.rule==='sorteio'?'sorteados':'pela fila'}.`;
  }else{
    let nw=pick(N),back=[];
    if(nw.length<N){back=shuffle(losers).slice(0,N-nw.length);nw=nw.concat(back)}
    const out=losers.filter(x=>!back.includes(x)),inn=nw.filter(x=>!back.includes(x));
    T[l]=nw;Object.assign(p,{A:T.a,B:T.b,Q:wait.concat(S.rule==='sorteio'?shuffle(out):out),st,out,inn,back});
    p.msg=`${SIDE[w]} fica (${st[w]}ª seguida). Entram: ${inn.map(nm).join(', ')||'ninguém'}.`+(back.length?` Continuam do ${SIDE[l]} (sorteio): ${back.map(nm).join(', ')}.`:'');
  }
  return p;
}
function applyPlan(p){
  S.h.unshift({m:S.m,sp:S.sp,a:[...S.A],b:[...S.B],sa:p.sa,sb:p.sb,w:p.w,d:today(),...(p.u?{u:p.u}:{})});
  S.A=p.A;S.B=p.B;S.Q=p.Q;S.st=p.st;S.toast=p.msg;newMatch();
}
function finish(w){plan=makePlan(w);openFinish(plan)}
function addScore(side,v){
  const k=scoreK();S.ev.push({id:S.eid++,m:S.m,sp:S.sp,d:today(),side,k,v,sc:1,pid:null,t:hm()});
  pending=S.eid-1;lastSide=side;save();render();openWho(side);
}
function addStat(pid,k,v){
  const side=sideOf(pid),isSc=k===scoreK()&&side;
  S.ev.push({id:S.eid++,m:S.m,sp:S.sp,d:today(),side,k,v,sc:isSc?1:0,pid,t:hm()});
  if(isSc)lastSide=side;save();closeSheet();render();
}
function togglePres(id){
  const N=S.per;
  if(S.present.includes(id)){['present','A','B','Q'].forEach(k=>S[k]=S[k].filter(x=>x!==id))}
  else{S.present.push(id);const t=S.A.length<=S.B.length?['A','B']:['B','A'],k=t.find(k=>S[k].length<N);S[k||'Q'].push(id)}
  save();render();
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
  const a=sc('a'),b=sc('b'),w=winner(),t=S.tgt[S.sp],cur=S.ev.filter(e=>e.m===S.m);
  const side=s=>`<div class="side ${s}"><h3>${SIDE[s]}</h3><div class="streak">${S.st[s]?S.st[s]+(S.st[s]>1?' vitórias seguidas':' vitória seguida'):'sem vitória ainda'}</div><div class="big${lastSide===s?' pop':''}">${s==='a'?a:b}</div><div class="pts">${sp().btn.map(v=>`<button data-act="add:${s}:${v}">+${v}</button>`).join('')}<button class="minus" data-act="minus:${s}" aria-label="Tirar ponto do ${SIDE[s]}">−</button></div></div>`;
  const rule=t>0?`${sp().n} até ${t} ${sp().unit}${by2()?', vira de 2':''}`:`${sp().n}, placar livre`;
  const cnt=id=>{const n=cur.filter(e=>e.pid===id).length;return n?n+(n>1?' lances':' lance'):''};
  const team=s=>`<ul>${(s==='a'?S.A:S.B).map(id=>`<li><button class="pl" data-act="pl:${id}"><span>${nm(id)}</span><em>${cnt(id)}</em></button></li>`).join('')||'<li class="empty">Sem jogadores</li>'}</ul>`;
  return `${S.toast?`<div class="note"><span>${S.toast}</span><button class="btn sm" data-act="toast">Ok</button></div>`:''}
  ${markerBar()}
  <div class="board">${side('a')}${side('b')}</div>
  ${durS()?`<div class="clock"><b id="clk">${fmt(clockLeft())}</b><button class="btn sm dark" data-act="clk">${S.clk.run?'Pausar':'Iniciar'}</button><button class="btn sm" data-act="clkr">Zerar</button></div>`:''}
  <div class="meta"><span>${rule}${durS()?` ou ${S.dur[S.sp]} min`:''}</span><span>Partida ${S.h.filter(h=>h.d===today()).length+1} de hoje</span></div>
  ${w?`<div class="win"><b>${SIDE[w]} venceu ${Math.max(a,b)} × ${Math.min(a,b)}</b><button class="btn" data-act="fin:${w}">Confirmar e próxima partida</button></div>`:
  `<div class="row"><button class="btn lime big-btn" data-act="finq">Terminar partida</button></div>`}
  <h2>Em quadra</h2>
  <div class="court">${team('a')}${team('b')}</div>
  ${cur.length?`<h2>Lances <small><button class="btn sm" data-act="undo">Desfazer último</button></small></h2>
  <ul class="list feed">${cur.slice(-4).reverse().map(e=>`<li><span><span class="tag ${e.side||'q'}">${e.side?SIDE[e.side]:'—'}</span> ${statN(e.k)}${e.v>1?' +'+e.v:''} · ${e.pid?nm(e.pid):'sem autor'}</span><span>${e.t}</span></li>`).join('')}</ul>`:''}`;
}
function vTimes(){
  const N=S.per,today_=S.h.filter(h=>h.d===today()&&h.sp===S.sp),n=S.present.length,cabe=Math.floor(n/2),sizes=[...new Set([2,3,4,5,6,N])].sort((a,b)=>a-b);
  return `${S.toast?`<div class="note"><span>${S.toast}</span><button class="btn sm" data-act="toast">Ok</button></div>`:''}
  <div class="adm thead"><label for="tsize">Times de</label><select id="tsize">${sizes.map(v=>`<option value="${v}" ${v===N?'selected':''}>${v}x${v}</option>`).join('')}</select></div>
  ${cabe>=2&&cabe<N?`<div class="note adm"><span>${n} presentes: dá ${cabe}x${cabe}.</span><button class="btn sm lime" data-act="size:${cabe}">Jogar ${cabe}x${cabe}</button></div>`:''}
  <div class="teams">${teamCard('a')}${teamCard('b')}</div>
  ${n?'':'<p class="explain adm" style="margin-top:10px">Marque na aba Galera quem chegou.</p>'}
  <div class="row adm" style="margin-top:10px"><button class="btn dark" data-act="draw">Sortear times</button>${S.Q.length?'<button class="btn" data-act="fill">Completar com a fila</button>':''}</div>
  ${S.Q.length?`<h2>Fila <small>${S.Q.length} esperando</small></h2><ul class="list q">${S.Q.map((id,i)=>`<li class="${i<N?'next':''}"><b>${i+1}</b><span>${nm(id)}</span></li>`).join('')}</ul>`:''}
  ${today_.length?`<h2>Partidas de hoje <small>${today_.length}</small></h2>
  <ul class="list feed">${today_.map((h,i)=>`<li><span>${today_.length-i}. <span class="tag a">${SIDE.a}</span> ${placar(h.sa,h.sb,h.u)||'×'} <span class="tag b">${SIDE.b}</span></span><span>venceu ${SIDE[h.w]}</span></li>`).join('')}</ul>`:''}`;
}
const GICON='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg>';
const first=n=>esc(String(n||'').split(' ')[0]);
function localCount(){const L=load();return L&&L.players&&L.players.length?{p:L.players.length,e:(L.evs||[]).length}:null}
function vGate(){
  const C=QF(),st=C?C.status:'loading';
  const hero=t=>`<div class="hero"><img src="/icons/icon.svg" alt="" width="76" height="76"><h1>Quem fica<i>.</i></h1>${t?`<p>${t}</p>`:''}</div>`;
  const err=C&&C.error?`<div class="note"><span>${esc(C.error)}</span></div>`:'';
  if(!C||st==='loading')return hero('Carregando…');
  if(st==='error')return hero(esc(C.error||'Sem conexão.'))+`<div class="gate-acts"><button class="btn dark" data-act="reload">Tentar de novo</button><button class="btn" data-act="uselocal">Voltar pra Agenda</button></div>`;
  if(st==='signedOut')return hero(!C.invite&&invited?'Esse link de convite não vale mais. Peça um link novo pra quem organiza.':C.invite?`Você foi chamado pro grupo <b>${esc(C.invite.nome)}</b>. Entre com sua conta Google pra confirmar presença nos jogos.`:'Agenda, presença, sorteio de times e placar da resenha, com a galera toda no mesmo grupo.')+err+
    `<div class="gate-acts"><button class="btn gbtn" data-act="signin">${GICON}Entrar com Google</button><button class="btn" data-act="uselocal">Agora não</button></div><p class="explain c">O app usa só seu nome, e-mail e foto da conta Google.</p>`;
  if(st==='invite')return hero(`Oi, ${first(C.user.nome)}! Você foi chamado pro grupo <b>${esc(C.invite.nome)}</b>.`)+err+
    `<div class="evf gname"><label class="w">Como você quer ser chamado?<input id="vn" maxlength="24" value="${esc(C.user.nome.slice(0,24))}" autocomplete="off" enterkeyhint="done"></label><p class="explain w">É assim que seu nome aparece nos jogos, times e placar.</p></div>`+(sessionStorage.getItem(JOGO)?`<div class="gate-acts"><button class="btn lime" data-act="joinjogo">Entrar só neste jogo</button><button class="btn" data-act="join">Entrar no grupo todo</button><button class="btn" data-act="nojoin">Agora não</button></div><p class="explain" style="text-align:center">Só neste jogo: você confirma presença e vê o placar, sem ver a lista da galera.</p>`:`<div class="gate-acts"><button class="btn lime" data-act="join">Entrar no grupo</button><button class="btn" data-act="nojoin">Agora não</button></div>`);
  if(st==='noGroup'){const L=localCount();return hero(`Oi, ${first(C.user.nome)}! Crie o grupo da sua resenha e depois mande o link de convite pra galera.`)+err+
    `<form class="evf" id="gf"><label class="w">Nome do grupo<input id="gf-n" required maxlength="40" placeholder="Ex.: Vôlei de quinta" autocomplete="off" enterkeyhint="done"></label>
    ${L?`<label class="ck w"><input type="checkbox" id="gf-imp" checked> Levar o que já está neste aparelho (${L.p} jogador${L.p===1?'':'es'}, ${L.e} jogo${L.e===1?'':'s'})</label>`:''}
    <div class="acts" style="grid-template-columns:1fr"><button class="btn lime" type="submit">Criar grupo</button></div></form>
    <p class="explain c">Foi convidado? Abra o link que mandaram no WhatsApp.</p>
    <div class="gate-acts">${(C.grupos||[]).length?`<button class="btn" data-act="grps">Voltar pra um grupo meu</button>`:''}<button class="btn" data-act="uselocal">Voltar pra Agenda</button><button class="btn" data-act="signout">Sair da conta (${esc(C.user.email)})</button></div>`}
  return hero('');
}
function vGrupo(){
  const C=QF(),g=C.group,adm=C.isAdmin(),me=C.user.uid;
  const role=u=>u===g.dono?'dono':g.admins.includes(u)?'organiza':'joga';
  const ms=g.membros.map(u=>({u,...(g.perfis[u]||{nome:'?'})})).sort((a,b)=>(a.u===g.dono?-1:0)-(b.u===g.dono?-1:0)||nomeDe(a).localeCompare(nomeDe(b),'pt-BR'));
  const msg=`Entra no grupo ${g.nome} no Quem Fica pra confirmar presença nos jogos: ${C.inviteUrl()}`;
  return `<h2 style="margin-top:0">${esc(g.nome)} <small>${ms.length} ${ms.length>1?'pessoas':'pessoa'}</small></h2>
  ${adm?`<p class="explain" style="margin-bottom:8px">Mande o link no grupo do WhatsApp. Quem abrir entra com o Google e já confirma presença.</p>
  <div class="grid2"><button class="btn" data-act="copylink">Copiar link</button><a target="_blank" rel="noopener" class="btn lime" href="https://wa.me/?text=${encodeURIComponent(msg)}">Mandar no WhatsApp</a></div>`:''}
  <ul class="list mem">${ms.map(m=>`<li>${m.foto?`<img src="${esc(m.foto)}" alt="" width="36" height="36" referrerpolicy="no-referrer">`:`<i>${first(nomeDe(m)).charAt(0)}</i>`}<span><b>${esc(nomeDe(m))}${m.u===me?' (você)':''}</b><small>${apelido(m)?esc(m.nome)+' · ':''}${role(m.u)} · ${m.pid?`na lista como ${nm(m.pid)}`:'sem jogador ligado'}</small></span>${adm&&m.u!==me&&m.u!==g.dono?`<button class="btn sm" data-act="memb:${m.u}">Gerenciar</button>`:m.u===me?`<button class="btn sm" data-act="pickme">Quem sou eu</button>`:''}</li>`).join('')}</ul>
  <button class="btn" style="width:100%;margin-top:10px" data-act="nick">${apelido(g.perfis[me])?'Mudar meu apelido':'Escolher meu apelido'}</button>
  <div class="row" style="margin-top:10px">${adm?'<button class="btn sm" data-act="newinv">Trocar link de convite</button>':''}<button class="btn sm" data-act="grps">Meus grupos</button>${C.isOwner()?'':'<button class="btn sm" data-act="leave">Sair do grupo</button>'}<button class="btn sm" data-act="signout">Sair da conta</button></div>`;
}
const takenPids=()=>new Set(Object.entries(QF().group.perfis).filter(([u,p])=>u!==QF().user.uid&&p&&p.pid).map(([u,p])=>p.pid));
const freePlayers=()=>{const t=takenPids();return S.players.filter(p=>!isV(p)&&!t.has(p.id)).sort(byName)};
/* quem só joga entra na lista com o nome do Google, sem precisar de quem organiza */
function joinList(){
  QF().addMe().then(()=>{S.toast='Pronto, você está na lista de jogadores. Quer um apelido? Galera › toque no nome do grupo.';render()})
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
  <div class="acts"><button class="btn" type="button" data-act="close">Cancelar</button><button class="btn lime" type="submit">Salvar</button></div></form>`);
}
function saveNick(v){
  const C=QF(),me=C.user.uid,low=v.toLocaleLowerCase('pt-BR');
  const usado=v&&(S.players.some(p=>p.id!==C.myPid()&&p.n.toLocaleLowerCase('pt-BR')===low)||Object.entries(C.group.perfis).some(([u,m])=>u!==me&&apelido(m).toLocaleLowerCase('pt-BR')===low));
  if(usado){$('nk-e').textContent='Já tem alguém no grupo com esse nome. Escolha outro.';return}
  closeSheet();
  C.setNick(v).then(()=>{S.toast=(v?`Pronto: agora você aparece como ${esc(v)}.`:'Pronto: você aparece com seu nome.')+(C.myPid()?'':' Pra valer nos jogos, toque em “Quem sou eu”.');render()})
    .catch(e=>{console.error(e);S.toast='Não deu pra salvar o apelido. Confira a internet e tente de novo.';render()});
}
/* apaga um jogador da lista, dos times e das presenças; partidas antigas continuam guardadas */
function delPlayer(id){
  S.players=S.players.filter(p=>p.id!==id);
  ['present','A','B','Q'].forEach(k=>S[k]=S[k].filter(v=>v!==id));
  S.pairs=(S.pairs||[]).filter(r=>r.a!==id&&r.b!==id);
  S.evs.forEach(e=>{if(e.paid)delete e.paid[id]});
  for(const k in (S.pres||{}))if(S.pres[k][id]){delete S.pres[k][id];if(!Object.keys(S.pres[k]).length)delete S.pres[k];if(inGroup)QF().pres(k,id,null)}
}
/* qual pessoa do grupo está ligada a esse jogador */
const ownerOfPid=id=>inGroup&&ready()?QF().group.membros.find(u=>(QF().group.perfis[u]||{}).pid===id):undefined;
function removeButton(id){
  const u=ownerOfPid(id);
  if(!u||u===QF().user.uid)return`<button class="btn" style="width:100%;margin-top:8px" data-act="delp:${id}">Tirar da lista de jogadores</button>`;
  if(u===QF().group.dono)return'<p class="explain" style="margin-top:8px">É quem criou o grupo: não dá pra tirar.</p>';
  return`<button class="btn" style="width:100%;margin-top:8px" data-act="kick:${u}">Tirar do grupo</button>`;
}
function openKick(uid){
  const m=QF().group.perfis[uid]||{},pid=m.pid&&S.players.some(p=>p.id===m.pid)?m.pid:0;
  openSheet('Tirar do grupo',`<h3>Tirar ${esc(nomeDe(m))}?</h3><p>Essa pessoa deixa de ver os jogos do grupo. Ela só volta se abrir o link de convite de novo.</p>
  ${pid?`<button class="btn dark" style="width:100%" data-act="kickok:${uid}:1">Tirar do grupo e da lista de jogadores</button>
  <button class="btn" style="width:100%;margin-top:8px" data-act="kickok:${uid}:0">Tirar só do grupo (o nome fica na lista)</button>`:`<button class="btn dark" style="width:100%" data-act="kickok:${uid}:0">Tirar do grupo</button>`}
  <button class="btn" style="width:100%;margin-top:8px" data-act="close">Cancelar</button>`);
}
function openMember(uid){
  const C=QF(),g=C.group,m=g.perfis[uid]||{nome:'?'},isA=g.admins.includes(uid);
  openSheet('Gerenciar',`<h3>${esc(nomeDe(m))}</h3><p>${isA?'Organiza o grupo: pode mudar tudo.':'Joga: confirma presença e vê tudo, mas não muda nada.'}</p>
  <form class="evf" id="mf"><input type="hidden" id="mf-u" value="${esc(uid)}"><label class="w">Na lista de jogadores é<select id="mf-p"><option value="">Ninguém</option>${[...S.players].sort(byName).map(p=>`<option value="${p.id}" ${p.id===m.pid?'selected':''}>${esc(p.n)}</option>`).join('')}</select></label>
  <div class="acts"><button class="btn" type="button" data-act="close">Cancelar</button><button class="btn lime" type="submit">Salvar</button></div></form>
  <div class="grid2"><button class="btn" data-act="admin:${uid}:${isA?0:1}">${isA?'Tirar de organizador':'Tornar organizador'}</button><button class="btn" data-act="kick:${uid}">Tirar do grupo</button></div>`);
}
function accountBox(){
  const C=QF();
  if(C&&C.user)return`<h2>Grupo</h2><p class="explain" style="margin-bottom:8px">Num grupo, cada um confirma presença pelo próprio celular.</p><div class="row">${(C.grupos||[]).length?'<button class="btn sm" data-act="grps">Meus grupos</button>':'<button class="btn sm dark" data-act="newgrp">Criar um grupo</button>'}<button class="btn sm" data-act="signout">Sair da conta</button></div>`;
  return`<h2>Grupo <small>opcional</small></h2><p class="explain" style="margin-bottom:8px">Entre com o Google pra criar um grupo e a galera confirmar presença pelo próprio celular.</p><button class="btn gbtn" style="width:100%" data-act="gocloud">${GICON}Entrar com Google</button>`;
}
function vGalera(){
  const pres=S.present.map(P),abs=S.players.filter(p=>!isV(p)&&!S.present.includes(p.id)).sort(byName);
  const where=id=>{const s=sideOf(id);if(s)return`<span class="tag ${s}">${SIDE[s]}</span>`;const q=S.Q.indexOf(id);return q>=0?`<span class="tag q">fila ${q+1}º</span>`:''};
  const row=p=>{const on=S.present.includes(p.id),ord=S.present.indexOf(p.id)+1;return`<li><button class="check ${on?'on':''}" data-act="pres:${p.id}" aria-pressed="${on}" aria-label="${on?'Marcar ausente':'Marcar presente'}: ${esc(p.n)}">${on?ord+'º':''}</button><button class="nm" data-act="editp:${p.id}">${esc(p.n)} ${on?where(p.id):''}<small>${[esc(p.p||''),p.fx?'fixo':'',p.mensal?'mensalista':'',furosOf(p.id)?`<span class="furo">${furosOf(p.id)} falta${furosOf(p.id)>1?'s':''}</span>`:''].filter(Boolean).join(' · ')}</small></button><span class="stars">${stars(p.l)}</span></li>`};
  const toast=S.toast&&S.tab==='galera'?`<div class="note"><span>${S.toast}</span><button class="btn sm" data-act="toast">Ok</button></div>`:'';
  const entry=ready()?`<button class="navrow" data-act="grupo"><span><b>${esc(QF().group.nome)}</b><small>Convite, pessoas e conta</small></span><i>›</i></button>`
    :`<button class="navrow" data-act="grupo"><span><b>Grupo e backup</b><small>${HAS_CLOUD?'Entrar com Google, guardar dados':'Guardar dados'}</small></span><i>›</i></button>`;
  if(galeraSub)return `${toast}<button class="btn sm" data-act="gback" style="margin-bottom:12px">← Galera</button>
  ${ready()?vGrupo():''}
  ${inGroup?(admin()?`<h2>Backup</h2><div class="row"><button class="btn sm" data-act="backup">Salvar backup</button></div>`:''):`
  ${HAS_CLOUD?accountBox():''}
  <h2>Dados do app <small>só neste aparelho</small></h2>
  <div class="row"><button class="btn sm" data-act="backup">Salvar backup</button><button class="btn sm" data-act="restore">Restaurar backup</button></div>
  <div class="row" style="margin-top:8px"><button class="btn sm" data-act="demo">Carregar exemplo</button><button class="btn sm" data-act="wipe">Apagar tudo</button></div>
  <input type="file" id="restore" accept="application/json,.json" hidden>`}`;
  if(member()){
    const me=QF().myPid(),here=p=>S.present.includes(p.id);
    const li=p=>`<li><span>${esc(p.n)}${p.id===me?' (você)':''} ${here(p)?where(p.id):''}</span>${here(p)?'<small>chegou</small>':''}</li>`;
    return `${toast}${joinNote()}${entry}
    <h2>Jogadores <small>${S.players.filter(p=>!isV(p)).length}</small></h2>
    <ul class="list simple">${[...pres,...abs].map(li).join('')||'<li class="empty">Quem organiza ainda não cadastrou ninguém.</li>'}</ul>`;
  }
  return `${toast}${entry}<button class="btn dark adm" style="width:100%" data-act="newp">+ Novo jogador</button>
  <h2>Presentes hoje <small>${pres.length} de ${S.players.filter(p=>!isV(p)||S.present.includes(p.id)).length}</small></h2>
  <ul class="list who">${pres.map(row).join('')||`<li class="empty">${S.players.length?'Toque no quadrado de quem chegou.':'Ninguém cadastrado ainda. Toque em “+ Novo jogador”.'}</li>`}</ul>
  ${abs.length?`<h2>Ainda não chegaram <small>${abs.length}</small></h2><ul class="list who">${abs.map(row).join('')}</ul>`:''}`;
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
function vStats(){
  const scope=S.sf==='hoje'?e=>e.d===today():()=>true;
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
  const expl=S.rule==='fila'?`Perdedor vai pro fim da fila e entram os próximos ${N} por ordem de chegada.`:`Quem perde sai, e o próximo time é sorteado entre quem está esperando.`;
  return `<h2 style="margin-top:0">Partida</h2>
  <div class="card set">
    <div><span>Placar pra vencer<small class="sub">em ${s.unit}; zero é placar livre</small></span><span class="step"><button data-act="tgt:-1" aria-label="Menos">−</button><output>${t||'livre'}</output><button data-act="tgt:1" aria-label="Mais">+</button></span></div>
    ${S.sp==='futebol'?'':`<div><span>Vira de 2<small class="sub">precisa abrir 2 de vantagem</small></span><span class="seg"><button class="${by2()?'':'on'}" data-act="by2:0">Não</button><button class="${by2()?'on':''}" data-act="by2:1">Sim</button></span></div>`}
    <div><span>Tempo de partida<small class="sub">em minutos; zero é sem tempo</small></span><span class="step"><button data-act="dur:-1" aria-label="Menos">−</button><output>${mins||'sem'}</output><button data-act="dur:1" aria-label="Mais">+</button></span></div>
  </div>
  <h2>Rodízio</h2>
  <div class="card set">
    <div><span>Quem entra</span><span class="seg"><button class="${S.rule==='fila'?'on':''}" data-act="rule:fila">Fila</button><button class="${S.rule==='sorteio'?'on':''}" data-act="rule:sorteio">Sorteio</button></span></div>
    <p class="explain">${expl} Se a fila tiver menos de ${N}, o app sorteia quem do perdedor continua pra completar.</p>
    <div><span>Jogadores por time</span><span class="step"><button data-act="per:-1" aria-label="Menos">−</button><output>${N}</output><button data-act="per:1" aria-label="Mais">+</button></span></div>
    <div><span>Vitórias seguidas<small class="sub">depois disso os dois times saem</small></span><span class="step"><button data-act="max:-1" aria-label="Menos">−</button><output>${S.max||'∞'}</output><button data-act="max:1" aria-label="Mais">+</button></span></div>
  </div>
  <h2>Sorteio</h2>
  <div class="card set">
    <div><span>Times mistos<small class="sub">equilibra homens e mulheres</small></span><span class="seg"><button class="${S.mix?'':'on'}" data-act="mix:0">Não</button><button class="${S.mix?'on':''}" data-act="mix:1">Sim</button></span></div>
    <p class="explain">Goleiro, levantador ou quem estiver marcado como fixo cai um em cada time. As estrelas de nível só aparecem pra quem organiza.</p>
    <div><span>Duplas<small class="sub">quem joga junto ou separado</small></span><button class="btn sm dark" data-act="pairnew">+ Regra</button></div>
    <ul class="list pairs">${(S.pairs||[]).map((r,i)=>`<li><span>${nm(r.a)} ${r.t==='j'?'+':'×'} ${nm(r.b)} <span class="tag q">${r.t==='j'?'juntos se der':'sempre separados'}</span></span><button class="btn sm" data-act="pairdel:${i}" aria-label="Remover regra">Remover</button></li>`).join('')||'<li class="empty">Nenhuma regra de dupla.</li>'}</ul>
  </div>
  <h2>Regras da casa <small>${house.length}</small></h2>
  <ul class="list pairs house">${house.map((r,i)=>`<li><span>${esc(r)}</span><button class="btn sm" data-act="hdel:${i}" aria-label="Remover regra">Remover</button></li>`).join('')||'<li class="empty">Nenhuma ainda. Escreva abaixo ou toque numa sugestão.</li>'}</ul>
  <form class="add adm" id="hf" style="margin-top:10px"><input id="hf-t" maxlength="80" placeholder="Ex.: saque por baixo liberado" enterkeyhint="done" autocomplete="off"><button class="btn dark" type="submit">Adicionar</button></form>
  ${sugg.length?`<div class="sugg adm">${sugg.map((x,i)=>`<button class="chip" data-act="hadd:${i}">+ ${esc(x)}</button>`).join('')}</div>`:''}
  <button class="btn lime" style="width:100%;margin-top:18px" data-act="rshare">Mandar regras no WhatsApp</button>`;
}
function rulesTxt(){
  const s=sp(),t=S.tgt[S.sp],m=S.dur[S.sp]||0,house=S.house[S.sp]||[];
  const L=[`*Regras da resenha de ${s.n.toLowerCase()}*`,
    `• Partida: ${t?`até ${t} ${s.unit}${by2()?', vira de 2':''}`:'placar livre'}${m?`, ou ${m} min`:''}`,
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
  sheet.innerHTML=`<div role="dialog" aria-label="Lançar estatística"><h3>${esc(p.n)} ${s?`<span class="tag ${s}">${SIDE[s]}</span>`:''}</h3><p>${p.p?esc(p.p)+' · ':''}${stars(p.l)}${s?' · ponto aqui também conta no placar':''}</p><div class="grid2">${btns}<button class="btn dark" data-act="close">Fechar</button></div></div>`;
  sheet.classList.add('on');
}
function closeSheet(){sheet.classList.remove('on');sheet.innerHTML='';pending=null;sheetRefresh=null}
function openSheet(label,html){sheet.innerHTML=`<div role="dialog" aria-modal="true" aria-label="${label}">${html}</div>`;sheet.classList.add('on')}
const names=ids=>ids.length?ids.map(nm).join(', '):'ninguém';
function openEvForm(){
  openSheet('Novo jogo',`<h3>Novo jogo</h3><p>Fixo toda semana ou avulso. Depois é só marcar quem vai.</p><form class="evf" id="evf" data-rep="sem" data-pay="free">
    ${inGroup&&member()?`<p class="explain w">${convTxt(QF().group.nome,QF().group.membros.length)}</p>`:inGroup?`<label class="w">Grupo<select id="ef-grupo"><option value="${esc(QF().gid)}">${esc(QF().group.nome)}</option></select></label>
    <p class="explain w" id="ef-conv">${convTxt(QF().group.nome,QF().group.membros.length)}</p>`:'<p class="explain w">Esse jogo fica só neste aparelho. Pra convidar todo mundo de uma vez, crie um grupo em Galera › Grupo e backup.</p>'}
    <label class="w">Nome<input id="ef-n" required maxlength="32" placeholder="Ex.: Vôlei de terça"></label>
    <label>Esporte<select id="ef-sp">${Object.entries(SP).map(([k,v])=>`<option value="${k}" ${k===S.sp?'selected':''}>${v.n}</option>`).join('')}</select></label>
    <label>Repete<select id="ef-rep"><option value="sem">Toda semana</option><option value="uma">Uma vez</option></select></label>
    <label class="weekly">Dia<select id="ef-dow">${DOWL.map((d,i)=>`<option value="${i}" ${i===4?'selected':''}>${cap(d)}</option>`).join('')}</select></label>
    <label class="once">Data<input id="ef-date" inputmode="numeric" maxlength="10" placeholder="dd/mm/aaaa" value="${toDMY(today())}"></label>
    <label class="w">Local<input id="ef-loc" maxlength="40" placeholder="Ex.: Quadra da praça"></label>
    <label class="w">Endereço<input id="ef-addr" maxlength="90" placeholder="Rua, número, bairro ou ponto de referência" autocomplete="street-address"></label>
    <label>Começa${tsel('ef-t','19:00')}</label>
    <label>Termina${tsel('ef-f','21:00')}</label>
    <label>Limite de vagas <small>(vazio = sem limite)</small><input id="ef-v" type="number" min="2" max="99" placeholder="Sem limite" inputmode="numeric"></label>
    <label>Mínimo pra acontecer<input id="ef-min" type="number" min="2" max="60" value="8" inputmode="numeric"></label>
    <label class="w">Cobrança<select id="ef-pay"><option value="free">Sem custo (quadra pública ou já paga)</option><option value="per">Por jogo, cada um paga</option><option value="mensal">Mensalistas + avulsos</option></select></label>
    <label class="cpay">Avulso (R$)<input id="ef-val" inputmode="decimal" value="15,00"></label>
    <label class="cmen">Mensalidade (R$)<input id="ef-mval" inputmode="decimal" value="60,00"></label>
    <label>Desistir até<select id="ef-prazo"><option value="0">A hora do jogo</option><option value="2">2h antes</option><option value="6" selected>6h antes</option><option value="24">1 dia antes</option></select></label>
    <div class="acts"><button class="btn" type="button" data-act="close">Cancelar</button><button class="btn lime" type="submit">Criar jogo</button></div></form>`);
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
  openSheet('Convite',`<h3>Convidar pro ${esc(e.n)}</h3><p>${inGroup?'Quem é do grupo já vê esse jogo no app. Como o app não manda notificação, avise no WhatsApp.':'Manda no grupo do WhatsApp e depois marque aqui quem respondeu que vai.'}</p>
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
function openPair(){
  const opts=sel=>S.players.map(p=>`<option value="${p.id}" ${p.id===sel?'selected':''}>${esc(p.n)}</option>`).join('');
  openSheet('Regra de dupla',`<h3>Regra de dupla</h3><p>“Juntos” é respeitado só se não desequilibrar os times; “separados” vale sempre.</p>
  <form class="evf" id="prf"><label>Jogador<select id="pr-a">${opts(S.players[0].id)}</select></label><label>Com<select id="pr-b">${opts(S.players[1].id)}</select></label>
  <label class="w">Regra<select id="pr-t"><option value="j">Juntos se der</option><option value="s">Sempre separados</option></select></label>
  <div class="acts"><button class="btn" type="button" data-act="close">Cancelar</button><button class="btn lime" type="submit">Salvar regra</button></div></form>`);
}
function markState(e,id){return e.conf.includes(id)?'vai':e.wait.includes(id)?'espera':e.no.includes(id)?'nao':''}
function openMark(e){
  sheetRefresh=()=>{const e2=evById(e.id);if(e2&&sheet.classList.contains('on')){derive(e2);openMark(e2)}};
  const lab={vai:'Vai',espera:'Na espera',nao:'Não vai','':'Sem resposta'},keep=sheet.firstElementChild?sheet.firstElementChild.scrollTop:0;
  openSheet('Marcar presença',`<h3>Quem vai no ${esc(e.n)}?</h3><p>Toque pra alternar entre vai, não vai e sem resposta. ${e.vagas>0?`Lotou? Vai pra espera. ${e.conf.length} de ${e.vagas} confirmados.`:`${e.conf.length} confirmados, sem limite de vagas.`}</p>
  <form class="evf" id="vf" style="margin-bottom:10px"><input type="hidden" id="vf-e" value="${e.id}"><label class="w">Visitante (quem não é do grupo)<input id="vf-n" maxlength="24" placeholder="Nome do visitante" autocomplete="off"></label><div class="acts"><button class="btn lime" type="submit">Adicionar visitante</button></div></form>
  ${S.players.length?`<ul class="list ci">${[...S.players].filter(p=>!isV(p)||p.vev===e.id).sort(byName).map(p=>{const st=markState(e,p.id);return`<li><button class="mk ${st}" data-act="mk:${e.id}:${p.id}"><span>${esc(p.n)}</span><em>${lab[st]}</em></button></li>`}).join('')}</ul>`:'<p class="empty">Cadastre a galera na aba Galera primeiro.</p>'}
  <button class="btn dark" style="width:100%;margin-top:12px" data-act="close">Pronto</button>`);
  if(sheet.firstElementChild)sheet.firstElementChild.scrollTop=keep;
}
function openConfirm(title,txt,act,label){
  openSheet(title,`<h3>${title}</h3><p>${txt}</p><div class="grid2"><button class="btn" data-act="close">Cancelar</button><button class="btn dark" data-act="${act}">${label}</button></div>`);
}
function openPlayer(id){
  const p=id?P(id):{n:'',l:3,p:''};
  openSheet(id?'Editar jogador':'Novo jogador',`<h3>${id?'Editar jogador':'Novo jogador'}</h3><p>${id?'Nível e posição ajudam o sorteio a equilibrar os times.':'Entra na lista e já fica presente hoje, no fim da fila.'}</p>
  <form class="evf" id="pf"><input type="hidden" id="pf-id" value="${id||''}">
    <label class="w">${p.n0!==undefined?'Nome no cadastro':'Nome ou apelido'}<input id="pf-n" required maxlength="24" value="${esc(p.n0??p.n)}" autocomplete="off"></label>
    ${p.n0!==undefined?`<p class="explain w">Essa pessoa escolheu o apelido “${esc(p.n)}”, e é ele que aparece.</p>`:''}
    <label>Nível<select id="pf-l">${[1,2,3,4,5].map(n=>`<option value="${n}" ${n===p.l?'selected':''}>${stars(n)}</option>`).join('')}</select></label>
    <label>Posição<input id="pf-p" maxlength="20" value="${esc(p.p||'')}" placeholder="Coringa"></label>
    <label>Times mistos<select id="pf-g"><option value="">Não informar</option><option value="F" ${p.g==='F'?'selected':''}>Mulher</option><option value="M" ${p.g==='M'?'selected':''}>Homem</option></select></label>
    <label class="ck"><input type="checkbox" id="pf-m" ${p.mensal?'checked':''}> Mensalista</label>
    <label class="ck w"><input type="checkbox" id="pf-fx" ${p.fx?'checked':''}> Fixo: goleiro ou levantador (um em cada time)</label>
    <div class="acts"><button class="btn" type="button" data-act="close">Cancelar</button><button class="btn lime" type="submit">${id?'Salvar':'Adicionar'}</button></div></form>${id&&p.v?`<button class="btn" style="width:100%;margin-top:8px" data-act="vprom:${id}">Passar pra galera (deixa de ser visitante)</button>`:''}${id?removeButton(id):''}`);
}
function teamCard(s){const t=s==='a'?S.A:S.B,N=S.per;return`<div class="card ${s}"><h3>${SIDE[s]}</h3><p><span class="lvt">Nível ${avg(t)} · </span>${S.st[s]?S.st[s]+(S.st[s]>1?' seguidas':' seguida'):'sem vitória ainda'}${t.length<N&&S.Q.length?` · ${N-t.length>1?'faltam':'falta'} ${N-t.length}`:''}</p><ul class="list">${t.map(id=>`<li><span>${nm(id)}</span><span class="stars">${stars(P(id).l)}</span></li>`).join('')||'<li class="empty">vazio</li>'}</ul></div>`}
function openDrawChoice(){
  const n=S.present.length,vagas=2*S.per;
  openSheet('Quem entra no sorteio',`<h3>Quem entra no sorteio?</h3><p>São ${n} presentes pra ${vagas} vagas. ${n-vagas} ${n-vagas===1?'fica':'ficam'} esperando.</p>
  <button class="btn dark" style="width:100%" data-act="draw:todos">Todos os ${n} presentes</button>
  <button class="btn" style="width:100%;margin-top:8px" data-act="draw:primeiros">Só os ${vagas} que chegaram primeiro</button>
  <button class="btn" style="width:100%;margin-top:8px" data-act="close">Cancelar</button>`);
}
function openDrawn(modo){
  const fica=`${S.Q.length} ${S.Q.length===1?'fica':'ficam'} na fila`;
  openSheet('Times sorteados',`<h3>Times sorteados</h3><p>${S.Q.length?(modo==='todos'?`Sorteio entre todos. ${fica}: ${names(S.Q)}.`:`Entre os ${S.A.length+S.B.length} primeiros da lista. ${fica}.`):`Todo mundo joga: ${S.A.length} contra ${S.B.length}.`}</p><ul class="notes">${drawNotes().map(t=>`<li>${t}</li>`).join('')}</ul>
  <div class="teams" style="margin-bottom:12px">${teamCard('a')}${teamCard('b')}</div>
  <div class="grid2"><button class="btn" data-act="draw${modo?':'+modo:''}">Sortear de novo</button><button class="btn dark" data-act="tab:jogo">Bora jogar</button></div>`);
}
function openFinish(p){
  const res=placar(Math.max(p.sa,p.sb),Math.min(p.sa,p.sb),p.u),titulo=`${SIDE[p.w]} venceu ${res}`;
  if(p.noq)return openSheet('Fim de partida',`<h3>${titulo}</h3><p>Todo mundo está jogando. Como vai ser a próxima?</p>
  <div class="grid2"><button class="btn" data-act="finmix">Misturar times</button><button class="btn dark" data-act="finok">Revanche</button></div>
  <button class="btn" style="width:100%;margin-top:8px" data-act="close">Voltar sem salvar</button>`);
  const rows=p.both?`<div class="rr"><b>Campeão</b><span><span class="tag ${p.w}">${SIDE[p.w]}</span> chegou a ${S.max} vitórias seguidas: os dois times saem.</span></div>
    <div class="rr"><b>Novo ${SIDE.a}</b><span>${names(p.A)}</span></div><div class="rr"><b>Novo ${SIDE.b}</b><span>${names(p.B)}</span></div>`
    :`<div class="rr"><b>Fica</b><span><span class="tag ${p.w}">${SIDE[p.w]}</span> ${p.streak}ª vitória seguida</span></div>
    <div class="rr"><b>Saem</b><span>${names(p.out)}</span></div><div class="rr"><b>Entram</b><span>${names(p.inn)}</span></div>
    ${p.back.length?`<div class="rr"><b>Continuam</b><span>${names(p.back)} <small>(sorteio do ${SIDE[p.l]})</small></span></div>`:''}`;
  openSheet('Fim de partida',`<h3>${titulo}</h3><p>Confira o rodízio antes da próxima partida.</p><div class="rot2">${rows}<div class="rr"><b>Fila</b><span>${names(p.Q)}</span></div></div>
  <div class="grid2"><button class="btn" data-act="close">Voltar ao jogo</button><button class="btn dark" data-act="finok">Confirmar rodízio</button></div>`);
}

function openWinner(){
  openSheet('Terminar partida',`<h3>Quem venceu?</h3>
  <div class="grid2"><button class="btn win-a" data-act="fin:a">${SIDE.a}</button><button class="btn win-b" data-act="fin:b">${SIDE.b}</button></div>
  <button class="btn" style="width:100%;margin-top:8px" data-act="score">Anotar o placar${porSets()?' em sets':''}</button>
  <button class="btn" style="width:100%;margin-top:8px" data-act="close">Voltar ao jogo</button>`);
}
/* anotar o placar no fim: sets no vôlei e futevôlei, pontos ou gols nos outros */
const temSets=()=>S.sp==='volei'||S.sp==='futevolei';
const porSets=()=>temSets()&&!sc('a')&&!sc('b');
let draft=null;
function openScore(){
  if(!draft)draft={u:porSets()?'set':'',a:sc('a'),b:sc('b')};
  const row=k=>`<div class="srow"><span class="tag ${k}">${SIDE[k]}</span><span class="step"><button data-act="sst:${k}:-1" aria-label="Menos um para o ${SIDE[k]}">−</button><input id="sc-${k}" inputmode="numeric" maxlength="3" value="${draft[k]}" aria-label="Placar do ${SIDE[k]}"><button data-act="sst:${k}:1" aria-label="Mais um para o ${SIDE[k]}">+</button></span></div>`;
  const unit=draft.u==='set'?'sets':sp().unit;
  openSheet('Placar da partida',`<h3>Placar da partida</h3><p>Coloque quantos ${unit} cada time fez.</p>
  ${temSets()?`<div class="seg" style="margin-bottom:12px"><button class="${draft.u==='set'?'on':''}" data-act="su:set">Sets</button><button class="${draft.u==='set'?'':'on'}" data-act="su:pt">Pontos</button></div>`:''}
  ${row('a')}${row('b')}
  <div class="grid2" style="margin-top:12px"><button class="btn" data-act="close">Cancelar</button><button class="btn dark" id="sc-ok" data-act="sok"></button></div>`);
  scoreLabel();
}
function scoreLabel(){
  const ok=$('sc-ok'),{a,b,u}=draft;ok.disabled=a===b;
  ok.textContent=a===b?(a?'Empate não vale':'Salvar'):`Salvar: ${SIDE[a>b?'a':'b']} ${placar(Math.max(a,b),Math.min(a,b),u)}`;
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
const fullAddr=e=>e.addr?`${e.loc}, ${e.addr}`:e.loc;
const mapUrl=e=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(fullAddr(e).replace(' · ',', '));
function payTxt(e){return e.pay==='free'?'Sem custo':e.pay==='per'?brl(e.val)+' por pessoa':'Mensalistas '+brl(e.mval)+'/mês · avulso '+brl(e.val)}
function payOf(e,pid){
  if(e.pay==='free')return null;
  const p=P(pid);
  if(e.pay==='mensal'&&p.mensal)return p.mok?['mensal','Mensalista em dia','ok']:['atraso','Mensalidade atrasada','bad'];
  const st=(e.paid||{})[pid];
  return st==='ok'?['ok','Pago','ok']:st==='avisou'?['avisou','Avisou que pagou','warn']:['pend','Pendente','bad'];
}
const settled=(e,pid)=>{const x=payOf(e,pid);return !x||x[2]==='ok'};
function evStart(e){const d=nextDate(e),[h,m]=e.t.split(':').map(Number);d.setHours(h,m,0,0);return d}
function pastDeadline(e){return e.prazo>0&&Date.now()>evStart(e)-e.prazo*36e5}
function deadlineTxt(e){if(!e.prazo)return'Pode desistir até a hora do jogo';const d=new Date(evStart(e)-e.prazo*36e5);return`Dá pra desistir sem levar falta até ${DOW[d.getDay()]}, ${hrs(dd(d.getHours())+':'+dd(d.getMinutes()))}`}
/* Presença: cada resposta é um registro com horário; quem vai, espera e não vai saem dele.
   A chave é a ocorrência (jogo@data), então jogo semanal começa zerado toda semana. */
const occ=e=>e.id+'@'+ymd(nextDate(e));
function presOf(e){return (S.pres&&S.pres[occ(e)])||{}}
function derive(e){
  const L=Object.entries(presOf(e)).map(([pid,v])=>({pid:+pid,s:v.s,at:v.at||0})).filter(x=>S.players.some(p=>p.id===x.pid)).sort((a,b)=>a.at-b.at);
  const vai=L.filter(x=>x.s==='vai').map(x=>x.pid);
  const lim=e.vagas>0?e.vagas:1e9;
  let conf=vai.slice(0,lim);
  if(e.pay==='mensal'&&vai.length>lim){const keep=new Set([...vai.filter(id=>P(id).mensal),...vai.filter(id=>!P(id).mensal)].slice(0,lim));conf=vai.filter(id=>keep.has(id))}
  e.conf=conf;e.wait=vai.filter(id=>!conf.includes(id));e.no=L.filter(x=>x.s==='nao').map(x=>x.pid);
}
function setPres(e,pid,st,late){
  const k=occ(e);S.pres=S.pres||{};const r=S.pres[k]=S.pres[k]||{};
  if(!st)delete r[pid];else r[pid]={s:st,at:Date.now(),...(late?{late:true}:{})};
  if(!Object.keys(r).length)delete S.pres[k];
  if(window.QF_CLOUD)QF_CLOUD.pres(k,pid,st?r[pid]:null);
}
/* furos: os do check-in (no cadastro) + desistências depois do prazo (nas respostas) */
function furosOf(pid){let n=P(pid).furos||0;for(const k in (S.pres||{})){const v=S.pres[k][pid];if(v&&v.late)n++}return n}
function gcal(e){
  const d=nextDate(e),ds=ymd(d).replace(/-/g,''),tt=x=>x.replace(':','')+'00';
  const q=new URLSearchParams({action:'TEMPLATE',text:e.n,dates:`${ds}T${tt(e.t)}/${ds}T${tt(e.f)}`,location:fullAddr(e).replace(' · ',', '),details:`${SP[e.sp].n}${e.vagas>0?' · '+e.vagas+' vagas':''}${e.val?' · '+brl(e.val)+' por pessoa':''}. Confirme presença no Quem Fica.`});
  if(e.rep)q.set('recur','RRULE:FREQ=WEEKLY');
  return'https://calendar.google.com/calendar/render?'+q.toString();
}
function inviteTxt(e){return`Bora pro ${e.n}! ${whenTxt(e)}, ${e.loc}${e.addr?' ('+e.addr+')':''}. ${e.vagas>0?(e.vagas-e.conf.length>0?'Faltam '+(e.vagas-e.conf.length)+' vagas':'Lotado, entra na lista de espera'):(e.conf.length?'Já tem '+e.conf.length+' confirmados, vem também':'Bora confirmar')}. ${e.pay==='free'?'Sem custo.':payTxt(e)+'.'} ${deadlineTxt(e)}. ${inGroup&&ready()?'Confirme no app: '+QF().inviteUrl()+'&j='+e.id:'Responde aqui se vai!'}`}
function meRow(e){
  const pid=QF().myPid();if(!pid)return`<button class="btn" data-act="pickme">Entrar na lista pra confirmar</button>`;
  const st=markState(e,pid);
  return`<div class="evb"><button class="btn ${st==='vai'||st==='espera'?'lime':''}" data-act="me:${e.id}:vai">${st==='vai'?'Vou ✓':st==='espera'?'Na espera':'Vou'}</button><button class="btn ${st==='nao'?'dark':''}" data-act="me:${e.id}:nao">${st==='nao'?'Não vou ✓':'Não vou'}</button></div>`;
}
function ecard(e,open){
  const d=nextDate(e),c=e.conf.length,pct=Math.min(100,c/(e.vagas>0?e.vagas:Math.max(e.min,c,1))*100);
  return`<div class="ecard"><button class="ehead" ${open?'':`data-act="evo:${e.id}"`}><span class="evd"><b>${DOW[d.getDay()].toUpperCase()}</b>${d.getDate()}</span><span><b>${esc(e.n)}</b><small>${esc(whenTxt(e))} · ${esc(e.loc)}</small></span><span class="tag q">${SP[e.sp].n}</span></button>
  <div class="evbar"><i style="width:${pct.toFixed(0)}%"></i></div>
  <div class="evv"><span>${e.vagas>0?`${c} de ${e.vagas} confirmados`:`${c} confirmados`}</span><span class="${c<e.min?'warnt':'okt'}">${c<e.min?`faltam ${e.min-c} pro mínimo`:'jogo garantido'}</span></div>
  ${e.pay==='free'?'':`<div class="evv"><span>${payTxt(e)}</span><span>${e.conf.filter(x=>settled(e,x)).length} de ${c} pagos</span></div>`}
  ${ready()?meRow(e):''}${member()?'':`<div class="evb"><button class="btn" data-act="mark:${e.id}">${ready()?'Marcar por alguém':'Marcar presença'}</button><button class="btn" data-act="evinv:${e.id}">Convidar a galera</button></div>`}
  ${e.wait.length?`<small class="evw">${e.wait.length} na lista de espera</small>`:''}</div>`;
}
function vAgenda(){
  const e=S.evOpen&&evById(S.evOpen);
  if(e){
    const chip=id=>{const x=payOf(e,id);return x?`<button class="pchip ${x[2]}" data-act="paytog:${e.id}:${id}" title="Toque pra marcar como pago">${x[1]}</button>`:''};
    const lst=(ids,num,pay)=>ids.length?`<ol class="olist" ${num?'':'style="list-style:none;padding-left:0"'}>${ids.map(id=>`<li><span>${nm(id)}${P(id).mensal&&e.pay==='mensal'?' <span class="tag q">mensalista</span>':''}${furosOf(id)?` <span class="furo">${furosOf(id)} falta${furosOf(id)>1?'s':''}</span>`:''}</span>${pay?chip(id):`<span class="stars">${stars(P(id).l)}</span>`}</li>`).join('')}</ol>`:'<p class="empty">Ninguém.</p>';
    return`<div class="row" style="justify-content:space-between;margin-bottom:10px"><button class="btn sm" data-act="evback">← Agenda</button>${visitor()?'<button class="btn sm" data-act="nick">Meu nome</button>':''}</div>
    ${ecard(e,true)}
    <button class="btn dark adm" style="width:100%;margin-top:10px" data-act="evstart:${e.id}">Fazer a chamada e começar o jogo</button>
    <h2>Confirmados <small>${e.conf.length}</small></h2>${lst(e.conf,1,e.pay!=='free')}
    ${e.wait.length?`<h2>Lista de espera <small>${e.wait.length}</small></h2>${lst(e.wait,1)}`:''}
    ${e.no.length?`<h2>Não vão <small>${e.no.length}</small></h2>${lst(e.no,0)}`:''}
    ${inGroup?(()=>{const sem=S.players.filter(p=>!markState(e,p.id)).sort(byName).map(p=>p.id);return sem.length?`<h2>Sem resposta <small>${sem.length}</small></h2>${lst(sem,0)}`:''})():''}
    <details class="more"><summary>Local, regras e mais</summary>
    <div class="addr"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg><span><b>${esc(e.loc)}</b>${e.addr?esc(e.addr):'Sem endereço cadastrado'}</span><a target="_blank" rel="noopener" class="btn sm" href="${esc(mapUrl(e))}">Abrir no mapa</a></div>
    <a target="_blank" rel="noopener" class="btn linkb" style="margin-top:10px" href="${esc(gcal(e))}">Adicionar ao Google Agenda</a>
    <div class="rulesbox"><span>${deadlineTxt(e)}. Depois disso conta como falta.</span><span>Mínimo de ${e.min} pra acontecer.</span>${e.pay==='mensal'?'<span>Quando lota, mensalista tem prioridade na vaga.</span>':''}</div>
    <button class="btn adm" style="width:100%;margin-top:12px" data-act="evdel:${e.id}">Excluir este jogo</button>
    </details>`;
  }
  const t0=new Date();t0.setHours(0,0,0,0);
  const all=S.evs.filter(e=>!visitor()||e.id===QF().myGame()).sort((a,b)=>nextDate(a)-nextDate(b)),evs=all.filter(e=>e.rep||nextDate(e)>=t0),past=all.filter(e=>!e.rep&&nextDate(e)<t0).reverse();
  return`${joinNote()}${installNote()}${S.toast?`<div class="note"><span>${S.toast}</span><button class="btn sm" data-act="toast">Ok</button></div>`:''}
  <h2 style="margin-top:0">Próximos jogos <small>${visitor()?'':'<button class="btn sm dark" data-act="evnew">+ Novo jogo</button>'}${visitor()?'<button class="btn sm" data-act="nick">Meu nome</button>':''}</small></h2>
  <div class="list" style="display:grid;gap:10px">${evs.map(e=>ecard(e,false)).join('')||(member()?'<p class="empty">Nenhum jogo marcado ainda. Quando marcarem, aparece aqui.</p>':S.players.length?(past.length?'<p class="empty">Nenhum jogo marcado. Crie o próximo.</p>':'<p class="empty">Nenhum jogo marcado. Crie o primeiro.</p>'):'<div class="note"><span>Comece cadastrando a galera na aba Galera, depois crie o primeiro jogo aqui.'+(inGroup?'':' Quer ver como fica? Galera › Grupo e backup › Carregar exemplo.')+'</span></div>')}</div>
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
  const miss=e.conf.filter(x=>!came.includes(x));
  miss.forEach(id=>{P(id).furos=(P(id).furos||0)+1});
  S.sp=e.sp;S.stat=SP[e.sp].stats[0][0];
  S.present=[...came];S.A=[];S.B=[];S.Q=[...came];S.st={a:0,b:0};S.dia=today();newMatch();
  S.toast=`${came.length} de “${esc(e.n)}” chegaram e estão na fila, na ordem em que confirmaram.`+(miss.length?` Falta anotada: ${miss.map(nm).join(', ')}.`:'')+' Chegou mais alguém? Cadastre aqui; depois é sortear.';
  S.evOpen=null;S.tab='galera';galeraSub=false;
}

function render(){
  const gate=gated();
  $('app').classList.toggle('gate',gate);document.body.classList.toggle('member',member());document.body.classList.toggle('visitor',visitor());document.body.classList.toggle('noscore',ready()&&!canScore());
  if(visitor()&&S.tab==='galera')S.tab='agenda';
  if(gate){$('view').innerHTML=vGate();$('sports').innerHTML='';return}
  S.evs.forEach(derive);
  $('sports').innerHTML=Object.entries(SP).map(([k,v])=>`<button class="chip ${S.sp===k?'on':''}" role="tab" aria-selected="${S.sp===k}" data-act="sport:${k}">${v.n}</button>`).join('');
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.act==='tab:'+S.tab));
  $('app').classList.toggle('nosp',S.tab==='agenda'||S.tab==='galera');
  $('view').innerHTML={jogo:vJogo,times:vTimes,galera:vGalera,stats:vStats,agenda:vAgenda,regras:vRegras}[S.tab]();
  lastSide=null;
}

document.addEventListener('click',ev=>{
  const el=ev.target.closest('[data-act]');
  if(!el){if(ev.target===sheet)closeSheet();return}
  const [a,x,y,z]=el.dataset.act.split(':');
  const N=S.per;
  if(ready()&&SCORE.includes(a)&&!canScore()){S.toast=QF().group.marcador?'Outra pessoa está marcando o placar. Toque em “Eu marco” pra assumir.':'Toque em “Eu marco o placar” pra marcar.';closeSheet();render();return}
  if(member()&&!SCORE.includes(a)&&!'evnew tab evo evback close toast sport sf stat evinv evcopy rshare rcopy install noinstall me pickme pickpid addme nick signin signout uselocal gocloud join nojoin grps grp newgrp leave leaveok reload copylink grupo gback marcar joinjogo vnew vprom'.split(' ').includes(a)){S.toast='Só quem organiza pode mudar isso.';closeSheet();render();return}
  switch(a){
    case'signin':QF().signIn();return;
    case'signout':QF().signOut();return;
    case'uselocal':{ // sair da tela de conta/grupo e ficar na Agenda
      askAccount(false);invited=false;sessionStorage.removeItem(JOGO);history.replaceState(history.state,'',location.pathname+(EMU?'?emu':''));
      const C=QF();if(C&&C.status==='noGroup'&&C.grupos&&C.grupos.length){C.switchGroup(C.grupos[0]);return}
      if(inGroup||!C||C.status!=='signedOut')useDevice();
      S.tab='agenda';closeSheet();render();return}
    case'gocloud':askAccount(true);render();return;
    case'reload':location.reload();return;
    case'join':el.disabled=true;QF().join({nome:(($('vn')||{}).value||'').trim()});return;
    case'marcar':QF().takeScore().then(()=>{S.toast='Agora é você que marca o placar.';render()}).catch(e=>{console.error(e);S.toast='Não deu pra assumir o placar. Confira a internet.';render()});return;
    case'vprom':{const p=P(+x);if(!p)return;const u=ownerOfPid(p.id);delete p.v;delete p.vev;delete p.d;if(u&&QF().promote)QF().promote(u).catch(console.error);closeSheet();S.toast=esc(p.n)+' agora é da galera.';save();render();return}
    case'joinjogo':el.disabled=true;QF().join({visitante:true,jogo:sessionStorage.getItem(JOGO)||'',d:today(),nome:(($('vn')||{}).value||'').trim()});return;
    case'nojoin':sessionStorage.removeItem(JOGO);QF().declineInvite();return;
    case'grps':{const C=QF(),gs=C.grupos||[];openSheet('Meus grupos',`<h3>Meus grupos</h3><ul class="list ci">${gs.map(g=>`<li><button class="mk ${g===C.gid?'vai':''}" data-act="grp:${g}"><span>${esc((C.nomes||{})[g]||'Grupo')}</span><em>${g===C.gid?'Aberto':''}</em></button></li>`).join('')}</ul><button class="btn dark" style="width:100%;margin-top:12px" data-act="newgrp">Criar outro grupo</button><button class="btn" style="width:100%;margin-top:8px" data-act="close">Fechar</button>`);return}
    case'grp':closeSheet();if(x!==QF().gid){askedPick=false;QF().switchGroup(x)}return;
    case'newgrp':closeSheet();askAccount(true);QF().newGroupScreen();render();return;
    case'leave':openConfirm('Sair do grupo?','Você deixa de ver os jogos desse grupo. Pra voltar, precisa de um convite novo.','leaveok','Sair');return;
    case'leaveok':closeSheet();QF().leave();return;
    case'copylink':try{navigator.clipboard.writeText(QF().inviteUrl()).catch(()=>{})}catch(err){}el.textContent='Copiado ✓';return;
    case'newinv':openConfirm('Trocar o link de convite?','O link antigo para de funcionar. Quem já está no grupo continua.','newinvok','Trocar');return;
    case'newinvok':closeSheet();QF().newInvite().then(()=>{S.toast='Link novo criado. Mande de novo no grupo.';render()});return;
    case'pickme':openPickMe();return;
    case'pickpid':closeSheet();QF().pickPid(+x).then(()=>{S.toast=`Pronto: você é ${P(+x).n} na lista.`;render()});return;
    case'addme':{closeSheet();const C=QF();
      if(!C.isAdmin()){joinList();return}
      const nid=S.nid++;S.players.push({id:nid,n:C.user.nome.slice(0,24),l:3,p:'',g:'',fx:false,mensal:false,mok:true,furos:0});save();C.pickPid(nid);S.toast='Você entrou na lista de jogadores.';break}
    case'memb':openMember(x);return;
    case'nick':openNick();return;
    case'admin':closeSheet();QF().setAdmin(x,y==='1');return;
    case'kick':openKick(x);return;
    case'kickok':{closeSheet();const m=QF().group.perfis[x]||{},nome=esc(nomeDe(m));
      if(y==='1'&&m.pid){delPlayer(m.pid);save()}
      S.toast=`${nome} saiu do grupo.`;render();
      QF().removeMember(x).catch(e=>{console.error(e);S.toast='Não deu pra tirar do grupo. Confira a internet e tente de novo.';render()});return}
    case'delp':openConfirm('Tirar da lista?',`${nm(+x)} sai da lista, dos times e das presenças. O histórico das partidas continua.`,'delpok:'+x,'Tirar');return;
    case'delpok':{closeSheet();const id=+x,nome=nm(id);const u=ownerOfPid(id);if(u&&u===QF().user.uid)QF().pickPid(null);delPlayer(id);S.toast=`${nome} saiu da lista.`;break}
    case'me':{const e=evById(x),pid=QF().myPid();if(!e||!pid)break;derive(e);const cur=markState(e,pid);
      if(y==='vai'){if(cur==='vai'||cur==='espera')break;setPres(e,pid,'vai')}
      else{if(cur==='nao')break;const late=cur==='vai'&&pastDeadline(e);if(late)S.toast='Você desistiu depois do prazo: conta como falta.';setPres(e,pid,'nao',late)}
      break}
    case'tab':closeSheet();galeraSub=false;if(x!==S.tab)S.toast='';S.tab=x;if(x==='agenda')S.evOpen=null;$('view').scrollTop=0;break;
    case'evo':S.evOpen=x;$('view').scrollTop=0;break;
    case'evback':S.evOpen=null;break;
    case'evnew':openEvForm();return;
    case'newp':openPlayer(0);return;
    case'editp':openPlayer(+x);return;
    case'finok':closeSheet();if(plan){applyPlan(plan);plan=null}break;
    case'evcopy':{const e=evById(x);try{navigator.clipboard.writeText(inviteTxt(e)).catch(()=>{})}catch(err){}el.textContent='Copiado ✓';return}
    case'evdelok':closeSheet();S.evs=S.evs.filter(e=>e.id!==x);for(const k in (S.pres||{}))if(k.startsWith(x+'@'))delete S.pres[k];S.evOpen=null;break;
    case'paytog':{const e=evById(x),id=+y;if(!e)break;const st=payOf(e,id);if(!st)break;if(st[0]==='atraso')P(id).mok=true;else if(st[0]!=='mensal'){e.paid=e.paid||{};e.paid[id]=st[0]==='ok'?'':'ok'}break}
    case'ci':{const e=evById(x),id=+y;ciOff=ciOff.includes(id)?ciOff.filter(v=>v!==id):[...ciOff,id];if(e)openCheckin(e);return}
    case'ciok':{closeSheet();const e=evById(x);if(e)startEv(e,[...e.conf,...e.wait].filter(v=>!ciOff.includes(v)));ciOff=[];break}
    case'mix':S.mix=x==='1';break;
    case'install':if(installEv){installEv.prompt();installEv.userChoice.finally(()=>{installEv=null;render()})}return;
    case'noinstall':S.noInstall=true;break;
    case'backup':exportBackup();return;
    case'restore':$('restore').click();return;
    case'restoreok':closeSheet();if(pendingRestore){S=pendingRestore;pendingRestore=null;migrate();S.toast='Backup restaurado.'}break;
    case'by2':S.by2[S.sp]=x==='1';break;
    case'dur':S.dur[S.sp]=Math.min(90,Math.max(0,(S.dur[S.sp]||0)+ +x));if(!S.clk.run)S.clk={left:durS(),run:false,at:0};break;
    case'hadd':{const h=S.house[S.sp]=S.house[S.sp]||[];const sg=(HOUSE[S.sp]||[]).filter(r=>!h.includes(r));if(sg[+x])h.push(sg[+x]);break}
    case'hdel':(S.house[S.sp]||[]).splice(+x,1);break;
    case'rshare':openRules();return;
    case'rcopy':try{navigator.clipboard.writeText(rulesTxt()).catch(()=>{})}catch(err){}el.textContent='Copiado ✓';return;
    case'pairnew':openPair();return;
    case'pairdel':S.pairs.splice(+x,1);break;
    case'evinv':{const e=evById(x);if(e)openInvite(e);return}
    case'evdel':{const e=evById(x);if(e)openConfirm('Excluir jogo?',`“${esc(e.n)}” sai da agenda de todo mundo e as confirmações somem.`,'evdelok:'+x,'Excluir');return}
    case'evstart':{const e=evById(x);if(e){ciOff=[...e.wait];openCheckin(e)}return}
    case'sport':if(S.sp!==x){S.sp=x;newMatch();S.stat=SP[x].stats[0][0]}break;
    case'add':addScore(x,+y);return;
    case'minus':{const l=S.ev.filter(e=>e.m===S.m&&e.sc&&e.side===x).pop();if(l)S.ev=S.ev.filter(e=>e!==l);break}
    case'who':{const e=S.ev.find(e=>e.id===pending);if(e)e.pid=+x;closeSheet();break}
    case'close':closeSheet();break;
    case'pl':openPl(+x);return;
    case'st':addStat(+x,y,+z);return;
    case'undo':S.ev.pop();break;
    case'fin':finish(x);return;
    case'finq':openWinner();return;
    case'grupo':galeraSub=true;S.toast='';$('view').scrollTop=0;break;
    case'gback':galeraSub=false;S.toast='';$('view').scrollTop=0;break;
    case'score':draft=null;openScore();return;
    case'su':draft={u:x==='set'?'set':'',a:0,b:0};openScore();return;
    case'sst':setDraft(x,draft[x]+ +y);return;
    case'sok':{const{a,b,u}=draft;if(a===b)return;plan=makePlan(a>b?'a':'b');Object.assign(plan,{sa:a,sb:b,u});openFinish(plan);return}
    case'finmix':closeSheet();if(plan){const antes=[...plan.A];[plan.A,plan.B]=mixTeams([...plan.A,...plan.B],antes);plan.st={a:0,b:0};plan.msg='Times misturados. Bora pra próxima.';applyPlan(plan);plan=null}break;
    case'size':setSize(+x);break;
    case'toast':S.toast='';break;
    case'clk':{const c=S.clk;if(c.run){c.left=clockLeft();c.run=false}else{c.at=Date.now();c.run=true}break}
    case'clkr':S.clk={left:durS(),run:false,at:0};break;
    case'pres':togglePres(+x);return;
    case'draw':{if(!x&&S.present.length>2*N){openDrawChoice();return}
      const todos=x==='todos',ids=(todos?shuffle(S.present):S.present).slice(0,2*N),[p,q]=balance(ids,N);
      S.A=p;S.B=q;S.Q=S.present.filter(v=>!ids.includes(v));S.st={a:0,b:0};newMatch();S.toast='';closeSheet();save();render();openDrawn(x);return}
    case'fill':['A','B'].forEach(k=>{while(S[k].length<N&&S.Q.length)S[k].push(S.Q.shift())});break;
    case'rule':S.rule=x;break;
    case'per':setSize(N+ +x);break;
    case'max':S.max=Math.min(9,Math.max(0,S.max+ +x));break;
    case'tgt':S.tgt[S.sp]=Math.max(0,S.tgt[S.sp]+ +x);break;
    case'sf':S.sf=x;break;
    case'stat':S.stat=x;break;
    case'demo':openConfirm('Carregar dados de exemplo?','Troca o que está no app por um exemplo inventado: 6 jogadores e um vôlei na areia hoje, das 18h20 às 20h.','demook','Carregar');return;
    case'demook':closeSheet();S=exemplo();migrate();break;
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
document.addEventListener('submit',ev=>{
  if(ev.target.id==='gf'){ev.preventDefault();const n=$('gf-n').value.trim();if(!n)return;let base=emptyState();
    if($('gf-imp')&&$('gf-imp').checked){const L=load();if(L){const keep=S;S=L;migrate();base=S;S=keep}}
    ev.target.querySelector('[type=submit]').disabled=true;QF().createGroup(n,base).catch(e=>{console.error(e);S.toast='Não deu pra criar o grupo. Tente de novo.';render()});return}
  if(ev.target.id==='mf'){ev.preventDefault();const u=$('mf-u').value,pid=+$('mf-p').value||null;closeSheet();QF().linkPid(u,pid);return}
  if(ev.target.id==='nk'){ev.preventDefault();saveNick($('nk-n').value.trim().slice(0,24));return}
  if(member()&&ev.target.id!=='evf'){ev.preventDefault();closeSheet();S.toast='Só quem organiza pode mudar isso.';render();return}
  if(ev.target.id==='evf'){
    ev.preventDefault();const g=id=>$(id).value.trim(),rep=g('ef-rep')==='sem';
    const di=$('ef-date');if(!rep&&!parseDMY(di.value)){di.setCustomValidity('Data no formato dd/mm/aaaa');di.reportValidity();di.addEventListener('input',()=>di.setCustomValidity(''),{once:true});return}
    const e={id:'e'+Date.now(),n:g('ef-n')||'Jogo',sp:g('ef-sp'),rep,dow:+g('ef-dow'),date:parseDMY(g('ef-date'))||today(),t:g('ef-t')||'19:00',f:g('ef-f')||'21:00',loc:g('ef-loc')||'Quadra',addr:g('ef-addr'),vagas:+g('ef-v')>0?Math.max(2,+g('ef-v')):0,pay:g('ef-pay'),val:parseMoney(g('ef-val')),mval:parseMoney(g('ef-mval')),prazo:+g('ef-prazo'),min:Math.max(2,+g('ef-min')||8),paid:{}};
    if(e.pay==='free')e.val=0;
    const gid=inGroup&&$('ef-grupo')?$('ef-grupo').value:'';
    if(gid&&gid!==QF().gid){ // jogo em outro grupo meu: grava lá e abre aquele grupo
      const g=myGroups.find(g=>g.gid===gid)||{nome:'escolhido'};ev.target.querySelector('[type=submit]').disabled=true;
      QF().addEventTo(gid,e).then(()=>{closeSheet();S.tab='agenda';S.evOpen=null;S.toast=`Jogo criado no grupo ${esc(g.nome)}. Todo mundo de lá já está convidado.`;askedPick=false;QF().switchGroup(gid)})
        .catch(err=>{console.error(err);closeSheet();S.toast='Não deu pra criar o jogo nesse grupo. Confira a internet e tente de novo.';render()});
      return;
    }
    if(member()){ // quem só joga também cria jogo: entra no fim da lista do grupo
      e.by=QF().user.uid;ev.target.querySelector('[type=submit]').disabled=true;
      QF().addEvent(e).then(()=>{closeSheet();S.tab='agenda';S.evOpen=e.id;S.toast='Jogo criado. Mande o convite pra galera.';render()})
        .catch(err=>{console.error(err);closeSheet();S.toast='Não deu pra criar o jogo. Confira a internet e tente de novo.';render()});
      return;
    }
    S.evs.push(e);closeSheet();S.evOpen=e.id;S.tab='agenda';save();render();return;
  }
  if(ev.target.id==='hf'){ev.preventDefault();const v=$('hf-t').value.trim();if(v)(S.house[S.sp]=S.house[S.sp]||[]).push(v);save();render();return}
  if(ev.target.id==='prf'){ev.preventDefault();const a=+$('pr-a').value,b=+$('pr-b').value,t=$('pr-t').value;closeSheet();if(a!==b){S.pairs=S.pairs||[];S.pairs.push({a,b,t})}save();render();return}
  if(ev.target.id==='vf'){ev.preventDefault();
    const n=$('vf-n').value.trim(),e=evById($('vf-e').value);if(!n||!e)return;
    const nid=S.nid++;S.players.push({id:nid,n,l:3,p:'',g:'',fx:false,mensal:false,mok:true,furos:0,v:true,vev:e.id,d:today()});
    derive(e);setPres(e,nid,'vai');save();openMark(evById(e.id));return}
  if(ev.target.id!=='pf')return;ev.preventDefault();
  const n=$('pf-n').value.trim();if(!n)return;
  const id=+$('pf-id').value,l=+$('pf-l').value,pos=$('pf-p').value.trim(),ex={g:$('pf-g').value,mensal:$('pf-m').checked,fx:$('pf-fx').checked};
  closeSheet();
  if(id){const j=P(id);Object.assign(j,j.n0!==undefined?{n0:n}:{n},{l,p:pos},ex);save();render()}
  else{const nid=S.nid++;S.players.push({id:nid,n,l,p:pos,mok:true,furos:0,...ex});S.toast=`${esc(n)} entrou na lista e está presente hoje.`;togglePres(nid)}
});
document.addEventListener('input',ev=>{
  const m=/^sc-([ab])$/.exec(ev.target.id);if(m){setDraft(m[1],parseInt(ev.target.value.replace(/\D/g,''),10)||0);return}
  if(ev.target.id==='ef-date'){const d=ev.target.value.replace(/\D/g,'').slice(0,8);ev.target.value=d.length>4?d.slice(0,2)+'/'+d.slice(2,4)+'/'+d.slice(4):d.length>2?d.slice(0,2)+'/'+d.slice(2):d}
});
document.addEventListener('change',ev=>{if(ev.target.id==='tsize'){if(member())return;setSize(+ev.target.value);save();render();return}if(ev.target.id==='ef-grupo'){const g=myGroups.find(g=>g.gid===ev.target.value);if(g)$('ef-conv').innerHTML=convTxt(g.nome,g.pessoas)}if(ev.target.id==='ef-rep')$('evf').dataset.rep=ev.target.value;if(ev.target.id==='ef-pay')$('evf').dataset.pay=ev.target.value});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
setInterval(()=>{const c=$('clk');if(c&&S.clk.run){c.textContent=fmt(clockLeft());if(clockLeft()<=0){S.clk.left=0;S.clk.run=false;save();render()}}},250);


document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S&&(!inGroup||ready())&&autoDia()){save();render()}});
function start(){
  S=load()||emptyState();S.tab='agenda';S.evOpen=null;
  migrate();if(!inGroup&&autoDia())save();
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/sw.js').catch(()=>{});
  const dt=new Date();$('day').textContent=cap(DOW[dt.getDay()])+', '+dt.getDate()+' de '+MES[dt.getMonth()];
  render();
}
function migrate(){
  S.toast='';
  if(!S.evs){S.evs=[];S.evOpen=null}
  S.evs.forEach(e=>{if(e.addr===undefined)e.addr='';if(!e.pay){e.pay=e.val?'per':'free';e.mval=e.mval||0;e.prazo=e.prazo??6;e.min=e.min||Math.min(8,e.vagas||8);e.paid=e.paid||{}}});
  if(!S.pairs)S.pairs=[];if(S.mix===undefined)S.mix=false;
  if(!S.dur)S.dur={volei:0,futebol:10,basquete:0,futevolei:0};if(!S.by2)S.by2={volei:true,futebol:false,basquete:false,futevolei:true};if(!S.house)S.house={};
  S.players.forEach(p=>{if(p.furos===undefined){p.furos=0;p.mok=true}});
  if(!S.pres){S.pres={};const t=Date.now()-1e6;S.evs.forEach(e=>{const r={};let i=0;(e.conf||[]).concat(e.wait||[]).forEach(id=>{r[id]={s:'vai',at:t+i++}});(e.no||[]).forEach(id=>{r[id]={s:'nao',at:t+i++}});if(i)S.pres[occ(e)]=r;delete e.conf;delete e.wait;delete e.no})}
  S.evs.forEach(derive);
}
/* Voltar do Android e do navegador: fecha o modal, sai do jogo aberto, volta pra Agenda; na Agenda deixa sair. */
history.replaceState({qf:0},'');history.pushState({qf:1},'');
window.addEventListener('popstate',()=>{
  if(sheet.classList.contains('on'))closeSheet();
  else if(S.tab==='agenda'&&S.evOpen){S.evOpen=null;save();render()}
  else if(S.tab==='galera'&&galeraSub){galeraSub=false;$('view').scrollTop=0;render()}
  else if(S.tab!=='agenda'){S.tab='agenda';$('view').scrollTop=0;save();render()}
  else return;
  history.pushState({qf:1},'');
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
start();
}
