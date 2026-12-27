// Bonecos animados: ângulos em graus (0 = direita, 90 = cima). Cada exercício interpola a pose A até a B.
const L={to:44,hd:19,ua:26,fa:24,th:38,sh:36,ft:13};
const F0=150;
const ln=(x1,y1,x2,y2,w=4,c='eq')=>`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="var(--${c})" stroke-width="${w}" stroke-linecap="round"/>`;
const bx=(x,y,w,h,r=3)=>`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${h}" rx="${r}" fill="var(--eq)"/>`;
const ci=(x,y,r)=>`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="var(--eq)"/>`;
const ring=(x,y,r)=>`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="none" stroke="var(--eq)" stroke-width="3"/>`;
const db=(x,y,v)=>v?bx(x-6,y-13,12,6,2)+bx(x-2,y-8,4,16,1)+bx(x-6,y+7,12,6,2):ci(x,y,8);
const stack=(x,u)=>{let s=ln(x,-28,x,F0,3)+ln(x+20,-28,x+20,F0,3);for(let i=0;i<7;i++)s+=bx(x+2,F0-10-i*9-(i>3?u*34:0),16,7,1);return s};
const seat=(x,y,w=40)=>bx(x,y,w,8)+ln(x+w/2,y+8,x+w/2,F0,5);
// h quadril, to tronco, a [braço, antebraço], l [coxa, canela, pé]; hot = músculos em destaque
const FG={
leg:{hot:['th','to0'],A:{h:[80,112],to:152,a:[-42,-8],l:[108,2,135]},B:{h:[80,112],to:152,a:[-42,-8],l:[56,46,135]},
 eq:(j,u)=>{const[x,y]=j.an,q=.707;const px=x+7*q,py=y-7*q;return ln(30,F0,200,-20+20,4)+ln(px-24*q,py-24*q,px+22*q,py+22*q,7)+ln(px,py,px+34*q,py-34*q,5)+`<circle cx="${px+24*q}" cy="${py-24*q}" r="19" fill="var(--eq)" opacity=".85"/>`+ln(28,84,84,122,8)+ln(84,124,96,124,8)+ln(60,112,60,F0,5)}},
sup:{hot:['ua','pec'],A:{h:[84,108],to:96,a:[-148,8],l:[0,-88,0]},B:{h:[84,108],to:96,a:[-6,2],l:[0,-88,0]},
 eq:(j,u)=>seat(66,116)+ln(68,112,62,46,8)+stack(196,u)+ln(150,-18,j.w[0],j.w[1],4)+ln(150,-18,206,-18,3)+ln(j.w[0],j.w[1]-8,j.w[0],j.w[1]+8,6)},
pux:{hot:['lat','ua'],A:{h:[92,108],to:93,a:[74,92],l:[0,-88,0]},B:{h:[92,108],to:100,a:[-68,74],l:[0,-88,0]},
 eq:(j,u)=>seat(72,116)+bx(108,90,22,9,4)+ln(120,99,148,99,4)+ln(148,99,148,F0,4)+stack(182,u)+ln(j.w[0],-26,192,-26,3)+ln(j.w[0],-26,j.w[0],j.w[1],2)+bx(j.w[0]-9,j.w[1]-4,18,6)},
flex:{hot:['th'],A:{h:[84,96],to:108,a:[-52,-6],l:[0,-8,80]},B:{h:[84,96],to:108,a:[-52,-6],l:[0,-108,-20]},
 eq:(j,u)=>seat(66,104,46)+ln(68,100,50,44,8)+bx(96,79,20,8,4)+ln(122,96,j.an[0],j.an[1]+13,3)+ci(j.an[0]-Math.sin(j.g.sh)*0+Math.sin(-j.g.sh)*-9,j.an[1]+Math.cos(j.g.sh)*9,6)+stack(196,u)},
pan:{hot:['sh'],toe:[126,132],A:{to:90,a:[-60,60],l:[-90,-90,14]},B:{to:90,a:[-60,60],l:[-90,-90,-44]},
 eq:(j,u)=>bx(116,136,44,14,2)+bx(j.s[0]-10,j.s[1]-9,30,8,4)+ln(j.s[0]+18,j.s[1]-5,176,j.s[1]-5,5)+ln(176,-28,176,F0,4)+ln(j.w[0]+2,j.w[1]-4,j.w[0]+2,j.w[1]+6,5)},
pra:{hot:['to'],A:{h:[122,121],to:174,a:[-90,180],l:[-7,-9,-85]},B:{h:[122,119],to:176,a:[-90,180],l:[-9,-9,-85]},eq:()=>bx(38,147,176,4,2)},
aga:{hot:['th','to0'],ank:[122,143],A:{to:66,a:[-72,62],l:[4,-106,0]},B:{to:90,a:[-72,62],l:[-90,-90,0]},rev:0,
 eq:j=>bx(56,122,42,8)+ln(64,130,64,F0,5)+ln(90,130,90,F0,5),top:j=>db(j.w[0]+4,j.w[1],1)},
rem:{hot:['lat','ua'],A:{h:[80,112],to:80,a:[-14,-4],l:[12,-18,72]},B:{h:[80,112],to:94,a:[-128,12],l:[12,-18,72]},
 eq:(j,u)=>bx(56,120,62,8)+ln(70,128,70,F0,5)+ln(108,128,108,F0,5)+ln(160,92,164,132,6)+stack(200,u)+ln(j.w[0],j.w[1],200,88,2)+ln(j.w[0],j.w[1]-6,j.w[0],j.w[1]+6,6)},
des:{hot:['ua','del'],A:{h:[92,108],to:93,a:[-58,82],l:[0,-88,0]},B:{h:[92,108],to:93,a:[78,92],l:[0,-88,0]},
 eq:(j,u)=>seat(72,116)+ln(74,112,74,40,8)+stack(196,u)+ln(j.w[0]-6,j.w[1],j.w[0]+10,j.w[1],6)+ln(j.w[0]+10,j.w[1],168,40,4)+ln(168,40,168,F0,4)},
elv:{hot:['to0','th'],sho:[58,139],ik:[150,143],A:{to:180,a:[-4,0],l:[0,0,0]},B:{to:212,a:[-6,-4],l:[0,0,0]},eq:j=>bx(20,147,180,4,2)+bx(j.h[0]-12,j.h[1]-18,24,8,3)},
ros:{hot:['ua'],ank:[116,143],A:{to:90,a:[-92,-84],l:[-90,-90,0]},B:{to:90,a:[-86,62],l:[-90,-90,0]},eq:()=>'',top:j=>db(j.w[0],j.w[1],0)},
tri:{hot:['ua'],ank:[100,143],A:{to:80,a:[-96,42],l:[-84,-94,0]},B:{to:80,a:[-96,-82],l:[-84,-94,0]},
 eq:(j,u)=>stack(186,u)+ln(150,-24,196,-24,3)+ln(150,-24,j.w[0],j.w[1],2)+ln(j.w[0],j.w[1],j.w[0]+4,j.w[1]+9,5)},
bug:{hot:['to'],A:{h:[122,137],to:180,a:[90,90],l:[90,0,60],a2:[90,90],l2:[90,0,60]},B:{h:[122,137],to:180,a:[90,90],l:[14,8,80],a2:[158,166],l2:[90,0,60]},eq:()=>bx(24,147,190,4,2)},
run:{hot:['th','sh'],A:{h:[112,70],to:82,a:[-135,-30],l:[-48,-100,-10],a2:[-50,50],l2:[-112,-160,-70]},B:{h:[112,70],to:82,a:[-50,50],l:[-112,-160,-70],a2:[-135,-30],l2:[-48,-100,-10]},eq:()=>bx(44,146,150,8,4)+ln(186,146,202,58,5)+ln(202,58,184,58,5)}
};
const R=Math.PI/180,V=(p,a,l)=>[p[0]+Math.cos(a*R)*l,p[1]-Math.sin(a*R)*l];
function solve(f,u){
 const mx=(a,b)=>a+(b-a)*u,arr=k=>f.A[k]&&f.A[k].map((x,i)=>mx(x,f.B[k][i]));
 const to=mx(f.A.to,f.B.to),a=arr('a'),l=arr('l'),a2=arr('a2'),l2=arr('l2');let h=arr('h');
 if(f.toe){const an=V(f.toe,l[2]+180,L.ft);h=V(V(an,l[1]+180,L.sh),l[0]+180,L.th)}
 if(f.ank)h=V(V(f.ank,l[1]+180,L.sh),l[0]+180,L.th);
 if(f.sho)h=V(f.sho,to+180,L.to);
 const s=V(h,to,L.to),j={h,s,hd:V(s,f.sho?180:to>140?to:to-4,L.hd),g:{sh:l[1]*R}};
 j.e=V(s,a[0],L.ua);j.w=V(j.e,a[1],L.fa);
 if(f.ik){const dx=f.ik[0]-h[0],dy=h[1]-f.ik[1],d=Math.min(Math.hypot(dx,dy),L.th+L.sh-.1),b=Math.atan2(dy,dx)/R,c=Math.acos((L.th**2+d*d-L.sh**2)/(2*L.th*d))/R;j.k=V(h,b+c,L.th);j.an=f.ik}
 else{j.k=V(h,l[0],L.th);j.an=V(j.k,l[1],L.sh)}
 j.t=V(j.an,l[2],L.ft);
 if(a2){j.e2=V(s,a2[0],L.ua);j.w2=V(j.e2,a2[1],L.fa);j.k2=V(h,l2[0],L.th);j.an2=V(j.k2,l2[1],L.sh);j.t2=V(j.an2,l2[2],L.ft)}
 return j}
function figIn(id,u){
 const f=FG[id],j=solve(f,u),hot=k=>f.hot.includes(k)?'hot':'fig',S=(p,q,w,c)=>ln(p[0],p[1],q[0],q[1],w,c);
 let o=ln(8,F0+4,232,F0+4,3,'floor');
 if(j.e2)o+=S(j.s,j.e2,9,'far')+S(j.e2,j.w2,8,'far')+S(j.h,j.k2,13,'far')+S(j.k2,j.an2,10,'far')+S(j.an2,j.t2,7,'far');
 o+=f.eq(j,u);
 o+=S(j.h,j.k,14,hot('th'))+S(j.k,j.an,10,hot('sh'))+S(j.an,j.t,7,'fig')+S(j.h,j.s,18,hot('to'));
 const m=t=>[j.h[0]+(j.s[0]-j.h[0])*t,j.h[1]+(j.s[1]-j.h[1])*t];
 if(hot('to0')=='hot')o+=S(m(0),m(.12),19,'hot');
 if(hot('lat')=='hot'||hot('pec')=='hot')o+=S(m(.55),m(.92),18,'hot');
 o+=`<circle cx="${j.hd[0].toFixed(1)}" cy="${j.hd[1].toFixed(1)}" r="11" fill="var(--fig)"/>`;
 o+=S(j.s,j.e,13,'gap')+S(j.e,j.w,12,'gap')+S(j.s,j.e,9,hot('ua'))+S(j.e,j.w,8,'fig');
 if(hot('del')=='hot')o+=S(j.s,V(j.s,0,.1),13,'hot');
 if(f.top)o+=f.top(j);
 return o}
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const fig=(id,live)=>`<svg class="fig" viewBox="0 -34 240 194" role="img" aria-label="Animação: ${id=='run'?'corrida':EX[id].n}" ${live?`data-f="${id}"`:''}>${figIn(id,id=='run'?0:.0)}</svg>`;
let figPause=still;
function phase(id,t){ // 1,1 s de força, 0,6 s de pausa, 2,8 s de volta, 0,5 s embaixo
 const e=x=>x*x*(3-2*x);
 if(id=='run'){const p=t/330%2;return[p<1?e(p):e(2-p),'']}
 t%=5000;const x=EX[id];
 return t<1100?[e(t/1100),x.go+': 1 segundo']:t<1700?[1,'Segure']:t<4500?[1-e((t-1700)/2800),x.back+': 3 segundos']:[0,'Prepare']}
function anim(t){requestAnimationFrame(anim);if(figPause)return;
 for(const s of document.querySelectorAll('svg[data-f]')){const[u,c]=phase(s.dataset.f,t);s.innerHTML=figIn(s.dataset.f,u);
  const k=s.parentNode.querySelector('.cap');if(k&&k.textContent!=c)k.textContent=c}}
requestAnimationFrame(anim);
