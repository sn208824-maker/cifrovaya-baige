/* Цифровая бәйге v3 — 2D HTML5 Canvas сцена скачек с Pixar 3D всадниками и казахской степью */
(function(){
'use strict';

var bgImg = new Image();
var bgReady = false;
bgImg.onload = function(){ bgReady = true; };
bgImg.src = 'assets/track-bg.jpg';

var riderImgs = {};
var RIDER_IDS = ['boy1','girl1','boy2','girl2','boy3','girl3'];
RIDER_IDS.forEach(function(id){
  var im = new Image();
  im.src = 'assets/riders/' + id + '.png';
  riderImgs[id] = im;
});

var mountEl = null;
var canvas = null;
var ctx = null;
var rafId = 0;
var lastTs = 0;
var elapsed = 0;
var mode = 'idle'; // 'idle' | 'intro' | 'race' | 'end'
var introT = 0;

/* State per lane/racer:
   { id, name, riderId, color, lane, targetProg, dispProg, vel, phase, boost,
     finishRank, subtext, popups: [{text, age, color}] } */
var racers = [];
var particles = []; // dust & sparkles
var clouds = [
  { x: 0.14, y: 0.13, w: 0.13, s: 0.0035 },
  { x: 0.52, y: 0.10, w: 0.15, s: 0.0025 },
  { x: 0.85, y: 0.15, w: 0.11, s: 0.0030 }
];

function mount(container){
  if (!container) return;
  if (mountEl === container && canvas) {
    resize();
    startLoop();
    return;
  }
  mountEl = container;
  mountEl.innerHTML = '';
  canvas = document.createElement('canvas');
  canvas.className = 'race2d-canvas';
  mountEl.appendChild(canvas);
  ctx = canvas.getContext('2d');
  resize();
  window.addEventListener('resize', resize);
  startLoop();
}

function unmount(){
  if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
}

function resize(){
  if (!canvas || !mountEl) return;
  var rect = mountEl.getBoundingClientRect();
  var w = Math.max(320, Math.round(rect.width || 1280));
  var h = Math.max(180, Math.round(rect.height || Math.round(w * 9 / 16)));
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function setRacers(list){
  var prev = {};
  racers.forEach(function(r){ prev[r.id] = r; });
  racers = list.map(function(item, idx){
    var old = prev[item.id];
    var target = Math.max(0, Math.min(1.04, item.progress || 0));
    var r = {
      id: item.id,
      name: item.name || ('Всадник ' + (idx + 1)),
      riderId: riderImgs[item.riderId] ? item.riderId : RIDER_IDS[idx % RIDER_IDS.length],
      color: item.color || '#00afca',
      lane: idx,
      targetProg: target,
      dispProg: old ? old.dispProg : target,
      vel: old ? old.vel : 0,
      phase: old ? old.phase : (idx * 1.37),
      boost: old ? old.boost : 0,
      finishRank: item.finishRank || 0,
      subtext: item.subtext || '',
      popups: old ? old.popups : []
    };
    return r;
  });
}

function updateProgress(map){
  racers.forEach(function(r){
    var info = map[r.id];
    if (!info) return;
    var nextP = Math.max(0, Math.min(1.04, info.progress || 0));
    if (nextP > r.targetProg + 0.005) {
      var delta = nextP - r.targetProg;
      r.boost = Math.min(1.4, r.boost + 0.55 + delta * 3);
      if (info.popup) {
        r.popups.push({ text: info.popup, age: 0, color: info.popupColor || '#fec50c' });
      }
    }
    r.targetProg = nextP;
    if (info.finishRank != null) r.finishRank = info.finishRank;
    if (info.subtext != null) r.subtext = info.subtext;
  });
}

function triggerBoost(id, label, color){
  for (var i = 0; i < racers.length; i++) {
    if (racers[i].id === id) {
      racers[i].boost = Math.min(1.5, racers[i].boost + 0.85);
      if (label) racers[i].popups.push({ text: label, age: 0, color: color || '#fec50c' });
      break;
    }
  }
}

function setMode(m){
  mode = m || 'race';
  if (mode === 'intro') introT = 0;
}

function startLoop(){
  if (rafId) return;
  lastTs = performance.now();
  function tick(ts){
    var dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    elapsed += dt;
    if (mode === 'intro') introT += dt;
    update(dt);
    draw();
    rafId = requestAnimationFrame(tick);
  }
  rafId = requestAnimationFrame(tick);
}

/* Map (progress 0..1, laneT 0..1, count) -> screen coordinates aligned to track-bg.jpg */
function trackCoords(W, H, p, laneT, count){
  var pClamped = Math.max(0, Math.min(1.06, p));
  var startX = W * 0.085;
  var finishX = W * 0.835; // center of the Kazakh Finish Archway
  var x = startX + (finishX - startX) * pClamped;

  // Perspective road band in track-bg.jpg:
  // At left (p=0): road top fence ~0.68, bottom ~0.97
  // At finish arch (p=1): far pillar ~0.58, near road ~0.82
  var spreadBoost = count >= 6 ? 0.025 : 0;
  // Road band inside the wooden fences: left (p=0) ~0.73..0.97, under arch (p=1) ~0.58..0.69
  var yTop = H * ((0.73 - spreadBoost) - 0.15 * pClamped);
  var yBot = H * (0.97 - 0.275 * pClamped);
  var y = yTop + (yBot - yTop) * laneT;

  // Perspective scale: slightly smaller near far fence and further right toward arch
  var baseScale = count <= 2 ? 0.255 : count <= 4 ? 0.22 : count <= 6 ? 0.195 : count <= 8 ? 0.175 : 0.16;
  var depthScale = 0.86 + 0.24 * laneT;
  var distScale = 1.0 - 0.12 * pClamped;
  var horseH = H * baseScale * depthScale * distScale;

  return { x: x, y: y, h: horseH };
}

function update(dt){
  var n = racers.length || 1;
  var rect = mountEl ? mountEl.getBoundingClientRect() : { width: 1280, height: 720 };
  var W = Math.max(320, rect.width || 1280);
  var H = Math.max(180, rect.height || 720);

  racers.forEach(function(r, idx){
    var target = r.finishRank ? Math.max(1.02, r.targetProg) : r.targetProg;
    var diff = target - r.dispProg;
    var prevP = r.dispProg;
    // Smooth exponential chase with minimum crisp response
    r.dispProg += diff * Math.min(1, dt * 4.2);
    if (Math.abs(diff) < 0.0005) r.dispProg = target;
    r.vel = (r.dispProg - prevP) / dt;

    // Decay boost
    r.boost = Math.max(0, r.boost - dt * 1.15);

    // Gallop cycle frequency
    var speedFactor = mode === 'race'
      ? (r.finishRank ? 3.5 : (7.2 + Math.min(8, Math.max(0, r.vel) * 28) + r.boost * 5.5))
      : (mode === 'intro' ? 4.5 : 2.5);
    r.phase += dt * speedFactor;

    // Update floating popups
    for (var k = r.popups.length - 1; k >= 0; k--) {
      r.popups[k].age += dt;
      if (r.popups[k].age > 1.35) r.popups.splice(k, 1);
    }

    // Emit dust & speed sparkles during race
    if (mode === 'race' && !r.finishRank) {
      var laneT = n === 1 ? 0.5 : idx / (n - 1);
      var pos = trackCoords(W, H, r.dispProg, laneT, n);
      var dustRate = (r.vel > 0.008 || r.boost > 0.15) ? 0.55 : 0.14;
      if (Math.random() < dustRate && particles.length < 180) {
        particles.push({
          kind: 'dust',
          x: pos.x - pos.h * 0.34 + (Math.random() - 0.5) * 14,
          y: pos.y - 3 + (Math.random() - 0.5) * 6,
          vx: -(28 + Math.random() * 45 + r.boost * 40),
          vy: -(8 + Math.random() * 20),
          r: 4 + Math.random() * (pos.h * 0.055),
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35
        });
      }
      if (r.boost > 0.25 && Math.random() < 0.6 && particles.length < 180) {
        particles.push({
          kind: 'spark',
          x: pos.x - pos.h * 0.25 + (Math.random() - 0.5) * pos.h * 0.4,
          y: pos.y - pos.h * (0.25 + Math.random() * 0.55),
          vx: -(40 + Math.random() * 60),
          vy: (Math.random() - 0.5) * 24,
          r: 2.5 + Math.random() * 3.5,
          color: Math.random() < 0.5 ? '#fec50c' : '#43e0f7',
          life: 0,
          maxLife: 0.4 + Math.random() * 0.3
        });
      }
    }
  });

  // Update particles
  for (var i = particles.length - 1; i >= 0; i--) {
    var pt = particles[i];
    pt.life += dt;
    if (pt.life >= pt.maxLife) {
      particles.splice(i, 1);
      continue;
    }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.kind === 'dust') pt.r += dt * 14;
  }

  // Drift subtle sky clouds
  clouds.forEach(function(c){
    c.x += c.s * dt;
    if (c.x > 1.15) c.x = -0.15;
  });
}

function drawRoundedRect(x, y, w, h, r){
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function draw(){
  if (!ctx || !canvas || !mountEl) return;
  var rect = mountEl.getBoundingClientRect();
  var W = Math.max(320, rect.width || 1280);
  var H = Math.max(180, rect.height || 720);

  ctx.clearRect(0, 0, W, H);

  // 1. Background Kazakh steppe + Finish Archway
  if (bgReady) {
    // Cover fit
    var imgR = bgImg.width / bgImg.height;
    var canR = W / H;
    var sx = 0, sy = 0, sw = bgImg.width, sh = bgImg.height;
    if (canR > imgR) {
      sh = bgImg.width / canR;
      sy = (bgImg.height - sh) * 0.5;
    } else {
      sw = bgImg.height * canR;
      sx = (bgImg.width - sw) * 0.5;
    }
    ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, W, H);
  } else {
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#1aa3e8');
    grad.addColorStop(0.55, '#8ad96c');
    grad.addColorStop(1, '#d8a962');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  // 2. Subtle start & finish road markers aligned to perspective
  drawRoadMarkers(W, H);

  // 3. Dust particles (behind hooves)
  particles.forEach(function(pt){
    if (pt.kind !== 'dust') return;
    var t = pt.life / pt.maxLife;
    var alpha = (1 - t) * 0.48;
    ctx.fillStyle = 'rgba(232, 194, 134, ' + alpha.toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
  });

  // 4. Draw racers back-to-front (lane 0 = far, lane N-1 = near)
  var n = racers.length;
  var badges = []; // draw badges on top of all horses so names are NEVER obscured!

  for (var i = 0; i < n; i++) {
    var r = racers[i];
    var laneT = n === 1 ? 0.5 : i / (n - 1);
    var pos = trackCoords(W, H, r.dispProg, laneT, n);

    var bounceAmp = (mode === 'race' && !r.finishRank) ? (pos.h * 0.055 + r.boost * pos.h * 0.025) : (pos.h * 0.018);
    var bounce = Math.abs(Math.sin(r.phase)) * bounceAmp;
    var tilt = (mode === 'race' && !r.finishRank)
      ? (Math.sin(r.phase * 2) * 0.042 + Math.min(0.06, r.boost * 0.045))
      : (Math.sin(r.phase) * 0.015);

    // Ground shadow ellipse under hooves
    var shadowScale = 1 - (bounce / Math.max(1, pos.h)) * 1.4;
    ctx.save();
    ctx.fillStyle = 'rgba(38, 24, 10, 0.34)';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y - 2, pos.h * 0.42 * shadowScale, pos.h * 0.085 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle colored ground ring / lane aura on boost
    if (r.boost > 0.15) {
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.min(0.75, r.boost * 0.65);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y - 2, pos.h * 0.48, pos.h * 0.11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Rider 3D sprite
    var im = riderImgs[r.riderId];
    var drawH = pos.h;
    var drawW = (im && im.complete && im.naturalHeight) ? (drawH * (im.naturalWidth / im.naturalHeight)) : drawH * 1.08;

    ctx.save();
    ctx.translate(pos.x, pos.y - bounce);
    ctx.rotate(tilt);
    if (im && im.complete && im.naturalWidth > 0) {
      ctx.drawImage(im, -drawW * 0.52, -drawH * 0.96, drawW, drawH);
    }
    ctx.restore();

    // Queue badge for crisp top-layer rendering
    badges.push({
      r: r,
      x: pos.x,
      y: pos.y - drawH * 0.98 - bounce,
      lane: i,
      horseH: drawH
    });
  }

  // 5. Sparkle particles (in front of horses)
  particles.forEach(function(pt){
    if (pt.kind !== 'spark') return;
    var t = pt.life / pt.maxLife;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r * (1 - t * 0.4), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 6. Smart anti-overlap nameplate badges
  drawBadges(W, H, badges, n);
}

function drawRoadMarkers(W, H){
  // Subtle white/gold start line at p = 0
  var sTop = trackCoords(W, H, 0, 0, 4);
  var sBot = trackCoords(W, H, 0, 1, 4);
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = Math.max(2, W * 0.0025);
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(sTop.x - W * 0.015, sTop.y - 4);
  ctx.lineTo(sBot.x - W * 0.015, sBot.y + 4);
  ctx.stroke();
  ctx.setLineDash([]);

  // Checkered golden-turquoise finish strip right under the Kazakh Archway (p = 1.0)
  var fTop = trackCoords(W, H, 1.0, 0, 4);
  var fBot = trackCoords(W, H, 1.0, 1, 4);
  var segs = 12;
  var stripW = Math.max(8, W * 0.009);
  for (var i = 0; i < segs; i++) {
    var t0 = i / segs;
    var t1 = (i + 1) / segs;
    var x0 = fTop.x + (fBot.x - fTop.x) * t0;
    var y0 = fTop.y + (fBot.y - fTop.y) * t0;
    var y1 = fTop.y + (fBot.y - fTop.y) * t1;
    ctx.fillStyle = (i % 2 === 0) ? 'rgba(255, 255, 255, 0.85)' : 'rgba(0, 175, 202, 0.85)';
    ctx.fillRect(x0 - stripW / 2, y0, stripW, y1 - y0 + 0.5);
  }
  ctx.strokeStyle = 'rgba(254, 197, 12, 0.9)';
  ctx.lineWidth = 2;
  ctx.strokeRect(fTop.x - stripW / 2, fTop.y, stripW, fBot.y - fTop.y);
  ctx.restore();
}

function drawBadges(W, H, badges, n){
  var fontSize = n <= 4 ? Math.max(12, Math.round(W * 0.0125)) : Math.max(10.5, Math.round(W * 0.0102));
  var padX = Math.round(fontSize * 0.65);
  var badgeH = Math.round(fontSize * 1.72);

  ctx.save();
  ctx.font = '800 ' + fontSize + 'px "Nunito", "Segoe UI", system-ui, sans-serif';
  ctx.textBaseline = 'middle';

  // Compute bounding boxes & gently nudge overlapping badges vertically
  var placed = [];
  badges.forEach(function(b){
    var r = b.r;
    var prefix = r.finishRank === 1 ? '🥇 ' : r.finishRank === 2 ? '🥈 ' : r.finishRank === 3 ? '🥉 ' : (r.finishRank ? ('#' + r.finishRank + ' ') : '');
    var pct = Math.min(100, Math.round(r.dispProg * 100));
    var label = prefix + r.name;
    var rightTxt = r.finishRank ? 'ФИНИШ' : (pct + '%');
    var tw1 = ctx.measureText(label).width;
    ctx.font = '700 ' + Math.round(fontSize * 0.85) + 'px "Nunito", "Segoe UI", system-ui, sans-serif';
    var tw2 = ctx.measureText(rightTxt).width;
    ctx.font = '800 ' + fontSize + 'px "Nunito", "Segoe UI", system-ui, sans-serif';

    var dotSpace = fontSize * 0.95;
    var bw = padX * 2 + dotSpace + tw1 + 8 + tw2;
    var bx = Math.max(6, Math.min(W - bw - 6, b.x - bw * 0.5));
    var by = Math.max(46, b.y - badgeH - 2);

    // Anti-overlap nudge against already placed badges
    for (var attempt = 0; attempt < 4; attempt++) {
      var hit = false;
      for (var j = 0; j < placed.length; j++) {
        var o = placed[j];
        if (bx < o.x + o.w + 4 && bx + bw + 4 > o.x && by < o.y + o.h + 2 && by + badgeH + 2 > o.y) {
          by = o.y - badgeH - 3;
          if (by < 44) by = o.y + o.h + 3;
          hit = true;
          break;
        }
      }
      if (!hit) break;
    }

    placed.push({ x: bx, y: by, w: bw, h: badgeH });

    // Pill background
    ctx.shadowColor = 'rgba(0,0,0,0.38)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    drawRoundedRect(bx, by, bw, badgeH, badgeH / 2);
    ctx.fillStyle = r.finishRank === 1 ? 'rgba(180, 125, 0, 0.92)' : 'rgba(11, 19, 43, 0.84)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Colored border
    ctx.lineWidth = r.finishRank === 1 ? 2 : 1.5;
    ctx.strokeStyle = r.finishRank === 1 ? '#fec50c' : r.color;
    ctx.stroke();

    // Colored dot
    var dotX = bx + padX + fontSize * 0.25;
    var midY = by + badgeH / 2;
    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.arc(dotX, midY, fontSize * 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Name
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 ' + fontSize + 'px "Nunito", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(label, bx + padX + dotSpace, midY + 0.5);

    // Percent / Finish tag
    ctx.fillStyle = r.finishRank ? '#ffe47a' : '#7ae9ff';
    ctx.font = '800 ' + Math.round(fontSize * 0.84) + 'px "Nunito", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(rightTxt, bx + padX + dotSpace + tw1 + 8, midY + 0.5);

    // Floating +pts popups
    r.popups.forEach(function(pop){
      var pt = pop.age / 1.35;
      var py = by - 8 - pt * 26;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - pt);
      ctx.font = '900 ' + Math.round(fontSize * 1.15) + 'px "Nunito", "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#0b132b';
      ctx.fillText(pop.text, bx + bw * 0.5 - 14 + 1, py + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, bx + bw * 0.5 - 14, py);
      ctx.restore();
    });
  });

  ctx.restore();
}

window.Race2D = {
  mount: mount,
  unmount: unmount,
  resize: resize,
  setRacers: setRacers,
  updateProgress: updateProgress,
  triggerBoost: triggerBoost,
  setMode: setMode
};
})();
