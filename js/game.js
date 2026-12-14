/* Цифровая бәйге — командные скачки знаний. Автор: Сагидуллина Надежда Юрьевна.
   Экран учителя — сервер игры (PeerJS / WebRTC), телефоны учеников подключаются по коду комнаты. */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s);};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function show(id){$$('.screen').forEach(function(s){s.classList.add('hidden');});$('#'+id).classList.remove('hidden');window.scrollTo(0,0);}
function toast(t,ms){var d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(function(){d.remove();},ms||3200);}
function rid(){var a=new Uint8Array(9);crypto.getRandomValues(a);return Array.prototype.map.call(a,function(x){return ('0'+x.toString(16)).slice(-2);}).join('');}

var BANK=window.BANK||[]; var BYID={}; BANK.forEach(function(q){BYID[q.id]=q;});
var PREFIX='cbaige-';
var ALPH='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
var TEAM=[{c:'#e63946'},{c:'#1d7fe0'},{c:'#2a9d3f'},{c:'#f08c00'},{c:'#8e44ad'},{c:'#e0559a'}];
var TNAMES=['Тұлпар','Сұңқар','Барыс','Бүркіт','Құлагер','Ақбоз'];
var LENS={short:{t:'Короткая',d:'≈ 5 верных ответов на игрока',target:60},mid:{t:'Средняя',d:'≈ 8 верных ответов',target:100},long:{t:'Длинная',d:'≈ 13 верных ответов',target:160}};
function gradeLabel(g){return g==='all'?'Все классы (микс)':(g?g+' класс':'');}
var PLACE=['🥇','🥈','🥉','4','5','6'];

/* ---------- графика ---------- */
function horseSvg(color,num){var i=num!=null?num-1:Math.max(0,TEAM.map(function(t){return t.c;}).indexOf(color));return '<img class="hav" src="assets/avatars/horse-'+i+'.png" alt="" draggable="false">';}
function rays(g,n){var s='';for(var i=0;i<n;i++){var a=i*360/n;s+='<rect x="47" y="8" width="6" height="16" rx="3" transform="rotate('+a+' 50 50)"/>';}g.innerHTML=s;}
$$('#rays,.rays2').forEach(function(g){rays(g,12);});
function qrSvg(text,dark){
  var q=qrcode(0,'M');q.addData(text);q.make();var n=q.getModuleCount(),m=2,d='';
  for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))d+='M'+(c+m)+' '+(r+m)+'h1v1h-1z';
  return '<svg viewBox="0 0 '+(n+2*m)+' '+(n+2*m)+'" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#fff"/><path d="'+d+'" fill="'+(dark||'#0b132b')+'"/></svg>';
}
function confetti(){var box=$('#confetti');box.innerHTML='';var cols=['#00afca','#fec50c','#e63946','#2a9d3f','#1d7fe0','#e0559a'];
  for(var i=0;i<90;i++){var e=document.createElement('i');e.style.left=Math.random()*100+'%';e.style.background=cols[i%cols.length];e.style.animationDuration=(2.5+Math.random()*2.5)+'s';e.style.animationDelay=(Math.random()*1.5)+'s';box.appendChild(e);}
  setTimeout(function(){box.innerHTML='';},7000);}

/* ---------- звук ---------- */
var Snd={on:localStorage.getItem('cbaige-mute')!=='1',ctx:null,
  init:function(){if(!this.ctx){try{this.ctx=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume();},
  tone:function(f,d,type,v,delay){if(!this.on||!this.ctx)return;try{var t=this.ctx.currentTime+(delay||0),o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v||0.2,t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g);g.connect(this.ctx.destination);o.start(t);o.stop(t+d+0.05);}catch(e){}},
  ok:function(){this.tone(660,.15,'triangle',.25);this.tone(990,.25,'triangle',.25,.12);},
  bad:function(){this.tone(170,.35,'sawtooth',.1);},
  beep:function(){this.tone(520,.2,'square',.1);},
  go:function(){this.tone(1040,.55,'square',.12);},
  join:function(){this.tone(800,.08,'sine',.15);this.tone(1200,.1,'sine',.12,.07);},
  hoof:function(){this.tone(110+Math.random()*40,.05,'triangle',.2);this.tone(95,.05,'triangle',.16,.1);this.tone(120,.05,'triangle',.14,.19);},
  fanfare:function(){var s=this;[523,659,784,1047].forEach(function(f,i){s.tone(f,.35,'triangle',.22,i*.16);});s.tone(1047,.9,'triangle',.2,.7);}
};
document.addEventListener('pointerdown',function(){Snd.init();},true);
function paintMute(){$('#btn-mute').textContent=Snd.on?'🔊':'🔇';}
$('#btn-mute').onclick=function(){Snd.on=!Snd.on;localStorage.setItem('cbaige-mute',Snd.on?'0':'1');paintMute();};paintMute();
$('#btn-fs').onclick=function(){if(!document.fullscreenElement){(document.documentElement.requestFullscreen||function(){}).call(document.documentElement);}else{document.exitFullscreen();}};

function overlayMsg(html){var o=$('#overlay');o.innerHTML='<div class="msgbox">'+html+'</div>';o.classList.remove('hidden');}
function overlayHide(){$('#overlay').classList.add('hidden');$('#overlay').classList.remove('count-ov');$('#overlay').innerHTML='';}
function countdown(done){var o=$('#overlay');o.classList.remove('hidden');o.classList.add('count-ov');var seq=['3','2','1','Старт!'],i=0;
  (function step(){if(i>=seq.length){overlayHide();done&&done();return;}o.innerHTML='<div class="count-n" style="'+(i===3?'font-size:min(22vw,200px)':'')+'">'+seq[i]+'</div>';if(i<3)Snd.beep();else Snd.go();i++;setTimeout(step,i===4?700:900);})();}

$$('canvas.kzflag').forEach(function(c){if(window.KZ)KZ.flag(c.getContext('2d'),c.width,c.height);});
var params=new URLSearchParams(location.search);
var ROOM=(params.get('r')||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
var BASE=location.origin+location.pathname;
var TESTQ=params.get('transport')==='bc'?'transport=bc&':'';
var PEER_OPTS={debug:(params.get('debug')|0)||1,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478','turn:eu-0.turn.peerjs.com:3478?transport=tcp','turn:us-0.turn.peerjs.com:3478?transport=tcp'],username:'peerjs',credential:'peerjsp'}]}};
var PeerCls=(params.get('transport')==='bc'&&window.BusPeer)?window.BusPeer:window.Peer;

/* =================================================================
   ЭКРАН УЧИТЕЛЯ (хост = сервер игры)
   ================================================================= */
var H=null,peer=null,conns={},ticker=null,lastMoveSeen={};
function newH(prev){return {v:1,code:'',grade:prev?prev.grade:null,nTeams:prev?prev.nTeams:3,len:prev?prev.len:'mid',
  teams:prev?prev.teams:TNAMES.map(function(n){return {name:n};}),players:{},phase:'setup',result:null,startedAt:0,ts:Date.now()};}
function save(){try{H.ts=Date.now();localStorage.setItem('cbaige-host',JSON.stringify(H));}catch(e){}}
function target(){return LENS[H.len].target;}
function members(i){var a=[];for(var k in H.players)if(H.players[k].team===i)a.push(H.players[k]);return a;}
function teamPts(i){return members(i).reduce(function(s,p){return s+p.pts;},0);}
function teamProg(i){var m=members(i);return m.length?teamPts(i)/m.length:0;}
function activeTeams(){var a=[];for(var i=0;i<H.nTeams;i++)if(members(i).length)a.push(i);return a;}
function teamsInfo(){var a=[];for(var i=0;i<H.nTeams;i++)a.push({i:i,name:H.teams[i].name,color:TEAM[i].c,n:members(i).length});return a;}
function allPlayers(){return Object.keys(H.players).map(function(k){return H.players[k];});}
function genCode(){var s='';var a=new Uint8Array(4);crypto.getRandomValues(a);for(var i=0;i<4;i++)s+=ALPH[a[i]%ALPH.length];return s;}

function hostInit(){
  document.body.classList.add('host');
  (function(){var sc=document.createElement('script');sc.type='module';sc.src='js/race3d.js';sc.onerror=function(){window.Race3D={ok:false,failed:true};};document.body.appendChild(sc);})();
  $('#author-card').innerHTML=$('#author-tpl').innerHTML;
  $$('#author-card .cqr').forEach(function(a){a.innerHTML=qrSvg(a.getAttribute('data-qr'));});
  var saved=null;try{saved=JSON.parse(localStorage.getItem('cbaige-host')||'null');}catch(e){}
  H=newH(saved&&saved.v===1?saved:null);
  renderSetup();
  if(saved&&saved.v===1&&saved.phase!=='setup'&&saved.code&&Date.now()-saved.ts<3*3600e3){
    var n=Object.keys(saved.players||{}).length;var r=$('#resume');r.classList.remove('hidden');
    r.innerHTML='<b>Есть незавершённая игра</b>: комната <b>'+esc(saved.code)+'</b>, '+esc(gradeLabel(saved.grade))+', игроков: '+n+'. <div class="row" style="margin-top:8px"><button class="btn2" id="res-go">Продолжить игру</button><button class="btn2" id="res-del">Начать заново</button></div>';
    $('#res-go').onclick=function(){H=saved;for(var k in H.players)H.players[k].online=false;r.classList.add('hidden');openPeer(H.code,5);};
    $('#res-del').onclick=function(){localStorage.removeItem('cbaige-host');r.classList.add('hidden');};
  }
  show('s-setup');
  $('#btn-code').onclick=function(){var c=$('#code-in').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length<4){toast('Введите код с экрана учителя');return;}location.href=BASE+'?r='+c;};
  $('#code-in').onkeydown=function(e){if(e.key==='Enter')$('#btn-code').click();};
  $('#btn-create').onclick=createRoom;
  $('#btn-start').onclick=startRace;
  $('#btn-back').onclick=function(){if(allPlayers().length&&!confirm('Вернуться к настройкам? Игроки останутся в комнате.'))return;H.phase='setup';save();renderSetup();show('s-setup');};
  $('#btn-stop').onclick=function(){if(confirm('Завершить скачки сейчас? Места распределятся по текущему положению коней.'))endRace();};
  $('#btn-again').onclick=again;
  $('#btn-new').onclick=function(){if(!confirm('Начать новую игру? Комната закроется, ученикам нужно будет сканировать новый QR-код.'))return;stop3D();try{peer&&peer.destroy();}catch(e){}peer=null;conns={};localStorage.removeItem('cbaige-host');H=newH(H);renderSetup();show('s-setup');};
}
function renderSetup(){
  var g=$('#grades');g.innerHTML='';
  [2,3,4,5,6,7,8,9,10,11,'all'].forEach(function(v){var b=document.createElement('button');b.className='gbtn'+(H.grade===v?' on':'');b.dataset.grade=v;
    b.innerHTML=v==='all'?'🎲 Все<small>микс</small>':v+'<small>класс</small>';b.onclick=function(){H.grade=v;renderSetup();};g.appendChild(b);});
  var nt=$('#nteams');nt.innerHTML='';
  [2,3,4,5,6].forEach(function(v){var b=document.createElement('button');b.className='nbtn'+(H.nTeams===v?' on':'');b.dataset.n=v;b.textContent=v;b.onclick=function(){readNames();H.nTeams=v;renderSetup();};nt.appendChild(b);});
  var tn=$('#tnames');tn.innerHTML='';
  for(var i=0;i<H.nTeams;i++){var d=document.createElement('div');d.className='tname';d.style.setProperty('--c',TEAM[i].c);
    d.innerHTML=horseSvg(TEAM[i].c,i+1)+'<input maxlength="18" data-i="'+i+'" value="'+esc(H.teams[i].name)+'">';tn.appendChild(d);}
  var ls=$('#lens');ls.innerHTML='';
  Object.keys(LENS).forEach(function(k){var b=document.createElement('button');b.className='lbtn'+(H.len===k?' on':'');b.dataset.len=k;b.innerHTML=LENS[k].t+'<small>'+LENS[k].d+'</small>';b.onclick=function(){readNames();H.len=k;renderSetup();};ls.appendChild(b);});
}
function readNames(){$$('#tnames input').forEach(function(inp){var i=+inp.dataset.i;H.teams[i].name=inp.value.trim()||TNAMES[i];});}
function createRoom(){
  readNames();
  if(!H.grade){toast('Сначала выберите класс');return;}
  Snd.init();
  if(peer&&!peer.destroyed&&peer.open&&H.code){H.phase='lobby';save();showLobby();bcast({t:'info',teams:teamsInfo(),phase:'lobby',grade:gradeLabel(H.grade)});return;}
  H.phase='lobby';openPeer(null,0);
}
function openPeer(code,keep){
  if(!PeerCls){hostFatal();return;}
  var resumed=!!code;
  code=code||genCode();H.code=code;
  overlayMsg('<div class="spinner"></div><p><b>Открываем комнату…</b></p>');
  var p=new PeerCls(PREFIX+code.toLowerCase(),PEER_OPTS);peer=p;var opened=false;
  var guard=setTimeout(function(){if(!opened&&peer===p){p.destroy();hostFatal();}},20000);
  p.on('open',function(){opened=true;clearTimeout(guard);overlayHide();save();
    if(H.phase==='race'||H.phase==='count'){H.phase='race';showRace();startTicker();}
    else if(H.phase==='end'){showEnd(false);}
    else {H.phase='lobby';showLobby();}
  });
  p.on('connection',onConn);
  p.on('disconnected',function(){if(!p.destroyed&&peer===p){setTimeout(function(){try{if(!p.destroyed&&p.disconnected)p.reconnect();}catch(e){}},1500);}});
  p.on('error',function(e){
    if(peer!==p)return;
    if(e.type==='unavailable-id'){clearTimeout(guard);p.destroy();
      if(keep>0){setTimeout(function(){openPeer(code,keep-1);},2500);}
      else{if(resumed)toast('Код комнаты изменился: покажите ученикам новый QR-код',6000);openPeer(null,0);}
      return;}
    if(e.type==='peer-unavailable')return;
    if(!opened){clearTimeout(guard);p.destroy();hostFatal();}
    else toast('Связь с сервером игры прервалась, переподключаемся…');
  });
}
function hostFatal(){
  overlayMsg('<h3>Не удаётся открыть комнату</h3><p>Нет связи с сервером игры. Проверьте интернет на этом компьютере.<br>Если школьная сеть блокирует подключение, раздайте интернет с телефона и попробуйте снова.</p><button class="big" id="hf-retry">Повторить</button><p class="hint">Игра работает через WebRTC (PeerJS). Нужен интернет на всех устройствах.</p>');
  $('#hf-retry').onclick=function(){overlayHide();openPeer(H.code||null,2);};
}
function onConn(conn){
  conn.on('data',function(d){hostMsg(conn,d);});
  conn.on('close',function(){dropConn(conn);});
  conn.on('error',function(){dropConn(conn);});
}
function dropConn(conn){var pid=conn.pid;if(pid&&conns[pid]===conn){delete conns[pid];var p=H.players[pid];if(p){p.online=false;refresh();}}}
function send(pid,msg){var c=conns[pid];if(c&&c.open){try{c.send(msg);}catch(e){}}}
function bcast(msg){Object.keys(conns).forEach(function(pid){send(pid,msg);});}
function refresh(){if(H.phase==='lobby')renderLobby();else if(H.phase==='race')renderRace();}
function hostMsg(conn,d){
  if(!d||typeof d!=='object')return;
  var p;
  if(d.t==='info'){try{conn.send({t:'info',teams:teamsInfo(),phase:H.phase,grade:gradeLabel(H.grade)});}catch(e){}return;}
  if(d.t==='join'){
    var pid=String(d.pid||'').slice(0,40);if(!pid)return;
    var name=String(d.name||'').replace(/\s+/g,' ').trim().slice(0,20)||'Игрок';
    var team=parseInt(d.team,10);if(!(team>=0&&team<H.nTeams))team=0;
    p=H.players[pid];
    if(p){p.name=name;if(H.phase==='lobby'||H.phase==='setup')p.team=team;else if(p.team>=H.nTeams)p.team=team;}
    else{p=H.players[pid]={pid:pid,name:name,team:team,pts:0,ok:0,bad:0,q:null,used:[]};Snd.join();}
    p.online=true;
    if(conns[pid]&&conns[pid]!==conn){var old=conns[pid];old.pid=null;try{old.close();}catch(e){}}
    conn.pid=pid;conns[pid]=conn;
    try{conn.send({t:'joined',name:p.name,team:p.team,teamName:H.teams[p.team].name,color:TEAM[p.team].c,phase:H.phase,grade:gradeLabel(H.grade),pts:p.pts});}catch(e){}
    if(H.phase==='race'){sendState();sendQ(p);}
    else if(H.phase==='end'&&H.result){send(pid,endMsg(p));}
    save();refresh();
    if(H.phase==='lobby')bcast({t:'info',teams:teamsInfo(),phase:H.phase,grade:gradeLabel(H.grade)});
    return;
  }
  p=H.players[conn.pid];if(!p)return;
  if(d.t==='ans')answer(p,d);
  else if(d.t==='next'&&H.phase==='race')sendQ(p);
}
function sendQ(p){
  if(!p.q){
    var pool=H.grade==='all'?BANK:BANK.filter(function(q){return q.grade===H.grade;});
    var avail=pool.filter(function(q){return p.used.indexOf(q.id)<0;});
    if(!avail.length){p.used=[];avail=pool;}
    var q=avail[Math.floor(Math.random()*avail.length)];p.used.push(q.id);
    p.q={id:q.id,order:shuffle([0,1,2,3])};
  }
  p.q.at=Date.now();
  var Q=BYID[p.q.id];
  send(p.pid,{t:'q',qid:Q.id,n:p.ok+p.bad+1,topic:Q.topic,q:Q.q,code:Q.code||'',opts:p.q.order.map(function(i){return Q.options[i];}),pts:p.pts});
}
function answer(p,d){
  if(H.phase!=='race'||!p.q||p.q.id!==d.qid)return;
  var Q=BYID[p.q.id],k=parseInt(d.k,10);var ok=p.q.order[k]===Q.correct;var sec=(Date.now()-p.q.at)/1000;
  var gain,bonus=0;
  if(ok){bonus=Math.max(0,Math.round(5*(1-Math.max(0,sec-3)/15)));gain=10+bonus;p.ok++;lastMoveSeen[p.team]=Date.now();if(use3D())Race3D.boost(p.team);}
  else{gain=-Math.min(4,p.pts);p.bad++;}
  p.pts+=gain;p.q=null;
  send(p.pid,{t:'res',ok:ok,gain:gain,bonus:bonus,right:Q.options[Q.correct],explain:Q.explain||'',pts:p.pts});
  save();renderRace();
  var tg=target();if(activeTeams().some(function(i){return teamProg(i)>=tg;}))endRace();
}
/* лобби */
function showLobby(){if(window.Race3D&&window.Race3D.ok)Race3D.stop();
  var url=BASE+'?'+TESTQ+'r='+H.code;
  $('#qr-big').innerHTML=qrSvg(url);$('#room-code').textContent=H.code;$('#join-url').textContent=(BASE+'?r='+H.code).replace(/^https?:\/\//,'');
  $('#lobby-grade').textContent=gradeLabel(H.grade)+' · '+LENS[H.len].t.toLowerCase()+' дистанция';
  renderLobby();show('s-lobby');
}
function renderLobby(){
  var box=$('#teamcols');box.innerHTML='';var total=0;
  for(var i=0;i<H.nTeams;i++){var m=members(i);total+=m.length;
    var d=document.createElement('div');d.className='tcol';d.style.setProperty('--c',TEAM[i].c);
    d.innerHTML='<h3>'+horseSvg(TEAM[i].c,i+1)+'<span>'+esc(H.teams[i].name)+'</span><span class="cnt">'+m.length+'</span></h3><div class="chips">'+
      m.map(function(p){return '<span class="chip'+(p.online?'':' off')+'" data-pid="'+esc(p.pid)+'" title="Нажмите, чтобы убрать">'+esc(p.name)+'</span>';}).join('')+'</div>';
    box.appendChild(d);}
  $('#lobby-count').textContent=total;
  $('#btn-start').disabled=total<1;
  $$('#teamcols .chip').forEach(function(c){c.onclick=function(){var pid=c.dataset.pid,p=H.players[pid];if(!p)return;
    if(confirm('Убрать игрока «'+p.name+'» из комнаты?')){send(pid,{t:'kick'});delete H.players[pid];var cn=conns[pid];delete conns[pid];if(cn){cn.pid=null;setTimeout(function(){try{cn.close();}catch(e){}},400);}save();renderLobby();}};});
}
function startRace(){
  var act=activeTeams();
  if(!act.length){toast('Пока никто не присоединился');return;}
  var empty=[];for(var i=0;i<H.nTeams;i++)if(!members(i).length)empty.push(H.teams[i].name);
  if(empty.length&&!confirm('В команде '+empty.join(', ')+' нет игроков. Начать без неё?'))return;
  H.phase='count';save();bcast({t:'count'});
  allPlayers().forEach(function(p){p.pts=0;p.ok=0;p.bad=0;});showRace(true);
  countdown(function(){
    H.phase='race';H.startedAt=Date.now();save();showRace();
    allPlayers().forEach(function(p){p.q=null;if(conns[p.pid])sendQ(p);});
    sendState();startTicker();
  });
}
function use3D(){return !ROOM&&!!(window.Race3D&&window.Race3D.ok);}
function teamsArr(){return activeTeams().map(function(i){return {i:i,name:H.teams[i].name,color:TEAM[i].c};});}
function progMap(){var tg=target(),m={};activeTeams().forEach(function(i){m[i]=Math.min(1,teamProg(i)/tg);});return m;}
function setup3D(intro){var on=use3D();$('#track').classList.toggle('hidden',on);$('#track3d').classList.toggle('hidden',!on);if(!on)return;
  Race3D.mount($('#track3d-canvas'));Race3D.setTeams(teamsArr());Race3D.setProgress(progMap());if(intro)Race3D.intro();else Race3D.race();}
window.addEventListener('race3d',function(){if(!ROOM&&H&&(H.phase==='race'||H.phase==='count')&&!$('#s-race').classList.contains('hidden'))setup3D(false);});
function showRace(intro){var tt='Цифровая бәйге · '+gradeLabel(H.grade),tg='Финиш: '+target()+' очков в среднем на игрока';$('#race-title').textContent=tt;$('#race-tgt').textContent=tg;$('#race-title3').textContent=tt;$('#race-tgt3').textContent=tg;buildTrack();show('s-race');setup3D(intro);renderRace();}
var builtFor='';
function buildTrack(){
  var act=activeTeams();builtFor=act.join(',');
  var lanes=$('#lanes');lanes.innerHTML='';
  var lh=Math.max(64,Math.min(170,Math.floor((window.innerHeight-250)/Math.max(2,act.length))));
  lanes.style.setProperty('--lh',lh+'px');
  act.forEach(function(i){var l=document.createElement('div');l.className='lane';l.style.setProperty('--c',TEAM[i].c);l.dataset.team=i;
    l.innerHTML='<span class="lname"></span><div class="finish"></div><div class="runner running">'+horseSvg(TEAM[i].c,i+1)+'</div>';lanes.appendChild(l);});
  var f=document.createElement('div');f.className='finish-flag';f.textContent='ФИНИШ';lanes.appendChild(f);
}
function renderRace(){
  if(H.phase!=='race'&&H.phase!=='end')return;
  var act=activeTeams();if(act.join(',')!==builtFor)buildTrack();
  var tg=target();
  $$('#lanes .lane').forEach(function(l){var i=+l.dataset.team,pr=teamProg(i),f=Math.min(1,pr/tg),r=l.querySelector('.runner');
    var w=l.clientWidth,rw=r.clientWidth||120,span=Math.max(10,w-rw-60);r.style.left=(8+f*span)+'px';
    l.querySelector('.lname').textContent=H.teams[i].name+' · '+Math.round(pr)+' / '+tg+' · 👤'+members(i).length;
    r.classList.toggle('boost',Date.now()-(lastMoveSeen[i]||0)<1200);});
  var rank=act.slice().sort(function(a,b){return teamProg(b)-teamProg(a);});
  $('#tlist').innerHTML=rank.map(function(i,k){return '<div class="ti" style="--c:'+TEAM[i].c+'"><span class="pl">'+PLACE[k]+'</span><span class="nm">'+esc(H.teams[i].name)+'</span><span class="bar"><i style="width:'+Math.min(100,teamProg(i)/tg*100)+'%"></i></span></div>';}).join('');
  $('#toplist').innerHTML=topPlayers(6).map(plItem).join('');
  if(use3D()){Race3D.setTeams(teamsArr());Race3D.setProgress(progMap());}
}
function topPlayers(n){return allPlayers().sort(function(a,b){return b.pts-a.pts||b.ok-a.ok;}).slice(0,n);}
function plItem(p,k){return '<li style="--c:'+TEAM[p.team].c+'"><span>'+(k<3?PLACE[k]:(k+1)+'.')+'</span><span class="dot"></span><span>'+esc(p.name)+'</span><span class="pts">'+p.pts+'</span></li>';}
function sendState(){var tg=target();bcast({t:'st',teams:activeTeams().map(function(i){return {i:i,name:H.teams[i].name,color:TEAM[i].c,f:Math.min(1,teamProg(i)/tg)};})});}
function startTicker(){stopTicker();var lastHoof=0;ticker=setInterval(function(){if(H.phase!=='race'){stopTicker();return;}renderRace();sendState();
  var moving=Object.keys(lastMoveSeen).some(function(k){return Date.now()-lastMoveSeen[k]<1500;});if(moving&&Date.now()-lastHoof>900){lastHoof=Date.now();Snd.hoof();}},1000);}
function stopTicker(){if(ticker){clearInterval(ticker);ticker=null;}}
function endRace(){
  if(H.phase!=='race')return;
  H.phase='end';stopTicker();var tg=target();
  H.result=activeTeams().map(function(i){return {i:i,name:H.teams[i].name,color:TEAM[i].c,prog:teamProg(i),f:Math.min(1,teamProg(i)/tg),n:members(i).length};}).sort(function(a,b){return b.prog-a.prog;});
  save();renderRace();
  allPlayers().forEach(function(p){send(p.pid,endMsg(p));});
  var w3=use3D();if(w3&&H.result[0])Race3D.finish(H.result[0].i);
  setTimeout(function(){showEnd(true);},w3?4800:900);
}
function endMsg(p){
  var place=0;H.result.forEach(function(r,k){if(r.i===p.team)place=k+1;});
  var all=topPlayers(1e9);var rank=all.indexOf(p)+1;
  return {t:'end',ranking:H.result.map(function(r){return {name:r.name,color:r.color,f:r.f};}),place:place,teamName:H.teams[p.team].name,pts:p.pts,ok:p.ok,bad:p.bad,rank:rank,total:all.length};
}
function showEnd(fx){
  var R=H.result||[];var w=R[0];
  $('#win-title').innerHTML=w?'🏆 Победила команда «'+esc(w.name)+'»!':'Скачки завершены';
  var order=[1,0,2];var pod='';
  order.forEach(function(k){var r=R[k];if(!r)return;pod+='<div class="pod p'+(k+1)+'" style="--c:'+r.color+'">'+horseSvg(r.color,r.i+1)+'<div class="blk"><div class="pn">'+PLACE[k]+'</div>'+esc(r.name)+'<br><small>'+Math.round(r.prog)+' очк. · 👤'+r.n+'</small></div></div>';});
  if(use3D()&&R.length){Race3D.setTeams(teamsArr());$('#podium').innerHTML='<div class="podium3d" id="podium3d"></div><div class="podlabels">'+[1,0,2].map(function(k){var r=R[k];return r?'<div class="pl3 p'+(k+1)+'" style="--c:'+r.color+'"><b>'+PLACE[k]+'</b> '+esc(r.name)+'<small>'+Math.round(r.prog)+' очк. · 👤'+r.n+'</small></div>':'<div></div>';}).join('')+'</div>';}
  else $('#podium').innerHTML=pod;
  $('#end-teams').innerHTML=R.map(function(r,k){return '<div class="ti" style="--c:'+r.color+'"><span class="pl">'+PLACE[k]+'</span><span class="nm">'+esc(r.name)+'</span><span class="bar"><i style="width:'+(r.f*100)+'%"></i></span><b>'+Math.round(r.prog)+'</b></div>';}).join('');
  $('#end-top').innerHTML=topPlayers(5).map(plItem).join('');
  $('#end-best').innerHTML=R.map(function(r){var b=members(r.i).sort(function(a,c){return c.pts-a.pts;})[0];return b?'<li style="--c:'+r.color+'"><span class="dot"></span><span>'+esc(r.name)+': <b>'+esc(b.name)+'</b></span><span class="pts">'+b.pts+'</span></li>':'';}).join('');
  show('s-end');
  if(use3D()&&R.length)Race3D.podium($('#podium3d'),R);
  if(fx){Snd.fanfare();confetti();}
}
function stop3D(){if(window.Race3D&&window.Race3D.ok){Race3D.stop();Race3D.reset();}}
function again(){stop3D();
  allPlayers().forEach(function(p){p.pts=0;p.ok=0;p.bad=0;p.q=null;});
  H.result=null;H.phase='lobby';lastMoveSeen={};save();
  bcast({t:'lobby'});bcast({t:'info',teams:teamsInfo(),phase:'lobby',grade:gradeLabel(H.grade)});
  showLobby();
}

/* =================================================================
   ТЕЛЕФОН УЧЕНИКА
   ================================================================= */
var C={code:ROOM,pid:null,saved:null,name:'',team:null,color:'#00afca',peer:null,conn:null,info:null,joined:false,phase:'',q:null,connecting:false,rt:null,fails:0,pick:null,lastSt:null};
var SKEY='cbaige-pl-'+ROOM+(params.get('sid')||'');
function clientInit(){
  document.body.classList.add('student');
  try{C.saved=JSON.parse(localStorage.getItem(SKEY)||'null');}catch(e){}
  C.pid=(C.saved&&C.saved.pid)||rid();
  show('c-connect');setStatus('Подключаемся к игре <b>'+esc(ROOM)+'</b>…');
  $('#c-go').onclick=doJoin;
  $('#c-name').onkeydown=function(e){if(e.key==='Enter')doJoin();};
  $('#w-change').onclick=function(){C.joined=false;renderJoin();};
  if(!PeerCls){netFatal();return;}
  makePeer();
}
function setStatus(h){$('#c-status').innerHTML=h;}
function makePeer(){
  try{if(C.peer)C.peer.destroy();}catch(e){}
  var p=new PeerCls(PEER_OPTS);C.peer=p;
  p.on('open',function(){connectHost();});
  p.on('disconnected',function(){if(!p.destroyed&&C.peer===p)setTimeout(function(){try{if(!p.destroyed&&p.disconnected)p.reconnect();}catch(e){}},1500);});
  p.on('error',function(e){
    if(C.peer!==p)return;
    if(e.type==='peer-unavailable'){C.connecting=false;C.fails++;hostMissing();scheduleRetry(4000);return;}
    if(['network','server-error','socket-error','socket-closed','browser-incompatible','webrtc','unavailable-id','ssl-unavailable'].indexOf(e.type)>=0){
      C.connecting=false;C.fails++;
      if(e.type==='browser-incompatible'){netFatal('Этот браузер не поддерживает игру. Откройте ссылку в Chrome, Safari или Яндекс.Браузере.');return;}
      if(p.destroyed||!p.open){setTimeout(function(){if(C.peer===p)makePeer();},3000);}
      problem();
    }
  });
}
function connectHost(){
  if(C.connecting||(C.conn&&C.conn.open))return;
  if(!C.peer||C.peer.destroyed){makePeer();return;}
  if(C.peer.disconnected){try{C.peer.reconnect();}catch(e){}return;}
  C.connecting=true;
  var conn=C.peer.connect(PREFIX+ROOM.toLowerCase(),{serialization:'json',reliable:true});
  var to=setTimeout(function(){if(!conn.open){C.connecting=false;try{conn.close();}catch(e){}C.fails++;problem();scheduleRetry(2000);}},12000);
  conn.on('open',function(){clearTimeout(to);C.connecting=false;C.conn=conn;C.fails=0;overlayHide();
    conn.send({t:'info'});
    if(C.saved&&C.saved.name)conn.send({t:'join',pid:C.pid,name:C.saved.name,team:C.saved.team});
  });
  conn.on('data',clientMsg);
  var lost=function(){clearTimeout(to);if(C.conn===conn){C.conn=null;C.connecting=false;overlayMsg('<div class="spinner"></div><p><b>Связь с учителем потеряна.</b><br>Переподключаемся… Ничего не закрывайте.</p>');scheduleRetry(2000);}else if(!conn.open){C.connecting=false;}};
  conn.on('close',lost);conn.on('error',lost);
}
function scheduleRetry(ms){clearTimeout(C.rt);C.rt=setTimeout(function(){if(C.conn&&C.conn.open)return;connectHost();},ms||3000);}
function hostMissing(){
  if(C.joined||C.conn)return problem();
  overlayMsg('<h3>Игра «'+esc(ROOM)+'» не найдена</h3><p>Проверьте, что на экране учителя открыта комната, и код совпадает. Пробуем снова…</p><div class="spinner"></div><button class="btn2" id="nm-other">Ввести другой код</button>');
  $('#nm-other').onclick=function(){location.href=BASE;};
}
function problem(){
  if(C.fails<2)return;
  overlayMsg('<h3>Не получается подключиться</h3><p>Проверьте интернет на телефоне. Если школьный Wi-Fi не пропускает игру, включите мобильный интернет и нажмите «Повторить».</p><div class="spinner"></div><button class="big" id="pr-retry">Повторить</button>');
  $('#pr-retry').onclick=function(){location.reload();};
}
function netFatal(msg){overlayMsg('<h3>Не удалось запустить игру</h3><p>'+(msg||'Не загрузились файлы игры. Проверьте интернет и обновите страницу.')+'</p><button class="big" onclick="location.reload()">Обновить</button>');}
function csend(m){if(C.conn&&C.conn.open){try{C.conn.send(m);return true;}catch(e){}}return false;}
function renderJoin(){
  var d=C.info;if(!d)return;
  $('#c-grade').textContent=d.grade||'';
  if(C.saved&&C.saved.name&&!$('#c-name').value)$('#c-name').value=C.saved.name;
  if(C.pick==null&&C.saved)C.pick=C.saved.team;
  var box=$('#c-teams');box.innerHTML='';
  d.teams.forEach(function(t){var b=document.createElement('button');b.className='jteam'+(C.pick===t.i?' on':'');b.style.setProperty('--c',t.color);b.dataset.team=t.i;
    b.innerHTML=horseSvg(t.color,t.i+1)+'<span>'+esc(t.name)+'</span><span class="n">👤 '+t.n+'</span>';b.onclick=function(){C.pick=t.i;renderJoin();};box.appendChild(b);});
  show('c-join');
}
function doJoin(){
  var name=$('#c-name').value.replace(/\s+/g,' ').trim();
  if(!name){toast('Напиши своё имя');$('#c-name').focus();return;}
  if(C.pick==null){toast('Выбери команду');return;}
  C.saved={pid:C.pid,name:name,team:C.pick};localStorage.setItem(SKEY,JSON.stringify(C.saved));
  if(!csend({t:'join',pid:C.pid,name:name,team:C.pick}))toast('Нет связи, пробуем снова…');
}
function head(sel){$(sel).innerHTML='<img class="hav-mini" src="assets/avatars/horse-'+C.team+'.png" alt="">'+esc(C.name)+' · «'+esc(C.teamName)+'»';}
function setTeamColor(c){C.color=c;document.documentElement.style.setProperty('--tc',c);}
function showWait(text){
  head('#w-me');$('#w-horse').innerHTML='<div class="bighorse">'+horseSvg(C.color,C.team+1)+'</div>';
  $('#w-team').innerHTML='Ты в команде «'+esc(C.teamName)+'»';$('#w-team').style.color=C.color;
  $('#w-text').innerHTML=text||'Ждём, когда учитель нажмёт «Старт».<br>Смотри на большой экран!';
  $('#w-change').classList.toggle('hidden',C.phase!=='lobby');
  show('c-wait');
}
function renderMini(){
  var st=C.lastSt;if(!st)return;
  $('#q-mini').innerHTML=st.teams.map(function(t){return '<div class="mt'+(t.i===C.team?' mine':'')+'" style="--c:'+t.color+'"><span class="nm">'+esc(t.name)+'</span><span class="bar"><i style="width:'+(t.f*100)+'%"></i></span></div>';}).join('');
}
function clientMsg(d){
  if(!d||typeof d!=='object')return;
  switch(d.t){
  case 'info':C.info=d;if(!C.joined&&!(C.saved&&C.saved.name))renderJoin();else if(!C.joined&&$('#c-join').classList.contains('hidden')===false)renderJoin();break;
  case 'joined':C.joined=true;C.name=d.name;C.team=d.team;C.teamName=d.teamName;C.phase=d.phase;setTeamColor(d.color);
    C.saved={pid:C.pid,name:d.name,team:d.team};localStorage.setItem(SKEY,JSON.stringify(C.saved));
    $('#q-pts').textContent=d.pts||0;
    if(d.phase==='lobby'||d.phase==='count'||d.phase==='setup')showWait();
    else if(d.phase==='race')showWait('Скачки уже идут! Сейчас придёт вопрос…');
    break;
  case 'lobby':C.phase='lobby';C.q=null;$('#q-pts').textContent='0';showWait('Новый заезд! Ждём «Старт».');break;
  case 'count':C.phase='count';showWait('Внимание!');countdown();break;
  case 'st':C.lastSt=d;renderMini();break;
  case 'q':C.phase='race';overlayHide();showQ(d);break;
  case 'res':showRes(d);break;
  case 'end':C.phase='end';showEndC(d);break;
  case 'kick':localStorage.removeItem(SKEY);C.saved=null;C.joined=false;C.pick=null;toast('Учитель убрал тебя из списка. Войди снова.',5000);renderJoin();break;
  }
}
function showQ(d){
  C.q=d;C.answered=false;head('#q-me');$('#q-pts').textContent=d.pts;renderMini();
  $('#q-topic').textContent='Вопрос '+d.n+' · '+d.topic;
  $('#q-text').textContent=d.q;
  var code=$('#q-code');if(d.code){code.textContent=d.code;code.classList.remove('hidden');}else code.classList.add('hidden');
  var box=$('#q-opts');box.innerHTML='';
  d.opts.forEach(function(o,k){var b=document.createElement('button');b.className='opt';b.dataset.k=k;b.innerHTML='<b>'+'ABCD'[k]+'</b><span>'+esc(o)+'</span>';
    b.onclick=function(){if(C.answered)return;C.answered=true;b.classList.add('picked');C.picked=k;$$('#q-opts .opt').forEach(function(x){x.disabled=true;});
      if(!csend({t:'ans',qid:d.qid,k:k})){C.answered=false;$$('#q-opts .opt').forEach(function(x){x.disabled=false;});b.classList.remove('picked');toast('Нет связи, ответ не отправлен');}};
    box.appendChild(b);});
  $('#q-fb').innerHTML='';show('c-q');
}
function showRes(d){
  $('#q-pts').textContent=d.pts;
  $$('#q-opts .opt').forEach(function(b){var txt=b.querySelector('span').textContent;if(txt===d.right)b.classList.add('good');else if(+b.dataset.k===C.picked&&!d.ok)b.classList.add('badc');});
  if(d.ok){Snd.ok();$('#q-fb').innerHTML='<div class="fb ok"><span class="gain">+'+d.gain+'</span> Верно!'+(d.bonus?' Бонус за скорость +'+d.bonus+' ⚡':'')+'<br>Твой конь мчится вперёд 🐎</div>';}
  else{Snd.bad();$('#q-fb').innerHTML='<div class="fb no"><span class="gain">'+(d.gain||0)+'</span> Неверно. Правильный ответ: <b>'+esc(d.right)+'</b>'+(d.explain?'<br><small>'+esc(d.explain)+'</small>':'')+'</div>';}
  setTimeout(function(){if(C.phase==='race')csend({t:'next'});},d.ok?1200:3200);
}
function showEndC(d){
  head('#e-me');setTimeout(function(){},0);
  $('#e-horse').innerHTML='<div class="bighorse">'+horseSvg(C.color,C.team+1)+'</div>';
  $('#e-title').innerHTML=d.place===1?'🏆 Ваша команда победила!':(d.place?'Ваша команда: '+d.place+' место':'Скачки завершены');
  $('#e-stats').innerHTML='Твои очки: '+d.pts+'<br>Верно: '+d.ok+' · Ошибок: '+d.bad+'<br>Ты '+d.rank+'-й из '+d.total+' игроков';
  $('#e-teams').innerHTML=d.ranking.map(function(r,k){return '<div class="ti" style="--c:'+r.color+'"><span class="pl">'+PLACE[k]+'</span><span class="nm">'+esc(r.name)+'</span><span class="bar"><i style="width:'+(r.f*100)+'%"></i></span></div>';}).join('');
  show('c-end');overlayHide();
  if(d.place===1){Snd.fanfare();confetti();}
}

window.__BAIGE={get H(){return H;},get C(){return C;},BYID:BYID,get r3(){return window.Race3D&&window.Race3D.snapshotState?window.Race3D.snapshotState():null;}};
if(ROOM)clientInit();else hostInit();
})();
