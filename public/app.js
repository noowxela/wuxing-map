{
const $=i=>document.getElementById(i),E=['金','木','水','火','土'],V={金:'jin',木:'mu',水:'shui',火:'huo',土:'tu'},ORD=['土','金','水','木','火'];
const WHAT={水:'水面',木:'植被',土:'建成地和空地',金:'商业、工业用地',火:'零售用地和影院、剧场、夜店'};
const NOTE=['看每格比同一座城一般的格子更突出的是哪一行，五行会比较平均。','看每格哪个信号最大，建成区多半是土。','只看 2021 年的水面、植被和承载地，没有金和火。'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),pct=x=>Math.round(x*100)+'%';
const en=m=>m==='Kuala Lumpur City Centre'?'KLCC':m; // 地名显示英文／马来文原名，中文只作辅助和搜索
// 三座城。每座城自己的资料、镜头、选中的格子都放在 ST 里，use(id) 换到那座城；并排时两张画布各画一座
const CI={kl:{n:'吉隆坡',all:'全城',rim:'市界',pre:'',home:'Petronas Twin Towers',km:'243',T:['Kuala Lumpur City Centre','Bukit Bintang','Chow Kit','Bangsar','Brickfields','Mont Kiara','Taman Tun Dr Ismail','Desa ParkCity','Kepong','Sentul','Setapak','Wangsa Maju','Cheras','Bandar Tasik Selatan','Sri Petaling','Bukit Jalil']},
 jb:{n:'新山',all:'全县',rim:'县界',pre:'jb-',home:'City Square',km:'1,034',T:['City Square','Mid Valley Southkey','Larkin','Taman Molek','Mount Austin','Taman Johor Jaya','Bandar Baru Permas Jaya','Masai','Pasir Gudang','Ulu Tiram','Tampoi','Skudai','Taman Universiti','Bukit Indah','Medini','Gelang Patah'],wood:'新山算的是整个县，有很多园丘和乡村'},
 pg:{n:'槟城',all:'全岛',rim:'岛边',pre:'pg-',home:'KOMTAR',km:'309',T:['KOMTAR','Khoo Kongsi','Gurney Paragon','Tanjong Tokong','Tanjong Bungah','Batu Ferringhi','Teluk Bahang','Ayer Itam','Farlim','Jelutong','Gelugor','Queensbay Mall','Bayan Baru','Bayan Lepas','Batu Maung','Balik Pulau'],wood:'槟城算的是整个槟岛，中间多是山林'}};
const IDS=['kl','pg','jb'];
const ST={},cvs=[$('map'),$('map2')];let cur='kl',now='',duo=false,pair=['kl','pg'];
let cv=cvs[0],g=cv.getContext('2d');const calm=matchMedia('(prefers-reduced-motion:reduce)');
let M,C,at={},PL,P={},mode=0,only='',sel=null,lay='flat',W=0,H=0,dpr=1,view={k:1,x:0,y:0},mats=null,anim=0,col={};
const el=c=>c.a[mode][0],sec=c=>[...c.a[mode].slice(2)],mid=c=>c.a[mode][1]==='+';
const get=f=>fetch(f).then(r=>{if(!r.ok)throw Error(f);return r.json()});
const keep=()=>{if(now)Object.assign(ST[now],{M,C,at,PL,P,FINE,bmp,sel,view,mats,me,W,H,cv,g})};
function use(id){if(id===now)return;keep();now=id;({M,C,at,PL,P,FINE,bmp,sel,view,mats,me,W,H,cv,g}=ST[id])}
const active=()=>duo?pair:[cur],each=f=>{for(const id of active()){use(id);f(id)}use(cur)};
const load=id=>CI[id].wait||=Promise.all([get(CI[id].pre+'cells.json'),get(CI[id].pre+'base.json')]).then(([c,b])=>{
 const s={C:c,at:{},P:{},PL:{},FINE:{},bmp:{},sel:null,me:null,view:{k:1,x:0,y:0},mats:null,W:0,H:0,cv:cvs[0],g:cvs[0].getContext('2d')},m=b.find(x=>x.t==='meta');for(const x of c)s.at[x.c+','+x.r]=x;
 for(const x of b)if(x.d)s.P[x.t]=poly(x.d,x.t==='edge'||x.t==='lake');m.names=b.filter(x=>x.t==='place');for(const p of m.names){p.k={'Kuala Lumpur City Centre':'klcc','Taman Tun Dr Ismail':'ttdi','JB Sentral':'ciq 关卡','Mid Valley Southkey':'midvalley 美迪谷'}[p.m];p.c=id}
 m.names.sort((a,b)=>[1,0,2][a.b]-[1,0,2][b.b]);m.rims=b.find(x=>x.t==='edge').d;m.rim=m.rims[0];s.M=m;ST[id]=s}).catch(e=>{CI[id].wait=null;throw e});
async function fine(id){const F=ST[id].FINE;if(size===500||F[size])return;const a=await get(CI[id].pre+'fine.json');for(const f of a){f.px=await unzip(f.d);delete f.d;f.hist=new Float64Array(256);for(const v of f.px)f.hist[v]++;F[f.s]=f}}

// 小格子：10 米用原始卫星分类，100 米是它的汇总。每格一个字节，画成位图
let size=500,FINE={},bmp={};
const LC=['水面','植被','建成地','空地或耕地'];
const unzip=async b=>new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const tab=F=>(F.tab||={})[mode]||=Int8Array.from({length:256},(_,v)=>v===255||F.lut&&!F.lut[v]?-1:F.lut?F.lut[v][mode]:Math.floor(v/5**mode)%5);
const elAt=(F,i)=>tab(F)[F.px[i]];
const rgb=c=>(c.match(/[\d.]+/g)||[0,0,0]).slice(0,3).map(Number);
function layer(e){ // e 空 = 五行合成一张；否则只画一行，给拆开的板用
 const id=[size,mode,e||'all',e?'':only].join();if(bmp[id])return bmp[id];
 const F=FINE[size],q=e&&size===10?F.w>4e3?4:2:1,w=Math.floor(F.w/q),h=Math.floor(F.h/q),T=tab(F),px=F.px,want=e?E.indexOf(e):-1;
 const pal=E.map((x,i)=>{const[r,g2,b]=rgb(col[V[x]]),a=e?(i===want?255:0):only&&only!==x?34:255;return(a<<24|b<<16|g2<<8|r)>>>0});
 // 手机的画布最多约 1600 万像素，新山要分成两张；缩得很小时改画预先缩好的一张
 const half=w*h>15e6?w>>1:0,L={q,w,h,parts:(half?[[0,half+1],[half-1,w]]:[[0,w]]).map(([a,b])=>{const c=document.createElement('canvas');c.width=b-a;c.height=h;const c2=c.getContext('2d'),im=c2.createImageData(b-a,h),u=new Uint32Array(im.data.buffer);
  for(let y=0,i=0;y<h;y++)for(let x=a,j=y*q*F.w+a*q;x<b;x++,j+=q,i++){const k=T[px[j]];if(k>=0)u[i]=pal[k]}c2.putImageData(im,0,0);return[a,c]})};
 if(w*h>3e6){const c=document.createElement('canvas');c.width=Math.ceil(w/4);c.height=Math.ceil(h/4);const c2=c.getContext('2d');c2.imageSmoothingQuality='high';c2.scale(.25,.25);for(const[a,p]of L.parts)c2.drawImage(p,a,0);L.small=c}
 const keep=e?ORD.map(o=>[size,mode,o,''].join()):[];for(const k in bmp)if(e?!keep.includes(k):true)if(!e||!k.includes('all'))delete bmp[k];return bmp[id]=L}
function blit(e,x,a){const b=layer(e),m=b.q*size,pw=m*Math.hypot(x[0],x[1])*dpr;g.globalAlpha=a;g.imageSmoothingEnabled=pw<1.2;g.imageSmoothingQuality='high';if(b.small&&pw<.25)g.drawImage(b.small,0,0,b.small.width*m*4,b.small.height*m*4);else for(const[a,c]of b.parts)g.drawImage(c,a*m,0,c.width*m,b.h*m)}
const span=x=>x>=1e4?(x/1e4).toFixed(1)+' 万':String(x);
// 格角轻微错开，画成手绘色块；统计单位仍是 500 米方格
const rnd=(a,b,s)=>{const v=Math.sin(a*127.1+b*311.7+s*74.7)*43758.5453;return v-Math.floor(v)-.5};
const cor=(c,r)=>[(c+rnd(c,r,1)*.34)*M.s,(r+rnd(c,r,2)*.34)*M.s];
// 我的位置：{x,y} 是图上的米，acc 是误差（米）；只留在这个页面里
let me=null,arm=false;
function toMap(lat,lon){ // WGS84 → UTM（吉隆坡 47N，新山 48N）→ 图上坐标
 const R=Math.PI/180,a=6378137,f=1/298.257223563,k=.9996,e2=f*(2-f),ep=e2/(1-e2),p=lat*R,n=a/Math.sqrt(1-e2*Math.sin(p)**2),t=Math.tan(p)**2,c=ep*Math.cos(p)**2,A=(lon-(M.z*6-183))*R*Math.cos(p);
 const m=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*p-(3*e2/8+3*e2**2/32+45*e2**3/1024)*Math.sin(2*p)+(15*e2**2/256+45*e2**3/1024)*Math.sin(4*p)-35*e2**3/3072*Math.sin(6*p));
 const x=5e5+k*n*(A+(1-t+c)*A**3/6+(5-18*t+t*t+72*c-58*ep)*A**5/120),y=k*(m+n*Math.tan(p)*(A*A/2+(5-t+9*c+4*c*c)*A**4/24+(61-58*t+t*t+600*c-330*ep)*A**6/720));
 return[x-M.e[0],M.e[1]+M.h-y]}
function readPlace(s){ // 坐标或 Google 地图长链接
 try{s=decodeURIComponent(s)}catch{}
 const m=s.match(/!3d(-?\d+\.?\d*)!4d(-?\d+\.?\d*)/)||s.match(/(-?\d{1,3}(?:\.\d+)?)\s*°?\s*[,，\s]\s*(-?\d{1,3}(?:\.\d+)?)/);if(!m)return null;
 let a=+m[1],b=+m[2];if(Math.abs(a)>90&&Math.abs(b)<=90)[a,b]=[b,a];return Math.abs(a)<=80&&Math.abs(b)<=180?[a,b]:null}
const say=t=>{$('hereMsg').textContent=t;$('here').hidden=false};
const manual=on=>{$('byHand').hidden=!on};
const inside=(x,y)=>{g.setTransform(1,0,0,1,0,0);return g.isPointInPath(P.edge,x,y)};
const km=m=>m<950?Math.max(10,Math.round(m/10)*10)+' 米':(m/1000).toFixed(m<9950?1:0)+' 公里';
const rimAt=(x,y)=>{let d=1e12,n;for(const q of M.rims)for(let i=0;i<q.length-3;i+=2){const ax=q[i],ay=q[i+1],bx=q[i+2]-ax,by=q[i+3]-ay,u=Math.max(0,Math.min(1,((x-ax)*bx+(y-ay)*by)/(bx*bx+by*by||1))),h=Math.hypot(ax+u*bx-x,ay+u*by-y);if(h<d){d=h;n=[ax+u*bx,ay+u*by]}}return[d,n]};
// 换到某座城；并排时若它不在画面上，就换掉右边那座
async function go(id){if(id===cur)return true;if(duo){if(!pair.includes(id)&&!await city(pair[0],id))return false;cur=id;use(cur);return true}return city(id)}
async function place(lat,lon,acc,how){ // 先看落在哪座城；都不在就用最近的那座
 say('正在标出位置…');await Promise.all(IDS.map(x=>load(x).catch(()=>{})));let best=null;for(const id of Object.keys(ST)){use(id);const p=toMap(lat,lon),d=inside(...p)?0:rimAt(...p)[0];if(!best||d<best.d)best={id,p,d}}use(cur);
 if(!await go(best.id))return;setMe(...best.p,acc,how)}
function setMe(x,y,acc,how){for(const id in ST)ST[id].me=null;me={x,y,acc,out:!inside(x,y)};only='';stats();
 if(me.out){const[d,n]=rimAt(x,y);me.d=d;const w=['东','东南','南','西南','西','西北','北','东北'][Math.round(Math.atan2(y-n[1],x-n[0])/(Math.PI/4)+8)%8];
  if(lay!=='flat')open('flat');else fit();paint();info();say(`你在图外，离${CI[cur].n}${CI[cur].rim}最近，在它${w}边约 ${km(d)}。这里只有吉隆坡直辖区、槟岛和新山县的结果。`)}
 else{const c=cell(x,y);if(c)pick(c);look(x,y,size===10?22:size===100?9:5);say(how+(acc>size/2?`误差约 ${km(acc)}，比一格还大，也可能是旁边的格子。`:acc?`误差约 ${km(acc)}。`:''))}
 if(innerWidth<=860)$('stage').scrollIntoView({behavior:calm.matches?'auto':'smooth',block:'start'})}
function locate(){if(!M)return;arm=false;manual(false);const no=t=>{say(t);manual(true)};
 if(!navigator.geolocation||!isSecureContext)return no('这里读不到定位，请自己标：');
 $('loc').disabled=true;say('正在找你的位置…');
 navigator.geolocation.getCurrentPosition(p=>{$('loc').disabled=false;const c=p.coords;place(c.latitude,c.longitude,c.accuracy,`已标出你现在的位置，`)},
  e=>{$('loc').disabled=false;no(e.code===1?/claude/.test(location.hostname)?'claude.ai 里的页面不能读取定位，请自己标：':'浏览器没有允许这个页面读取定位。可以在浏览器设置里打开，或者自己标：':e.code===3?'等太久，没找到位置。再按一次，或者自己标：':'这台设备现在给不出位置。再按一次，或者自己标：')},{enableHighAccuracy:true,timeout:12000,maximumAge:30000})}
const mine=c=>{const d=me&&!me.out&&cell(me.x,me.y);return!!d&&d.c===c.c&&d.r===c.r};
function halo(x){const[X,Y]=mul(x,(sel.c+.5)*size,(sel.r+.5)*size);g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;for(const[c,w]of[['#fff',5],['#152a35',2.5]]){g.beginPath();g.arc(X,Y,13,0,7);g.strokeStyle=c;g.lineWidth=w;g.stroke()}}
function pin(x){const[X0,Y0]=mul(x,me.x,me.y),X=Math.max(26,Math.min(W-26,X0)),Y=Math.max(84,Math.min(H-90,Y0)),off=X!==X0||Y!==Y0;g.setTransform(dpr,0,0,dpr,0,0);
 if(!off&&me.acc){g.beginPath();g.arc(X,Y,Math.max(12,me.acc*view.k),0,7);g.globalAlpha=.2;g.fillStyle='#d6127e';g.fill();g.globalAlpha=.8;g.strokeStyle='#d6127e';g.lineWidth=1.5;g.stroke()}
 g.globalAlpha=1;if(off){const a=Math.atan2(Y0-Y,X0-X);g.save();g.translate(X,Y);g.rotate(a);g.beginPath();g.moveTo(21,0);g.lineTo(8,-10);g.lineTo(8,10);g.closePath();g.fillStyle='#d6127e';g.fill();g.restore()}
 g.beginPath();g.arc(X,Y,9,0,7);g.fillStyle='#d6127e';g.fill();g.strokeStyle='#fff';g.lineWidth=3;g.stroke();
 const s=me.out?`你，图外 ${km(me.d)}`:'你在这里';g.font='700 14px "Noto Sans SC",sans-serif';g.textBaseline='middle';g.textAlign=X>W/2?'right':'left';const u=X+(X>W/2?-26:26);g.strokeStyle='#fff';g.lineWidth=5;g.strokeText(s,u,Y);g.fillStyle='#a00c5d';g.fillText(s,u,Y)}
function edge(p,c0,r0,c1,r1){const[a,b]=cor(c0,r0),[x,y]=cor(c1,r1),k=[Math.min(c0,c1),Math.min(r0,r1),c0===c1?3:4],d=rnd(...k)*150;p.quadraticCurveTo((a+x)/2+(c0===c1?d:0),(b+y)/2+(c0===c1?0:d),x,y)}
function shape(p,{c,r}){p.moveTo(...cor(c,r));edge(p,c,r,c+1,r);edge(p,c+1,r,c+1,r+1);edge(p,c+1,r+1,c,r+1);edge(p,c,r+1,c,r);p.closePath()}
const poly=(ds,shut)=>{const p=new Path2D();for(const d of ds){p.moveTo(d[0],d[1]);for(let i=2;i<d.length;i+=2)p.lineTo(d[i],d[i+1]);if(shut)p.closePath()}return p};
function group(){PL={};if(size!==500){const F=FINE[size],n=[0,0,0,0,0];tab(F).forEach((k,v)=>{if(k>=0)n[k]+=F.hist[v]});E.forEach((e,i)=>PL[e]={n:n[i],k:n[i]*size*size/1e6});return}
 for(const e of E)PL[e]={hi:new Path2D(),lo:new Path2D(),rim:new Path2D(),n:0,k:0};
 for(const c of C){const e=el(c),q=PL[e];shape(mid(c)?q.hi:q.lo,c);q.n++;q.k+=c.k;
  for(const[dc,dr,a]of[[0,-1,[0,0,1,0]],[1,0,[1,0,1,1]],[0,1,[1,1,0,1]],[-1,0,[0,1,0,0]]]){const o=at[(c.c+dc)+','+(c.r+dr)];if(o&&el(o)===e)continue;q.rim.moveTo(...cor(c.c+a[0],c.r+a[1]));edge(q.rim,c.c+a[0],c.r+a[1],c.c+a[2],c.r+a[3])}}}

const mul=([a,b,c,d,e,f],x,y)=>[a*x+c*y+e,b*x+d*y+f];
function goal(l){ // 每层一个仿射矩阵：底图 + 五行
 const n=6,o=[];
 if(l==='flat'){const m=[view.k,0,0,view.k,view.x,view.y];return Array(n).fill(m)}
 if(l==='tile'){const[top,bot]=pad(now,W),[k,cols]=[1,2,3].map(c=>[Math.min((W/c-24)/M.w,((H-top-bot)/(n/c)-34)/M.h),c]).sort((a,b)=>b[0]-a[0])[0],rows=n/cols,w=W/cols,h=(H-top-bot)/rows;
  for(let i=0;i<n;i++)o.push([k,0,0,k,w*(i%cols)+(w-M.w*k)/2,top+h*(Math.floor(i/cols))+24]);return o}
 const wide=W>H*1.05,th=wide?-.62:-.5,sy=.5,ca=Math.cos(th),sa=Math.sin(th),bw=M.w*ca-M.h*sa,bh=(M.h*ca-M.w*sa)*sy;
 const gx=wide?bw*.13:0,gy=bh*(wide?.36:.4),[top,bot]=pad(now,W),k=Math.min((W-(wide?200:130))/(bw+gx*5),(H-top-bot)/(bh+gy*5));
 const x0=(W-(wide?80:86)-(bw+gx*5)*k)/2,y0=top+4+(H-top-bot-(bh+gy*5)*k)/2+gy*5*k-M.w*sa*sy*k;
 for(let i=0;i<n;i++)o.push([k*ca,k*sa*sy,-k*sa,k*ca*sy,x0+i*gx*k,y0-i*gy*k]);return o}
const tall=()=>innerWidth<=860;
const pad=(id,w)=>duo?tall()?id===pair[0]?[92,10]:[38,66]:[108,74]:[w<700&&lay==='flat'?112:76,74]; // 上下留给按钮的高度
const room=(id,s)=>{const[t,b]=pad(id,s.W);return Math.min((s.W-32)/s.M.w,(s.H-t-b)/s.M.h)};
function fit(){keep();const[t,b]=pad(now,W),k=Math.min(...active().filter(id=>duo||id===now).map(id=>room(id,ST[id])));view={k,k0:k,x:(W-M.w*k)/2,y:t+(H-t-b-M.h*k)/2}} // 并排时两边同一比例尺
const set=m=>g.setTransform(dpr*m[0],dpr*m[1],dpr*m[2],dpr*m[3],dpr*m[4],dpr*m[5]);
const st=(p,c,w,a=1)=>{g.globalAlpha=a;g.strokeStyle=c;g.lineWidth=w;g.stroke(p)};
function lines(px,a,dark){const z=Math.min(3,view.k/view.k0),c=dark||col.ink;st(P.mw,c,2.1*px*z**.5,.62*a);st(P.pr,c,1.3*px*z**.5,.5*a);st(P.se,c,.8*px*z**.5,.42*a);if(z>1.7)st(P.te,c,.7*px*z**.4,.36*a)}
function wash(e,px,a){const q=PL[e],c=col[V[e]];g.globalAlpha=a;g.fillStyle=c;g.fill(q.hi);g.globalAlpha=a*.66;g.fill(q.lo);
 st(q.rim,c,5*px,a*.35);st(q.rim,e==='金'?'#8d9a96':'#0d1f2a',1*px,a*(e==='金'?.6:.42))}
function draw(){
 const t=mats.t,m=mats.m,open=t>0;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,cv.width,cv.height);g.lineJoin=g.lineCap='round';
  for(let i=0;i<6;i++){const x=m[i],px=1/Math.hypot(x[0],x[1]),e=ORD[i-1];
  if(i===0||open){ // 板
   const th=i?4:7;g.globalAlpha=i?t*.55:1;g.fillStyle=col.side;set([...x.slice(0,5),x[5]+th]);g.fill(P.edge);
   set(x);g.globalAlpha=i?t*(lay==='tile'?1:.5):1;g.fillStyle=e==='金'?col.side:col.plate;g.fill(P.edge);
   st(P.edge,col.ink,1.2*px,i?t*.7:.9)}
  set(x);g.save();g.clip(P.edge);
  if(i===0){if(open){g.globalAlpha=t;g.fillStyle='#2c4f96';g.fill(P.lake);st(P.river,'#2c4f96',1.6*px,t);lines(px*.8,t)}}
  else{if(size!==500){if(open)blit(e,x,1);else if(i===1)blit('',x,1)}else{const dim=!open&&only&&only!==e;wash(e,px,dim?.13:1)}}
  g.restore()}
 if(t<1){const x=m[0],px=1/x[0];set(x);g.save();g.clip(P.edge);g.globalAlpha=(1-t)*.8;g.fillStyle='#2c4f96';g.fill(P.lake);st(P.river,'#2c4f96',2.2*px,(1-t)*.75);lines(px*(size===10?.7:1),(1-t)*(size===10?.8:1),'#152a35');g.restore();
  if(t===0){if(sel){const p=new Path2D(),s=M.s;if(sel.f)p.rect(sel.c*size,sel.r*size,size,size);else if(mine(sel))p.rect(sel.c*s,sel.r*s,s,s);else shape(p,sel);st(p,'#fff',7*px);st(p,'#152a35',3*px);if(size*view.k<9)halo(x)}names(x);if(me)pin(x)}}
 g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=t;
 if(open){g.textBaseline='middle';for(let i=0;i<6;i++){const e=ORD[i-1],x=m[i];let px,py;
   if(lay==='tile'){[px,py]=mul(x,M.w/2,0);py-=12;g.textAlign='center'}else{px=-1e9;for(let j=0;j<M.rim.length;j+=2){const q=mul(x,M.rim[j],M.rim[j+1]);if(q[0]>px)[px,py]=q}px+=8;g.textAlign='left'}
   const k=PL[e]?.k/PL.all;g.font='900 21px "Noto Serif SC",serif';const a=e||'底图',b=e?k&&k<.01?(k*100).toFixed(1)+'%':pct(k):'道路和水';g.strokeStyle=col.sea;g.lineWidth=5;g.fillStyle=col.ink;
   if(lay==='tile'){const s=a+'  '+b;g.font='700 16px "Noto Serif SC",serif';g.strokeText(s,px,py);g.fillText(s,px,py)}
   else{g.strokeText(a,px,py);g.fillText(a,px,py);const w=g.measureText(a).width;g.font='500 14px "Noto Sans SC",sans-serif';if(e){g.strokeText(b,px+w+7,py+1);g.fillText(b,px+w+7,py+1)}}}}
 g.globalAlpha=1;if(open&&duo)caption()}
function caption(){const y=tall()?now===pair[0]?74:20:84;g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;g.textAlign='left';g.textBaseline='middle';g.strokeStyle=col.sea;g.lineWidth=5;g.fillStyle=col.ink;g.font='900 22px "Noto Serif SC",serif';const s=CI[now].n,w=g.measureText(s).width,t=CI[now].km+' 平方公里';g.strokeText(s,16,y);g.fillText(s,16,y);g.font='500 14px "Noto Sans SC",sans-serif';g.strokeText(t,24+w,y+2);g.fillText(t,24+w,y+2);return[10,y-14,30+w+g.measureText(t).width,y+16]}
function names(x){const z=view.k/view.k0,box=duo?[caption()]:[],done={};g.setTransform(dpr,0,0,dpr,0,0);g.textAlign='center';g.textBaseline='middle';
 for(const p of PL.names){if(done[p.m]||p.b===2&&z<1.7||p.b===0&&z<3)continue;const[X,Y]=mul(x,...p.p);if(X<30||Y<60||X>W-30||Y>H-20)continue;
  const s=p.b===1?14:13;g.font=(p.b===1?'700 ':'500 ')+s+'px "Noto Sans SC",sans-serif';const w=g.measureText(en(p.m)).width/2+5,b=[X-w,Y-s*.75,X+w,Y+s*.75];
  if(box.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]))continue;box.push(b);done[p.m]=1;
  g.globalAlpha=1;g.strokeStyle='#ffffffe0';g.lineWidth=4;g.strokeText(en(p.m),X,Y);g.fillStyle=p.b===2?'#a3210c':'#152a35';g.fillText(en(p.m),X,Y)}}

const NOFINE='小格子的资料没读到。请刷新再试，或更新浏览器。';
function keepSel(){if(sel&&sel.s===size)return;const p=me&&!me.out?[me.x,me.y]:sel?[(sel.c+.5)*sel.s,(sel.r+.5)*sel.s]:M.names.find(x=>x.m===CI[now].home).p,c=cell(...p)||cell(...M.names.find(x=>x.m===CI[now].home).p);c.s=size;sel=c}
let turn=0;
async function city(id,vs=''){const both=!!vs,two=[id,vs],my=++turn,old=$('find').textContent;$('find').textContent='正在读取地图…';
 try{for(const x of both?two:[id]){await load(x);await fine(x)}}catch{if(my===turn){$('find').textContent=old;say('这座城的资料没读到。请再按一次。')}return false}
 if(my!==turn)return false;const was=duo;cancelAnimationFrame(anim);anim=0;duo=both;if(duo)pair=two;cur=id;arm=false;if(duo&&mode===0){mode=1;back=true}else if(!duo&&back){mode=0;back=false}
 keep();now='';for(const x in ST){const s=ST[x],c=cvs[duo&&x===pair[1]?1:0];s.cv=c;s.g=c.getContext('2d');s.view={k:1,x:0,y:0};s.mats=null;if(!active().includes(x))s.bmp={}}use(cur);
 $('stage').toggleAttribute('data-duo',duo);cvs[1].hidden=!duo;cvs.forEach((c,i)=>c.setAttribute('aria-label',`${CI[i?pair[1]:id].n}五行地图。点格子看说明，方向键移动选中的格子。`));
 if(duo){const[a,b]=pair.map(x=>ST[x].M),cut=(p,q)=>Math.round(Math.max(.38,Math.min(.6,p/(p+q)))*100)+'%';$('stage').style.setProperty('--wide',cut(a.w,b.w));$('stage').style.setProperty('--high',cut(a.h,b.h))}
 tabs(id);marks();each(keepSel);only='';stats();resize();info();return true}
const tabs=id=>{for(const x of $('city').children)x.setAttribute('aria-pressed',x.dataset.c===id);$('vs').innerHTML='<button type="button" data-c="">不并排</button>'+IDS.filter(x=>x!==id).map(x=>`<button type="button" data-c="${x}">跟${CI[x].n}比</button>`).join('');for(const x of $('vs').children)x.setAttribute('aria-pressed',x.dataset.c===(duo?pair[1]:''))};
let back=false;const marks=()=>{for(const x of $('mode').children){x.setAttribute('aria-pressed',+x.dataset.i===mode);if(x.dataset.i==='0'){x.textContent=`跟${CI[cur].all}比`;x.disabled=duo}}};
async function setSize(n){if(!M||n===size)return;
 const s0=size,old=$('find').textContent;size=n;if(n!==500&&active().some(id=>!ST[id].FINE[n]))$('find').textContent='正在读取小格子…';try{for(const id of active())await fine(id)}catch{size=s0;$('find').textContent=old;say(NOFINE);return}if(size!==n)return;for(const id in ST)ST[id].bmp={};bmp={};for(const x of $('grid').children)x.setAttribute('aria-pressed',+x.dataset.s===n);stats();if(only&&!some(only)){only='';stats()}
 each(()=>{keepSel();if(lay==='flat'&&view.k>view.k0*1.05)clamp()});info();paint()}
const some=e=>{let n=0;each(()=>n+=PL[e].n);return n};
let raf=0;const paint=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(!M)return;each(()=>{if(!W)return;if(!anim)mats={m:goal(lay),t:lay==='flat'?0:1};draw()})})};
function open(l){if(l===lay)return;const was=lay,A={},t1=l==='flat'?0:1,s=performance.now();each(id=>{lay=was;const o=mats||{m:goal(was),t:was==='flat'?0:1};lay=l;if(l==='flat')fit();A[id]={a:o.m,t0:o.t,b:goal(l)}});lay=l;const D=calm.matches?1:750;cancelAnimationFrame(anim);
 for(const x of $('lay').children)x.setAttribute('aria-pressed',x.dataset.l===l);$('zoom').hidden=l!=='flat';for(const c of cvs)c.style.touchAction='pan-y';
 const f=n=>{let u=Math.min(1,(n-s)/D);u=u<0?0:u;const q=u<.5?4*u*u*u:1-(2-2*u)**3/2;each(id=>{const{a,b,t0}=A[id];mats={m:a.map((p,i)=>p.map((v,j)=>v+(b[i][j]-v)*q)),t:t0+(t1-t0)*q};draw()});anim=u<1?requestAnimationFrame(f):0;if(!anim)paint()};anim=requestAnimationFrame(f)}

const most=()=>size===10?2.7:size===100?.75:.38; // 最大能放到一米几像素
function clamp(){view.k=Math.max(view.k0,Math.min(most(),view.k));const w=M.w*view.k,h=M.h*view.k;view.x=Math.min(W*.6,Math.max(W*.4-w,view.x));view.y=Math.min(H*.6,Math.max(H*.4-h,view.y));cv.style.touchAction=view.k>view.k0*1.05?'none':'pan-y'}
function zoom(f,x=W/2,y=H/2){if(lay!=='flat')return;const k=Math.max(view.k0,Math.min(most(),view.k*f)),q=k/view.k;if(k===view.k0){fit();cv.style.touchAction='pan-y'}else{view.x=x-(x-view.x)*q;view.y=y-(y-view.y)*q;view.k=k;clamp()}same();paint()}
function same(){if(!duo)return;const k=view.k;for(const id of active())if(id!==cur){use(id);const q=k/view.k,x=W/2,y=H/2;if(k<=view.k0)fit();else{view.x=x-(x-view.x)*q;view.y=y-(y-view.y)*q;view.k=k;clamp()}}use(cur)} // 并排时另一边跟着缩放
function look(x,y,z){if(lay!=='flat')open('flat');view.k=Math.max(view.k0,.028*z);view.x=W/2-x*view.k;view.y=H/2-y*view.k;clamp();same();paint()}

function pick(c){c.s=size;sel=c;info();paint()}
function fineInfo(c){const all=CI[cur].all,F=FINE[10],e=E[elAt(FINE[size],c.r*FINE[size].w+c.c)],X=(c.c+.5)*size,Y=(c.r+.5)*size,near=M.names.filter(p=>p.b<2).reduce((a,p)=>{const d=(p.p[0]-X)**2+(p.p[1]-Y)**2;return d<a[0]?[d,p]:a},[1e12])[1];
 const q=size/10,n=[0,0,0,0],o={c:0,r:0,v:0};let t=0;for(let y=c.r*q;y<c.r*q+q;y++)for(let x=c.c*q;x<c.c*q+q;x++){const v=F.px[y*F.w+x];if(v===255)continue;t++;n[v&3]++;o.c+=v>>2&1;o.r+=v>>3&1;o.v+=v>>4&1}
 const sh=PL[e].k/PL.all;let why,has;
 if(size===10){const g1=LC[n.findIndex(x=>x)],z=[o.c&&'商业或工业用地',o.r&&'零售用地'].filter(Boolean).join('和');has=`2021 年的卫星分类是${g1}。${z?`在标为${z}的范围里。`:'没有标为商业、工业或零售用地。'}${o.v?'这格里有影院、剧场或夜店。':''}`;
  why=mode<2&&(e==='金'||e==='火')?`这里的地面是${g1}，但${o.v&&!o.r?'有演艺地点':'在'+z+'里'}，商业信号比地表强，所以归${e}。`:`这里的地面是${g1}，所以归${e}。`}
 else{has=`水面 ${pct(n[0]/t)}，植被 ${pct(n[1]/t)}，建成地 ${pct(n[2]/t)}，空地或耕地 ${pct(n[3]/t)}。商业或工业用地 ${pct(o.c/t)}，零售用地 ${pct(o.r/t)}。${o.v?'有影院、剧场或夜店。':''}`;
  why=mode===0?`跟${CI[cur].all} ${span(FINE[size].n)}格比，这里最突出的是${WHAT[e]}。`:mode===1?`${WHAT[e]}的信号在这格最大。`:`${WHAT[e]}占得最多。`}
 $('info').innerHTML=duel()+`<div class="top"><span class="sq" data-e="${e}">${e}</span><div><h2>${esc(en(near.m))}</h2><p class="small">${duo?CI[cur].n+'，':''}${near.n===near.m?'这一带':esc(near.n.split('（')[0])+'附近'}${mine(c)?' · 你在这格':''}</p></div></div><p>${why}</p><h3>地上有什么</h3><p>${has}</p><h3>${all}有多少</h3><p>偏${e}的格子占 ${sh<.1?(sh*100).toFixed(1)+'%':pct(sh)}，约 ${PL[e].k.toFixed(PL[e].k<10?1:0)} 平方公里。</p><p class="small">这格是 ${size} 米见方。</p>`}
const share=e=>{const v=PL[e].k/PL.all;return v<.1?(v*100).toFixed(1)+'%':pct(v)};
function duel(){if(!duo)return'';const r={};let top=0;each(id=>{for(const e of E){const v=PL[e].k/PL.all;(r[e]||={})[id]=[v,share(e),PL[e].k];top=Math.max(top,v)}});
 const w=pair.map(x=>CI[x].wood).filter(Boolean);return`<h3>五行各占多少面积</h3><div id="duel">${ORD.map(e=>r[e][pair[0]][0]+r[e][pair[1]][0]?`<span class="sq" data-e="${e}">${e}</span><div data-e="${e}">${pair.map(id=>`<p><span>${CI[id].n}</span><i><b style="width:${r[e][id][0]/top*100}%"></b></i><span>${r[e][id][1]}<small>${r[e][id][2]<10?r[e][id][2].toFixed(1):Math.round(r[e][id][2])} km²</small></span></p>`).join('')}</div>`:'').join('')}</div><p class="small">${w.length?w.join('；')+'，所以木会偏多。':''}两边同一比例尺，放大缩小会一起动。</p><h3>选中的格子</h3>`}
function info(){const c=sel;if(!c)return;if(c.f)return fineInfo(c);const e=el(c),s=sec(c),i=E.indexOf(e),p=c.p[i],G=c.g;
 let why;if(mode===0)why=p?`这里的${WHAT[e]}信号高过${CI[cur].all}约 ${p}% 的格子，是相对最突出的一行。`:`这里五个信号都很弱，暂时用数值最大的${e}。`;
 else why=e==='土'&&mode===2?'建成地和空地占得最多，归到承载万物的土。':`${WHAT[e]}的信号在这格最大。`;
 const srt=[...c.p].sort((a,b)=>b-a);const conf=mid(c)?'把握：中。':'把握：低。'+(mode===0?(p<80?'排名没到前 20%。':srt[0]-srt[1]<10?'跟第二名差不到 10%。':'资料样本太少。'):c.s<100?'这格在边界上，样本少。':'前两行的信号太接近。');
 const v=c.v.map(x=>x[0]);
 $('info').innerHTML=duel()+`<div class="top"><span class="sq" data-e="${e}">${e}</span><div><h2>${esc(en(c.m))}</h2><p class="small">${duo?CI[cur].n+'，':''}${c.n===c.m?'这一带':esc(c.n.split('（')[0])+'附近'}${mine(c)?' · 你在这格':''}${s.length?' · 兼'+s.join('、'):''}</p></div></div><p>${why}${conf}</p>
 <h3>每行的信号高过${CI[cur].all}多少格子</h3>${E.map((x,j)=>`<div class="row" data-e="${x}"><b>${x}</b><i><b style="width:${c.p[j]}%"></b></i><span>${c.p[j]?c.p[j]+'%':'证据不足'}</span></div>`).join('')}
 <h3>地上有什么</h3><p>水面 ${G[0]}%，植被 ${G[1]}%，建成地 ${G[2]}%，耕地或裸地 ${G[3]}%。标为商业或工业用地的有 ${G[4]}%，零售用地 ${G[5]}%。${c.q?`有 ${c.q} 个影院、剧场或夜店${v.length?'，例如 '+esc(v.join('、')):''}。`:''}</p>
 <p class="small">这格面积 ${c.k<.245?c.k.toFixed(2)+' 平方公里，被${CI[cur].rim}切掉一部分':'0.25 平方公里'}。</p>`}
function stats(){each(()=>{group();PL.all=E.reduce((a,e)=>a+PL[e].k,0);PL.names=M.names});const all=CI[cur].all,r=[...E].sort((a,b)=>PL[b].k-PL[a].k);
 $('find').textContent=[`跟${all}比，偏${r[0]}的地方最多，占 ${pct(PL[r[0]].k/PL.all)} 的面积；偏${r[4]}的最少，只有 ${pct(PL[r[4]].k/PL.all)}。`,`只比信号大小，${pct(PL.土.k/PL.all)} 的面积是土，${pct(PL.木.k/PL.all)} 是木。`,`只看地表，${pct(PL.土.k/PL.all)} 的面积是土，${pct(PL.木.k/PL.all)} 是木，${share('水')} 是水。`][mode];
 $('modeNote').textContent=size===500?NOTE[mode]+'颜色淡的格子把握低。':size===10&&mode<2?'10 米一格几乎只有一种地面，没有比例可比，所以前两种看法几乎一样。':NOTE[mode];
 if(size!==500)$('find').textContent=`${size} 米一格，${all} ${span(FINE[size].n)}格。${r[0]}最多，占 ${pct(PL[r[0]].k/PL.all)}，其次是${r[1]}，占 ${pct(PL[r[1]].k/PL.all)}。`;
 if(duo){const v={};each(id=>{for(const e of E)(v[e]||={})[id]=PL[e].k/PL.all});const[p,q]=pair,df=e=>Math.abs(v[e][p]-v[e][q]),[a,b]=[...E].sort((x,y)=>df(y)-df(x)),t=e=>`${e}在${CI[p].n}占 ${pct(v[e][p])}，在${CI[q].n}占 ${pct(v[e][q])}`;
  $('find').textContent=`差最多的是${a}和${b}：${t(a)}；${t(b)}。`;$('modeNote').textContent=(mode===1?'看每格哪个信号最大。':NOTE[2])+'「跟全城比」只能跟自己城里比，所以并排时不能用。'}
 $('chips').innerHTML=['木','火','土','金','水'].map(e=>`<button type="button" data-e="${e}" aria-pressed="${only===e}" aria-label="只看${e}"><span class="sq">${e}</span>${duo?'':PL[e].k&&PL[e].k/PL.all<.01?share(e):pct(PL[e].k/PL.all)}</button>`).join('');$('chips').toggleAttribute('data-on',!!only);
 let bars='';each(id=>{bars+=`<h3>${CI[id].n}</h3>`+CI[id].T.map(m=>{const p=M.names.find(x=>x.m===m);if(!p)return'';const s={};let a=0;if(size!==500){const F=FINE[size],R=1000/size,X=p.p[0]/size,Y=p.p[1]/size;for(let y=Math.max(0,Math.floor(Y-R));y<Math.min(F.h,Y+R);y++)for(let x=Math.max(0,Math.floor(X-R));x<Math.min(F.w,X+R);x++)if((x+.5-X)**2+(y+.5-Y)**2<R*R){const k=elAt(F,y*F.w+x);if(k>=0){s[E[k]]=(s[E[k]]||0)+1;a++}}}else for(const c of C){const x=(c.c+.5)*M.s-p.p[0],y=(c.r+.5)*M.s-p.p[1];if(x*x+y*y<1e6){s[el(c)]=(s[el(c)]||0)+c.k;a+=c.k}}
  const o=['木','火','土','金','水'].filter(e=>s[e]),b=[...o].sort((x,y)=>s[y]-s[x])[0];return`<button type="button" data-c="${id}" data-p="${p.p}" aria-label="${esc(en(m))}：${o.map(e=>e+pct(s[e]/a)).join('，')}"><span><strong>${esc(en(m))}</strong><small>${esc(p.n.split('（')[0])}</small></span><span class="stack">${o.map(e=>`<i data-e="${e}" style="--w:${s[e]/a*100}%"></i>`).join('')}</span><span class="sq" data-e="${b}">${b}</span></button>`}).join('')});$('bars').innerHTML=bars}
const cell=(x,y)=>size===500?at[Math.floor(x/M.s)+','+Math.floor(y/M.s)]:fineCell(Math.floor(x/size),Math.floor(y/size));
function fineCell(c,r){const F=FINE[size];if(c<0||r<0||c>=F.w||r>=F.h)return;const k=elAt(F,r*F.w+c);return k<0?undefined:{f:1,c,r,e:E[k]}}
function theme(){const s=getComputedStyle(document.documentElement);const d=document.createElement('i');document.body.append(d);for(const k of['ink','plate','side','sea','jin','mu','shui','huo','tu']){d.style.color=`var(--${k})`;col[k]=getComputedStyle(d).color}d.remove();bmp={};for(const id in ST)ST[id].bmp={};paint()}
function resize(){if(!M)return;const o={};dpr=Math.min(2,devicePixelRatio||1);each(id=>{o[id]=[view.k0?view.k/view.k0:1,(W/2-view.x)/view.k,(H/2-view.y)/view.k];const r=cv.getBoundingClientRect();if(!r.width)return;W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr});
 each(id=>{if(!W)return;const[z,cx,cy]=o[id];fit();if(z>1.05){view.k*=z;view.x=W/2-cx*view.k;view.y=H/2-cy*view.k;clamp()}});paint()}

// 操作
const pts=new Map();let moved=0;
const onto=c=>{if(M&&duo){cur=pair[+(c===cvs[1])];use(cur)}};
for(const cv of cvs){
cv.addEventListener('pointerdown',e=>{if(!pts.size)onto(cv);pts.set(e.pointerId,[e.offsetX,e.offsetY]);if(pts.size===1)moved=0;try{cv.setPointerCapture(e.pointerId)}catch{}});
cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p){cv.style.cursor=arm?'crosshair':lay==='flat'?'grab':'pointer';return}if(!M||lay!=='flat')return;const n=[e.offsetX,e.offsetY];
 if(pts.size===2){const o=[...pts].find(q=>q[0]!==e.pointerId)[1],d0=Math.hypot(p[0]-o[0],p[1]-o[1]),d1=Math.hypot(n[0]-o[0],n[1]-o[1]);if(d0>5)zoom(d1/d0,(n[0]+o[0])/2,(n[1]+o[1])/2);moved=99}
 else{moved+=Math.hypot(n[0]-p[0],n[1]-p[1]);if(moved>5&&(e.pointerType!=='touch'||view.k>view.k0*1.05)){view.x+=n[0]-p[0];view.y+=n[1]-p[1];clamp();paint()}}pts.set(e.pointerId,n)});
const up=e=>{const had=pts.delete(e.pointerId);if(!M||!had||e.type==='pointercancel'||moved>5||anim)return;const X=e.offsetX,Y=e.offsetY;
 if(lay==='flat'){const u=(X-view.x)/view.k,v=(Y-view.y)/view.k;if(arm){arm=false;manual(false);setMe(u,v,0,'已把你标在这里。');return}const c=cell(u,v);if(c)pick(c);return}
 for(let i=5;i>=0;i--){set(mats.m[i]);if(g.isPointInPath(P.edge,X*dpr,Y*dpr)){only=i?ORD[i-1]:'';stats();open('flat');return}}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{onto(cv);if(!M||lay!=='flat'||!(e.ctrlKey||e.metaKey||matchMedia('(min-width:861px)').matches))return;e.preventDefault();zoom(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0018)),e.offsetX,e.offsetY)},{passive:false});
cv.addEventListener('keydown',e=>{onto(cv);const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(d&&sel&&lay==='flat'){e.preventDefault();const c=cell((sel.c+d[0]+.5)*size,(sel.r+d[1]+.5)*size);if(c)pick(c)}else if(e.key==='+'||e.key==='=')zoom(1.6);else if(e.key==='-')zoom(.625)});}
$('city').addEventListener('click',e=>{const c=e.target.dataset.c;const main=duo?pair[0]:cur;if(!c||!M||c===main)return;city(c,duo?c===pair[1]?main:pair[1]:'')});
$('vs').addEventListener('click',e=>{const c=e.target.dataset.c;if(c===undefined||!M||c===(duo?pair[1]:''))return;city(duo?pair[0]:cur,c)});
$('zoom').addEventListener('click',e=>{const z=e.target.dataset.z;if(z&&M)zoom(+z)});
$('lay').addEventListener('click',e=>{const l=e.target.dataset.l;if(l&&M)open(l)});
$('grid').addEventListener('click',e=>{const n=+e.target.dataset.s;if(n)setSize(n)});
$('chips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;only=only===b.dataset.e?'':b.dataset.e;stats();if(only&&lay!=='flat')open('flat');else paint();$('chips').querySelector(`[data-e=${b.dataset.e}]`).focus()});
$('mode').addEventListener('click',e=>{const i=e.target.dataset.i;if(!i||!M)return;mode=+i;back=false;marks();stats();if(only&&!some(only)){only='';stats()}info();paint()});
$('bars').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const[x,y]=b.dataset.p.split(',').map(Number);if(duo){cur=b.dataset.c;use(cur)}only='';stats();const c=cell(x,y);if(c)pick(c);look(x,y,size===10?9:size===100?6:4);$('stage').scrollIntoView({behavior:calm.matches?'auto':'smooth',block:'start'})});
$('loc').addEventListener('click',locate);
$('tap').addEventListener('click',()=>{if(!M)return;arm=true;if(lay!=='flat')open('flat');say('在地图上点一下你的位置。可以先放大再点。');manual(false);$('stage').scrollIntoView({behavior:calm.matches?'auto':'smooth',block:'nearest'})});
$('hand').addEventListener('submit',e=>{e.preventDefault();const s=$('coord').value.trim(),p=M&&readPlace(s);if(!p){say(/goo\.gl/.test(s)?'短链接里没有坐标。请在 Google 地图长按你的位置，复制出现的两个数字。':'没看到坐标。格式像这样：3.1579, 101.7118');return}manual(false);place(...p,0,'已标出这个坐标。')});
const norm=s=>s.toLowerCase().replace(/\s+/g,'');
function hits(){const q=norm($('q').value),u=$('hits');if(!q||!M){u.hidden=true;return}const seen={},r=Object.keys(ST).flatMap(id=>id===now?M.names:ST[id].M.names).filter(p=>norm(p.n+p.m+(p.k||'')).includes(q)&&!seen[p.c+p.m]&&(seen[p.c+p.m]=1)).sort((a,b)=>(norm(b.n).startsWith(q)||norm(b.m).startsWith(q))-(norm(a.n).startsWith(q)||norm(a.m).startsWith(q))||(b.c===cur)-(a.c===cur)||(b.b>0)-(a.b>0)).slice(0,8);
 u.innerHTML=r.map(p=>`<li><button type="button" data-c="${p.c}" data-p="${p.p}">${esc(en(p.m))}<small>${CI[p.c].n}${p.n===p.m?'':'，'+esc(p.n.split('（')[0])}</small></button></li>`).join('')||'<li>没找到。只收了吉隆坡直辖区、槟岛和新山县的地名，八打灵、北海、古来不在图里。</li>';u.hidden=false}
const goTo=async b=>{const[x,y]=b.dataset.p.split(',').map(Number);$('hits').hidden=true;$('q').value=b.firstChild.textContent;if(!await go(b.dataset.c))return;const c=cell(x,y);if(c)pick(c);look(x,y,size===10?9:size===100?6:4)};
$('q').addEventListener('input',hits);$('q').addEventListener('focus',hits);$('go').addEventListener('submit',e=>{e.preventDefault();hits();const b=$('hits').querySelector('button');if(b)goTo(b)});
$('hits').addEventListener('click',e=>{const b=e.target.closest('button');if(b)goTo(b)});document.addEventListener('pointerdown',e=>{if(!$('go').contains(e.target))$('hits').hidden=true});$('go').addEventListener('keydown',e=>{if(e.key==='Escape')$('hits').hidden=true});

const Q={木:['木曰曲直','树木、灌丛和草地，取它的生长。'],火:['火曰炎上','零售、影院、剧场和夜店，热闹聚人的地方。这是现代类比。'],土:['土爰稼穑','房子、道路、空地和耕地。土承载其他四行，是全城的底色。'],金:['金曰从革','工业用地，把材料改成器物。商业归到这里是现代类比。'],水:['水曰润下','湖、池塘和宽的河面。窄河在 50 米的资料里会消失。']};
$('els').innerHTML=['木','火','土','金','水'].map(e=>`<div data-e="${e}"><span class="big">${e}</span><p><q>${Q[e][0]}</q></p><p>${Q[e][1]}</p></div>`).join('');

load('kl').then(()=>{use('kl');size=10;return fine('kl').catch(()=>{size=500;say(NOFINE)})}).then(()=>{for(const x of $('grid').children)x.setAttribute('aria-pressed',+x.dataset.s===size);keepSel();stats();resize();info();document.fonts?.ready.then(paint);tabs('kl');for(const x of IDS)load(x).catch(()=>{})}).catch(()=>{$('find').textContent='地图资料没读到，请刷新再试一次。'});
const ro=new ResizeObserver(resize);cvs.forEach(c=>ro.observe(c));theme();matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);const themeWatch=new MutationObserver(theme);themeWatch.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
}
