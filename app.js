{
const $=s=>document.querySelector(s),app=$('#app'),DAY=864e5;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=n=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2});
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)&&n>=0?Math.min(n,9999):0};
const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const day=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
const monday=t=>{const d=new Date(day(t));d.setDate(d.getDate()-(d.getDay()+6)%7);return d.getTime()};
const dt=t=>new Date(t).toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'short'});
const iso=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const ls={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};

/* ---------- dados: cópia local + nuvem ---------- */
let {docs={},pend=[]}=ls.get('treino1',{}),col=null,busy=false,sync='…',loaded=false;
let D=ls.get('treino1d',null),run=ls.get('treino1r',null),done=null,runEnd=ls.get('treino1e',null);const saveE=()=>ls.set('treino1e',runEnd);
const nuvem=!!window.claude;
const keep=()=>{const ok=ls.set('treino1',{docs,pend:nuvem?pend:[]});if(!nuvem)setSync(ok?'Salvo neste celular':'Não foi possível salvar. Faça um backup agora')};
function put(id,v){docs[id]=v;if(!pend.includes(id))pend.push(id);keep();flush()}
function del(id){const o=docs[id];delete docs[id];if(!pend.includes(id))pend.push(id);keep();flush();return o}
async function flush(){
 if(!col||busy||!loaded)return;busy=true;
 try{while(pend.length){const id=pend[0],v=docs[id],s=JSON.stringify(v);
   if(v)await col.doc(id).set(JSON.parse(s));else await col.doc(id).delete();
   if(JSON.stringify(docs[id])===s)pend=pend.filter(x=>x!==id);keep()}
  setSync('Salvo na sua conta')}
 catch(e){setSync(e?.code=='quota_exceeded'?'Espaço cheio: salvo só neste aparelho':'Salvo neste aparelho. Vai para a sua conta quando a conexão voltar');setTimeout(flush,2e4)}
 busy=false}
function setSync(t){sync=t;document.querySelectorAll('.sync').forEach(e=>e.textContent=t)}
async function connect(){
 if(!nuvem){pend=[];setSync('Salvo neste celular');navigator.storage?.persist?.().catch(()=>{});return}
 let db,uid;try{db=await claude.use('db');uid=await (await claude.use('user'))?.id()}catch{}
 if(!db||!uid){setSync('Salvo só neste aparelho');return}
 col=db.collection('data/users/'+uid);
 const tm=setTimeout(()=>setSync('Sem conexão com a sua conta. Salvo neste aparelho'),1e4);
 col.onSnapshot(s=>{const m={};s.docs.forEach(d=>m[d.id]=d.data());
  if(s.metadata.fromCache){for(const k in m)if(!pend.includes(k)&&!docs[k])docs[k]=m[k]}
  else{clearTimeout(tm);if(!loaded&&docs.cfg&&m.cfg&&pend.includes('cfg'))docs.cfg={...m.cfg,...docs.cfg,ex:{...m.cfg.ex,...docs.cfg.ex}};for(const id of pend){if(docs[id])m[id]=docs[id];else delete m[id]}docs=m;const first=!loaded;loaded=true;if(first&&D&&!D.id&&!D.ex.some(x=>x.sets.some(z=>z.ok))){D={...newD(D.t),start:D.start};saveD();if(view=='treino'&&!/INPUT|TEXTAREA/.test(document.activeElement?.tagName))stay()}if(!pend.length)setSync('Salvo na sua conta')}
  keep();flush();soft()},()=>{clearTimeout(tm);col=null;setSync('Salvo só neste aparelho')})}
addEventListener('online',flush);
const cfg=()=>({days:3,ex:{},...(docs.cfg||{})});
const setCfg=o=>put('cfg',{...cfg(),...o});
const exc=id=>({st:EX[id].st,seat:'',...(cfg().ex[id]||{})});
const setEx=(id,o)=>{const c=cfg();setCfg({ex:{...c.ex,[id]:{...(c.ex[id]||{}),...o}}})};
const all=k=>Object.entries(docs).filter(([,v])=>v.k==k).map(([id,v])=>({id,...v})).sort((a,b)=>a.ts-b.ts);

/* ---------- progressão ---------- */
const hist=(id,skip)=>all('m').filter(s=>s.id!=skip).map(s=>({ts:s.ts,sid:s.id,x:s.ex.find(x=>x.id==id)})).filter(o=>o.x&&o.x.sets.some(s=>s.ok));
const okS=x=>x.sets.filter(s=>s.ok);
function next(id,skip,now=Date.now()){
 const E=EX[id],H=hist(id,skip),n=H.length<3?2:3,L=H[H.length-1];
 if(!L)return{n,kg:E.kg,rep:E.lo,first:1,d:0,why:E.kg==null?`Primeira vez: faça até onde a postura ficar boa.`:`Primeira vez: vamos descobrir sua carga. Faça ${E.lo} repetições. Se sobrarem mais de 5, suba ${nf(exc(id).st)} kg na próxima série. Se não chegar a ${E.lo}, desça.`};
 const S=okS(L.x),rs=S.map(s=>s.r),top=S.length>=Math.min(L.x.sets.length,n)&&rs.every(r=>r>=E.hi),low=rs.filter(r=>r<E.lo).length,e=L.x.e??1,gap=(now-L.ts)/DAY;
 const st=exc(id).st||E.st,k0=S[S.length-1].kg,min=Math.min(...rs);
 if(E.kg==null){const r=L.x.p?E.lo:Math.min(E.hi,min+(e>0?E.inc:0));return{n,kg:null,rep:r,d:0,why:L.x.p?'Doeu da última vez. Faça a versão mais fácil e pare se a dor voltar.':min>=E.hi?'Você chegou ao topo da faixa. Faça mais devagar para continuar difícil.':`Da última vez: ${rs.join(', ')}. Hoje tente ${r}.`}}
 const cut=p=>{const v=Math.max(0,Math.floor(k0*p/st+1e-6)*st);return k0>0?Math.max(0,Math.min(v,k0-st)):0};
 const R=(kg,rep,d,why)=>({n,kg:+kg.toFixed(2),rep,d,why});
 if(L.x.p)return R(cut(.8),E.lo,-1,'Doeu da última vez, então a carga baixou. Se doer de novo, troque o exercício e fale com o professor ou um médico.');
 if(gap>21)return R(cut(.8),E.lo,-1,`Você ficou ${Math.floor(gap)} dias sem este exercício. Recomece mais leve; a carga volta rápido.`);
 if(gap>10)return R(cut(.9),E.lo,-1,`Pausa de ${Math.floor(gap)} dias. Volte um degrau abaixo.`);
 if(top&&e>=1)return R(k0+st*(e==3?2:1),E.lo,1,`Você fez ${E.hi} em todas as séries. Hora de subir a carga.`);
 if(e==3&&!low)return R(k0+st,E.lo,1,'Sobraram 5 ou mais repetições. A carga estava leve demais.');
 if(top)return R(k0,E.hi,0,'Bateu a meta, mas no limite. Repita a carga até sobrar pelo menos 1 repetição.');
 const P=H[H.length-2];
 if(low>=S.length/2){if(P&&okS(P.x).some(s=>s.r<E.lo)&&okS(P.x).at(-1).kg>=k0)return R(cut(.9),E.lo,-1,`Dois treinos abaixo de ${E.lo} repetições. Baixe um pouco e capriche na execução.`);
  return R(k0,E.lo,0,`Ficou abaixo de ${E.lo} repetições. Repita a carga hoje.`)}
 return R(k0,Math.min(E.hi,min+1),0,`Da última vez: ${rs.join(', ')} repetições. Mesma carga, tente ${Math.min(E.hi,min+1)} em cada série.`)}
const kgT=(id,k)=>k==null?'':k==0?'corpo':nf(k)+' kg';
const goal=(id,p)=>EX[id].kg==null?`${p.n} × ${p.rep}${EX[id].un=='s'?' s':' por lado'}`:`${p.n} × ${EX[id].lo} a ${EX[id].hi}`;
const nextTr=()=>{const m=all('m').at(-1);return m&&m.t=='A'?'B':'A'};

/* ---------- corrida ---------- */
const segs=i=>{const c=COR[i],s=[{k:'w',s:300,t:'Aquecimento: caminhada leve'}];
 if(!c.c)s.push({k:'w',s:c.w-600,t:'Caminhada rápida'});
 else for(let j=0;j<c.n;j++){s.push({k:'r',s:c.c,t:'Corra leve',j:j+1});if(j<c.n-1&&c.w)s.push({k:'w',s:c.w,t:'Caminhe'})}
 s.push({k:'w',s:300,t:'Volta à calma: caminhada leve'});return s};
const tot=i=>segs(i).reduce((a,s)=>a+s.s,0);
function stage(){ // sobe após 3 corridas boas e pelo menos 6 dias na etapa
 const c=cfg();let i=c.st0||0,n=0,t0=0;const adv=t=>{if(n>=3&&i<11&&t-t0>=6*DAY){i++;n=0;t0=0}};
 for(const s of all('c')){if(s.ts<=(c.stT||0))continue;adv(day(s.ts));if(s.stage!=i||!s.full||s.feel=='dificil')continue;if(!n)t0=day(s.ts);n++}
 adv(day(Date.now()));return{i,n}}

/* ---------- telas ---------- */
let view='treino',cur=D?.cur||0,chartEx='',undo=null;
const views={treino:vTreino,corrida:vCorrida,progresso:vProg,guia:vGuia};
function render(top){
 const h=location.hash.slice(1);view=views[h]?h:'treino';
 app.innerHTML=views[view]();document.querySelectorAll('nav a').forEach(a=>a.hash=='#'+view?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 document.querySelectorAll('.sync').forEach(e=>e.textContent=sync);
 if(view=='progresso')chart();if(top)scrollTo(0,0)}
function soft(){const a=document.activeElement;if((a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName))||D||done||run||runEnd)return;const y=scrollY;render();scrollTo(0,y)}
const thumbs=t=>TR[t].map((id,i)=>{const p=next(id);return`<button class="ex" data-a="how" data-id="${id}">${fig(id)}<span><b>${EX[id].n}</b><small>${EX[id].m}</small></span><span><span class="num" style="display:block">${kgT(id,p.kg)}${p.d>0?' ↑':p.d<0?' ↓':''}</span><small>${goal(id,p)}</small></span></button>`}).join('');
const cap=id=>`<div class="row sp"><small class="cap">${EX[id].go}: 1 segundo</small><button class="txt" data-a="pause" style="color:inherit">${figPause?'Animar':'Pausar'}</button></div>`;

function weekStrip(){const m=monday(Date.now()),S=[...all('m'),...all('c')],t=day(Date.now());
 return`<div class="week">${['seg','ter','qua','qui','sex','sáb','dom'].map((d,i)=>{const x=new Date(m);x.setDate(x.getDate()+i);const a=x.getTime(),q=S.filter(s=>day(s.ts)==a),l=[...new Set(q.map(s=>s.k=='m'?s.t:'C'))].sort().join('+');return`<div>${d}<b class="${l?'on':''} ${a==t?'now':''}">${l||x.getDate()}</b></div>`}).join('')}</div>`}
const daysIn=(from)=>new Set([...all('m'),...all('c')].filter(s=>monday(s.ts)==from).map(s=>day(s.ts))).size;

const instalado=()=>navigator.standalone===true||matchMedia('(display-mode:standalone)').matches;
const aviso=()=>nuvem?'':!instalado()?`<div class="band soft"><div class="w"><h2>Instale antes de registrar</h2><p>No Safari, toque em Compartilhar e em <b>Adicionar à Tela de Início</b>. Depois use sempre pelo ícone: o que você marcar aqui no Safari pode não aparecer no app instalado.</p></div></div>`
 :novos()>=3?`<div class="band soft"><div class="w row sp"><p style="margin:0"><b>${novos()} registros sem backup.</b> Leva 10 segundos.</p><button class="pri" data-a="bjson">Fazer backup</button></div></div>`:'';
function vTreino(){
 if(D)return vSessao();if(done)return vFim();
 const t=nextTr(),c=cfg(),wk=daysIn(monday(Date.now())),ms=all('m'),last=ms.at(-1),mWk=ms.filter(s=>monday(s.ts)==monday(Date.now())).length;
 const today=last&&day(last.ts)==day(Date.now()),yest=last&&Math.round((day(Date.now())-day(last.ts))/DAY)==1,st=stage();
 const msg=!last?'Comece leve: hoje o objetivo é aprender os movimentos.':today?'Musculação de hoje feita. Descanse amanhã ou só caminhe.':yest?'Você treinou ontem. O ideal é descansar os músculos hoje.':mWk>=3?'Já são 3 dias de musculação na semana. Hoje, só corrida leve ou descanso.':'Corpo todo em máquinas, cerca de 45 minutos. Depois, corrida.';
 return`<div class="band red"><div class="w hero"><div><h1>Treino ${t}</h1><p style="font-size:18px;margin-top:8px">${msg}</p>
 <button class="pri big" data-a="start" data-t="${t}">Começar treino ${t}</button>
 <div class="row" style="margin-top:8px"><button class="ghost" data-a="start" data-t="${t=='A'?'B':'A'}">Fazer o ${t=='A'?'B':'A'}</button><a class="btn ghost" href="#corrida">Só corrida</a></div></div>
 <div>${fig(TR[t][0],1)}${cap(TR[t][0])}</div></div></div>
 ${last?'':`<div class="band soft"><div class="w"><h2>Antes do primeiro dia</h2><p>Fale com um médico antes de começar se você sente dor no peito, falta de ar fora do comum, tontura ou desmaio, tem problema de coração, pressão alta ou diabetes, usa remédio contínuo, está grávida ou tem lesão. Com mais de 40 anos e sedentário, um check-up é uma boa ideia de qualquer forma.</p><p>Na academia, peça ao professor para regular cada máquina com você na primeira vez.</p></div></div>`}
 ${aviso()}<div class="band"><div class="w"><div class="row sp"><h2>Sua semana: ${wk} de ${c.days} dias</h2><select id="days" aria-label="Dias por semana" style="width:auto"><option value="3"${c.days==3?' selected':''}>Meta: 3 dias</option><option value="4"${c.days==4?' selected':''}>Meta: 4 dias</option></select></div>${weekStrip()}<p class="mut" style="margin-top:8px">A e B são os treinos de musculação, C é corrida.</p></div></div>
 <div class="band" style="padding-top:0"><div class="w"><h2>O que vem no treino ${t}</h2><p class="mut">Toque para ver como fazer.</p><div class="list">${thumbs(t)}
 <a class="ex" href="#corrida" style="text-decoration:none;color:inherit;display:grid">${fig('run')}<span><b>Corrida, etapa ${st.i+1}</b><small>${COR[st.i].t}</small></span><span class="num">${Math.round(tot(st.i)/60)} min</span></a></div>
 <p class="mut sync" style="margin-top:14px"></p></div></div>`}

function how(id){const E=EX[id];return`<div class="two"><div><h3>Ajuste</h3><p>${E.aj}</p><h3>Passo a passo</h3><ol>${E.ps.map(p=>`<li>${p}</li>`).join('')}</ol></div>
 <div><h3>Evite</h3><ul>${E.er.map(p=>`<li>${p}</li>`).join('')}</ul><p style="margin-top:10px"><b>Máquina ocupada?</b> ${E.tr}.</p>${E.ob?`<p>${E.ob}</p>`:''}
 <a class="btn pri" href="https://www.youtube.com/watch?v=${E.v}" target="_blank" rel="noopener">▶ Ver vídeo no YouTube</a><br><small>${E.vt}. <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(E.q)}" target="_blank" rel="noopener">Outros vídeos</a></small></div></div>`}

const step=(k,i,v,lab)=>`<div class="st"><button data-a="stp" data-k="${k}" data-i="${i}" data-d="-1" aria-label="Diminuir ${lab}">−</button><input id="${k}${i}" data-k="${k}" data-i="${i}" inputmode="decimal" value="${nf(v).replace(/\./g,'')}" aria-label="${lab}, série ${i+1}"><button data-a="stp" data-k="${k}" data-i="${i}" data-d="1" aria-label="Aumentar ${lab}">+</button></div>`;
function newD(t){const now=Date.now();return{t,ts:null,start:now,ex:TR[t].map(id=>{const p=next(id);return{id,why:p.why,d:p.d,sets:Array.from({length:p.n},()=>({kg:p.kg,r:p.rep,ok:0})),e:null,p:0,note:''}})}}
const saveD=()=>ls.set('treino1d',D);
function vSessao(){
 cur=Math.min(cur,D.ex.length-1);const x=D.ex[cur],id=x.id,E=EX[id],kg=E.kg!=null,c=exc(id),n=x.sets.filter(s=>s.ok).length,fin=n==x.sets.length;
 const ops=[['0','Nenhuma','cheguei no limite'],['1','1 ou 2','no ponto'],['2','3 ou 4','ainda leve'],['3','5 ou mais','leve demais']];
 return`<div class="sess"><div class="band red" style="padding-block:14px"><div class="w"><div class="row sp"><b>${D.id?'Editando treino':'Treino'} ${D.t}${D.id?`, ${dt(D.ts)}`:''}</b><button class="ghost" data-a="end">${D.id?'Salvar':'Terminar'}</button></div>
 <div class="scroll" role="group" aria-label="Exercícios">${D.ex.map((y,i)=>`<button class="chip ghost ${y.sets.every(s=>s.ok)?'ok':''}" data-a="go" data-i="${i}" ${i==cur?'aria-current="true" style="background:#fff;color:#a81a0d"':''} aria-label="${EX[y.id].n}">${i+1}</button>`).join('')}</div>
 <div class="hero"><div><h1>${E.n}</h1><p style="margin:6px 0 0">${E.m}</p></div><div>${fig(id,1)}${cap(id)}</div></div></div></div>
 <div class="band"><div class="w">
 ${cur==0&&!D.id&&!n?'<p><b>Aqueça antes:</b> 5 minutos de caminhada na esteira e uma série bem leve deste exercício, com metade da carga.</p>':''}
 <div class="note"><b>Meta: ${x.sets.length} séries de ${kg?`${E.lo} a ${E.hi} repetições`:E.un=='s'?`${E.lo} a ${E.hi} segundos`:`${E.lo} a ${E.hi} por lado`}.</b> ${esc(x.why)}</div>
 <div class="set hd ${kg?'':'nokg'}" style="padding:0"><span></span>${kg?`<span>kg${id=='ros'?' (cada halter)':''}</span>`:''}<span>${E.un=='s'?'segundos':E.un?'por lado':'repetições'}</span><span>feita</span></div>
 ${x.sets.map((s,i)=>`<div class="set ${kg?'':'nokg'} ${s.ok?'done':''}"><b>${i+1}</b>${kg?step('kg',i,s.kg,'kg'):''}${step('r',i,s.r,E.un=='s'?'segundos':'repetições')}<button class="tick" data-a="tick" data-i="${i}" aria-pressed="${!!s.ok}" aria-label="Série ${i+1} feita">✓</button></div>`).join('')}
 <div class="row"><button class="txt" data-a="add">+ Série</button>${x.sets.length>1?'<button class="txt" data-a="rem">− Série</button>':''}</div>
 ${n?`<h3 style="margin:14px 0 8px">${E.un=='s'?'Quanto você ainda aguentava?':'Quantas repetições ainda sobravam?'}</h3><div class="ops">${ops.map(([v,a,b])=>`<button data-a="eff" data-v="${v}" aria-pressed="${x.e===+v}">${E.un=='s'?['Nada','Uns 5 s','Uns 10 s','Mais de 20 s'][v]:a}<small>${b}</small></button>`).join('')}</div>
 <label class="row" style="margin:12px 0;font-weight:500"><input type="checkbox" id="pain" ${x.p?'checked':''} style="width:24px;min-height:24px;margin:0"> Senti dor na articulação (não só o músculo queimando)</label>`:''}
 <div class="row" style="margin:14px 0">${cur?'<button data-a="go" data-i="'+(cur-1)+'">Anterior</button>':''}<button class="pri" style="flex:1;min-height:54px" data-a="${cur<D.ex.length-1?'go':'end'}" data-i="${cur+1}">${cur<D.ex.length-1?'Próximo: '+EX[D.ex[cur+1].id].n:D.id?'Salvar alterações':'Terminar treino'}</button></div>
 <details open><summary>Como fazer</summary><div>${how(id)}</div></details>
 <details><summary>Ajustes da máquina e anotações</summary><div class="two"><label>Regulagem (banco, pino, pegada)<input id="seat" value="${esc(c.seat)}" placeholder="Ex.: banco no furo 4"></label>${kg?`<label>Quanto a carga sobe por vez (kg)<input id="stk" inputmode="decimal" value="${nf(c.st)}"></label>`:''}<label>Nota de hoje<textarea id="note" rows="2">${esc(x.note)}</textarea></label></div></details>
 ${D.id?`<label style="display:block;margin-top:14px">Data<input type="date" id="date" value="${iso(D.ts)}"></label>`:''}
 <button class="txt" data-a="drop">${D.id?'Cancelar edição':'Descartar este treino'}</button></div></div></div>`}
function finish(){
 const ex=D.ex.filter(x=>x.sets.some(s=>s.ok)).map(({id,sets,e,p,note})=>({id,sets,e,p,note}));
 if(!ex.length){toast('Marque pelo menos uma série como feita.');return}
 const id=D.id||'m'+Date.now(),ed=!!D.id;
 put(id,{k:'m',t:D.t,ts:D.ts||Date.now(),min:D.min??Math.min(240,Math.round((Date.now()-D.start)/6e4)),ex});
 D=null;saveD();stopRest();
 if(ed){location.hash='progresso';toast('Treino atualizado.')}else done=id;
 render(1)}
function vFim(){const s=docs[done];if(!s){done=null;return vTreino()}const st=stage(),vol=s.ex.reduce((a,x)=>a+okS(x).reduce((b,z)=>b+(z.kg||0)*z.r,0),0);
 return`<div class="band red"><div class="w"><h1>Treino ${s.t} concluído</h1><div class="kp" style="margin:18px 0"><div><div class="num">${s.min}</div>minutos</div><div><div class="num">${s.ex.reduce((a,x)=>a+okS(x).length,0)}</div>séries</div><div><div class="num">${nf(Math.round(vol))}</div>kg somados</div></div>
 <a class="btn pri big" href="#corrida" data-a="fimc">Ir para a corrida: ${Math.round(tot(st.i)/60)} min</a><div style="margin-top:8px"><button class="ghost" data-a="fim">Fechar por hoje</button>${nuvem?'':' <button class="ghost" data-a="bjson">Fazer backup</button>'}</div></div></div>
 <div class="band"><div class="w"><h2>Na próxima vez</h2><div class="list">${s.ex.map(x=>{const p=next(x.id);return`<div style="padding:10px 0"><div class="row sp"><b>${EX[x.id].n}</b><b class="num" style="font-size:22px">${p.kg==null?p.rep+(EX[x.id].un=='s'?' s':' por lado'):kgT(x.id,p.kg)}${p.d>0?' ↑':p.d<0?' ↓':''}</b></div><small>${esc(p.why)}</small></div>`}).join('')}</div></div></div>`}

/* corrida */
const trk=i=>`<span class="trk">${segs(i).map(s=>`<i class="${s.k=='r'?'r':''}" style="width:${s.s/27}%"></i>`).join('')}</span>`;
function vCorrida(){
 if(run)return vRun();if(runEnd)return vRunEnd();
 const {i,n}=stage(),c=COR[i];
 return`<div class="band red"><div class="w hero"><div><h1>Corrida, etapa ${i+1} de 12</h1><p style="font-size:18px;margin-top:8px">${c.t}${c.n>1?`, ${c.n} vezes`:''}. Total de ${Math.round(tot(i)/60)} minutos com aquecimento e volta à calma.</p>
 <p>${n>=3?'Etapa cumprida. A próxima abre quando completar 6 dias nesta.':`${n} de 3 corridas feitas nesta etapa.`}</p>
 <button class="pri big" data-a="run">Iniciar cronômetro</button><button class="ghost" style="margin-top:8px" data-a="runlog">Registrar sem cronômetro</button></div>${fig('run',1)}</div></div>
 <div class="band"><div class="w two"><div><h2>Ritmo certo</h2><p>Corra devagar o bastante para falar uma frase inteira. Se não consegue, reduza a velocidade.</p><ul><li>Esteira, caminhada leve: 4 a 4,5 km/h</li><li>Esteira, caminhada rápida: 5 a 6 km/h</li><li>Esteira, corrida leve: 6,5 a 8 km/h</li></ul></div>
 <div><h2>Como correr</h2><ul><li>Passos curtos, com o pé caindo embaixo do corpo.</li><li>Tronco alto, ombros soltos, olhar à frente.</li><li>Não segure na esteira enquanto corre.</li><li>Use tênis de corrida confortável.</li></ul><p><a href="https://www.youtube.com/watch?v=b5B1QS-e3kk" target="_blank" rel="noopener">▶ Vídeo: como começar a correr do zero</a></p></div></div></div>
 <div class="band soft"><div class="w"><h2>As 12 etapas até correr 30 minutos</h2><p>Vermelho é corrida, o resto é caminhada. Cada etapa pede 3 corridas. Se uma for difícil, ela não conta e você repete sem pressa.</p>
 ${COR.map((x,j)=>`<div class="bar ${j==i?'cur':''}"><span>Etapa ${j+1}${j<i?' ✓':''}</span>${trk(j)}<span>${Math.round(tot(j)/60)} min</span></div>`).join('')}
 <label style="display:block;max-width:320px;margin-top:14px">Mudar de etapa<select id="stg">${COR.map((x,j)=>`<option value="${j}"${j==i?' selected':''}>${j+1}: ${x.t}</option>`).join('')}</select></label></div></div>`}
let lastSeg=-1,actx,wl;
const el=()=>((run.p||Date.now())-run.t0)/1000;
const at=()=>{const S=segs(run.i);let e=el(),i=0;while(i<S.length&&e>=S[i].s)e-=S[i++].s;return{S,i,e}};
function vRun(){const{S}=at();return`<div class="red" style="min-height:var(--alt,calc(100vh - 60px))"><div class="w band"><div class="row sp"><b>Etapa ${run.i+1}: ${COR[run.i].t}</b></div>
 <h1 id="rl" style="text-align:center;margin-top:26px" aria-live="assertive"></h1><div class="num clock" id="rc"></div><p id="rn" style="text-align:center;margin:auto"></p>
 <div class="prog" style="margin:22px 0 6px">${S.map(s=>`<i class="${s.k=='r'?'r':''}" style="flex:${s.s}"><u></u></i>`).join('')}</div><p id="re" class="mut"></p>
 <div class="row" style="justify-content:center;margin-top:16px"><button class="ghost" data-a="rback">Voltar trecho</button><button class="pri" data-a="rp" id="rp" style="min-width:130px;min-height:56px">${run.p?'Continuar':'Pausar'}</button><button class="ghost" data-a="rskip">Pular trecho</button></div>
 <div style="text-align:center;margin-top:18px"><button class="ghost" data-a="rstop">Encerrar corrida</button></div><p class="mut" style="margin:18px auto 0;text-align:center">Deixe a tela ligada para ouvir os avisos. Se ela apagar, o tempo continua certo quando você voltar.</p></div></div>`}
function tickRun(){if(!run)return;const{S,i,e}=at();
 if(i>=S.length){beep(3);runEnd={i:run.i,min:Math.round(tot(run.i)/60),full:1};saveE();run=null;ls.set('treino1r',null);wl?.release?.();wl=null;location.hash='corrida';render(1);return}
 if(i!=lastSeg){if(lastSeg>=0&&!run.p)beep(S[i].k=='r'?2:1);lastSeg=i}
 if(!$('#rc'))return;const s=S[i],T=(q,v)=>{const n=$(q);if(n.textContent!=v)n.textContent=v};
 T('#rl',s.t);T('#rc',mmss(s.s-e));T('#rn',S[i+1]?`Depois: ${S[i+1].t.toLowerCase()}, ${mmss(S[i+1].s)}`:'Último trecho');T('#re',`Faltam ${mmss(tot(run.i)-el())} no total`);
 document.querySelectorAll('.prog u').forEach((u,j)=>u.style.transform=`scaleX(${j<i?1:j>i?0:e/s.s})`)}
async function wake(){try{wl=await navigator.wakeLock?.request('screen')}catch{}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&run)wake()});
function audio(){try{if(navigator.audioSession)navigator.audioSession.type='transient';actx??=new (window.AudioContext||webkitAudioContext)();actx.resume()}catch{}}
function beep(n){try{navigator.vibrate?.(Array(n*2-1).fill(180))}catch{}if(!actx)return;for(let i=0;i<n;i++){const o=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime+i*.3;o.frequency.value=880;g.gain.setValueAtTime(.35,t);g.gain.exponentialRampToValueAtTime(.001,t+.24);o.connect(g).connect(actx.destination);o.start(t);o.stop(t+.25)}}
function vRunEnd(){const r=runEnd;return`<div class="band red"><div class="w"><h1>${r.id?'Editar corrida':r.full?'Corrida feita':'Registrar corrida'}</h1><p style="margin-top:8px">Etapa ${r.i+1}: ${COR[r.i].t}</p></div></div><div class="band"><form class="w" id="rf" style="max-width:640px"><div class="two" style="gap:14px"><label>Minutos no total<input id="rmin" inputmode="numeric" value="${r.min}"></label><label>Distância em km (opcional)<input id="rkm" inputmode="decimal" value="${r.km?nf(r.km):''}"></label>${r.id?`<label>Data<input type="date" id="rdate" value="${iso(r.ts)}"></label>`:''}</div>
 <label class="row" style="margin:14px 0;font-weight:500"><input type="checkbox" id="rfull" ${r.full?'checked':''} style="width:24px;min-height:24px;margin:0"> Completei a etapa inteira</label>
 <h3 style="margin:14px 0 8px">Como foi?</h3><div class="ops" style="grid-template-columns:repeat(3,1fr)">${[['facil','Fácil'],['ok','Bom'],['dificil','Difícil']].map(([v,t])=>`<button type="button" data-a="feel" data-v="${v}" aria-pressed="${(r.feel||'ok')==v}">${t}</button>`).join('')}</div>
 <button class="pri big" style="margin-top:18px">Salvar corrida</button><button type="button" class="txt" data-a="rdrop">${r.id?'Cancelar edição':'Descartar'}</button></form></div>`}

/* backup */
const novos=()=>{const b=ls.get('treino1b',0);return Object.keys(docs).filter(k=>k!='cfg'&&+k.slice(1)>b).length};
const dados=()=>JSON.stringify({app:'treino',versao:1,feito:new Date().toISOString(),docs});
function vBackup(){const b=ls.get('treino1b',0),n=novos();return`<div class="band" id="bk"><div class="w"><h2>Backup</h2>
 ${nuvem?`<p>Seus registros ficam na sua conta. Para levá-los ao app instalado no iPhone, copie aqui e cole lá.</p><button class="pri" data-a="bcopy">Copiar meus dados</button>`
 :`<p>Seus registros ficam só neste celular. Guarde uma cópia no iCloud Drive: toque no botão e escolha <b>Salvar em Arquivos</b>.</p><p><b>${b?`Último backup: ${dt(b).replace(/\.$/,"")}.`:'Nenhum backup ainda.'}</b> ${n?`${n} ${n==1?'registro novo':'registros novos'} desde então.`:b?'Está tudo guardado.':''}</p>
 <div class="row"><button class="pri" data-a="bjson">Fazer backup</button><button data-a="bcsv">Exportar planilha</button></div>`}
 <details style="margin-top:12px"><summary>Restaurar um backup</summary><div><p>Os registros do backup são somados aos que já estão aqui. Nada é apagado.</p><label>Arquivo de backup<input type="file" id="bfile" accept=".json,application/json,text/plain"></label><label style="display:block;margin:12px 0">Ou cole os dados copiados<textarea id="btxt" rows="3"></textarea></label><button data-a="bpaste">Restaurar dados colados</button></div></details></div></div>`}
async function envia(nome,tipo,txt){const f=new File([txt],nome,{type:tipo});
 if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return true}catch(e){if(e.name=='AbortError')return false}}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);return true}
function planilha(){const q=v=>{let t=typeof v=='number'?String(v).replace('.',','):String(v??'');if(/^[=+@-]/.test(t)&&typeof v!='number')t="'"+t;return'"'+t.replace(/"/g,'""')+'"'},L=[['Data','Tipo','Treino ou etapa','Exercício','Série','Carga (kg)','Repetições, segundos ou por lado','Sobravam','Dor','Minutos','Distância (km)','Peso do corpo (kg)','Nota']];
 for(const s of[...all('m'),...all('c'),...all('p')].sort((a,b)=>a.ts-b.ts)){const d=iso(s.ts);
  if(s.k=='m')s.ex.forEach(x=>okS(x).forEach((z,i)=>L.push([d,'Musculação',s.t,EX[x.id].n,i+1,z.kg??'',z.r,['0','1 ou 2','3 ou 4','5 ou mais'][x.e]??'',x.p?'sim':'',s.min,'','',x.note])));
  else if(s.k=='c')L.push([d,'Corrida',s.stage+1,COR[s.stage].t,'','','',{facil:'Fácil',ok:'Bom',dificil:'Difícil'}[s.feel],'',s.min,s.km||'','',s.full?'':'Etapa incompleta']);
  else L.push([d,'Peso','','','','','','','','','',s.kg,''])}
 return'\ufeff'+L.map(l=>l.map(q).join(';')).join('\r\n')}
function restaura(txt){let o;try{o=JSON.parse(txt)}catch{}
 if(o?.app!='treino'||!o.docs||typeof o.docs!='object')return toast('Isso não é um backup do Treino.');
 const N=v=>Number.isFinite(+v)?Math.max(0,+v):0,T=v=>N(v)>0&&N(v)<4e12;let n=0;
 for(const[id,v]of Object.entries(o.docs)){if(!v||docs[id])continue;let w=null;
  if(/^m\d+$/.test(id)&&v.k=='m'&&T(v.ts)&&Array.isArray(v.ex)){const ex=v.ex.filter(x=>x&&Object.hasOwn(EX,x.id)&&Array.isArray(x.sets)).map(x=>({id:x.id,sets:x.sets.filter(Boolean).map(z=>({kg:z.kg==null?null:N(z.kg),r:N(z.r),ok:z.ok?1:0})),e:[0,1,2,3].includes(x.e)?x.e:null,p:x.p?1:0,note:String(x.note||'')})).filter(x=>x.sets.some(z=>z.ok));if(ex.length)w={k:'m',t:v.t=='B'?'B':'A',ts:+v.ts,min:N(v.min),ex}}
  else if(/^c\d+$/.test(id)&&v.k=='c'&&T(v.ts)&&COR[v.stage])w={k:'c',ts:+v.ts,stage:+v.stage,min:N(v.min),km:N(v.km),full:v.full?1:0,feel:['facil','ok','dificil'].includes(v.feel)?v.feel:'ok'};
  else if(/^p\d+$/.test(id)&&v.k=='p'&&T(v.ts))w={k:'p',ts:+v.ts,kg:N(v.kg)};
  if(w){docs[id]=w;if(!pend.includes(id))pend.push(id);n++}}
 const c=o.docs.cfg;if(c){const ex={};for(const k in c.ex||{})if(Object.hasOwn(EX,k)){const y=c.ex[k]||{};ex[k]={...(N(y.st)>0?{st:N(y.st)}:{}),...(y.seat?{seat:String(y.seat)}:{})}}
  const a=docs.cfg||{};setCfg({days:c.days==4?4:3,...(COR[c.st0]?{st0:+c.st0,stT:N(c.stT)}:{}),...a,ex:{...ex,...(a.ex||{})}})}
 keep();flush();render(1);toast(n?`${n} ${n==1?'registro restaurado':'registros restaurados'}.`:'Tudo desse backup já estava aqui.')}

/* progresso */
function vProg(){
 const m=all('m'),c=all('c'),S=[...m,...c].sort((a,b)=>b.ts-a.ts),ids=Object.keys(EX).filter(id=>hist(id).length),pw=all('p');
 if(!ids.includes(chartEx))chartEx=ids[0]||'';
 const peso=`<div class="band soft"><div class="w"><h2>Peso do corpo</h2><p>Opcional. Pese-se uma vez por semana, de manhã; a tendência do mês importa mais que o dia.</p><form id="pf" class="row"><input id="pkg" inputmode="decimal" placeholder="Peso em kg" aria-label="Peso em kg" style="width:150px"><button class="pri">Anotar</button></form>${pw.length?`<div style="margin-top:12px">${pw.slice(-6).reverse().map(p=>`<div class="row sp"><span>${dt(p.ts)}</span><span><b>${nf(p.kg)} kg</b> <button class="txt" data-a="del" data-id="${esc(p.id)}">Apagar</button></span></div>`).join('')}</div>`:''}</div></div>`;
 if(!S.length)return`<div class="band red"><div class="w hero"><div><h1>Seu progresso começa no primeiro treino</h1><p style="margin-top:10px;font-size:18px">Cada série que você marcar vira um ponto aqui: carga por exercício, minutos de corrida e semanas cumpridas.</p><a class="btn pri big" href="#treino">Ir para o treino</a></div>${fig('sup',1)}</div></div>${peso}${vBackup()}`;
 let wks=0,w=monday(Date.now());const g=cfg().days,back=t=>{const d=new Date(t);d.setDate(d.getDate()-7);return d.getTime()};if(daysIn(w)>=g)wks++;w=back(w);while(daysIn(w)>=g){wks++;w=back(w)}
 return`<div class="band red"><div class="w"><h1>Progresso</h1><div class="kp" style="margin-top:16px"><div><div class="num">${m.length}</div>treinos de musculação</div><div><div class="num">${nf(c.reduce((a,x)=>a+x.min,0))}</div>minutos de corrida</div><div><div class="num">${wks}</div>semanas seguidas na meta</div></div></div></div>
 ${ids.length?`<div class="band"><div class="w"><h2>Evolução por exercício</h2><select id="cx" aria-label="Exercício">${ids.map(i=>`<option value="${i}"${i==chartEx?' selected':''}>${EX[i].n}</option>`).join('')}</select><p id="ct" style="margin:12px 0 0;font-weight:600"></p><svg id="ch" style="width:100%;height:220px;display:block"></svg></div></div>`:''}
 ${peso}${vBackup()}<div class="band soft"><div class="w"><h2>Histórico</h2><div class="list">${S.map(s=>`<details><summary>${dt(s.ts)}: ${s.k=='m'?`treino ${esc(s.t)}`:`corrida, etapa ${s.stage+1}`}, ${nf(s.min)} min</summary><div>${s.k=='m'?s.ex.map(x=>`<div class="row sp"><span>${EX[x.id]?.n}</span><span>${okS(x).map(z=>(z.kg?nf(z.kg)+' kg × ':'')+z.r+(EX[x.id]?.un=='s'?' s':'')).join(', ')}</span></div>${x.note?`<small>${esc(x.note)}</small>`:''}`).join(''):`<p>${s.km?nf(s.km)+' km. ':''}${{facil:'Fácil',ok:'Bom',dificil:'Difícil'}[s.feel]||''}${s.full?'':'. Etapa incompleta'}</p>`}<button data-a="edit" data-id="${esc(s.id)}" style="margin-top:8px">Editar</button> <button class="txt" data-a="del" data-id="${esc(s.id)}">Apagar</button></div></details>`).join('')}</div><p class="mut sync" style="margin-top:14px"></p></div></div>`}
function chart(){const s=$('#ch');if(!s||!chartEx)return;const E=EX[chartEx],body=E.kg==null,P=hist(chartEx).slice(-24).map(h=>({t:h.ts,v:Math.max(...okS(h.x).map(z=>body?z.r:z.kg||0))})),u=body?(E.un=='s'?' s':' por lado'):' kg';
 const a=P[0].v,b=P.at(-1).v;$('#ct').textContent=P.length<2?`Primeiro registro: ${nf(b)}${u}. A linha aparece no próximo treino.`:`De ${nf(a)}${u} para ${nf(b)}${u} em ${P.length} treinos`;
 const W=s.clientWidth||320,H=220,mx=Math.max(...P.map(p=>p.v),1)*1.15,x=i=>P.length<2?W/2:40+i*(W-70)/(P.length-1),y=v=>180-v/mx*150;s.setAttribute('viewBox',`0 0 ${W} ${H}`);
 const tx=(X,Y,t,an='middle',b)=>`<text x="${X}" y="${Y}" text-anchor="${an}" font-size="14" fill="var(--${b?'ink':'mut'})" ${b?'font-weight="700"':''}>${t}</text>`,d=t=>new Date(t).toLocaleDateString('pt-BR',{day:'numeric',month:'numeric'});
 s.innerHTML=`<line x1="30" x2="${W-10}" y1="180" y2="180" stroke="var(--line)" stroke-width="1.5"/>${tx(24,185,'0','end')}<polyline points="${P.map((p,i)=>x(i)+','+y(p.v)).join(' ')}" fill="none" stroke="var(--red)" stroke-width="4" stroke-linejoin="round"/>${P.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.v)}" r="5" fill="var(--red)"><title>${d(p.t)}: ${nf(p.v)}${u}</title></circle>`).join('')}${P.length>1?tx(x(0),y(a)-12,nf(a),'middle',1)+tx(x(0),204,d(P[0].t)):''}${tx(x(P.length-1),y(b)-12,nf(b),'middle',1)}${tx(x(P.length-1),204,d(P.at(-1).t))}`}
new ResizeObserver(()=>chart()).observe(app);

/* guia */
function vGuia(){const lib=t=>TR[t].map(id=>`<details class="lib" id="g-${id}" data-id="${id}"><summary>${EX[id].n} <small>${EX[id].m}</small></summary><div></div></details>`).join('');
 return`<div class="band red"><div class="w"><h1>Seu plano</h1><p style="margin-top:8px;font-size:18px">Musculação de corpo todo 3 vezes por semana, alternando A e B, com corrida leve no fim. Se der um quarto dia, faça só corrida.</p></div></div>
 <div class="band soft"><div class="w"><h2>A semana</h2><div class="wk"><div><b>Segunda</b>Treino A e corrida</div><div><b>Quarta</b>Treino B e corrida</div><div><b>Sexta</b>Treino A e corrida</div><div><b>Sábado</b>4º dia opcional: só corrida</div></div><p style="margin-top:12px">Na semana seguinte começa pelo B. Os dias podem mudar; só deixe um dia livre entre as musculações. Se 75 minutos for muito no começo, faça a corrida em outro dia.</p></div></div>
 <div class="band"><div class="w two"><div><h2>Como a carga sobe</h2><ol><li>Nos 3 primeiros treinos de cada exercício são 2 séries. Depois, 3.</li><li>Mantenha a carga e tente mais repetições a cada treino.</li><li>Chegou ao topo da faixa em todas as séries, com pelo menos 1 sobrando? A carga sobe.</li><li>Ficou abaixo da faixa por 2 treinos, sentiu dor ou parou mais de 10 dias? A carga desce.</li></ol><p>O app faz essa conta sozinho. As cargas iniciais são só um ponto de partida: 20 kg numa máquina não equivalem a 20 kg em outra.</p></div>
 <div><h2>Palavras da academia</h2><p><b>Repetição:</b> um movimento completo, ida e volta.</p><p><b>Série:</b> um bloco de repetições sem parar.</p><p><b>Descanso:</b> 60 a 90 segundos entre séries. O cronômetro abre quando você marca a série.</p><p><b>Sobrando:</b> quantas repetições você ainda faria com boa postura. Mire em 1 a 3.</p></div></div></div>
 <div class="band soft"><div class="w two"><div><h2>Pare na hora se sentir</h2><p>Dor ou aperto no peito, falta de ar que não passa, tontura, desmaio ou coração disparado em repouso. Se não melhorar logo, ligue 192 (SAMU).</p><p>Dor aguda na articulação também encerra o exercício. Músculo dolorido por 1 a 3 dias é normal no início.</p></div><div><h2>Fora da academia</h2><p>Durma de 7 a 9 horas, beba água ao longo do dia e inclua proteína nas refeições (ovos, frango, peixe, carne, feijão, iogurte). Constância vale mais que um treino perfeito.</p></div></div></div>
 <div class="band"><div class="w"><h2>Exercícios do treino A</h2>${lib('A')}<h2 style="margin-top:28px">Exercícios do treino B</h2>${lib('B')}<p class="mut" style="margin-top:16px">Plano geral para adultos saudáveis. Não substitui a avaliação de um médico ou de um profissional de educação física.</p></div></div>`}
app.addEventListener('toggle',e=>{const d=e.target;if(!d.matches?.('.lib'))return;d.lastElementChild.innerHTML=d.open?`<div style="max-width:380px">${fig(d.dataset.id,1)}${cap(d.dataset.id)}</div>`+how(d.dataset.id):''},true);

/* descanso e avisos */
let rest=null;const stopRest=()=>{rest=null;$('#rest').hidden=true};
function tickRest(){if(!rest)return;const s=(rest-Date.now())/1000;if(s<=0){if(s>-5)beep(2);stopRest();return}$('#rt').textContent=mmss(s)}
setInterval(()=>{tickRest();tickRun()},250);
let tt;function toast(m,fn){const t=$('#toast');t.innerHTML='<span></span>';t.firstChild.textContent=m;undo=fn;if(fn)t.insertAdjacentHTML('beforeend','<button data-a="undo">Desfazer</button>');t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,fn?8000:3500)}
const upd=(k,i,v)=>{const S=D.ex[cur].sets;S[i][k]=v;if(k=='kg')for(let j=i+1;j<S.length;j++)if(!S[j].ok){S[j].kg=v;const n=$('#kg'+j);if(n)n.value=nf(v).replace(/\./g,'')}saveD()};
const stay=()=>{const y=scrollY;render();scrollTo(0,y)};

const act={
 start(b){audio();cur=0;done=null;D=newD(b.dataset.t);saveD();render(1)},
 how(b){location.hash='guia';render();const d=$('#g-'+b.dataset.id);d.open=true;requestAnimationFrame(()=>d.scrollIntoView({block:'start'}))},
 pause(){figPause=!figPause;document.querySelectorAll('[data-a=pause]').forEach(b=>b.textContent=figPause?'Animar':'Pausar')},
 go(b){cur=+b.dataset.i;D.cur=cur;saveD();render(1)},
 stp(b){const k=b.dataset.k,i=+b.dataset.i,x=D.ex[cur],st=k=='kg'?exc(x.id).st||1:EX[x.id].un=='s'?5:1,v=Math.max(0,+(x.sets[i][k]+st*b.dataset.d).toFixed(2));$('#'+k+i).value=nf(v).replace(/\./g,'');upd(k,i,v)},
 tick(b){audio();const x=D.ex[cur],s=x.sets[b.dataset.i];s.ok=s.ok?0:1;saveD();if(s.ok&&!D.id&&!(cur==D.ex.length-1&&x.sets.every(z=>z.ok))){rest=Date.now()+EX[x.id].r*1000;$('#rest').hidden=false;tickRest()}else if(!s.ok)stopRest();stay()},
 add(){const S=D.ex[cur].sets;S.push({...S.at(-1),ok:0});saveD();stay()},
 rem(){D.ex[cur].sets.pop();saveD();stay()},
 eff(b){const x=D.ex[cur];x.e=x.e===+b.dataset.v?null:+b.dataset.v;saveD();stay()},
 end(){finish()},
 drop(){const o=D;D=null;saveD();stopRest();if(o.id)location.hash='progresso';render(1);if(!o.id)toast('Treino descartado.',()=>{D=o;saveD();location.hash='treino';render(1)})},
 fim(){done=null;render(1)},fimc(){done=null},
 'r+'(){rest+=30000;tickRest()},r0:stopRest,
 run(){audio();wake();lastSeg=-1;run={i:stage().i,t0:Date.now(),p:0};ls.set('treino1r',run);render(1);tickRun()},
 rp(b){audio();if(run.p){run.t0+=Date.now()-run.p;run.p=0}else run.p=Date.now();b.textContent=run.p?'Continuar':'Pausar';ls.set('treino1r',run)},
 rskip(){const{S,i,e}=at();run.t0-=(S[i].s-e)*1000+1;run.sk=1;ls.set('treino1r',run);if(i==S.length-1)lastSeg=-1;tickRun()},
 rback(){const{S,i,e}=at();run.t0+=(e>5||!i?e:e+S[i-1].s)*1000-1;ls.set('treino1r',run);tickRun()},
 rstop(){runEnd={i:run.i,min:Math.max(1,Math.round(el()/60)),full:0,feel:'ok'};saveE();run=null;ls.set('treino1r',null);wl?.release?.();wl=null;render(1)},
 runlog(){const i=stage().i;runEnd={i,min:Math.round(tot(i)/60),full:1,feel:'ok'};render(1)},
 feel(b){runEnd.feel=b.dataset.v;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x==b))},
 rdrop(){const o=runEnd;runEnd=null;saveE();if(o.id)location.hash='progresso';render(1)},
 edit(b){const id=b.dataset.id,s=JSON.parse(JSON.stringify(docs[id]));if(s.k=='c'){runEnd={...s,id,i:s.stage};location.hash='corrida'}else{if(D){toast('Termine o treino em andamento antes de editar outro.');return}D={...s,id};D.ex.forEach(x=>x.why='Corrija o que precisar e salve.');cur=0;saveD();location.hash='treino'}render(1)},
 del(b){const id=b.dataset.id,o=del(id);stay();toast('Registro apagado.',()=>{put(id,o);stay()})},
 async bjson(){const t=Date.now();if(await envia(`treino-backup-${iso(t)}.json`,'application/json',dados())){ls.set('treino1b',t);stay();toast('Backup feito. Confira se o arquivo foi salvo.')}},
 async bcsv(){if(!all('m').length&&!all('c').length&&!all('p').length)return toast('Ainda não há registros para exportar.');await envia(`treino-${iso(Date.now())}.csv`,'text/csv',planilha())},
 async bcopy(){try{await navigator.clipboard.writeText(dados());toast('Dados copiados. Agora cole no app instalado.')}catch{toast('Não foi possível copiar neste navegador.')}},
 bpaste(){restaura($('#btxt').value)},
 undo(){$('#toast').hidden=true;undo?.()}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)act[b.dataset.a]?.(b)});
app.addEventListener('input',e=>{const t=e.target,i=t.id;if(t.dataset.k)upd(t.dataset.k,+t.dataset.i,num(t.value));else if(i=='note'){D.ex[cur].note=t.value;saveD()}});
app.addEventListener('focusin',e=>{if(e.target.dataset.k)e.target.select()});
app.addEventListener('change',e=>{const t=e.target,i=t.id,on=(v,o)=>{const[y,m,d]=v.split('-').map(Number),x=new Date(o);x.setFullYear(y,m-1,d);return x.getTime()};
 if(i=='bfile'&&t.files[0])t.files[0].text().then(restaura);
 if(i=='days'){setCfg({days:+t.value});stay()}
 if(i=='seat')setEx(D.ex[cur].id,{seat:t.value});
 if(i=='stk'&&num(t.value)>0)setEx(D.ex[cur].id,{st:num(t.value)});
 if(i=='pain'){D.ex[cur].p=t.checked?1:0;saveD()}
 if(i=='date'&&t.value){D.ts=on(t.value,D.ts);saveD()}
 if(i=='rdate'&&t.value)runEnd.ts=on(t.value,runEnd.ts);
 if(i=='stg'){setCfg({st0:+t.value,stT:Date.now()});stay()}
 if(i=='cx'){chartEx=t.value;chart()}});
app.addEventListener('submit',e=>{e.preventDefault();
 if(e.target.id=='pf'){const v=num($('#pkg').value);if(v<20||v>400)return toast('Digite o peso em kg, por exemplo 82,5.');const t=Date.now();document.activeElement.blur();put('p'+t,{k:'p',ts:t,kg:v});stay()}
 if(e.target.id=='rf'){const r=runEnd,m=num($('#rmin').value);if(!m)return toast('Digite quantos minutos durou.');const t=Date.now(),ed=r.id;put(r.id||'c'+t,{k:'c',ts:r.ts||t,stage:r.i,min:m,km:num($('#rkm').value),full:$('#rfull').checked?1:0,feel:r.feel||'ok'});runEnd=null;saveE();if(ed)location.hash='progresso';render(1);toast('Corrida salva.')}});
addEventListener('hashchange',()=>render(1));
render();connect();
}
