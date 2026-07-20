/**
 * Screen navigation and UI panel builders.
 */
(function (root) {
  'use strict';
  const FTDD = root.FTDD || (root.FTDD = {});

  FTDD.Screens = {
    show(id) {
      document.querySelectorAll('.screen').forEach((el) => el.classList.remove('active'));
      const s = document.getElementById(id);
      if (s) s.classList.add('active');
    },

    refreshMenu(save) {
      const cont = document.getElementById('btn-continue');
      if (cont) cont.disabled = !save.hasSave && save.completedLevels.length === 0 && save.stats.totalKills === 0;
      const ess = document.getElementById('menu-essence');
      if (ess) ess.textContent = 'Essence: ' + (save.essence || 0);
      const prog = document.getElementById('menu-progress');
      if (prog) {
        const done = (save.completedLevels || []).filter((id) => {
          const l = FTDD.getLevel(id);
          return l && l.type !== 'challenge' && l.type !== 'endless';
        }).length;
        prog.textContent = 'Map: ' + done + '/' + FTDD.campaignLevelCount();
      }
    },

    refreshMap(save) {
      const el = document.getElementById('map-essence');
      if (el) el.textContent = '✦ ' + (save.essence || 0);
      const canvas = document.getElementById('map-canvas');
      if (canvas) FTDD.renderWorldMap(canvas, save);
    },

    buildTowerBar(match, unlocked) {
      const bar = document.getElementById('tower-bar');
      if (!bar) return;
      bar.innerHTML = '';
      const st = match.getState();
      FTDD.TOWER_ORDER.forEach((id) => {
        const def = FTDD.TOWERS[id];
        if (!def) return;
        const isUnlocked = unlocked.indexOf(id) >= 0;
        // show unlocked + next few locked for preview
        if (!isUnlocked && def.unlockLevel > 99) return;
        if (!isUnlocked) {
          // only show if any lower tower unlocked (progressive reveal)
          const anyLater = unlocked.some((u) => {
            const d = FTDD.TOWERS[u];
            return d && d.unlockLevel >= def.unlockLevel - 2;
          });
          if (!anyLater && def.unlockLevel > 2) return;
        }

        const slot = document.createElement('button');
        slot.type = 'button';
        slot.className = 'tower-slot' + (isUnlocked ? '' : ' locked') + (st.placingType === id ? ' selected' : '');
        slot.dataset.tower = id;
        const perm = st.permanentLevels[id] || 0;
        const stats = FTDD.buildTowerStats(id, perm, 0);
        if (isUnlocked && st.gold < stats.cost) slot.classList.add('unaffordable');
        slot.innerHTML =
          '<img src="' +
          def.asset +
          '" alt="" onerror="this.style.display=\'none\'" />' +
          '<span>' +
          def.name.split(' ')[0] +
          '</span>' +
          (isUnlocked ? '<span class="cost">' + stats.cost + '</span>' : '<span>🔒</span>');
        slot.title = def.name + ' — ' + def.role + (isUnlocked ? ' (cost ' + stats.cost + ')' : ' (locked)');
        bar.appendChild(slot);
      });
    },

    updateHud(match) {
      const st = match.getState();
      const g = document.getElementById('hud-gold');
      if (g) g.textContent = '🪙 ' + Math.floor(st.gold);
      const l = document.getElementById('hud-lives');
      if (l) l.textContent = '❤ ' + st.lives;
      const w = document.getElementById('hud-wave');
      if (w) {
        if (st.endless) w.textContent = 'Wave ' + (st.waveIndex + (st.waveActive ? 1 : 0));
        else w.textContent = 'Wave ' + Math.min(st.waveIndex + 1, st.waves.length) + '/' + st.waves.length;
      }
      const n = document.getElementById('hud-level-name');
      if (n) n.textContent = st.levelName;
      const sp = document.getElementById('btn-speed');
      if (sp) sp.textContent = st.speed + '×';
      const startBtn = document.getElementById('btn-start-wave');
      if (startBtn) {
        const busy = st.waveActive || st.spawnQueue.length > 0 || st.enemies.length > 0;
        startBtn.disabled = busy || st.status !== 'playing';
        startBtn.textContent = busy ? 'Wave Active' : st.waveIndex >= st.waves.length && !st.endless ? 'Done' : 'Start Wave';
      }

      // selected tower info
      const info = document.getElementById('tower-info');
      const t = match.getSelectedTower();
      if (!t) {
        if (info) info.classList.add('hidden');
      } else if (info) {
        info.classList.remove('hidden');
        document.getElementById('info-name').textContent = t.name + ' (T' + t.upgradeTier + ')';
        document.getElementById('info-stats').textContent =
          'DMG ' +
          Math.round(t.damage) +
          ' · RNG ' +
          Math.round(t.range) +
          ' · SPD ' +
          t.fireRate.toFixed(2) +
          '/s · Sell ' +
          t.sellValue;
        const up = document.getElementById('btn-upgrade');
        if (up) {
          if (t.nextUpgrade) {
            up.disabled = st.gold < t.nextUpgrade.cost;
            up.textContent = 'Upgrade (' + t.nextUpgrade.cost + ')';
          } else {
            up.disabled = true;
            up.textContent = 'Maxed';
          }
        }
      }

      const hint = document.getElementById('placement-hint');
      if (hint) {
        if (st.placingType) {
          hint.classList.remove('hidden');
          const def = FTDD.TOWERS[st.placingType];
          hint.textContent = 'Placing ' + (def ? def.name : st.placingType) + ' — green = valid. Tap again to cancel.';
        } else {
          hint.classList.add('hidden');
        }
      }
    },

    buildWorkshop(save, onSelect) {
      const list = document.getElementById('workshop-list');
      if (!list) return;
      list.innerHTML = '';
      document.getElementById('workshop-essence').textContent = '✦ ' + (save.essence || 0);
      FTDD.TOWER_ORDER.forEach((id) => {
        const def = FTDD.TOWERS[id];
        const unlocked = save.unlockedTowers.indexOf(id) >= 0;
        const lvl = save.towerLevels[id] || 0;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'card' + (unlocked ? '' : ' locked');
        card.innerHTML =
          '<img src="' +
          def.asset +
          '" alt="" onerror="this.style.display=\'none\'" />' +
          '<h4>' +
          def.name +
          '</h4>' +
          '<span class="lvl">' +
          (unlocked ? 'Lv ' + lvl : 'Locked') +
          '</span>';
        card.addEventListener('click', () => onSelect(id));
        list.appendChild(card);
      });
    },

    showWorkshopDetail(save, towerId) {
      const def = FTDD.TOWERS[towerId];
      const panel = document.getElementById('workshop-detail');
      if (!panel || !def) return;
      const unlocked = save.unlockedTowers.indexOf(towerId) >= 0;
      const lvl = save.towerLevels[towerId] || 0;
      const stats = FTDD.buildTowerStats(towerId, lvl, 0);
      const cost = FTDD.permanentUpgradeCost(lvl);
      panel.classList.remove('hidden');
      document.getElementById('ws-img').src = def.asset;
      document.getElementById('ws-name').textContent = def.name;
      document.getElementById('ws-desc').textContent = def.desc + ' — ' + def.role;
      document.getElementById('ws-level').textContent = unlocked
        ? 'Permanent Level ' + lvl + ' / 20 · Next cost: ' + cost + ' Essence'
        : 'Locked — progress the campaign to unlock.';
      document.getElementById('ws-stats').textContent =
        'DMG ' +
        Math.round(stats.damage) +
        ' · RNG ' +
        Math.round(stats.range) +
        ' · Rate ' +
        stats.fireRate.toFixed(2) +
        ' · Cost ' +
        stats.cost;
      const btn = document.getElementById('btn-ws-upgrade');
      btn.disabled = !unlocked || lvl >= 20 || (save.essence || 0) < cost;
      btn.dataset.tower = towerId;
    },

    buildCodex(save, onSelect) {
      const list = document.getElementById('codex-list');
      if (!list) return;
      list.innerHTML = '';
      FTDD.CODEX.forEach((c) => {
        const unlocked =
          !c.unlockAfter ||
          (save.completedLevels && save.completedLevels.indexOf(c.unlockAfter) >= 0) ||
          (save.storyFlags && save.storyFlags[c.unlockAfter]);
        // also unlock if level completed that unlocks after
        const done = unlocked || (c.unlockAfter && save.completedLevels && save.completedLevels.indexOf(c.unlockAfter) >= 0);
        // simpler: unlock if unlockAfter level is completed, or always for first lore
        let open = false;
        if (!c.unlockAfter) open = true;
        else if ((save.completedLevels || []).indexOf(c.unlockAfter) >= 0) open = true;
        else if (c.unlockAfter === 'l01' && ((save.completedLevels || []).length > 0 || save.hasSave)) open = true;
        // first codex entries unlock after l01 complete
        if (c.id === 'codex_host' || c.id === 'codex_warden') {
          open = (save.completedLevels || []).indexOf('l01') >= 0 || (save.stats.levelsWon || 0) > 0;
        }

        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'card' + (open ? '' : ' locked');
        card.innerHTML = '<h4>' + (open ? c.title : '???') + '</h4><span class="lvl">' + (open ? 'Unlocked' : 'Locked') + '</span>';
        card.addEventListener('click', () => {
          if (open) onSelect(c);
        });
        list.appendChild(card);
      });
    },

    showCodexDetail(entry) {
      const panel = document.getElementById('codex-detail');
      if (!panel) return;
      panel.classList.remove('hidden');
      document.getElementById('codex-title').textContent = entry.title;
      document.getElementById('codex-body').textContent = entry.body;
    },

    loadSettings(save) {
      const sound = document.getElementById('set-sound');
      const quality = document.getElementById('set-quality');
      if (sound) sound.checked = save.settings.sound !== false;
      if (quality) quality.value = save.settings.quality || 'medium';
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
