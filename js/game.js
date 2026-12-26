/* Цифровая бәйге v3 — интерактивные скачки знаний (Личный зачёт до 10 коней + Командный режим).
   Автор: Сагидуллина Надежда Юрьевна. */
(function(){
'use strict';

var $ = function(s, r){ return (r || document).querySelector(s); };
var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function shuffle(a){ for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function show(id){ $$('.screen').forEach(function(s){ s.classList.add('hidden'); }); var el = $('#' + id); if (el) el.classList.remove('hidden'); window.scrollTo(0, 0); }
function toast(t, ms){ var d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(function(){ d.remove(); }, ms || 3200); }
function rid(){ var a = new Uint8Array(9); crypto.getRandomValues(a); return Array.prototype.map.call(a, function(x){ return ('0' + x.toString(16)).slice(-2); }).join(''); }

var BANK = window.BANK || [];
var BYID = {};
BANK.forEach(function(q){ BYID[q.id] = q; });

var PREFIX = 'cbaige-';
var ALPH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
var MAX_SOLO = 10;

var RIDERS = [
  { id: 'boy1',  label: 'Батыр Алмас',   sub: 'Бирюзовый шапан · гнедой',   gender: 'm', img: 'assets/riders/boy1.png',  color: '#00afca' },
  { id: 'girl1', label: 'Аружан',        sub: 'Красный камзол · ақбоз ат',  gender: 'f', img: 'assets/riders/girl1.png', color: '#e63946' },
  { id: 'boy2',  label: 'Батыр Арман',   sub: 'Синий шапан · вороной',      gender: 'm', img: 'assets/riders/boy2.png',  color: '#1d7fe0' },
  { id: 'girl2', label: 'Дана',          sub: 'Изумрудный камзол · рыжий',  gender: 'f', img: 'assets/riders/girl2.png', color: '#2a9d3f' },
  { id: 'boy3',  label: 'Батыр Санжар',  sub: 'Бордовый шапан · көкбоз ат', gender: 'm', img: 'assets/riders/boy3.png',  color: '#9b1d42' },
  { id: 'girl3', label: 'Айлин',         sub: 'Фиолетовый камзол · гнедой', gender: 'f', img: 'assets/riders/girl3.png', color: '#8e44ad' }
];
var RIDER_BY_ID = {};
RIDERS.forEach(function(r){ RIDER_BY_ID[r.id] = r; });

var LANE_COLORS = ['#00afca','#e63946','#2a9d3f','#f08c00','#8e44ad','#1d7fe0','#e0559a','#009688','#d35400','#3f51b5'];
var TEAM_DEFAULTS = [
  { name: 'Тұлпар',  c: '#00afca', riderId: 'boy1'  },
  { name: 'Сұңқар',  c: '#e63946', riderId: 'girl1' },
  { name: 'Барыс',   c: '#2a9d3f', riderId: 'boy2'  },
  { name: 'Бүркіт',  c: '#8e44ad', riderId: 'girl2' }
];
var BOT_NAMES = [
  { name: 'Аяна',   riderId: 'girl1' },
  { name: 'Диас',   riderId: 'boy1'  },
  { name: 'Алина',  riderId: 'girl2' },
  { name: 'Алихан', riderId: 'boy2'  },
  { name: 'Медина', riderId: 'girl3' },
  { name: 'Санжар', riderId: 'boy3'  },
  { name: 'Айзере', riderId: 'girl1' },
  { name: 'Нурали', riderId: 'boy1'  },
  { name: 'Томирис',riderId: 'girl2' },
  { name: 'Ерасыл', riderId: 'boy2'  }
];

var LENS = {
  short: { t: 'Короткая', d: '≈ 5 верных ответов', target: 60 },
  mid:   { t: 'Средняя',  d: '≈ 8 верных ответов', target: 100 },
  long:  { t: 'Длинная',  d: '≈ 13 верных ответов', target: 160 }
};

function gradeLabel(g){ return g === 'all' ? 'Все классы (микс)' : (g ? g + ' класс' : ''); }
function placeBadge(idx){ return idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : String(idx + 1); }
function riderImg(id){ return (RIDER_BY_ID[id] || RIDERS[0]).img; }

function qrSvg(text, dark){
  var q = qrcode(0, 'M'); q.addData(text); q.make();
  var n = q.getModuleCount(), m = 2, d = '';
  for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + m) + ' ' + (r + m) + 'h1v1h-1z';
  return '<svg viewBox="0 0 ' + (n + 2 * m) + ' ' + (n + 2 * m) + '" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="' + (dark || '#0b132b') + '"/></svg>';
}

function confetti(){
  var box = $('#confetti'); box.innerHTML = '';
  var cols = ['#00afca','#fec50c','#e63946','#2a9d3f','#1d7fe0','#e0559a'];
  for (var i = 0; i < 95; i++) {
    var e = document.createElement('i');
    e.style.left = Math.random() * 100 + '%';
    e.style.background = cols[i % cols.length];
    e.style.animationDuration = (2.4 + Math.random() * 2.6) + 's';
    e.style.animationDelay = (Math.random() * 1.4) + 's';
    box.appendChild(e);
  }
  setTimeout(function(){ box.innerHTML = ''; }, 7000);
}

/* ---------- звук ---------- */
var Snd = {
  on: localStorage.getItem('cbaige-mute') !== '1',
  ctx: null,
  init: function(){
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){} }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone: function(f, dur, type, vol, delay){
    if (!this.on) return; this.init(); if (!this.ctx) return;
    var t = this.ctx.currentTime + (delay || 0);
    var o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  },
  join: function(){ this.tone(523, .09, 'triangle', .11, 0); this.tone(659, .12, 'triangle', .11, .07); },
  ok:   function(){ this.tone(587, .09, 'triangle', .13, 0); this.tone(880, .16, 'triangle', .13, .08); },
  bad:  function(){ this.tone(240, .14, 'sawtooth', .08, 0); this.tone(185, .18, 'sawtooth', .07, .1); },
  beep: function(hi){ this.tone(hi ? 880 : 440, hi ? .26 : .12, 'triangle', .16, 0); },
  win:  function(){ [523,659,784,1046].forEach(function(f, i){ Snd.tone(f, .24, 'triangle', .14, i * .11); }); }
};
window.Snd = Snd;

/* ---------- автор и QR контактов ---------- */
(function initAuthor(){
  var tpl = $('#author-tpl');
  if (!tpl) return;
  $$('[data-author]').forEach(function(box){
    box.innerHTML = tpl.innerHTML;
    $$('.cqr[data-qr]', box).forEach(function(a){ a.innerHTML = qrSvg(a.getAttribute('data-qr')); });
  });
})();

/* ---------- инструменты ---------- */
var btnMute = $('#btn-mute');
function updMute(){ btnMute.textContent = Snd.on ? '🔊' : '🔇'; }
updMute();
btnMute.onclick = function(){ Snd.on = !Snd.on; localStorage.setItem('cbaige-mute', Snd.on ? '0' : '1'); updMute(); };
var btnFs = $('#btn-fs');
if (btnFs) btnFs.onclick = function(){
  if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
  else document.exitFullscreen && document.exitFullscreen();
};

/* ---------- транспорт (PeerJS или BroadcastChannel для тестов) ---------- */
var params = new URLSearchParams(location.search);
var ROOM = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
var USE_BC = params.get('transport') === 'bc';
var PeerCls = USE_BC ? window.BusPeer : window.Peer;
var PEER_OPTS = { debug: 0, config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] } };

function overlayMsg(html){
  var ov = $('#overlay');
  ov.innerHTML = '<div class="overlay-box">' + html + '</div>';
  ov.classList.remove('hidden');
}
function overlayHide(){ $('#overlay').classList.add('hidden'); $('#overlay').innerHTML = ''; }

/* ================================================================
   РЕЖИМ УЧИТЕЛЯ (HOST)
   ================================================================ */
var HKEY = 'cbaige-host-v3';
var H = null;
var peer = null;
var conns = {};
var ticker = null;
var botTimer = null;
var finishCountdownTimer = null;

function defaultHost(){
  return {
    mode: 'solo', // 'solo' | 'team'
    grade: 'all',
    nTeams: 2,
    len: 'mid',
    teams: TEAM_DEFAULTS.map(function(t){ return { name: t.name, c: t.c, riderId: t.riderId }; }),
    players: {}, // pid -> { pid, name, riderId, team, laneColor, pts, ok, bad, totalMs, ansCount, finishRank, finishedAt, isBot, online, q, used }
    code: '',
    phase: 'setup', // 'setup' | 'lobby' | 'count' | 'race' | 'end'
    startedAt: 0,
    firstFinishAt: 0,
    nextRank: 1
  };
}
function save(){ try { localStorage.setItem(HKEY, JSON.stringify(H)); } catch(e){} }
function target(){ return (LENS[H.len] || LENS.mid).target; }
function genCode(){ var s = ''; for (var i = 0; i < 4; i++) s += ALPH[Math.floor(Math.random() * ALPH.length)]; return s; }
function allPlayers(){ return Object.keys(H.players).map(function(k){ return H.players[k]; }); }
function members(ti){ return allPlayers().filter(function(p){ return p.team === ti; }); }
function activeTeams(){ var a = []; for (var i = 0; i < H.nTeams; i++) if (members(i).length) a.push(i); return a; }
function teamProg(ti){ var m = members(ti); if (!m.length) return 0; var s = 0; m.forEach(function(p){ s += p.pts; }); return s / m.length; }
function teamsInfo(){
  return H.teams.slice(0, H.nTeams).map(function(t, i){
    return { i: i, name: t.name, color: t.c, riderId: t.riderId };
  });
}

function sortedSoloPlayers(){
  return allPlayers().slice().sort(function(a, b){
    if (a.finishRank && b.finishRank) return a.finishRank - b.finishRank;
    if (a.finishRank) return -1;
    if (b.finishRank) return 1;
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.ok !== a.ok) return b.ok - a.ok;
    return (a.totalMs || 999999) - (b.totalMs || 999999);
  });
}
function sortedTeams(){
  return activeTeams().map(function(i){
    var m = members(i), prog = teamProg(i);
    return { i: i, name: H.teams[i].name, color: H.teams[i].c, riderId: H.teams[i].riderId, prog: prog, f: Math.min(1, prog / target()), cnt: m.length };
  }).sort(function(a, b){ return b.prog - a.prog; });
}

/* ---------- Экран настройки ---------- */
function initSetup(){
  H = defaultHost();
  // Grades
  var grades = ['2','3','4','5','6','7','8','9','10','11','all'];
  var gbox = $('#grades'); gbox.innerHTML = '';
  grades.forEach(function(g){
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pill' + (H.grade === g ? ' on' : '');
    b.textContent = g === 'all' ? 'Все' : (g + ' кл.');
    b.onclick = function(){ H.grade = g; $$('#grades .pill').forEach(function(x){ x.classList.remove('on'); }); b.classList.add('on'); };
    gbox.appendChild(b);
  });

  // Modes
  $$('#modes .mode-card').forEach(function(btn){
    btn.onclick = function(){
      H.mode = btn.getAttribute('data-mode');
      $$('#modes .mode-card').forEach(function(x){ x.classList.toggle('on', x === btn); });
      syncModeUI();
    };
  });

  // Team count (2..4)
  var ntBox = $('#nteams'); ntBox.innerHTML = '';
  [2, 3, 4].forEach(function(n){
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pill' + (H.nTeams === n ? ' on' : '');
    b.textContent = n + ' команды';
    b.onclick = function(){ H.nTeams = n; $$('#nteams .pill').forEach(function(x){ x.classList.remove('on'); }); b.classList.add('on'); renderTeamNames(); };
    ntBox.appendChild(b);
  });

  // Lengths
  var lbox = $('#lens'); lbox.innerHTML = '';
  Object.keys(LENS).forEach(function(k){
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pill' + (H.len === k ? ' on' : '');
    b.innerHTML = LENS[k].t + '<small>' + LENS[k].d + '</small>';
    b.onclick = function(){ H.len = k; $$('#lens .pill').forEach(function(x){ x.classList.remove('on'); }); b.classList.add('on'); };
    lbox.appendChild(b);
  });

  renderTeamNames();
  syncModeUI();

  $('#btn-create').onclick = createRoom;
  $('#btn-enter').onclick = function(){
    var c = $('#in-code').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (c.length < 3) { toast('Введите код комнаты'); return; }
    var u = new URL(location.href); u.searchParams.set('room', c);
    location.href = u.toString();
  };
  $('#in-code').onkeydown = function(e){ if (e.key === 'Enter') $('#btn-enter').click(); };

  // Check saved session to resume
  try {
    var prev = JSON.parse(localStorage.getItem(HKEY) || 'null');
    if (prev && prev.code && (prev.phase === 'lobby' || prev.phase === 'race') && Object.keys(prev.players || {}).length) {
      var res = $('#resume');
      res.innerHTML = '<b>Есть незавершённая комната ' + esc(prev.code) + '</b> (' + (prev.mode === 'solo' ? 'Каждый сам за себя' : 'Командный') + ', ' + gradeLabel(prev.grade) + ') <div class="racebar" style="margin-top:8px"><button class="btn2" id="btn-res-yes">Продолжить</button><button class="btn2" id="btn-res-no">Закрыть</button></div>';
      res.classList.remove('hidden');
      $('#btn-res-yes').onclick = function(){ H = prev; res.classList.add('hidden'); openPeer(H.code, 2); };
      $('#btn-res-no').onclick = function(){ localStorage.removeItem(HKEY); res.classList.add('hidden'); };
    }
  } catch(e){}

  show('s-setup');
}

function syncModeUI(){
  var isSolo = H.mode === 'solo';
  $('#solo-cfg').classList.toggle('hidden', !isSolo);
  $('#team-cfg').classList.toggle('hidden', isSolo);
  $('#len-heading').textContent = isSolo ? '3. Длина скачек' : '4. Длина скачек';
}

function renderTeamNames(){
  var box = $('#tnames'); box.innerHTML = '';
  for (var i = 0; i < H.nTeams; i++) {
    (function(idx){
      var t = H.teams[idx];
      var d = document.createElement('div'); d.className = 'tn'; d.style.setProperty('--c', t.c);
      d.innerHTML = '<img src="' + riderImg(t.riderId) + '" alt=""><input value="' + esc(t.name) + '" maxlength="16">';
      $('input', d).oninput = function(e){ H.teams[idx].name = e.target.value.trim() || TEAM_DEFAULTS[idx].name; };
      box.appendChild(d);
    })(i);
  }
}

/* ---------- Комната / PeerJS ---------- */
function createRoom(){
  if (!H.grade) { toast('Сначала выберите класс'); return; }
  Snd.init();
  H.players = {};
  H.nextRank = 1;
  H.firstFinishAt = 0;
  if (peer && !peer.destroyed && peer.open && H.code) {
    H.phase = 'lobby'; save(); showLobby();
    bcast(infoPayload());
    return;
  }
  H.phase = 'lobby';
  openPeer(null, 0);
}

function infoPayload(){
  return {
    t: 'info',
    mode: H.mode,
    maxSolo: MAX_SOLO,
    curCount: allPlayers().length,
    teams: teamsInfo(),
    phase: H.phase,
    grade: gradeLabel(H.grade)
  };
}

function openPeer(code, keep){
  if (!PeerCls) { hostFatal(); return; }
  var resumed = !!code;
  code = code || genCode(); H.code = code;
  overlayMsg('<div class="spinner"></div><p><b>Открываем комнату…</b></p>');
  var p = new PeerCls(PREFIX + code.toLowerCase(), PEER_OPTS); peer = p; var opened = false;
  var guard = setTimeout(function(){ if (!opened && peer === p) { p.destroy(); hostFatal(); } }, 20000);
  p.on('open', function(){
    opened = true; clearTimeout(guard); overlayHide(); save();
    if (H.phase === 'race' || H.phase === 'count') { H.phase = 'race'; showRace(false); startTicker(); }
    else if (H.phase === 'end') { showEnd(false); }
    else { H.phase = 'lobby'; showLobby(); }
  });
  p.on('connection', onConn);
  p.on('disconnected', function(){ if (!p.destroyed && peer === p) { setTimeout(function(){ try { if (!p.destroyed && p.disconnected) p.reconnect(); } catch(e){} }, 1500); } });
  p.on('error', function(e){
    if (peer !== p) return;
    if (e.type === 'unavailable-id') {
      clearTimeout(guard); p.destroy();
      if (keep > 0) setTimeout(function(){ openPeer(code, keep - 1); }, 2200);
      else { if (resumed) toast('Код комнаты изменился: покажите новый QR-код', 5000); openPeer(null, 0); }
      return;
    }
    if (e.type === 'peer-unavailable') return;
    if (!opened) { clearTimeout(guard); p.destroy(); hostFatal(); }
    else toast('Связь с сервером игры прервалась, переподключаемся…');
  });
}

function hostFatal(){
  overlayMsg('<h3>Не удаётся открыть комнату</h3><p>Нет связи с сервером игры. Проверьте интернет на этом компьютере.</p><button class="big" id="hf-retry">Повторить</button>');
  $('#hf-retry').onclick = function(){ overlayHide(); openPeer(H.code || null, 2); };
}

function onConn(conn){
  conn.on('data', function(d){ hostMsg(conn, d); });
  conn.on('close', function(){ dropConn(conn); });
  conn.on('error', function(){ dropConn(conn); });
}
function dropConn(conn){
  var pid = conn.pid;
  if (pid && conns[pid] === conn) {
    delete conns[pid];
    var p = H.players[pid];
    if (p && !p.isBot) { p.online = false; refresh(); }
  }
}
function send(pid, msg){ var c = conns[pid]; if (c && c.open) { try { c.send(msg); } catch(e){} } }
function bcast(msg){ Object.keys(conns).forEach(function(pid){ send(pid, msg); }); }
function refresh(){
  if (H.phase === 'lobby') renderLobby();
  else if (H.phase === 'race') renderRace();
}

function nextLaneColor(){
  var used = allPlayers().map(function(p){ return p.laneColor; });
  for (var i = 0; i < LANE_COLORS.length; i++) if (used.indexOf(LANE_COLORS[i]) === -1) return LANE_COLORS[i];
  return LANE_COLORS[allPlayers().length % LANE_COLORS.length];
}

function hostMsg(conn, d){
  if (!d || typeof d !== 'object') return;
  if (d.t === 'info') {
    try { conn.send(infoPayload()); } catch(e){}
    return;
  }
  if (d.t === 'join') {
    var pid = String(d.pid || '').slice(0, 40); if (!pid) return;
    var name = String(d.name || '').replace(/s+/g, ' ').trim().slice(0, 20) || 'Участник';
    var p = H.players[pid];

    if (!p && H.mode === 'solo' && allPlayers().length >= MAX_SOLO) {
      try { conn.send({ t: 'full', msg: 'Все 10 дорожек уже заняты! Подожди следующий заезд.' }); } catch(e){}
      return;
    }

    var riderId = RIDER_BY_ID[d.riderId] ? d.riderId : RIDERS[allPlayers().length % RIDERS.length].id;
    var team = parseInt(d.team, 10); if (!(team >= 0 && team < H.nTeams)) team = 0;

    if (p) {
      p.name = name;
      if (H.phase === 'lobby' || H.phase === 'setup') {
        p.riderId = riderId;
        p.team = team;
      }
    } else {
      p = H.players[pid] = {
        pid: pid,
        name: name,
        riderId: H.mode === 'solo' ? riderId : H.teams[team].riderId,
        team: team,
        laneColor: H.mode === 'solo' ? nextLaneColor() : H.teams[team].c,
        pts: 0, ok: 0, bad: 0, totalMs: 0, ansCount: 0,
        finishRank: 0, finishedAt: 0, isBot: false, online: true,
        q: null, used: []
      };
      Snd.join();
    }
    p.online = true;
    if (H.mode === 'team') { p.riderId = H.teams[p.team].riderId; p.laneColor = H.teams[p.team].c; }
    if (conns[pid] && conns[pid] !== conn) { var old = conns[pid]; old.pid = null; try { old.close(); } catch(e){} }
    conn.pid = pid; conns[pid] = conn;

    try {
      conn.send({
        t: 'joined',
        mode: H.mode,
        name: p.name,
        riderId: p.riderId,
        team: p.team,
        teamName: H.mode === 'team' ? H.teams[p.team].name : '',
        color: p.laneColor,
        phase: H.phase,
        grade: gradeLabel(H.grade),
        pts: p.pts
      });
    } catch(e){}
    save(); refresh();
    if (H.phase === 'race') {
      if (!p.finishRank) sendQ(p);
      sendState();
    } else if (H.phase === 'end') {
      send(pid, endPayload());
    }
    return;
  }
  if (d.t === 'ans') {
    var pid2 = conn.pid; if (!pid2 || H.phase !== 'race') return;
    var pl = H.players[pid2]; if (!pl || !pl.q || pl.q.qid !== d.qid) return;
    if (H.mode === 'solo' && pl.finishRank) return;
    processAnswer(pl, parseInt(d.choice, 10), Date.now() - pl.q.sentAt);
  }
}

/* ---------- Вопросы и подсчёт очков ---------- */
function poolFor(grade){
  if (grade === 'all') return BANK;
  var g = parseInt(grade, 10);
  var list = BANK.filter(function(q){ return q.grade === g; });
  return list.length ? list : BANK;
}

function sendQ(p){
  if (p.isBot) return;
  var pool = poolFor(H.grade);
  var avail = pool.filter(function(q){ return p.used.indexOf(q.id) === -1; });
  if (!avail.length) { p.used = []; avail = pool; }
  var q = avail[Math.floor(Math.random() * avail.length)];
  p.used.push(q.id);
  var order = shuffle([0, 1, 2, 3]);
  var opts = order.map(function(i){ return q.options[i]; });
  var ci = order.indexOf(q.correct);
  p.q = { qid: q.id + '-' + Date.now(), id: q.id, ci: ci, sentAt: Date.now(), explain: q.explain || '' };
  send(p.pid, {
    t: 'q',
    qid: p.q.qid,
    topic: q.topic || 'Информатика',
    q: q.q,
    code: q.code || '',
    opts: opts
  });
}

function processAnswer(p, choice, elapsedMs){
  var q = p.q;
  var isOk = q ? (choice === q.ci) : (choice === 1);
  var sec = Math.max(0.5, Math.min(30, (elapsedMs || 3500) / 1000));
  p.ansCount++;
  p.totalMs += Math.round(sec * 1000);

  var delta = 0;
  var fast = false;
  if (isOk) {
    p.ok++;
    var speedBonus = sec <= 5 ? 5 : (sec <= 9 ? 3 : 0);
    fast = speedBonus >= 3;
    delta = 10 + speedBonus;
    p.pts += delta;
  } else {
    p.bad++;
    delta = -3;
    p.pts = Math.max(0, p.pts + delta);
  }

  var explain = q ? q.explain : '';
  var ci = q ? q.ci : 0;
  p.q = null;

  if (!p.isBot) {
    send(p.pid, { t: 'fb', ok: isOk, ci: ci, delta: delta, fast: fast, pts: p.pts, explain: explain });
  }

  // Trigger visual gallop boost on canvas
  if (window.Race2D && isOk) {
    var ridTarget = H.mode === 'solo' ? p.pid : ('team-' + p.team);
    window.Race2D.triggerBoost(ridTarget, '+' + delta + (fast ? ' ⚡' : ''), fast ? '#fec50c' : '#7ae9ff');
  }

  // Check finish conditions
  if (H.mode === 'solo') {
    if (!p.finishRank && p.pts >= target()) {
      p.finishRank = H.nextRank++;
      p.finishedAt = Date.now();
      Snd.ok();
      if (!p.isBot) {
        send(p.pid, { t: 'finished_me', rank: p.finishRank, pts: p.pts });
      }
      if (!H.firstFinishAt) {
        H.firstFinishAt = Date.now();
        startFinishCountdown();
      }
      var allDone = allPlayers().every(function(x){ return !!x.finishRank; });
      if (allDone) {
        setTimeout(function(){ if (H.phase === 'race') finishRace(); }, 900);
      }
    } else if (!p.isBot && H.phase === 'race') {
      setTimeout(function(){ if (H.phase === 'race' && !p.finishRank) sendQ(p); }, 1150);
    }
  } else {
    // Team mode
    var tp = teamProg(p.team);
    if (tp >= target()) {
      finishRace();
      return;
    }
    if (!p.isBot && H.phase === 'race') {
      setTimeout(function(){ if (H.phase === 'race') sendQ(p); }, 1150);
    }
  }

  save();
  renderRace();
  sendState();
}

/* ---------- Лобби ---------- */
function showLobby(){
  var u = new URL(location.href);
  u.searchParams.set('room', H.code);
  var url = u.toString();
  $('#qr-big').innerHTML = qrSvg(url);
  $('#room-code').textContent = H.code;
  $('#join-url').textContent = url;
  $('#lobby-grade').textContent = gradeLabel(H.grade);
  $('#lobby-mode-tag').textContent = H.mode === 'solo' ? 'личный зачёт · до 10 коней' : 'командный режим';
  $('#btn-fill-bots').textContent = H.mode === 'solo' ? '🐎 Демо (8 коней)' : '🐎 Демо-боты';

  $('#btn-add-bot').onclick = function(){ addBots(1); };
  $('#btn-fill-bots').onclick = function(){
    if (H.mode === 'solo') {
      var need = Math.max(0, 8 - allPlayers().length);
      if (need === 0 && allPlayers().length < MAX_SOLO) need = MAX_SOLO - allPlayers().length;
      addBots(need);
    } else {
      addBots(H.nTeams * 2);
    }
  };
  $('#btn-start').onclick = startRace;
  $('#btn-back').onclick = function(){
    H.phase = 'setup'; save(); show('s-setup');
  };
  renderLobby();
  show('s-lobby');
}

function addBots(count){
  for (var k = 0; k < count; k++) {
    var existing = allPlayers();
    if (H.mode === 'solo' && existing.length >= MAX_SOLO) { toast('Максимум 10 всадников!'); break; }
    var usedNames = existing.map(function(x){ return x.name; });
    var pick = null;
    for (var i = 0; i < BOT_NAMES.length; i++) {
      if (usedNames.indexOf(BOT_NAMES[i].name) === -1) { pick = BOT_NAMES[i]; break; }
    }
    if (!pick) pick = { name: 'Бот ' + (existing.length + 1), riderId: RIDERS[existing.length % RIDERS.length].id };
    var pid = 'bot-' + rid().slice(0, 8);
    var ti = existing.length % H.nTeams;
    H.players[pid] = {
      pid: pid,
      name: pick.name,
      riderId: H.mode === 'solo' ? pick.riderId : H.teams[ti].riderId,
      team: ti,
      laneColor: H.mode === 'solo' ? nextLaneColor() : H.teams[ti].c,
      pts: 0, ok: 0, bad: 0, totalMs: 0, ansCount: 0,
      finishRank: 0, finishedAt: 0, isBot: true, online: true,
      q: null, used: []
    };
  }
  Snd.join();
  save();
  renderLobby();
}

function renderLobby(){
  var pls = allPlayers();
  if (H.mode === 'solo') {
    $('#lobby-count-wrap').innerHTML = 'всадников: <span id="lobby-count">' + pls.length + ' / ' + MAX_SOLO + '</span>';
    $('#lobby-solo-grid').classList.remove('hidden');
    $('#teamcols').classList.add('hidden');
    var grid = $('#lobby-solo-grid');
    if (!pls.length) {
      grid.innerHTML = '<div class="solo-empty">Ждём учеников по QR-коду… Или нажмите «+ Добавить бота» / «Демо (8 коней)», чтобы сразу проверить скачки!</div>';
    } else {
      grid.innerHTML = pls.map(function(p, idx){
        return '<div class="solo-slot' + (p.online ? '' : ' off') + '" style="--c:' + p.laneColor + '" data-pid="' + esc(p.pid) + '" title="Нажмите, чтобы убрать">' +
          '<span class="lane-num">#' + (idx + 1) + '</span>' +
          (p.isBot ? '<span class="bot-tag">БОТ</span>' : '') +
          '<img src="' + riderImg(p.riderId) + '" alt="">' +
          '<div class="sname">' + esc(p.name) + '</div>' +
        '</div>';
      }).join('');
      $$('.solo-slot', grid).forEach(function(el){
        el.onclick = function(){
          var id = el.getAttribute('data-pid');
          delete H.players[id];
          if (conns[id]) { try { conns[id].close(); } catch(e){} delete conns[id]; }
          save(); renderLobby();
        };
      });
    }
    $('#btn-start').disabled = pls.length < 1;
  } else {
    $('#lobby-count-wrap').innerHTML = 'игроков: <span id="lobby-count">' + pls.length + '</span>';
    $('#lobby-solo-grid').classList.add('hidden');
    $('#teamcols').classList.remove('hidden');
    var tc = $('#teamcols');
    tc.innerHTML = H.teams.slice(0, H.nTeams).map(function(t, i){
      var m = members(i);
      return '<div class="tcol" style="--c:' + t.c + '">' +
        '<div class="tcol-h"><img src="' + riderImg(t.riderId) + '" alt=""><span>' + esc(t.name) + '</span><span class="cnt">' + m.length + '</span></div>' +
        '<div>' + (m.length ? m.map(function(p){ return '<span class="pchip' + (p.online ? '' : ' off') + '" data-pid="' + esc(p.pid) + '">' + esc(p.name) + (p.isBot ? ' 🤖' : '') + '</span>'; }).join('') : '<span class="hint">Пока пусто</span>') + '</div>' +
      '</div>';
    }).join('');
    $$('.pchip', tc).forEach(function(el){
      el.onclick = function(){
        var id = el.getAttribute('data-pid');
        delete H.players[id];
        if (conns[id]) { try { conns[id].close(); } catch(e){} delete conns[id]; }
        save(); renderLobby();
      };
    });
    $('#btn-start').disabled = activeTeams().length < 1;
  }
}

/* ---------- Старт и ход скачек ---------- */
function countdown(done){
  var steps = ['3', '2', '1', 'СТАРТ!'];
  var i = 0;
  function next(){
    if (i >= steps.length) { overlayHide(); done(); return; }
    Snd.beep(i === steps.length - 1);
    var ov = $('#overlay');
    ov.innerHTML = '<div class="cd-num">' + steps[i] + '</div>';
    ov.classList.remove('hidden');
    i++;
    setTimeout(next, i === steps.length ? 650 : 750);
  }
  next();
}

function startRace(){
  var pls = allPlayers();
  if (!pls.length) { toast('Пока никто не присоединился'); return; }
  H.phase = 'count';
  H.firstFinishAt = 0;
  H.nextRank = 1;
  pls.forEach(function(p){
    p.pts = 0; p.ok = 0; p.bad = 0; p.totalMs = 0; p.ansCount = 0;
    p.finishRank = 0; p.finishedAt = 0; p.q = null;
  });
  save();
  bcast({ t: 'count' });
  showRace(true);
  countdown(function(){
    H.phase = 'race';
    H.startedAt = Date.now();
    save();
    if (window.Race2D) window.Race2D.setMode('race');
    allPlayers().forEach(function(p){ if (!p.isBot && conns[p.pid]) sendQ(p); });
    sendState();
    startTicker();
    startBots();
  });
}

function buildRacersForCanvas(){
  var tg = target();
  if (H.mode === 'solo') {
    return allPlayers().map(function(p){
      return {
        id: p.pid,
        name: p.name,
        riderId: p.riderId,
        color: p.laneColor,
        progress: Math.min(1, p.pts / tg),
        finishRank: p.finishRank || 0
      };
    });
  } else {
    return activeTeams().map(function(i){
      var t = H.teams[i];
      return {
        id: 'team-' + i,
        name: t.name,
        riderId: t.riderId,
        color: t.c,
        progress: Math.min(1, teamProg(i) / tg),
        finishRank: 0
      };
    });
  }
}

function showRace(isIntro){
  $('#race-title').textContent = 'Цифровая бәйге · ' + gradeLabel(H.grade) + (H.mode === 'solo' ? ' · Личный зачёт' : ' · Команды');
  $('#race-tgt').textContent = 'Финиш: ' + target() + ' очк.';
  $('#finish-timer').classList.add('hidden');
  $('#side-title').textContent = H.mode === 'solo' ? 'Зачёт всадников' : 'Команды';
  $('#side-hint').textContent = H.mode === 'solo' ? 'Кто первым пересечёт арку — 1-е место!' : 'Очки команды ÷ число игроков';
  $('#side-top-card').classList.toggle('hidden', H.mode === 'solo');
  $('#btn-stop').onclick = function(){ finishRace(); };

  show('s-race');
  if (window.Race2D) {
    window.Race2D.mount($('#track2d-canvas'));
    window.Race2D.setRacers(buildRacersForCanvas());
    window.Race2D.setMode(isIntro ? 'intro' : 'race');
  }
  renderRace();
}

function renderRace(){
  var tg = target();
  var map = {};
  if (H.mode === 'solo') {
    var list = sortedSoloPlayers();
    list.forEach(function(p){
      map[p.pid] = { progress: Math.min(1, p.pts / tg), finishRank: p.finishRank || 0 };
    });
    if (window.Race2D) window.Race2D.updateProgress(map);

    $('#tlist').innerHTML = list.map(function(p, idx){
      var f = Math.min(100, Math.round((p.pts / tg) * 100));
      var rk = p.finishRank ? placeBadge(p.finishRank - 1) : (idx + 1);
      return '<div class="trow' + (idx === 0 ? ' top1' : '') + '">' +
        '<div class="rk">' + rk + '</div>' +
        '<img class="rav" src="' + riderImg(p.riderId) + '" alt="">' +
        '<div class="tinfo"><div class="tnm">' + esc(p.name) + '</div><div class="tbar"><i style="width:' + f + '%;--c:' + p.laneColor + '"></i></div></div>' +
        '<div class="tval">' + (p.finishRank ? '🏁 ' : '') + p.pts + '</div>' +
      '</div>';
    }).join('');
  } else {
    var teams = sortedTeams();
    teams.forEach(function(t){
      map['team-' + t.i] = { progress: t.f, finishRank: 0 };
    });
    if (window.Race2D) window.Race2D.updateProgress(map);

    $('#tlist').innerHTML = teams.map(function(t, idx){
      return '<div class="trow' + (idx === 0 ? ' top1' : '') + '">' +
        '<div class="rk">' + placeBadge(idx) + '</div>' +
        '<img class="rav" src="' + riderImg(t.riderId) + '" alt="">' +
        '<div class="tinfo"><div class="tnm">' + esc(t.name) + '</div><div class="tbar"><i style="width:' + Math.round(t.f * 100) + '%;--c:' + t.color + '"></i></div></div>' +
        '<div class="tval">' + Math.round(t.prog) + '/' + tg + '</div>' +
      '</div>';
    }).join('');

    var top = allPlayers().slice().sort(function(a, b){ return b.pts - a.pts; }).slice(0, 6);
    $('#toplist').innerHTML = top.map(function(p, i){
      return '<li><span>' + (i + 1) + '. ' + esc(p.name) + '</span><span>' + p.pts + ' очк.</span></li>';
    }).join('');
  }
}

function sendState(){
  var tg = target();
  if (H.mode === 'solo') {
    var rows = sortedSoloPlayers().slice(0, 5).map(function(p){
      return { id: p.pid, name: p.name, color: p.laneColor, f: Math.min(1, p.pts / tg) };
    });
    bcast({ t: 'st', mode: 'solo', rows: rows });
  } else {
    var rowsT = sortedTeams().map(function(t){
      return { id: 'team-' + t.i, i: t.i, name: t.name, color: t.color, f: t.f };
    });
    bcast({ t: 'st', mode: 'team', rows: rowsT });
  }
}

function startTicker(){
  stopTimers();
  ticker = setInterval(function(){
    if (H.phase !== 'race') { stopTimers(); return; }
    sendState();
  }, 1500);
}

function startBots(){
  if (botTimer) clearInterval(botTimer);
  botTimer = setInterval(function(){
    if (H.phase !== 'race') { clearInterval(botTimer); botTimer = null; return; }
    var bots = allPlayers().filter(function(p){ return p.isBot && (!p.finishRank || H.mode === 'team'); });
    if (!bots.length) return;
    // 1–2 bots answer per tick
    var picks = Math.min(bots.length, Math.random() < 0.45 ? 2 : 1);
    for (var i = 0; i < picks; i++) {
      var b = bots[Math.floor(Math.random() * bots.length)];
      if (H.mode === 'solo' && b.finishRank) continue;
      var correct = Math.random() < 0.80;
      var ms = 2200 + Math.random() * 5200;
      processAnswer(b, correct ? 1 : 0, ms);
      if (H.phase !== 'race') break;
    }
  }, 1250);
}

function startFinishCountdown(){
  if (finishCountdownTimer) clearInterval(finishCountdownTimer);
  var secLeft = 20;
  var el = $('#finish-timer');
  el.textContent = '1-е место занято! Финиш через ' + secLeft + ' с';
  el.classList.remove('hidden');
  finishCountdownTimer = setInterval(function(){
    if (H.phase !== 'race') { clearInterval(finishCountdownTimer); finishCountdownTimer = null; return; }
    secLeft--;
    if (secLeft <= 0) {
      clearInterval(finishCountdownTimer); finishCountdownTimer = null;
      finishRace();
    } else {
      el.textContent = '1-е место занято! Финиш через ' + secLeft + ' с';
    }
  }, 1000);
}

function stopTimers(){
  if (ticker) { clearInterval(ticker); ticker = null; }
  if (botTimer) { clearInterval(botTimer); botTimer = null; }
  if (finishCountdownTimer) { clearInterval(finishCountdownTimer); finishCountdownTimer = null; }
}

/* ---------- Финиш и таблица 1–10 ---------- */
function endPayload(){
  var tg = target();
  if (H.mode === 'solo') {
    var list = sortedSoloPlayers().map(function(p, idx){
      var total = p.ok + p.bad;
      var acc = total ? Math.round((p.ok / total) * 100) : 0;
      var avgSec = p.ansCount ? (p.totalMs / p.ansCount / 1000).toFixed(1) : '—';
      return {
        rank: idx + 1, pid: p.pid, name: p.name, riderId: p.riderId, color: p.laneColor,
        pts: p.pts, ok: p.ok, bad: p.bad, total: total, acc: acc, avgSec: avgSec, f: Math.min(1, p.pts / tg)
      };
    });
    return { t: 'end', mode: 'solo', list: list };
  } else {
    var teams = sortedTeams();
    return { t: 'end', mode: 'team', teams: teams };
  }
}

function finishRace(){
  stopTimers();
  H.phase = 'end';
  save();
  if (window.Race2D) window.Race2D.setMode('end');
  var payload = endPayload();
  bcast(payload);
  showEnd(true);
}

function showEnd(withFx){
  if (withFx) { Snd.win(); confetti(); }
  var tg = target();

  if (H.mode === 'solo') {
    var list = sortedSoloPlayers();
    var w = list[0];
    $('#win-title').textContent = w ? ('🏆 Победитель бәйге — ' + w.name + '!') : 'Заезд завершён!';
    $('#win-sub').textContent = gradeLabel(H.grade) + ' · Личный зачёт · Участников: ' + list.length;

    // Podium (top 3)
    var top3 = list.slice(0, 3);
    $('#podium').innerHTML = top3.map(function(p, idx){
      var cls = idx === 0 ? 'p1' : idx === 1 ? 'p2' : 'p3';
      return '<div class="pod ' + cls + '">' +
        '<div class="medal">' + placeBadge(idx) + '</div>' +
        '<img src="' + riderImg(p.riderId) + '" alt="">' +
        '<div class="pname">' + esc(p.name) + '</div>' +
        '<div class="pscore">' + p.pts + ' очк. · ' + p.ok + ' верн.</div>' +
      '</div>';
    }).join('');

    // Ranked table 1..10
    $('#end-solo-table-wrap').classList.remove('hidden');
    $('#end-team-wrap').classList.add('hidden');
    $('#end-solo-tbody').innerHTML = list.map(function(p, idx){
      var total = p.ok + p.bad;
      var acc = total ? Math.round((p.ok / total) * 100) : 0;
      var accCls = acc >= 80 ? 'acc-hi' : acc >= 55 ? 'acc-md' : 'acc-lo';
      var avgSec = p.ansCount ? ((p.totalMs / p.ansCount) / 1000).toFixed(1) + ' с' : '—';
      var rCls = idx === 0 ? 'r-top1' : idx === 1 ? 'r-top2' : idx === 2 ? 'r-top3' : '';
      return '<tr class="' + rCls + '">' +
        '<td class="td-rank">' + (idx < 3 ? (placeBadge(idx) + ' ' + (idx + 1) + '-е') : ((idx + 1) + '-е')) + '</td>' +
        '<td class="td-av"><img src="' + riderImg(p.riderId) + '" alt=""></td>' +
        '<td class="td-name">' + esc(p.name) + (p.isBot ? ' <span class="hint">(бот)</span>' : '') + '</td>' +
        '<td>' + p.ok + ' / ' + total + '</td>' +
        '<td><span class="acc-pill ' + accCls + '">' + acc + '%</span></td>' +
        '<td>' + avgSec + '</td>' +
        '<td class="td-pts">' + p.pts + '</td>' +
      '</tr>';
    }).join('');
  } else {
    var teams = sortedTeams();
    var wt = teams[0];
    $('#win-title').textContent = wt ? ('🏆 Победила команда «' + wt.name + '»!') : 'Заезд завершён!';
    $('#win-sub').textContent = gradeLabel(H.grade) + ' · Командный режим';

    $('#podium').innerHTML = teams.slice(0, 3).map(function(t, idx){
      var cls = idx === 0 ? 'p1' : idx === 1 ? 'p2' : 'p3';
      return '<div class="pod ' + cls + '">' +
        '<div class="medal">' + placeBadge(idx) + '</div>' +
        '<img src="' + riderImg(t.riderId) + '" alt="">' +
        '<div class="pname">' + esc(t.name) + '</div>' +
        '<div class="pscore">' + Math.round(t.prog) + ' / ' + tg + ' очк.</div>' +
      '</div>';
    }).join('');

    $('#end-solo-table-wrap').classList.add('hidden');
    $('#end-team-wrap').classList.remove('hidden');

    $('#end-teams').innerHTML = teams.map(function(t, idx){
      return '<div class="trow' + (idx === 0 ? ' top1' : '') + '">' +
        '<div class="rk">' + placeBadge(idx) + '</div>' +
        '<img class="rav" src="' + riderImg(t.riderId) + '" alt="">' +
        '<div class="tinfo"><div class="tnm">' + esc(t.name) + ' (' + t.cnt + ' чел.)</div><div class="tbar"><i style="width:' + Math.round(t.f * 100) + '%;--c:' + t.color + '"></i></div></div>' +
        '<div class="tval">' + Math.round(t.prog) + '</div>' +
      '</div>';
    }).join('');

    var pls = allPlayers().slice().sort(function(a, b){ return b.pts - a.pts; });
    $('#end-top').innerHTML = pls.slice(0, 8).map(function(p, i){
      return '<li><span>' + (i + 1) + '. ' + esc(p.name) + ' (' + esc(H.teams[p.team].name) + ')</span><span>' + p.pts + ' очк. (' + p.ok + '✓)</span></li>';
    }).join('');

    $('#end-best').innerHTML = activeTeams().map(function(ti){
      var m = members(ti).sort(function(a, b){ return b.pts - a.pts; });
      var b = m[0];
      return b ? '<li><span>' + esc(H.teams[ti].name) + ': <b>' + esc(b.name) + '</b></span><span>' + b.pts + ' очк.</span></li>' : '';
    }).join('');
  }

  $('#btn-again').onclick = function(){
    H.phase = 'lobby';
    H.firstFinishAt = 0;
    H.nextRank = 1;
    allPlayers().forEach(function(p){ p.pts = 0; p.ok = 0; p.bad = 0; p.totalMs = 0; p.ansCount = 0; p.finishRank = 0; p.q = null; });
    save();
    bcast(infoPayload());
    showLobby();
  };
  $('#btn-new').onclick = function(){
    stopTimers();
    localStorage.removeItem(HKEY);
    if (peer) { try { peer.destroy(); } catch(e){} peer = null; }
    conns = {};
    initSetup();
  };
  show('s-end');
}

/* ================================================================
   РЕЖИМ УЧЕНИКА (PHONE CLIENT)
   ================================================================ */
var SKEY = 'cbaige-cli-v3-' + ROOM;
var C = {
  pid: rid(),
  saved: null,
  info: null,
  joined: false,
  mode: 'solo',
  name: '',
  riderId: 'boy1',
  team: 0,
  teamName: '',
  color: '#00afca',
  phase: 'lobby',
  pickRider: 'boy1',
  pickTeam: 0,
  lastSt: null,
  curQ: null
};
var cpeer = null;
var cconn = null;

function csend(msg){
  if (cconn && cconn.open) { try { cconn.send(msg); return true; } catch(e){} }
  return false;
}

function initClient(){
  $$('.host-only').forEach(function(el){ el.classList.add('hidden'); });
  try {
    var sv = JSON.parse(sessionStorage.getItem(SKEY) || 'null');
    if (sv && sv.pid) { C.saved = sv; C.pid = sv.pid; }
  } catch(e){}
  show('c-connect');
  connectClient();
}

function connectClient(){
  if (!PeerCls) { $('#c-status').textContent = 'Ошибка загрузки сети'; return; }
  $('#c-status').textContent = 'Подключаемся к комнате ' + ROOM + '…';
  if (cpeer) { try { cpeer.destroy(); } catch(e){} }
  cpeer = new PeerCls(undefined, PEER_OPTS);
  cpeer.on('open', function(){
    cconn = cpeer.connect(PREFIX + ROOM.toLowerCase(), { reliable: true });
    cconn.on('open', function(){
      csend({ t: 'info' });
      if (C.saved && C.saved.name) {
        csend({ t: 'join', pid: C.pid, name: C.saved.name, riderId: C.saved.riderId || 'boy1', team: C.saved.team || 0 });
      }
    });
    cconn.on('data', clientMsg);
    cconn.on('close', function(){
      $('#c-status').textContent = 'Связь прервалась, переподключаемся…';
      setTimeout(connectClient, 2000);
    });
  });
  cpeer.on('error', function(e){
    if (e.type === 'peer-unavailable') {
      $('#c-status').textContent = 'Комната ' + ROOM + ' не найдена. Проверьте код у учителя.';
    } else {
      $('#c-status').textContent = 'Пробуем подключиться снова…';
      setTimeout(connectClient, 2500);
    }
  });
}

function renderJoin(){
  var info = C.info || { mode: 'solo', grade: '', teams: TEAM_DEFAULTS.slice(0, 2) };
  C.mode = info.mode || 'solo';
  $('#c-grade').textContent = info.grade || '';
  $('#c-mode-sub').textContent = C.mode === 'solo' ? 'личный зачёт · выбери всадника' : 'командный режим';
  if (C.saved && C.saved.name && !$('#c-name').value) $('#c-name').value = C.saved.name;

  if (C.mode === 'solo') {
    $('#c-pick-title').textContent = 'Выбери своего всадника (батыр или наездница)';
    $('#c-riders').classList.remove('hidden');
    $('#c-teams').classList.add('hidden');
    $('#c-go').textContent = 'Выйти на старт! 🐎';
    if (!C.pickRider) C.pickRider = RIDERS[0].id;
    var box = $('#c-riders');
    box.innerHTML = RIDERS.map(function(r){
      return '<button type="button" class="rcard' + (C.pickRider === r.id ? ' on' : '') + '" style="--c:' + r.color + '" data-rid="' + r.id + '">' +
        '<img src="' + r.img + '" alt="">' +
        '<div class="rlbl">' + esc(r.label) + '</div>' +
        '<div class="rsub">' + esc(r.sub) + '</div>' +
      '</button>';
    }).join('');
    $$('.rcard', box).forEach(function(btn){
      btn.onclick = function(){
        C.pickRider = btn.getAttribute('data-rid');
        $$('.rcard', box).forEach(function(x){ x.classList.toggle('on', x === btn); });
      };
    });
  } else {
    $('#c-pick-title').textContent = 'Выбери свою команду';
    $('#c-riders').classList.add('hidden');
    $('#c-teams').classList.remove('hidden');
    $('#c-go').textContent = 'Поехали! 🐎';
    var tbox = $('#c-teams');
    tbox.innerHTML = (info.teams || []).map(function(t){
      return '<button type="button" class="jt' + (C.pickTeam === t.i ? ' on' : '') + '" style="--c:' + t.color + '" data-ti="' + t.i + '">' +
        '<img src="' + riderImg(t.riderId) + '" alt="">' +
        '<span>' + esc(t.name) + '</span>' +
      '</button>';
    }).join('');
    $$('.jt', tbox).forEach(function(btn){
      btn.onclick = function(){
        C.pickTeam = parseInt(btn.getAttribute('data-ti'), 10);
        $$('.jt', tbox).forEach(function(x){ x.classList.toggle('on', x === btn); });
      };
    });
  }

  $('#c-go').onclick = function(){
    Snd.init();
    var name = $('#c-name').value.replace(/s+/g, ' ').trim();
    if (!name) { toast('Напиши своё имя!'); $('#c-name').focus(); return; }
    C.saved = { pid: C.pid, name: name, riderId: C.pickRider, team: C.pickTeam };
    sessionStorage.setItem(SKEY, JSON.stringify(C.saved));
    if (!csend({ t: 'join', pid: C.pid, name: name, riderId: C.pickRider, team: C.pickTeam })) {
      toast('Нет связи, пробуем снова…');
    }
  };
  show('c-join');
}

function setHead(sel){
  var suffix = C.mode === 'team' && C.teamName ? (' · «' + esc(C.teamName) + '»') : '';
  $(sel).innerHTML = '<img class="hav-mini" src="' + riderImg(C.riderId) + '" alt=""><span>' + esc(C.name) + suffix + '</span>';
}

function showWait(text){
  setHead('#w-me');
  $('#w-horse').innerHTML = '<div class="bighorse"><img src="' + riderImg(C.riderId) + '" alt=""></div>';
  $('#w-team').textContent = C.mode === 'team' ? ('Команда «' + C.teamName + '»') : (C.name + ' · на старте!');
  $('#w-team').style.color = C.color;
  $('#w-text').innerHTML = text || 'Ждём, когда учитель нажмёт «Старт».<br>Смотри на большой экран!';
  $('#w-change').classList.toggle('hidden', C.phase !== 'lobby');
  $('#w-change').onclick = function(){ C.joined = false; renderJoin(); };
  show('c-wait');
}

function renderMini(){
  var st = C.lastSt; if (!st || !st.rows) return;
  $('#q-mini').innerHTML = st.rows.map(function(r){
    var mine = (st.mode === 'solo' && r.id === C.pid) || (st.mode === 'team' && r.i === C.team);
    return '<div class="mt' + (mine ? ' mine' : '') + '" style="--c:' + r.color + '">' +
      '<span class="nm">' + esc(r.name) + '</span>' +
      '<span class="bar"><i style="width:' + Math.round((r.f || 0) * 100) + '%"></i></span>' +
    '</div>';
  }).join('');
}

function renderClientQ(d){
  C.curQ = d;
  setHead('#q-me');
  $('#q-topic').textContent = d.topic || 'Информатика';
  $('#q-text').textContent = d.q || '';
  var cd = $('#q-code');
  if (d.code) { cd.textContent = d.code; cd.classList.remove('hidden'); }
  else { cd.classList.add('hidden'); }
  $('#q-fb').innerHTML = '';

  var obox = $('#q-opts'); obox.innerHTML = '';
  (d.opts || []).forEach(function(txt, idx){
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'opt'; b.textContent = txt;
    b.onclick = function(){
      $$('.opt', obox).forEach(function(x){ x.disabled = true; });
      b.dataset.chosen = '1';
      csend({ t: 'ans', qid: d.qid, choice: idx });
    };
    obox.appendChild(b);
  });
  renderMini();
  show('c-q');
}

function clientMsg(d){
  if (!d || typeof d !== 'object') return;
  switch (d.t) {
    case 'info':
      C.info = d;
      if (!C.joined) renderJoin();
      break;
    case 'full':
      toast(d.msg || 'Все места заняты!', 5000);
      break;
    case 'joined':
      C.joined = true;
      C.mode = d.mode || 'solo';
      C.name = d.name;
      C.riderId = d.riderId || 'boy1';
      C.team = d.team || 0;
      C.teamName = d.teamName || '';
      C.color = d.color || '#00afca';
      C.phase = d.phase || 'lobby';
      $('#q-pts').textContent = d.pts || 0;
      if (d.phase === 'lobby' || d.phase === 'count' || d.phase === 'setup') showWait();
      break;
    case 'count':
      C.phase = 'count';
      showWait('На старт! Внимание…<br><b>Смотри на большой экран!</b>');
      break;
    case 'q':
      C.phase = 'race';
      renderClientQ(d);
      break;
    case 'fb':
      $('#q-pts').textContent = d.pts;
      $$('#q-opts .opt').forEach(function(btn, idx){
        if (idx === d.ci) btn.classList.add('ok');
        else if (btn.dataset.chosen === '1') btn.classList.add('bad');
      });
      if (d.ok) Snd.ok(); else Snd.bad();
      $('#q-fb').innerHTML = '<div class="fb ' + (d.ok ? 'ok' : 'bad') + '">' +
        (d.ok ? ('✅ Верно! +' + d.delta + (d.fast ? ' ⚡ Быстрый ответ!' : '')) : ('❌ Ошибка (' + d.delta + ')')) +
        (d.explain ? ('<div style="font-weight:700;margin-top:4px">' + esc(d.explain) + '</div>') : '') +
      '</div>';
      break;
    case 'finished_me':
      Snd.win();
      showWait('🏁 <b>Ты финишировал(а) на ' + d.rank + '-м месте!</b><br>Набрано очков: ' + d.pts + '. Ждём остальных участников…');
      break;
    case 'st':
      C.lastSt = d;
      if (!$('#c-q').classList.contains('hidden')) renderMini();
      break;
    case 'end':
      C.phase = 'end';
      setHead('#e-me');
      $('#e-horse').innerHTML = '<div class="bighorse"><img src="' + riderImg(C.riderId) + '" alt=""></div>';
      if (d.mode === 'solo' && d.list) {
        var me = null;
        d.list.forEach(function(x){ if (x.pid === C.pid) me = x; });
        $('#e-title').textContent = me ? (placeBadge(me.rank - 1) + ' ' + me.rank + '-е место!') : 'Заезд завершён!';
        $('#e-stats').textContent = me ? ('Очки: ' + me.pts + ' · Верных: ' + me.ok + '/' + me.total + ' (' + me.acc + '%) · Ср. время: ' + me.avgSec + ' с') : '';
        $('#e-teams').innerHTML = d.list.slice(0, 6).map(function(x, idx){
          return '<div class="trow' + (x.pid === C.pid ? ' top1' : '') + '">' +
            '<div class="rk">' + placeBadge(idx) + '</div>' +
            '<img class="rav" src="' + riderImg(x.riderId) + '" alt="">' +
            '<div class="tinfo"><div class="tnm">' + esc(x.name) + '</div></div>' +
            '<div class="tval">' + x.pts + '</div>' +
          '</div>';
        }).join('');
      } else if (d.teams) {
        var wt = d.teams[0];
        $('#e-title').textContent = wt ? ('🏆 Победила «' + wt.name + '»!') : 'Заезд завершён!';
        $('#e-stats').textContent = 'Спасибо за отличную игру!';
        $('#e-teams').innerHTML = d.teams.map(function(t, idx){
          return '<div class="trow' + (t.i === C.team ? ' top1' : '') + '">' +
            '<div class="rk">' + placeBadge(idx) + '</div>' +
            '<img class="rav" src="' + riderImg(t.riderId) + '" alt="">' +
            '<div class="tinfo"><div class="tnm">' + esc(t.name) + '</div></div>' +
            '<div class="tval">' + Math.round(t.prog) + '</div>' +
          '</div>';
        }).join('');
      }
      show('c-end');
      break;
  }
}

/* ---------- Запуск ---------- */
if (ROOM) initClient();
else initSetup();
})();
