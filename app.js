import config from './config.js';
const V='https://www.gstatic.com/firebasejs/10.12.2/';
const $=s=>document.querySelector(s),say=t=>$('#msg').textContent=t;
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
if(config.apiKey.startsWith('ISI'))say('Isi dulu config.js dengan konfigurasi Firebase.');
const [{initializeApp},A,F]=await Promise.all(['app','auth','firestore'].map(n=>import(V+'firebase-'+n+'.js')));
const fb=initializeApp(config),auth=A.getAuth(fb),db=F.initializeFirestore(fb,{localCache:F.persistentLocalCache()});
let uid,trades=[],modal=0,editId=null,stop=[],all=[],accs={},legacy=0,aktif='main',bulan=new Date().toLocaleDateString('sv').slice(0,7),hari='';
const akun=()=>({name:'Utama',currency:'USD',modal:legacy,...accs[aktif]});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fmt=n=>(n<0?'−':'')+Math.abs(n).toLocaleString('id-ID',{maximumFractionDigits:2})+' '+akun().currency,usd=n=>(n>0?'+':'')+fmt(n),cls=n=>n>0?'up':n<0?'down':'';
const col=()=>F.collection(db,'users',uid,'trades'),ref=id=>F.doc(db,'users',uid,'trades',id);
const fail=e=>alert('Gagal menyimpan atau memuat: '+e.code);
const login=fn=>()=>fn(auth,$('#email').value,$('#pass').value).catch(e=>say('Gagal: cek email, password, dan internet ('+e.code+')'));
$('#masuk').onclick=login(A.signInWithEmailAndPassword);
$('#daftar').onclick=login(A.createUserWithEmailAndPassword);
$('#lupa').onclick=()=>A.sendPasswordResetEmail(auth,$('#email').value).then(()=>say('Cek email untuk reset password.'),e=>say('Isi email yang benar ('+e.code+')'));
$('#google').onclick=()=>A.signInWithPopup(auth,new A.GoogleAuthProvider()).catch(e=>say('Gagal masuk dengan Google ('+e.code+')'));
$('#keluar').onclick=()=>A.signOut(auth);
A.onAuthStateChanged(auth,u=>{stop.forEach(f=>f());stop=[];trades=[];all=[];accs={};legacy=0;aktif='main';hari='';$('#panel').hidden=true;modal=0;editId=null;$('#form').reset();$('#pass').value='';
 $('#auth').hidden=!!u;$('#app').hidden=!u;if(!u)return render();uid=u.uid;go('home');
 stop=[F.onSnapshot(col(),s=>{all=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>b.date.localeCompare(a.date));render()},fail),
  F.onSnapshot(F.doc(db,'users',uid),d=>{legacy=d.data()?.modal||0;render()},fail),
  F.onSnapshot(F.collection(db,'users',uid,'accounts'),s=>{accs=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));render()},fail)];});
function go(p){document.querySelectorAll('[data-p]').forEach(e=>e.hidden=e.dataset.p!==p);document.querySelectorAll('[data-go]').forEach(b=>b.classList.toggle('on',b.dataset.go===p));scrollTo(0,0)}
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
const sum=a=>a.reduce((s,t)=>s+t.pl,0);
function render(){
 trades=all.filter(t=>(t.acc||'main')===aktif);const a=akun();modal=a.modal||0;$('#modal').value=modal||'';
 const ids=[...new Set(['main',...Object.keys(accs)])];$('#akun').innerHTML=ids.map(i=>{const x={name:'Utama',currency:'USD',...accs[i]};return `<option value="${esc(i)}" ${i===aktif?'selected':''}>${esc(x.name)} (${esc(x.currency)})</option>`}).join('');
 $('#who').innerHTML=`<b>${esc(auth.currentUser?.displayName||'Pengguna Journex')}</b><br>${esc(auth.currentUser?.email)}<br>Akun aktif: ${esc(a.name)}, ${esc(a.currency)}<br>Saldo: ${fmt(modal+sum(trades))}<br>Jumlah akun: ${ids.length}`;
 const net=sum(trades),win=trades.filter(t=>t.pl>0),loss=trades.filter(t=>t.pl<0),gl=-sum(loss);
 let eq=modal,peak=modal,dd=0;const pts=[eq];[...trades].reverse().forEach(t=>{eq+=t.pl;pts.push(eq);peak=Math.max(peak,eq);dd=Math.max(dd,peak-eq)});
 const lo=Math.min(...pts),r=Math.max(...pts)-lo||1,line=pts.map((v,i)=>`${i/(pts.length-1||1)*300},${110-(v-lo)/r*100}`).join(' ');
 const rs=trades.filter(t=>t.risk>0),box=(l,v)=>`<div class="card"><small>${l}</small><br><b>${v}</b></div>`;
 $('#stats').innerHTML=`<div class="card hero">Saldo<b>${fmt(modal+net)}</b><span class="${cls(net)}">${usd(net)}</span></div>
 <div class="card"><small>Grafik ekuitas</small><svg viewBox="0 0 300 120" preserveAspectRatio="none"><polyline points="${line}" fill="none" stroke="#5B8DEF" stroke-width="3"/></svg></div>
 <div class="grid">${box('Win rate',trades.length?(win.length/trades.length*100).toFixed(1)+'%':'-')}${box('Profit factor',gl?(sum(win)/gl).toFixed(2):'-')}${box('Jumlah trade',trades.length)}${box('Rata-rata R',rs.length?(rs.reduce((s,t)=>s+t.pl/t.risk,0)/rs.length).toFixed(2):'-')}${box('Drawdown terbesar',fmt(dd))}${box('Bulan ini',usd(sum(trades.filter(t=>t.date.startsWith(new Date().toLocaleDateString('sv').slice(0,7))))))}</div>`;
 const group=(title,key)=>{const g={};trades.forEach(t=>(g[key(t)||'-']??=[]).push(t));return `<div class="card"><b>${title}</b>${Object.entries(g).map(([k,a])=>`<div class="row"><span>${esc(k)} <small>${a.length} trade</small></span><span class="${cls(sum(a))}">${usd(sum(a))}</span></div>`).join('')||'<p>Belum ada data.</p>'}</div>`};
 $('#ana').innerHTML=group('Per pair',t=>t.pair)+group('Per setup',t=>t.setup)+group('Per emosi',t=>t.mood)+group('Per bulan',t=>t.date.slice(0,7));
 list();kal();lot();}
function list(){const q=$('#cari').value.toLowerCase();
 $('#list').innerHTML=trades.filter(t=>`${t.pair} ${t.setup} ${t.note}`.toLowerCase().includes(q)&&(!hari||$('#kal').hidden||t.date===hari)).map(t=>`<div class="card"><div class="row"><b>${esc(t.pair)} ${esc(t.side)} ${esc(t.lot)}</b><b class="${cls(t.pl)}">${usd(t.pl)}</b></div><small>${esc(t.date)}, ${esc(t.setup||'tanpa setup')}, ${esc(t.mood)}</small><br><small>Entry ${esc(t.entry||'-')}, SL ${esc(t.sl||'-')}, TP ${esc(t.tp||'-')}</small><p>${esc(t.note)}</p>${/^https?:/.test(t.shot)?`<a href="${esc(t.shot)}" target="_blank" rel="noopener">Lihat chart</a><br>`:''}<button class="alt" data-edit="${esc(t.id)}">Ubah</button> <button class="del" data-del="${esc(t.id)}">Hapus</button></div>`).join('')||'<p>Belum ada trade. Tekan "+ Catat" untuk mulai.</p>'}
$('#cari').oninput=list;
$('#list').onclick=e=>{const {edit,del}=e.target.dataset;if(del&&confirm('Hapus trade ini?'))F.deleteDoc(ref(del)).catch(fail);
 if(edit){const t=trades.find(x=>x.id===edit);$('#form').reset();for(const el of $('#form').elements)if(el.name)el.value=t[el.name]??'';editId=edit;go('add')}};
const clean=o=>{const t={};for(const k of 'acc date pair side lot entry exit sl tp risk pl setup mood shot note'.split(' '))t[k]=String(o[k]??'').slice(0,2000);t.pair=t.pair.toUpperCase().trim();for(const k of ['pl','risk'])t[k]=Number(t[k])||0;return t};
$('#form').onsubmit=e=>{e.preventDefault();F.setDoc(editId?ref(editId):F.doc(col()),clean({...Object.fromEntries(new FormData(e.target)),acc:aktif})).catch(fail);e.target.reset();go('list')};
$('#form').onreset=()=>{editId=null;setTimeout(()=>{if(!editId)today();$('#hit').textContent='';kursLabel()})};
const today=()=>$('#form').date.value=new Date().toLocaleDateString('sv');today();
$('#simpanModal').onclick=()=>{F.setDoc(F.doc(db,'users',uid,'accounts',aktif),{name:akun().name,currency:akun().currency,modal:Number($('#modal').value)||0}).catch(fail);alert('Modal disimpan')};
function lot(){const d=+$('#pip').value*+$('#pv').value;$('#lot').textContent=d>0?'Lot disarankan: '+(Math.floor((modal+sum(trades))*$('#rp').value/100/d*100)/100).toFixed(2):'Isi modal dan stop loss.'}
['rp','pip','pv'].forEach(i=>$('#'+i).oninput=lot);
function save(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text]));a.download=name;a.click()}
$('#backup').onclick=()=>save('backup-jurnal.json',JSON.stringify(trades));
$('#csv').onclick=()=>{const k='date pair side lot entry exit sl tp risk pl setup mood shot note'.split(' ');save('jurnal.csv',[k,...trades.map(t=>k.map(x=>/^[=+@]/.test(t[x])?"'"+t[x]:t[x]))].map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\n'))};
$('#imp').onchange=async e=>{try{const a=JSON.parse(await e.target.files[0].text());a.forEach(o=>F.setDoc(o.id?ref(String(o.id)):F.doc(col()),clean({...o,acc:aktif})).catch(fail));alert(a.length+' trade dipulihkan')}catch{alert('File backup tidak valid')}e.target.value=''};

function kal(){const [y,m]=bulan.split('-').map(Number),off=(new Date(y,m-1,1).getDay()+6)%7;let h='';
 for(let i=0;i<off;i++)h+='<span></span>';
 for(let d=1;d<=new Date(y,m,0).getDate();d++){const k=bulan+'-'+String(d).padStart(2,'0'),a=trades.filter(t=>t.date===k),n=sum(a);
  h+=`<button class="${cls(n)}" data-day="${k}" ${k===hari?'style="outline:2px solid #0A5FE0"':''}>${d}<br>${a.length?new Intl.NumberFormat('id-ID',{notation:'compact',signDisplay:'exceptZero'}).format(n):''}</button>`}
 const mt=trades.filter(t=>t.date.startsWith(bulan));
 $('#kal').innerHTML=`<div class="row"><button class="alt" data-m="-1" aria-label="Bulan sebelumnya">‹</button><b>${new Date(y,m-1).toLocaleDateString('id-ID',{month:'long',year:'numeric'})}</b><button class="alt" data-m="1" aria-label="Bulan berikutnya">›</button></div><p class="${cls(sum(mt))}">${usd(sum(mt))}, ${mt.length} trade</p><div class="cal">${['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(d=>`<span>${d}</span>`).join('')}${h}</div>`}
$('#kal').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.m){const [y,m]=bulan.split('-').map(Number);bulan=new Date(y,m-1+ +b.dataset.m,1).toLocaleDateString('sv').slice(0,7);hari=''}else hari=hari===b.dataset.day?'':b.dataset.day;kal();list()};
$('#mode').onclick=()=>{const k=$('#kal');k.hidden=!k.hidden;hari='';$('#mode').textContent=k.hidden?'Tampilan kalender':'Tampilan daftar';kal();list()};
$('#info').onclick=()=>$('#panel').hidden=!$('#panel').hidden;
$('#akun').onchange=e=>{aktif=e.target.value;hari='';$('#form').reset();render()};
$('#buat').onclick=()=>{const name=$('#an').value.trim();if(!name)return alert('Isi nama akun');const r=F.doc(F.collection(db,'users',uid,'accounts'));
 aktif=r.id;F.setDoc(r,{name,currency:$('#ac').value,modal:+$('#am').value||0}).catch(fail);$('#an').value=$('#am').value='';$('#panel').hidden=true;$('#form').reset();render()};
function info(){const f=$('#form'),p=f.pair.value.toUpperCase().replace(/[^A-Z0-9]/g,''),c=akun().currency,acc=c==='USC'?'USD':c;
 return {f,p,c,acc,base:p.slice(0,3),quote:p.slice(3,6),pip:p.startsWith('XAU')?.1:p.startsWith('XAG')?.01:p.startsWith('BTC')?1:p.slice(3,6)==='JPY'?.01:.0001}}
function kursLabel(){const {quote,base,acc}=info(),need=quote&&quote!==acc&&base!==acc;$('#kursL').hidden=!need;$('#kursL').firstChild.textContent=`Kurs 1 ${quote} = ? ${acc}`}
function hitung(e){const {f,p,c,acc,base,quote,pip}=info(),k=$('#kontrak');
 if(e.target.name==='pair')k.value=p.length<6?'':p.startsWith('XAU')?100:p.startsWith('XAG')?5000:p.startsWith('BTC')?1:100000;
 kursLabel();const en=+f.entry.value,d=+$('#slpip').value*pip,dir=f.side.value==='Sell'?-1:1,dec=pip<.001?5:pip<.1?3:2;
 if(en&&d){f.sl.value=(en-dir*d).toFixed(dec);f.tp.value=(en+dir*d*$('#rr').value).toFixed(dec)}
 const rate=quote===acc?1:base===acc?1/en:+$('#kurs').value,money=x=>Math.abs(en-x)*k.value*f.lot.value*rate*(c==='USC'?100:1);
 if(e.target.name==='risk')return;
 const ok=en&&+f.sl.value&&+f.lot.value&&+k.value&&rate>0&&isFinite(rate);f.risk.value=ok?money(+f.sl.value).toFixed(2):'';
 $('#hit').textContent=ok?`Potensi rugi ${fmt(money(+f.sl.value))}`+(+f.tp.value?`, potensi profit ${fmt(money(+f.tp.value))}`:''):'Isi pair, lot, entry, dan SL untuk menghitung risiko.'}
$('#form').addEventListener('input',e=>{if(['pair','lot','entry','side','sl','tp'].includes(e.target.name)||['slpip','rr','kontrak','kurs'].includes(e.target.id)){
 if(!$('#kontrak').value&&e.target.name!=='pair'){const p=info().p;$('#kontrak').value=p.length<6?'':p.startsWith('XAU')?100:p.startsWith('XAG')?5000:p.startsWith('BTC')?1:100000}hitung(e)}});
kursLabel();
