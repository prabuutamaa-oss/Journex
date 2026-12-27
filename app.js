import config from './config.js';
const V='https://www.gstatic.com/firebasejs/10.12.2/';
const $=s=>document.querySelector(s),say=t=>$('#msg').textContent=t;
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
if(config.apiKey.startsWith('ISI'))say('Isi dulu config.js dengan konfigurasi Firebase.');
const [{initializeApp},A,F]=await Promise.all(['app','auth','firestore'].map(n=>import(V+'firebase-'+n+'.js')));
const fb=initializeApp(config),auth=A.getAuth(fb),db=F.initializeFirestore(fb,{localCache:F.persistentLocalCache()});
let uid,trades=[],modal=0,editId=null,stop=[],all=[],accs={},legacy=0,aktif='main',kas=[],kasId=null,bulan=new Date().toLocaleDateString('sv').slice(0,7),hari='';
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
A.onAuthStateChanged(auth,u=>{stop.forEach(f=>f());stop=[];trades=[];all=[];accs={};kas=[];kasId=null;legacy=0;aktif='main';hari='';$('#panel').close();modal=0;editId=null;$('#form').reset();$('#pass').value='';
 $('#auth').hidden=!!u;$('#app').hidden=!u;if(!u)return render();uid=u.uid;go('home');
 stop=[F.onSnapshot(col(),s=>{all=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>b.date.localeCompare(a.date));render()},fail),
  F.onSnapshot(F.doc(db,'users',uid),d=>{legacy=d.data()?.modal||0;render()},fail),
  F.onSnapshot(F.collection(db,'users',uid,'accounts'),s=>{accs=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));render()},fail),F.onSnapshot(F.collection(db,'users',uid,'cash'),s=>{kas=s.docs.map(d=>({...d.data(),id:d.id}));render()},fail)];});
let cur='home',kat='',mine=[];
function show(p){cur=p;const [sec,k]=p.split(':');kat=k||'';document.querySelectorAll('[data-p]').forEach(e=>e.hidden=e.dataset.p!==sec);document.querySelectorAll('[data-go]').forEach(b=>b.classList.toggle('on',b.dataset.go===sec));$('#back').hidden=!k;if(editId&&p!=='add:edit')$('#form').reset();ana();scrollTo(0,0)}
function go(p){if(p!==cur)history.pushState({p},'');show(p)}
onpopstate=e=>{$('#panel').close();show(e.state?.p||'home')};
$('#back').onclick=()=>history.state?history.back():show('home');
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
const sum=a=>a.reduce((s,t)=>s+t.pl,0);
const ids=()=>{const a=[...new Set(['main',...Object.keys(accs)])].filter(i=>!accs[i]?.deleted);return a.length?a:['main']};
const info1=i=>({name:'Utama',currency:'USD',modal:i==='main'?legacy:0,...accs[i]});
const rate1=a=>a.length?(a.filter(t=>t.pl>0).length/a.length*100).toFixed(1)+'%':'-';
const group=(a,key)=>{const g={};a.forEach(t=>(g[key(t)||'-']??=[]).push(t));return Object.entries(g).sort((x,y)=>sum(y[1])-sum(x[1]))};
const KAT={pair:['Per pair',t=>t.pair],sesi:['Per sesi',t=>t.sesi],setup:['Per setup',t=>t.setup],emosi:['Per emosi',t=>t.mood],jam:['Per jam entry',t=>t.jam&&t.jam.slice(0,2)+':00'],hari:['Per hari',t=>new Date(t.date+'T12:00').toLocaleDateString('id-ID',{weekday:'long'})],bulan:['Per bulan',t=>t.date.slice(0,7)]};
function ana(){if(!KAT[kat]){const best=group(trades.filter(t=>t.sesi),t=>t.sesi)[0];
 $('#ana').innerHTML=(best&&sum(best[1])>0?`<div class="card hero">Sesi paling cuan<b>${esc(best[0])}</b>${usd(sum(best[1]))}</div>`:'')+Object.entries(KAT).map(([k,v])=>`<button class="alt wide" data-kat="${k}">${v[0]} ›</button>`).join('');return}
 $('#ana').innerHTML=`<h1>${KAT[kat][0]}</h1>`+(group(trades,KAT[kat][1]).map(([k,a])=>{const n=sum(a);return `<div class="card"><div class="row"><b>${esc(k)}</b><b class="${cls(n)}">${usd(n)}</b></div><small>${a.length} trade, menang ${a.filter(t=>t.pl>0).length}, kalah ${a.filter(t=>t.pl<0).length}, win rate ${rate1(a)}<br>Rata-rata ${usd(n/a.length)}, terbaik ${usd(Math.max(...a.map(t=>t.pl)))}, terburuk ${usd(Math.min(...a.map(t=>t.pl)))}</small></div>`}).join('')||'<p>Belum ada data.</p>')}
$('#ana').onclick=e=>{const k=e.target.dataset.kat;if(k)go('stat:'+k)};
function render(){
 let p;try{p=localStorage.getItem('akun:'+uid)}catch{}p=p||aktif;aktif=ids().includes(p)?p:ids()[0];const a=akun();modal=(a.modal||0)+arus(aktif);$('#modal').value=a.modal||'';
 mine=all.filter(t=>(t.acc||'main')===aktif);trades=mine.filter(t=>t.pl!=null);
 $('#akunNama').textContent=`${a.name} (${a.currency})`;['maxRisk','maxDaily','maxTrades','aturan'].forEach((k,i)=>$('#r'+(i+1)).value=a[k]||'');
 const net=sum(trades),win=trades.filter(t=>t.pl>0),gl=-sum(trades.filter(t=>t.pl<0));
 let eq=modal,peak=modal,dd=0;const pts=[eq];[...trades].reverse().forEach(t=>{eq+=t.pl;pts.push(eq);peak=Math.max(peak,eq);dd=Math.max(dd,peak-eq)});
 const lo=Math.min(...pts),r=Math.max(...pts)-lo||1,line=pts.map((v,i)=>`${i/(pts.length-1||1)*300},${110-(v-lo)/r*100}`).join(' ');
 const rs=trades.filter(t=>t.risk>0),box=(l,v)=>`<div class="card"><small>${l}</small><br><b>${v}</b></div>`,now=new Date().toLocaleDateString('sv'),td=sum(trades.filter(t=>t.date===now));
 $('#stats').innerHTML=`<div class="card hero">Saldo<b>${fmt(modal+net)}</b><span class="${cls(net)}">${usd(net)}</span></div>
 <div class="card"><small>Grafik ekuitas</small><svg viewBox="0 0 300 120" preserveAspectRatio="none"><polyline points="${line}" fill="none" stroke="#5B8DEF" stroke-width="3"/></svg></div>
 <div class="grid">${box('Win rate',rate1(trades))}${box('Profit factor',gl?(sum(win)/gl).toFixed(2):'-')}${box('Trade selesai',trades.length)}${box('On Progress',mine.length-trades.length)}${box('Rata-rata R',rs.length?(rs.reduce((s,t)=>s+t.pl/t.risk,0)/rs.length).toFixed(2):'-')}${box('Drawdown terbesar',fmt(dd))}${box('Hari ini',usd(td))}${box('Bulan ini',usd(sum(trades.filter(t=>t.date.startsWith(now.slice(0,7))))))}</div>`+
 (a.maxDaily&&td<0&&-td>=(modal+net-td)*a.maxDaily/100?'<div class="card down"><b>Batas rugi harian tercapai. Berhenti trading hari ini.</b></div>':'')+(a.aturan?`<div class="card"><b>Aturan gue</b><p style="white-space:pre-line">${esc(a.aturan)}</p></div>`:'');
 untung();kasRender();ana();list();kal();lot();}
function cocok(t){if(!$('#kal').hidden)return hari?t.date===hari:t.date.startsWith(bulan);
 const m=$('#ft').value,a=$('#f1').value,b=$('#f2').value;if(m==='open')return t.pl==null;if(m==='range'){const x=waktuT(t.date,t.jam);return (!a||x>=+new Date(a))&&(!b||x<=+new Date(b)+999)}if(m[0]==='h'){const x=waktuT(t.date,t.jam),n=Date.now();return x<=n&&x>=n-m.slice(1)*36e5}return m==='all'||t.date.startsWith(a)}
function list(){const q=$('#cari').value.toLowerCase();
 $('#list').innerHTML=mine.filter(t=>`${t.pair} ${t.setup} ${t.note}`.toLowerCase().includes(q)&&cocok(t)).sort(urutkan).map(t=>`<div class="card"><div class="row"><b>${esc(t.pair)} ${esc(t.side)} ${esc(t.lot)}</b>${t.pl==null?'<span class="tag">On Progress</span>':`<b class="${cls(t.pl)}">${usd(t.pl)}</b>`}</div><small>Buka ${esc(t.date)} ${esc(t.jam)}${t.jamTutup?`<br>Tutup ${esc(t.tglTutup)} ${esc(t.jamTutup)} (durasi ${durasi(t)})`:''}<br>${esc(t.sesi||'tanpa sesi')}, ${esc(t.setup||'tanpa setup')}, ${esc(t.mood)}<br>Entry ${esc(t.entry||'-')}, SL ${esc(t.sl||'-')}, TP ${esc(t.tp||'-')}</small><p>${esc(t.note)}</p>${/^https?:/.test(t.shot)?`<a href="${esc(t.shot)}" target="_blank" rel="noopener">Lihat chart</a><br>`:''}<button class="alt" data-edit="${esc(t.id)}">${t.pl==null?'Isi hasil / ubah':'Ubah'}</button> <button class="del" data-del="${esc(t.id)}">Hapus</button></div>`).join('')||'<p>Tidak ada trade.</p>'}
$('#cari').oninput=list;
$('#ft').onchange=()=>{const m=$('#ft').value,f=$('#f1'),pakai=['date','month','year','range'].includes(m);f.type={date:'date',month:'month',year:'number',range:'datetime-local'}[m]||'text';f.step=m==='range'?'1':'';f.value=$('#f2').value='';f.placeholder=m==='year'?'2026':'';$('#f1L').hidden=!pakai;$('#f2L').hidden=m!=='range';list()};
$('#urut').onchange=list;
$('#f1').oninput=$('#f2').oninput=list;
$('#list').onclick=e=>{const {edit,del}=e.target.dataset;if(del&&confirm('Hapus trade ini?'))F.deleteDoc(ref(del)).catch(fail);
 if(edit){const t=all.find(x=>x.id===edit);$('#form').reset();for(const el of $('#form').elements)if(el.name&&t[el.name]!=null)el.value=t[el.name];editId=edit;go('add:edit')}};
const clean=o=>{const t={};for(const k of 'acc tglTutup jamTutup jam sesi date pair side lot entry exit sl tp risk pl jam sesi setup mood shot note'.split(' '))t[k]=String(o[k]??'').slice(0,2000);t.pair=t.pair.toUpperCase().trim();t.risk=Number(t.risk)||0;t.pl=t.pl===''?null:Number(t.pl)||0;return t};
$('#form').onsubmit=e=>{e.preventDefault();const t=clean({...Object.fromEntries(new FormData(e.target)),acc:aktif}),a=akun(),bal=modal+sum(trades),day=mine.filter(x=>x.date===t.date&&x.id!==editId),loss=-day.reduce((s,x)=>s+(x.pl||0),0),w=[];
 if(a.maxRisk&&t.risk>bal*a.maxRisk/100)w.push('risiko per trade');if(a.maxDaily&&loss>0&&loss>=bal*a.maxDaily/100)w.push('batas rugi harian');if(a.maxTrades&&day.length>=a.maxTrades)w.push('jumlah trade per hari');
 if(w.length&&!confirm('Melanggar aturan: '+w.join(', ')+'. Tetap simpan?'))return;
 const lamaT=all.find(x=>x.id===editId);
 if(t.pl==null)t.tglTutup=t.jamTutup='';else if(!t.jamTutup&&(!lamaT||lamaT.pl==null)){const n=new Date();t.tglTutup=n.toLocaleDateString('sv');t.jamTutup=n.toTimeString().slice(0,8)}
 if(t.jamTutup&&!t.tglTutup)t.tglTutup=t.date;if(t.jamTutup&&waktuT(t.tglTutup,t.jamTutup)<waktuT(t.date,t.jam))return alert('Waktu tutup lebih awal dari waktu buka.');
 F.setDoc(editId?ref(editId):F.doc(col()),t).catch(fail);const lama=editId;e.target.reset();lama?history.back():go('list')};
$('#form').onreset=()=>{editId=null;setTimeout(()=>{if(!editId){today();$('#form').jam.value=new Date().toTimeString().slice(0,8);isiSesi()}$('#hit').textContent='';kursLabel()})};
const today=()=>$('#form').date.value=new Date().toLocaleDateString('sv');today();$('#form').reset();
const simpan=(id,data)=>F.setDoc(F.doc(db,'users',uid,'accounts',id),data,{merge:true}).catch(fail);
$('#simpanModal').onclick=()=>{simpan(aktif,{...info1(aktif),modal:+$('#modal').value||0});alert('Modal disimpan')};
$('#simpanRule').onclick=()=>{simpan(aktif,{...info1(aktif),maxRisk:+$('#r1').value||0,maxDaily:+$('#r2').value||0,maxTrades:+$('#r3').value||0,aturan:$('#r4').value});alert('Aturan disimpan')};
const kon=p=>p.length<6?0:p.startsWith('XAU')?100:p.startsWith('XAG')?5000:p.startsWith('BTC')?1:100000;
const pipOf=p=>p.startsWith('XAU')?.1:p.startsWith('XAG')?.01:p.startsWith('BTC')?1:p.slice(3,6)==='JPY'?.01:.0001;
function lot(){const p=$('#lp').value.toUpperCase().replace(/[^A-Z]/g,''),c=akun().currency,acc=c==='USC'?'USD':c,q=p.slice(3,6),need=p.length>=6&&q!==acc;$('#lkL').hidden=!need;$('#lkL').firstChild.textContent=`Kurs 1 ${q} = ? ${acc}`;
 const v=pipOf(p)*kon(p)*(need?+$('#lk').value:1),d=+$('#pip').value*v;
 $('#lot').textContent=d>0&&+$('#dana').value>0?'Lot disarankan: '+(Math.floor((+$('#dana').value)*$('#rp').value/100/d*100)/100).toFixed(2)+` (nilai pip ${fmt(v)} per lot)`:'Isi dana, pair, stop loss, dan kurs bila diminta.'}
['lp','rp','pip','lk'].forEach(i=>$('#'+i).oninput=lot);
function save(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text]));a.download=name;a.click()}
$('#backup').onclick=()=>save('backup-jurnal.json',JSON.stringify({trades:mine,kas:kas.filter(k=>k.acc===aktif)}));
$('#csv').onclick=()=>{const k='jam tglTutup jamTutup date pair side lot entry exit sl tp risk pl setup mood shot note'.split(' ');save('jurnal.csv',[k,...mine.map(t=>k.map(x=>/^[=+@]/.test(t[x])?"'"+t[x]:t[x]))].map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\n'))};
$('#imp').onchange=async e=>{try{const a=JSON.parse(await e.target.files[0].text());(a.kas||[]).forEach(k=>F.setDoc(kref(String(k.id)),{type:k.type==='wd'?'wd':'dep',amount:Math.abs(+k.amount)||0,date:String(k.date),jam:String(k.jam||''),note:String(k.note||''),acc:aktif}).catch(fail));const tr=a.trades||a;tr.forEach(o=>F.setDoc(o.id?ref(String(o.id)):F.doc(col()),clean({...o,acc:aktif})).catch(fail));alert(tr.length+' trade dipulihkan')}catch{alert('File backup tidak valid')}e.target.value=''};

function kal(){const [y,m]=bulan.split('-').map(Number),off=(new Date(y,m-1,1).getDay()+6)%7;let h='';
 for(let i=0;i<off;i++)h+='<span></span>';const days=[];
 for(let d=1;d<=new Date(y,m,0).getDate();d++){const k=bulan+'-'+String(d).padStart(2,'0'),a=trades.filter(t=>t.date===k),n=sum(a);if(a.length)days.push(n);
  h+=`<button class="${cls(n)}" data-day="${k}" ${k===hari?'style="outline:2px solid #0A5FE0"':''}>${d}<br>${a.length?new Intl.NumberFormat('id-ID',{notation:'compact',signDisplay:'exceptZero'}).format(n):''}</button>`}
 const mt=trades.filter(t=>t.date.startsWith(bulan));
 $('#kal').innerHTML=`<div class="row"><button class="alt" data-m="-1">‹</button><input type="month" id="bln" value="${bulan}" aria-label="Pilih bulan dan tahun" style="margin:0"><button class="alt" data-m="1">›</button></div>
 <p><b class="${cls(sum(mt))}">${usd(sum(mt))}</b>, ${mt.length} trade, win rate ${rate1(mt)}<br><small>Hari profit ${days.filter(n=>n>0).length}, hari loss ${days.filter(n=>n<0).length}, hari terbaik ${days.length?usd(Math.max(...days)):'-'}, terburuk ${days.length?usd(Math.min(...days)):'-'}</small></p>
 <div class="cal">${['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(d=>`<span>${d}</span>`).join('')}${h}</div>`}
$('#kal').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.m){const [y,m]=bulan.split('-').map(Number);bulan=new Date(y,m-1+ +b.dataset.m,1).toLocaleDateString('sv').slice(0,7);hari=''}else hari=hari===b.dataset.day?'':b.dataset.day;kal();list()};
$('#kal').onchange=e=>{if(e.target.value){bulan=e.target.value;hari='';kal();list()}};
$('#mode').onclick=()=>{const k=$('#kal');k.hidden=!k.hidden;hari='';$('#mode').textContent=k.hidden?'Tampilan kalender':'Tampilan daftar';kal();list()};
let ubah='';
function dlg(v,id=''){ubah=id;const a=akun(),x=id?info1(id):{},P=$('#panel'),kembali=v==='info'?'<button class="alt" data-x="close">← Tutup</button>':'<button class="alt" data-x="info">← Kembali</button>';
 let h='';if(v==='info')h=`<h1>Informasi akun</h1><p><b>${esc(auth.currentUser.displayName||'Pengguna Journex')}</b><br>${esc(auth.currentUser.email)}</p><div class="card hero">${esc(a.name)} (${esc(a.currency)})<b>${fmt(modal+sum(trades))}</b></div><button class="wide" data-x="new">Buat akun trading</button><button class="alt wide" data-x="switch">Pindah akun trading</button><button class="del wide" data-x="out">Keluar</button>`;
 if(v==='switch')h='<h1>Akun trading</h1>'+ids().map(i=>{const c=info1(i),t=all.filter(t=>(t.acc||'main')===i),bal=(c.modal||0)+arus(i)+t.reduce((s,t)=>s+(t.pl||0),0);return `<div class="card ${i===aktif?'hero':''}">${esc(c.name)}<br><b>${bal.toLocaleString('id-ID',{maximumFractionDigits:2})} ${esc(c.currency)}</b><br><small>${t.length} trade${i===aktif?', sedang aktif':''}</small><br><button data-x="use" data-id="${i}">Pakai</button> <button class="alt" data-x="edit" data-id="${i}">Edit</button> <button class="del" data-x="del" data-id="${i}">Hapus</button></div>`}).join('');
 if(v==='form'){const lock=id&&[...all,...kas].some(t=>(t.acc||'main')===id);h=`<h1>${id?'Edit':'Buat'} akun trading</h1><label>Nama<input id="an" value="${esc(x.name)}" placeholder="Standard, Cent, Demo"></label><label>Mata uang<select id="ac" ${lock?'disabled':''}>${['USD','USC','IDR','EUR','GBP','JPY','AUD','SGD'].map(c=>`<option ${c===x.currency?'selected':''}>${c}</option>`).join('')}</select></label><label>Modal awal<input id="am" type="number" step="any" value="${x.modal||''}"></label><button data-x="save">Simpan</button> `}
 P.innerHTML=h+kembali;if(!P.open)P.showModal()}
$('#info').onclick=()=>dlg('info');
$('#panel').onclick=e=>{const {x,id}=e.target.dataset;if(!x)return;const P=$('#panel');
 if(x==='close')P.close();if(x==='info'||x==='switch')dlg(x);if(x==='new')dlg('form');if(x==='edit')dlg('form',id);if(x==='out'&&confirm('Yakin ingin keluar dari akun?')){P.close();A.signOut(auth)}
 if(x==='use'){if(id===aktif)return P.close();if(!confirm('Ganti ke akun trading '+info1(id).name+' ('+info1(id).currency+')?'))return;aktif=id;ingat();hari='';$('#form').reset();render();P.close()}
 if(x==='del'){if(ids().length<2)return alert('Buat akun lain dulu. Minimal harus ada satu akun.');if(!confirm('Hapus akun ini beserta semua trade-nya? Tidak bisa dibatalkan.'))return;
  all.filter(t=>(t.acc||'main')===id).forEach(t=>F.deleteDoc(ref(t.id)).catch(fail));kas.filter(k=>k.acc===id).forEach(k=>F.deleteDoc(kref(k.id)).catch(fail));accs[id]={...accs[id],deleted:true};simpan(id,{deleted:true});$('#form').reset();render();dlg('switch')}
 if(x==='save'){const name=$('#an').value.trim();if(!name)return alert('Isi nama akun');const i=ubah||F.doc(F.collection(db,'users',uid,'accounts')).id,d={name,currency:$('#ac').value,modal:+$('#am').value||0};
  accs[i]={...accs[i],...d};simpan(i,d);if(!ubah){aktif=i;ingat();$('#form').reset()}render();dlg('switch')}};
function info(){const f=$('#form'),p=f.pair.value.toUpperCase().replace(/[^A-Z0-9]/g,''),c=akun().currency,acc=c==='USC'?'USD':c;
 return {f,p,c,acc,base:p.slice(0,3),quote:p.slice(3,6),pip:p.startsWith('XAU')?.1:p.startsWith('XAG')?.01:p.startsWith('BTC')?1:p.slice(3,6)==='JPY'?.01:.0001}}
function kursLabel(){const {quote,base,acc}=info(),need=quote&&quote!==acc&&base!==acc;$('#kursL').hidden=!need;$('#kursL').firstChild.textContent=`Kurs 1 ${quote} = ? ${acc}`}
function hitung(e){const {f,p,c,acc,base,quote,pip}=info(),k=$('#kontrak');
 if(e.target.name==='pair')k.value=p.length<6?'':p.startsWith('XAU')?100:p.startsWith('XAG')?5000:p.startsWith('BTC')?1:100000;
 kursLabel();const en=+f.entry.value,d=+$('#slpip').value*pip,dir=f.side.value==='Sell'?-1:1,dec=pip<.001?5:pip<.1?3:2;
 if(en&&d){f.sl.value=(en-dir*d).toFixed(dec);f.tp.value=(en+dir*d*$('#rr').value).toFixed(dec)}
 const rate=quote===acc?1:base===acc?1/en:+$('#kurs').value,money=x=>Math.abs(en-x)*k.value*f.lot.value*rate;
 if(e.target.name==='risk')return;
 const ok=en&&+f.sl.value&&+f.lot.value&&+k.value&&rate>0&&isFinite(rate);f.risk.value=ok?money(+f.sl.value).toFixed(2):'';
 $('#hit').textContent=ok?`Potensi rugi ${fmt(money(+f.sl.value))}`+(+f.tp.value?`, potensi profit ${fmt(money(+f.tp.value))}`:''):'Isi pair, lot, entry, dan SL untuk menghitung risiko.'}
$('#form').addEventListener('input',e=>{if(['pair','lot','entry','side','sl','tp'].includes(e.target.name)||['slpip','rr','kontrak','kurs'].includes(e.target.id)){
 if(!$('#kontrak').value&&e.target.name!=='pair'){const p=info().p;$('#kontrak').value=p.length<6?'':p.startsWith('XAU')?100:p.startsWith('XAG')?5000:p.startsWith('BTC')?1:100000}hitung(e)}});
kursLabel();

const SESI=[['Sydney','Australia/Sydney',7,16],['Asia','Asia/Tokyo',9,18],['London','Europe/London',8,17],['New York','America/New_York',8,17]];
const FM={},zona=(d,z)=>{FM[z]??=new Intl.DateTimeFormat('en-US',{timeZone:z,weekday:'short',hour:'numeric',hourCycle:'h23'});const p=Object.fromEntries(FM[z].formatToParts(d).map(x=>[x.type,x.value]));return {d:p.weekday,h:+p.hour}};
const pasar=d=>{const {d:w,h}=zona(d,'America/New_York');return !(w==='Sat'||w==='Sun'&&h<17||w==='Fri'&&h>=17)};
const buka=(x,d)=>{const {h}=zona(d,x[1]);return pasar(d)&&h>=x[2]&&h<x[3]};
function sesiDari(d){if(!pasar(d))return 'Market tutup';const [sy,as,lo,ny]=SESI.map(x=>buka(x,d));return lo&&ny?'Overlap London-NY':lo?'London':ny?'New York':as?'Asia':'Sydney'}
function isiSesi(){const f=$('#form');if(f.date.value&&f.jam.value)f.sesi.value=sesiDari(new Date(f.date.value+'T'+f.jam.value))}
$('#form').addEventListener('input',e=>{if(e.target.name==='date'||e.target.name==='jam')isiSesi()});
const Q=9e5,berikut=(cek,now)=>{const awal=cek(now);for(let t=Math.ceil((+now+1)/Q)*Q,i=0;i<800;i++,t+=Q)if(cek(new Date(t))!==awal)return new Date(t)};
const jm=d=>d.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}),lagi=(d,now)=>{const m=Math.ceil((d-now)/6e4);return `${Math.floor(m/60)} j ${m%60} m`};
let menit='';
function waktu(){const now=new Date(),jam=now.toLocaleTimeString('id-ID'),aktifS=SESI.filter(x=>buka(x,now)).map(x=>x[0]);
 const judul=pasar(now)?'Sesi sekarang: '+(aktifS.join(' + ')||'jeda antar sesi'):'Market forex tutup';
 $('#sesiNow').innerHTML=`<small>${now.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long'})}, ${jam}</small><br><b>${judul}</b><br><button class="alt" data-w>Jam & sesi forex ›</button>`;
 $('#sesiForm').textContent=`${jam}. ${judul}`;
 if(menit===jm(now))return;menit=jm(now);
 const awal=new Date(now);awal.setHours(0,0,0,0);const nowI=Math.floor((now-awal)/18e5);
 const bar=cek=>'<div class="bar">'+Array.from({length:48},(_,i)=>`<i class="${cek(new Date(+awal+i*18e5))?'o':''} ${i===nowI?'n':''}"></i>`).join('')+'</div>';
 const kartu=(nama,cek)=>{const on=cek(now),ganti=berikut(cek,now);let mulai=on?now:ganti;const tutup=mulai&&berikut(cek,mulai);
  return `<div class="card ${on?'hero':''}"><div class="row"><span><b style="display:inline;font-size:15px">${nama}</b></span><span>${on?'BUKA':'Tutup'}</span></div><small>${ganti?(on?'Tutup':'Buka')+' dalam '+lagi(ganti,now):''}${mulai&&tutup?`<br>${on?'Selesai':mulai.toLocaleDateString('id-ID',{weekday:'short'})+' '+jm(mulai)+' sampai'} ${jm(tutup)}`:''}</small>${bar(cek)}</div>`};
 $('#waktu').innerHTML=`<div class="card"><b>${judul}</b><br><small>Waktu perangkat ${jm(now)} (${Intl.DateTimeFormat().resolvedOptions().timeZone}), UTC ${now.toISOString().slice(11,16)}<br>Grafik: 00.00 sampai 24.00 hari ini, garis merah = sekarang</small></div>`+
  SESI.map(x=>kartu(x[0],d=>buka(x,d))).join('')+kartu('Overlap London-NY',d=>buka(SESI[2],d)&&buka(SESI[3],d))+kartu('Overlap Asia-London',d=>buka(SESI[1],d)&&buka(SESI[2],d))+kartu('Market forex (mingguan)',pasar)+
  '<div class="card"><small>Jam sesi adalah perkiraan umum dan sudah mengikuti daylight saving. Hari libur dan jam khusus broker (termasuk emas) bisa berbeda. Overlap London-NY biasanya paling ramai.</small></div>'}
$('#sesiNow').onclick=e=>{if('w' in e.target.dataset)go('waktu:info')};
isiSesi();waktu();setInterval(waktu,1000);

const ket=document.createElement('small');$('#slpip').after(ket);ket.style.display='block';ket.style.marginBottom='8px';
function poin(){const f=$('#form'),p=f.pair.value.toUpperCase().replace(/[^A-Z]/g,'');if(p.length<6){ket.textContent='';return}
 const per=p.startsWith('XAU')||p.startsWith('BTC')?100:10,sl=+f.sl.value,en=+f.entry.value;
 const pips=+$('#slpip').value||(sl&&en?Math.abs(en-sl)/pipOf(p):0),angka=n=>Math.round(n).toLocaleString('id-ID');
 ket.textContent=pips?`${+pips.toFixed(1)} pip = ${angka(pips*per)} point, TP ${angka(pips*per*$('#rr').value)} point`:`1 pip = ${per} point`}
$('#form').addEventListener('input',poin);
$('#form').addEventListener('reset',()=>setTimeout(poin));
$('#list').addEventListener('click',e=>{if(e.target.dataset.edit)setTimeout(poin)});

function ingat(){try{localStorage.setItem('akun:'+uid,aktif)}catch{}}

function arus(i){return kas.filter(k=>k.acc===i).reduce((s,k)=>s+(k.type==='wd'?-k.amount:k.amount),0)}
function waktuT(d,j){return +new Date(d+'T'+(j||'00:00'))}
function urutkan(a,b){const u=$('#urut').value;if(u==='tutup')return (b.jamTutup?waktuT(b.tglTutup,b.jamTutup):0)-(a.jamTutup?waktuT(a.tglTutup,a.jamTutup):0);return (waktuT(b.date,b.jam)-waktuT(a.date,a.jam))*(u==='lama'?-1:1)}
function durasi(t){let d=Math.round((waktuT(t.tglTutup,t.jamTutup)-waktuT(t.date,t.jam))/1000);const h=Math.floor(d/86400),j=Math.floor(d%86400/3600),m=Math.floor(d%3600/60);return (h?h+' hari ':'')+(j?j+' jam ':'')+(m?m+' mnt ':'')+d%60+' dtk'}
function kref(id){return F.doc(db,'users',uid,'cash',id)}
function kasKosong(){const f=$('#kasForm'),n=new Date();kasId=null;f.date.value=n.toLocaleDateString('sv');f.jam.value=n.toTimeString().slice(0,8)}
function kasRender(){const l=kas.filter(k=>k.acc===aktif).sort((a,b)=>waktuT(b.date,b.jam)-waktuT(a.date,a.jam)),tot=t=>l.filter(k=>k.type===t).reduce((s,k)=>s+k.amount,0);
 $('#kasList').innerHTML=`<div class="card">Total deposit: <b class="up">${fmt(tot('dep'))}</b><br>Total withdraw: <b class="down">${fmt(tot('wd'))}</b></div>`+(l.map(k=>`<div class="card"><div class="row"><b>${k.type==='wd'?'Withdraw':'Deposit'}</b><b class="${k.type==='wd'?'down':'up'}">${k.type==='wd'?'−':'+'}${fmt(k.amount)}</b></div><small>${esc(k.date)} ${esc(k.jam)}<br>${esc(k.note)}</small><br><button class="alt" data-ubah="${esc(k.id)}">Ubah</button> <button class="del" data-hapus="${esc(k.id)}">Hapus</button></div>`).join('')||'<p>Belum ada riwayat.</p>')}
$('#kasForm').onreset=()=>setTimeout(kasKosong);
$('#kasForm').onsubmit=e=>{e.preventDefault();const o=Object.fromEntries(new FormData(e.target)),amount=Math.abs(+o.amount)||0;
 if(o.type==='wd'){const lama=kas.find(k=>k.id===kasId),saldo=modal+sum(trades)+(lama?(lama.type==='wd'?lama.amount:-lama.amount):0);if(amount>saldo&&!confirm('Withdraw melebihi saldo. Tetap simpan?'))return}
 F.setDoc(kasId?kref(kasId):F.doc(F.collection(db,'users',uid,'cash')),{...o,amount,acc:aktif}).catch(fail);e.target.reset()};
$('#kasList').onclick=e=>{const {ubah:u,hapus}=e.target.dataset;if(hapus&&confirm('Hapus riwayat ini?'))F.deleteDoc(kref(hapus)).catch(fail);
 if(u){const k=kas.find(x=>x.id===u),f=$('#kasForm');for(const n of ['type','amount','date','jam','note'])f[n].value=k[n]??'';kasId=u;scrollTo(0,0)}};
document.querySelectorAll('[data-kas]').forEach(b=>b.onclick=()=>{$('#kasForm').reset();go('kas:uang')});
$('#akunNama').title='Akun aktif';kasKosong();

const jamBox=document.createElement('div');jamBox.style.cssText='font-size:11px;line-height:1.4;text-align:right';
jamBox.innerHTML='<div>WIB <b id="jamWib"></b></div><div><select id="gmt" aria-label="Zona waktu kedua" style="width:auto;margin:0;padding:1px;font-size:11px"></select> <b id="jamGmt"></b></div>';
$('#info').before(jamBox);$('#back').textContent='←';$('#back').setAttribute('aria-label','Kembali');$('#info').textContent='ⓘ';$('#info').setAttribute('aria-label','Informasi akun');$('#akunNama').style.cssText='flex:1;min-width:0;font-size:13px';
$('#gmt').innerHTML=[-12,-11,-10,-9,-8,-7,-6,-5,-4,-3,-2,-1,0,1,2,3,3.5,4,4.5,5,5.5,5.75,6,7,8,9,9.5,10,11,12,13,14].map(n=>{const a=Math.abs(n),m=Math.round(a%1*60);return `<option value="${n}">GMT${n<0?'-':'+'}${Math.floor(a)}${m?':'+m:''}</option>`}).join('');
try{$('#gmt').value=localStorage.getItem('gmt')??'0'}catch{$('#gmt').value='0'}
function jamAtas(){const n=Date.now();$('#jamWib').textContent=new Date(n+7*36e5).toISOString().slice(11,19);$('#jamGmt').textContent=new Date(n+$('#gmt').value*36e5).toISOString().slice(11,19)}
$('#gmt').onchange=()=>{try{localStorage.setItem('gmt',$('#gmt').value)}catch{}jamAtas()};
jamAtas();setInterval(jamAtas,1000);

const boxUR=document.createElement('div');boxUR.className='grid';$('#stats').before(boxUR);
function untung(){$('#stats svg').closest('.card').after(btnKas,boxUR);const k=(judul,a,c)=>`<div class="card"><small>${judul}</small><br><b class="${c}">${a.length} trade</b><br><small>Total <span class="${c}">${usd(sum(a))}</span><br>Rata-rata ${a.length?usd(sum(a)/a.length):'-'}<br>Terbesar ${a.length?usd(c==='up'?Math.max(...a.map(t=>t.pl)):Math.min(...a.map(t=>t.pl))):'-'}</small></div>`,impas=trades.filter(t=>t.pl===0).length;
 boxUR.innerHTML=k('Trade untung',trades.filter(t=>t.pl>0),'up')+k('Trade rugi',trades.filter(t=>t.pl<0),'down')+(impas?`<small>Impas: ${impas} trade</small>`:'')}
const btnKas=$('[data-kas]');
jamBox.style.fontSize='12px';jamBox.style.whiteSpace='nowrap';
for(const id of ['#jamWib','#jamGmt'])$(id).style.cssText='font-size:17px;font-variant-numeric:tabular-nums';
$('#gmt').style.cssText='width:auto;margin:0;padding:2px;font-size:12px';
const danaL=document.createElement('label');danaL.innerHTML='Dana (mata uang akun aktif)<input id="dana" type="number" step="any" min="0" inputmode="decimal">';
$('#lp').closest('label').before(danaL);$('#dana').oninput=lot;
