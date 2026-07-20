/**
 * Canvas renderer for match and world map.
 */
(function (root) {
  'use strict';
  const FTDD = root.FTDD || (root.FTDD = {});

  const imgCache = {};

  function getImg(src) {
    if (!src) return null;
    if (imgCache[src]) return imgCache[src];
    if (typeof Image === 'undefined') return null;
    const img = new Image();
    img.src = src;
    imgCache[src] = img;
    return img;
  }

  FTDD.drawFallbackTower = function (ctx, x, y, color, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color || '#888';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.85, r * 0.6);
    ctx.lineTo(-r * 0.85, r * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.stroke();
    ctx.fillStyle = '#f4f0e6';
    ctx.beginPath();
    ctx.arc(0, -r * 0.2, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  FTDD.drawFallbackEnemy = function (ctx, x, y, color, r) {
    ctx.save();
    ctx.fillStyle = color || '#c00';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.stroke();
    ctx.restore();
  };

  FTDD.renderMatch = function (canvas, match, hover, placeFlash) {
    const ctx = canvas.getContext('2d');
    const st = match.getState();
    const w = st.width;
    const h = st.height;
    // scale canvas internal size if needed
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;

    // grass background
    const grd = ctx.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#2d5a3d');
    grd.addColorStop(1, '#1a3a2a');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);

    // subtle grid
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // path
    const pts = st.path.points;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#c2a36b';
    ctx.lineWidth = 36;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    ctx.strokeStyle = '#a88850';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();

    // path label for beginners
    if (st.towers.length === 0 && pts.length > 1) {
      const mid = pts[Math.floor(pts.length / 2)];
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      const label = '← Enemy path — build on the GRASS beside it →';
      const tw = ctx.measureText(label).width;
      ctx.fillRect(mid.x - tw / 2 - 8, mid.y - 22, tw + 16, 22);
      ctx.fillStyle = '#f0c14b';
      ctx.fillText(label, mid.x, mid.y - 6);
    }

    // spawn / castle markers
    const start = pts[0];
    const end = pts[pts.length - 1];
    ctx.fillStyle = 'rgba(200,50,50,0.85)';
    ctx.beginPath();
    ctx.arc(start.x, start.y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('IN', start.x, start.y + 4);
    ctx.fillStyle = 'rgba(80,160,255,0.9)';
    ctx.fillRect(end.x - 18, end.y - 18, 36, 36);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('🏰', end.x, end.y + 5);
    ctx.font = 'bold 10px sans-serif';
    ctx.fillStyle = '#dceeff';
    ctx.fillText('CASTLE', end.x, end.y + 28);

    // placement ghost
    if (st.placingType && hover) {
      const ok = match.canPlaceAt(hover.x, hover.y).ok;
      const def = FTDD.TOWERS[st.placingType];
      const perm = st.permanentLevels[st.placingType] || 0;
      const stats = FTDD.buildTowerStats(st.placingType, perm, 0);
      ctx.beginPath();
      ctx.arc(hover.x, hover.y, stats.range, 0, Math.PI * 2);
      ctx.fillStyle = ok ? 'rgba(80,200,120,0.15)' : 'rgba(200,60,60,0.15)';
      ctx.fill();
      ctx.strokeStyle = ok ? 'rgba(80,200,120,0.6)' : 'rgba(200,60,60,0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
      FTDD.drawFallbackTower(ctx, hover.x, hover.y, ok ? (def && def.color) : '#a33', 16);
    }

    // towers
    st.towers.forEach((t) => {
      const selected = st.selectedTowerId === t.id;
      if (selected) {
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.range, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(240,193,75,0.12)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(240,193,75,0.55)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      const img = getImg(t.asset);
      if (img && img.complete && img.naturalWidth) {
        ctx.drawImage(img, t.x - 28, t.y - 34, 56, 64);
      } else {
        FTDD.drawFallbackTower(ctx, t.x, t.y, t.color, 22);
      }
      // tier pips
      if (t.upgradeTier > 0) {
        ctx.fillStyle = '#f0c14b';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★'.repeat(t.upgradeTier), t.x, t.y + 28);
      }
    });

    // units
    st.units.forEach((u) => {
      ctx.fillStyle = '#daa520';
      ctx.beginPath();
      ctx.arc(u.x, u.y, u.radius, 0, Math.PI * 2);
      ctx.fill();
      // hp
      const pct = u.hp / u.maxHp;
      ctx.fillStyle = '#333';
      ctx.fillRect(u.x - 10, u.y - 14, 20, 3);
      ctx.fillStyle = '#2ecc71';
      ctx.fillRect(u.x - 10, u.y - 14, 20 * pct, 3);
    });

    // dragons
    st.dragons.forEach((d) => {
      ctx.fillStyle = '#c0392b';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, 14, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5d76e';
      ctx.fillText('🐉', d.x - 6, d.y + 4);
    });

    // place flash feedback
    if (placeFlash && placeFlash.t > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, placeFlash.t * 2);
      ctx.beginPath();
      ctx.arc(placeFlash.x, placeFlash.y, 28, 0, Math.PI * 2);
      ctx.strokeStyle = placeFlash.ok ? '#2ecc71' : '#e74c3c';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    // enemies
    st.enemies.forEach((e) => {
      const img = getImg(e.asset);
      const drawR = Math.max(14, e.radius + 4);
      if (img && img.complete && img.naturalWidth) {
        ctx.drawImage(img, e.x - drawR, e.y - drawR, drawR * 2, drawR * 2);
      } else {
        FTDD.drawFallbackEnemy(ctx, e.x, e.y, e.color, drawR);
      }
      // status tints
      if ((e.slowTimer || 0) > 0) {
        ctx.strokeStyle = 'rgba(100,200,255,0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      if ((e.burnTimer || 0) > 0) {
        ctx.strokeStyle = 'rgba(255,100,40,0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
      }
      if ((e.rootTimer || 0) > 0 || (e.stunTimer || 0) > 0) {
        ctx.strokeStyle = 'rgba(100,255,100,0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      // health bar
      const pct = e.hp / e.maxHp;
      const bw = Math.max(16, e.radius * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(e.x - bw / 2, e.y - e.radius - 8, bw, 4);
      ctx.fillStyle = pct > 0.5 ? '#2ecc71' : pct > 0.25 ? '#f0c14b' : '#e74c3c';
      ctx.fillRect(e.x - bw / 2, e.y - e.radius - 8, bw * pct, 4);
    });

    // effects
    st.effects.forEach((ef) => {
      const a = Math.max(0, ef.life * 3);
      ctx.globalAlpha = Math.min(1, a);
      if (ef.type === 'death') {
        ctx.fillStyle = ef.color || '#fff';
        ctx.beginPath();
        ctx.arc(ef.x, ef.y, 12 * (1 - ef.life), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = ef.crit ? '#f0c14b' : ef.color || '#fff';
        ctx.lineWidth = ef.crit ? 3 : 2;
        ctx.beginPath();
        ctx.arc(ef.x, ef.y, 8, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    });
  };

  /**
   * World map renderer
   */
  FTDD.renderWorldMap = function (canvas, save) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    // background
    const bg = getImg('assets/maps/world-map.png');
    if (bg && bg.complete && bg.naturalWidth) {
      ctx.drawImage(bg, 0, 0, w, h);
      ctx.fillStyle = 'rgba(10,20,40,0.35)';
      ctx.fillRect(0, 0, w, h);
    } else {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#1a3a4a');
      g.addColorStop(0.5, '#2d4a3a');
      g.addColorStop(1, '#1a2744');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // decorative blobs
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = '#3d6b4f';
      ctx.beginPath();
      ctx.ellipse(200, 400, 180, 100, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a6a8a';
      ctx.beginPath();
      ctx.ellipse(700, 200, 200, 120, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    const levels = FTDD.LEVELS;
    const unlocked = save.unlockedLevels || [];
    const completed = save.completedLevels || [];

    // draw edges
    levels.forEach((lv) => {
      (lv.unlocks || []).forEach((nid) => {
        const n = FTDD.getLevel(nid);
        if (!n) return;
        const fromDone = completed.indexOf(lv.id) >= 0;
        const toUnlocked = unlocked.indexOf(n.id) >= 0;
        ctx.beginPath();
        ctx.moveTo(lv.mapX, lv.mapY);
        ctx.lineTo(n.mapX, n.mapY);
        ctx.strokeStyle = fromDone || toUnlocked ? 'rgba(240,193,75,0.55)' : 'rgba(100,120,140,0.25)';
        ctx.lineWidth = fromDone ? 3 : 2;
        ctx.stroke();
      });
    });

    // nodes
    levels.forEach((lv) => {
      const isUnlocked = unlocked.indexOf(lv.id) >= 0;
      const isDone = completed.indexOf(lv.id) >= 0;
      const isCurrent = save.currentLevel === lv.id && !isDone;

      let fill = '#445566';
      let stroke = '#667788';
      if (isDone) {
        fill = '#2ecc71';
        stroke = '#27ae60';
      } else if (isUnlocked) {
        fill = lv.type === 'challenge' || lv.type === 'endless' ? '#9b59b6' : '#f0c14b';
        stroke = '#fff';
      }
      if (isCurrent) stroke = '#7ee0ff';

      const r = lv.type === 'story' ? 16 : 13;
      ctx.beginPath();
      ctx.arc(lv.mapX, lv.mapY, r, 0, Math.PI * 2);
      ctx.fillStyle = isUnlocked || isDone ? fill : '#2a3344';
      ctx.fill();
      ctx.lineWidth = isCurrent ? 4 : 2;
      ctx.strokeStyle = isUnlocked || isDone ? stroke : '#3a4455';
      ctx.stroke();

      if (!isUnlocked && !isDone) {
        ctx.fillStyle = '#888';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🔒', lv.mapX, lv.mapY + 4);
      } else if (isDone) {
        ctx.fillStyle = '#fff';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✓', lv.mapX, lv.mapY + 4);
      } else if (lv.type === 'challenge') {
        ctx.fillStyle = '#fff';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', lv.mapX, lv.mapY + 4);
      }

      // label
      if (isUnlocked || isDone) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        const label = lv.name.length > 18 ? lv.name.slice(0, 16) + '…' : lv.name;
        const tw = ctx.measureText(label).width;
        ctx.fillRect(lv.mapX - tw / 2 - 4, lv.mapY + r + 2, tw + 8, 14);
        ctx.fillStyle = '#f4f0e6';
        ctx.fillText(label, lv.mapX, lv.mapY + r + 12);
      }
    });
  };

  FTDD.hitTestMapNode = function (save, x, y) {
    const unlocked = save.unlockedLevels || [];
    for (let i = FTDD.LEVELS.length - 1; i >= 0; i--) {
      const lv = FTDD.LEVELS[i];
      if (unlocked.indexOf(lv.id) < 0 && (save.completedLevels || []).indexOf(lv.id) < 0) continue;
      const r = 20;
      if (FTDD.dist(x, y, lv.mapX, lv.mapY) <= r) return lv;
    }
    return null;
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FTDD;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
