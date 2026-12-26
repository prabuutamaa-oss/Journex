import config from './config.js';
const V='https://www.gstatic.com/firebasejs/10.12.2/';
const $=s=>document.querySelector(s),say=t=>$('#msg').textContent=t;
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
if(config.apiKey.startsWith('ISI'))say('Isi dulu config.js dengan konfigurasi Firebase.');
const [{initializeApp},A,F]=await Promise.all(['app','auth','firestore'].map(n=>import(V+'firebase-'+n+'.js')));
const fb=initializeApp(config),auth=A.getAuth(fb),db=F.initializeFirestore(fb,{localCache:F.persistentLocalCache()});
let uid,trades=[],modal=0,editId=null,stop=[];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const usd=n=>(n>0?'+':n<0?'−':'')+'$'+Math.abs(n).toFixed(2),cls=n=>n>0?'up':n<0?'down':'';
const col=()=>F.collection(db,'users',uid,'trades'),ref=id=>F.doc(db,'users',uid,'trades',id);
const fail=e=>alert('Gagal menyimpan atau memuat: '+e.code);
const login=fn=>()=>fn(auth,$('#email').value,$('#pass').value).catch(e=>say('Gagal: cek email, password, dan internet ('+e.code+')'));
$('#masuk').onclick=login(A.signInWithEmailAndPassword);
$('#daftar').onclick=login(A.createUserWithEmailAndPassword);
$('#lupa').onclick=()=>A.sendPasswordResetEmail(auth,$('#email').value).then(()=>say('Cek email untuk reset password.'),e=>say('Isi email yang benar ('+e.code+')'));
$('#keluar').onclick=()=>A.signOut(auth);
A.onAuthStateChanged(auth,u=>{stop.forEach(f=>f());stop=[];trades=[];modal=0;editId=null;$('#form').reset();$('#pass').value='';
 $('#auth').hidden=!!u;$('#app').hidden=!u;if(!u)return render();uid=u.uid;go('home');
 stop=[F.onSnapshot(col(),s=>{trades=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>b.date.localeCompare(a.date));render()},fail),
  F.onSnapshot(F.doc(db,'users',uid),d=>{modal=d.data()?.modal||0;$('#modal').value=modal||'';render()},fail)];});
function go(p){document.querySelectorAll('[data-p]').forEach(e=>e.hidden=e.dataset.p!==p);document.querySelectorAll('[data-go]').forEach(b=>b.classList.toggle('on',b.dataset.go===p));scrollTo(0,0)}
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
const sum=a=>a.reduce((s,t)=>s+t.pl,0);
function render(){
 const net=sum(trades),win=trades.filter(t=>t.pl>0),loss=trades.filter(t=>t.pl<0),gl=-sum(loss);
 let eq=modal,peak=modal,dd=0;const pts=[eq];[...trades].reverse().forEach(t=>{eq+=t.pl;pts.push(eq);peak=Math.max(peak,eq);dd=Math.max(dd,peak-eq)});
 const lo=Math.min(...pts),r=Math.max(...pts)-lo||1,line=pts.map((v,i)=>`${i/(pts.length-1||1)*300},${110-(v-lo)/r*100}`).join(' ');
 const rs=trades.filter(t=>t.risk>0),box=(l,v)=>`<div class="card"><small>${l}</small><br><b>${v}</b></div>`;
 $('#stats').innerHTML=`<div class="card hero">Saldo<b>$${(modal+net).toFixed(2)}</b><span class="${cls(net)}">${usd(net)}</span></div>
 <div class="card"><small>Grafik ekuitas</small><svg viewBox="0 0 300 120" preserveAspectRatio="none"><polyline points="${line}" fill="none" stroke="#5B8DEF" stroke-width="3"/></svg></div>
 <div class="grid">${box('Win rate',trades.length?(win.length/trades.length*100).toFixed(1)+'%':'-')}${box('Profit factor',gl?(sum(win)/gl).toFixed(2):'-')}${box('Jumlah trade',trades.length)}${box('Rata-rata R',rs.length?(rs.reduce((s,t)=>s+t.pl/t.risk,0)/rs.length).toFixed(2):'-')}${box('Drawdown terbesar','$'+dd.toFixed(2))}${box('Bulan ini',usd(sum(trades.filter(t=>t.date.startsWith(new Date().toLocaleDateString('sv').slice(0,7))))))}</div>`;
 const group=(title,key)=>{const g={};trades.forEach(t=>(g[key(t)||'-']??=[]).push(t));return `<div class="card"><b>${title}</b>${Object.entries(g).map(([k,a])=>`<div class="row"><span>${esc(k)} <small>${a.length} trade</small></span><span class="${cls(sum(a))}">${usd(sum(a))}</span></div>`).join('')||'<p>Belum ada data.</p>'}</div>`};
 $('#ana').innerHTML=group('Per pair',t=>t.pair)+group('Per setup',t=>t.setup)+group('Per emosi',t=>t.mood)+group('Per bulan',t=>t.date.slice(0,7));
 list();lot();}
function list(){const q=$('#cari').value.toLowerCase();
 $('#list').innerHTML=trades.filter(t=>`${t.pair} ${t.setup} ${t.note}`.toLowerCase().includes(q)).map(t=>`<div class="card"><div class="row"><b>${esc(t.pair)} ${esc(t.side)} ${esc(t.lot)}</b><b class="${cls(t.pl)}">${usd(t.pl)}</b></div><small>${esc(t.date)}, ${esc(t.setup||'tanpa setup')}, ${esc(t.mood)}</small><p>${esc(t.note)}</p>${/^https?:/.test(t.shot)?`<a href="${esc(t.shot)}" target="_blank" rel="noopener">Lihat chart</a><br>`:''}<button class="alt" data-edit="${esc(t.id)}">Ubah</button> <button class="del" data-del="${esc(t.id)}">Hapus</button></div>`).join('')||'<p>Belum ada trade. Tekan "+ Catat" untuk mulai.</p>'}
$('#cari').oninput=list;
$('#list').onclick=e=>{const {edit,del}=e.target.dataset;if(del&&confirm('Hapus trade ini?'))F.deleteDoc(ref(del)).catch(fail);
 if(edit){const t=trades.find(x=>x.id===edit);$('#form').reset();for(const el of $('#form').elements)if(el.name)el.value=t[el.name]??'';editId=edit;go('add')}};
const clean=o=>{const t={};for(const k of 'date pair side lot entry exit sl tp risk pl setup mood shot note'.split(' '))t[k]=String(o[k]??'').slice(0,2000);t.pair=t.pair.toUpperCase().trim();for(const k of ['pl','risk'])t[k]=Number(t[k])||0;return t};
$('#form').onsubmit=e=>{e.preventDefault();F.setDoc(editId?ref(editId):F.doc(col()),clean(Object.fromEntries(new FormData(e.target)))).catch(fail);e.target.reset();go('list')};
$('#form').onreset=()=>{editId=null;setTimeout(today)};
const today=()=>$('#form').date.value=new Date().toLocaleDateString('sv');today();
$('#simpanModal').onclick=()=>{F.setDoc(F.doc(db,'users',uid),{modal:Number($('#modal').value)||0}).catch(fail);alert('Modal disimpan')};
function lot(){const d=+$('#pip').value*+$('#pv').value;$('#lot').textContent=d>0?'Lot disarankan: '+(Math.floor((modal+sum(trades))*$('#rp').value/100/d*100)/100).toFixed(2):'Isi modal dan stop loss.'}
['rp','pip','pv'].forEach(i=>$('#'+i).oninput=lot);
function save(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text]));a.download=name;a.click()}
$('#backup').onclick=()=>save('backup-jurnal.json',JSON.stringify(trades));
$('#csv').onclick=()=>{const k='date pair side lot entry exit sl tp risk pl setup mood shot note'.split(' ');save('jurnal.csv',[k,...trades.map(t=>k.map(x=>/^[=+@]/.test(t[x])?"'"+t[x]:t[x]))].map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\n'))};
$('#imp').onchange=async e=>{try{const a=JSON.parse(await e.target.files[0].text());a.forEach(o=>F.setDoc(o.id?ref(String(o.id)):F.doc(col()),clean(o)).catch(fail));alert(a.length+' trade dipulihkan')}catch{alert('File backup tidak valid')}e.target.value=''};
