import sys,re
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def r(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(s.count(a),a[:90])
    s=s.replace(a,b)
def cut(a,b,new=''):
    global s
    i=s.index(a);j=s.index(b,i)+len(b)
    s=s[:i]+new+s[j:]
# head
r('<meta name="viewport" content="width=device-width, initial-scale=1">','<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">')
r('<title>Quem Fica app</title>','<title>Quem Fica</title>')
s=re.sub(r'<meta name="claude:search"[^>]*>\n','',s)
fonts=''.join(f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{w};font-display:swap;src:url(fonts/{f}-latin-{w}-normal.woff2) format('woff2')}}\n" for fam,f,ws in [('Barlow','barlow',[400,500,600,700]),('Barlow Condensed','barlow-condensed',[600,700,800])] for w in ws)
r('<link rel="preconnect" href="https://fonts.googleapis.com">\n','')
s=re.sub(r'<link href="https://fonts.googleapis.com[^>]*>\n','',s)
r('<style>\n','<style>\n'+fonts,1)
# layout: full-screen app
s=re.sub(r'^\.wrap\{.*\n','',s,flags=re.M)
s=re.sub(r'^\.app\{.*\n','.app{height:100%;background:var(--app);display:grid;grid-template-rows:auto minmax(0,1fr) auto;overflow:hidden;position:relative}\n',s,flags=re.M)
s=re.sub(r'^@media\(max-width:960px\).*\n','',s,flags=re.M)
s=re.sub(r'^@media\(max-width:600px\)\{\.wrap.*\n','',s,flags=re.M)
r('html,body{margin:0}','html,body{margin:0;height:100%;overscroll-behavior:none}')
r('body{background:var(--court);','body{background:var(--app);-webkit-tap-highlight-color:transparent;user-select:none;')
r('.top{padding:14px 16px 8px;','.top{padding:calc(12px + max(env(safe-area-inset-top,0px),var(--safe-area-inset-top,0px))) 16px 8px;')
r('padding-bottom:env(safe-area-inset-bottom,0)}','padding-bottom:max(env(safe-area-inset-bottom,0px),var(--safe-area-inset-bottom,0px))}')
r('.sheet>div{background','input,select,textarea{user-select:text}\n.sheet>div{background')
s=s.replace('padding:16px 16px 22px;max-height:90%','padding:16px 16px calc(22px + max(env(safe-area-inset-bottom,0px),var(--safe-area-inset-bottom,0px)));max-height:90%')
# body: drop court svg, wrap, concept article, demo bar
s=re.sub(r'<svg class="lines".*?</svg>\n','',s,flags=re.S)
r('<main class="wrap">\n','')
cut('  <article class="idea">','</article>\n')
r('</main>\n','')
s=re.sub(r'    <div class="demo" id="demo".*?\n','',s)
r('<span class="row"><span id="day"></span><button class="chip demo-btn" data-act="drun">▶ Demo</button></span>','<span id="day"></span>')
# sample/empty
r(",['Você',3,'Coringa']]","]")
r("me:17,","")
r("function sample(){","function emptyState(){const s=sample();Object.assign(s,{players:[],present:[],A:[],B:[],Q:[],st:{a:0,b:0},m:1,ev:[],h:[],evs:[],pairs:[],mix:false,tab:'agenda',toast:'',nid:1,eid:1});return s}\nfunction sample(){")
r("tab:'jogo',sf:'hoje'","tab:'agenda',sf:'hoje'")
# agenda card: organizer actions
s=re.sub(r'  <div class="evb"><button class="btn \$\{m===.*?</div>\n','  <div class="evb"><button class="btn" data-act="mark:${e.id}">Marcar presença</button><button class="btn" data-act="evinv:${e.id}">Convidar</button></div>\n',s)
r("    const my=payOf(e,S.me),iAmIn=e.conf.includes(S.me);\n","")
s=re.sub(r"    \$\{iAmIn&&my&&my\[2\]!=='ok'.*\n","",s)
r('<button class="btn sm" data-act="evsim:${e.id}">+ simular alguém confirmando</button>','<button class="btn sm dark" data-act="mark:${e.id}">Marcar presença</button>')
s=re.sub(r'  <p class="explain" style="margin-top:12px">No app real.*?</p>`;','  <p class="explain" style="margin-top:12px">Nesta versão você marca quem vai. Depois, cada um vai poder confirmar pelo próprio celular.</p>`;',s)
r("'<p class=\"empty\">Nenhum jogo marcado. Crie o primeiro.</p>'","(S.players.length?'<p class=\"empty\">Nenhum jogo marcado. Crie o primeiro.</p>':'<div class=\"note\"><span>Comece cadastrando a galera na aba Galera, depois crie o primeiro jogo aqui. Quer ver como fica? Galera › Carregar exemplo.</span></div>')")
r("Confirma pelo link do grupo no Quem Fica.`}","Responde aqui se vai!`}")
# invite modal: whatsapp
r("""<p>Manda no grupo do WhatsApp. Quem tocar no link entra com a conta Google e já responde.</p>
  <div class="bubble">${esc(inviteTxt(e))}<small>link do grupo · ${hm()}</small></div>
  <div class="grid2"><button class="btn" data-act="close">Fechar</button><button class="btn lime" data-act="evcopy:${e.id}">Copiar convite</button></div>`);""","""<p>Manda no grupo do WhatsApp e depois marque aqui quem respondeu que vai.</p>
  <div class="bubble">${esc(inviteTxt(e))}<small>${hm()}</small></div>
  <div class="grid2"><button class="btn" data-act="evcopy:${e.id}">Copiar texto</button><a class="btn lime" href="https://wa.me/?text=${encodeURIComponent(inviteTxt(e))}">Enviar no WhatsApp</a></div>
  <button class="btn" style="width:100%;margin-top:8px" data-act="close">Fechar</button>`);""")
# mark modal
r("function openConfirm(title,txt,act,label){","""function markState(e,id){return e.conf.includes(id)?'vai':e.wait.includes(id)?'espera':e.no.includes(id)?'nao':''}
function openMark(e){
  const lab={vai:'Vai',espera:'Na espera',nao:'Não vai','':'Sem resposta'},keep=sheet.firstElementChild?sheet.firstElementChild.scrollTop:0;
  openSheet('Marcar presença',`<h3>Quem vai no ${esc(e.n)}?</h3><p>Toque pra alternar entre vai, não vai e sem resposta. Lotou? Vai pra espera. ${e.conf.length} de ${e.vagas} confirmados.</p>
  ${S.players.length?`<ul class="list ci">${[...S.players].sort((a,b)=>a.n.localeCompare(b.n)).map(p=>{const st=markState(e,p.id);return`<li><button class="mk ${st}" data-act="mk:${e.id}:${p.id}"><span>${esc(p.n)}</span><em>${lab[st]}</em></button></li>`}).join('')}</ul>`:'<p class="empty">Cadastre a galera na aba Galera primeiro.</p>'}
  <button class="btn dark" style="width:100%;margin-top:12px" data-act="close">Pronto</button>`);
  if(sheet.firstElementChild)sheet.firstElementChild.scrollTop=keep;
}
function openConfirm(title,txt,act,label){""")
# click cases
r("    case'drun':demo();return;\n    case'dstop':running=false;return;\n    case'spd':spd=spd===1?2:1;demoCtl();return;\n","")
s=re.sub(r"    case'dexit':.*\n","",s)
r("    case'demo':S=sample();break;","""    case'demo':openConfirm('Carregar dados de exemplo?','Troca o que está no app por jogadores, jogos e partidas de exemplo.','demook','Carregar');return;
    case'demook':closeSheet();S=sample();break;
    case'wipe':openConfirm('Apagar tudo?','Jogadores, jogos, partidas e estatísticas somem deste celular. Não dá pra desfazer.','wipeok','Apagar tudo');return;
    case'wipeok':closeSheet();S=emptyState();break;
    case'mark':{const e=evById(x);if(e)openMark(e);return}
    case'mk':{const e=evById(x),id=+y;if(!e)return;const st=markState(e,id);
      if(st==='')rsvp(e,id,true);
      else if(st==='nao'){e.no=e.no.filter(v=>v!==id)}
      else{if(st==='vai'&&pastDeadline(e)){P(id).furos=(P(id).furos||0)+1;S.toast=`${nm(id)} desistiu depois do prazo: furo registrado.`}rsvp(e,id,false)}
      save();render();openMark(e);return}""")
r('<button class="btn" data-act="demo">Restaurar exemplo</button></div>`;','<button class="btn" data-act="demo">Carregar exemplo</button></div><button class="btn" style="width:100%;margin-top:8px" data-act="wipe">Apagar tudo</button>`;')
# demo code out
cut('/* demo: the app plays an afternoon by itself */','\n}\n\nfunction start(d){','\nfunction start(d){')
# start
cut('function start(d){',"start(window.claude?.hot?.data??{});",r"""function start(){
  S=load()||emptyState();S.toast='';
  if(!S.evs){S.evs=[];S.evOpen=null}
  S.evs.forEach(e=>{if(e.addr===undefined)e.addr='';if(!e.pay){e.pay=e.val?'per':'free';e.mval=e.mval||0;e.prazo=e.prazo??6;e.min=e.min||Math.min(8,e.vagas);e.paid=e.paid||{}}});
  if(!S.pairs)S.pairs=[];if(S.mix===undefined)S.mix=false;
  S.players.forEach(p=>{if(p.furos===undefined){p.furos=0;p.mok=true}});
  const dt=new Date();$('day').textContent=dt.toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'short'});
  render();
}
const CapApp=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.App;
if(CapApp)CapApp.addListener('backButton',()=>{
  if(sheet.classList.contains('on')){closeSheet();return}
  if(S.tab==='agenda'&&S.evOpen){S.evOpen=null;save();render();return}
  if(S.tab!=='agenda'){S.tab='agenda';save();render();return}
  CapApp.exitApp();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
start();""")
# external links open outside the app
s=s.replace(' target="_blank" rel="noopener"','')
# mark modal styles
r(".cib.off{",""".mk{width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:46px;padding:0 12px;border-radius:12px;background:var(--soft);font-weight:600;text-align:left}
.mk em{font-style:normal;font-size:13px;font-weight:600;color:var(--mute)}
.mk.vai{background:color-mix(in srgb,var(--lime) 45%,var(--app))}.mk.vai em{color:inherit}
.mk.espera{background:light-dark(#fff1c2,#4a3d10)}.mk.espera em{color:inherit}
.mk.nao{background:light-dark(#ffe0d6,#4a1f12)}.mk.nao em{color:light-dark(#9a2c0b,#ffb08a)}
.cib.off{""")
assert 'demo()' not in s and 'renderSteps' not in s and 'claude?.hot' not in s, 'leftover'
open(dst,'w',encoding='utf-8').write(s)
print('ok', len(s.splitlines()))
