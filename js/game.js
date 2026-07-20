/**
 * Fantasy Tower Defense for Dummies — main application controller.
 */
(function () {
  'use strict';
  const FTDD = window.FTDD;

  let save = FTDD.Save.load();
  let match = null;
  let raf = null;
  let lastTs = 0;
  let hover = null;
  let storyQueue = [];
  let storyCallback = null;
  let pendingLevel = null;
  let wsSelected = null;
  let lastTowerBarKey = '';
  let lastGoldHud = -1;
  let placeFlash = null; // {x,y,ok,t}

  function $(id) {
    return document.getElementById(id);
  }

  function persist() {
    FTDD.Save.save(save);
  }

  function goMenu() {
    stopMatchLoop();
    match = null;
    FTDD.Screens.show('screen-menu');
    FTDD.Screens.refreshMenu(save);
  }

  function goMap() {
    stopMatchLoop();
    match = null;
    FTDD.Screens.show('screen-map');
    FTDD.Screens.refreshMap(save);
    $('map-node-panel').classList.add('hidden');
  }

  function playStory(seqId, cb) {
    const seq = FTDD.getStory(seqId);
    if (!seq || !seq.length) {
      if (cb) cb();
      return;
    }
    storyQueue = seq.slice();
    storyCallback = cb;
    FTDD.Screens.show('screen-story');
    showStoryLine();
  }

  function showStoryLine() {
    if (!storyQueue.length) {
      const cb = storyCallback;
      storyCallback = null;
      if (cb) cb();
      return;
    }
    const line = storyQueue.shift();
    $('story-speaker').textContent = line.speaker;
    $('story-text').textContent = line.text;
    const img = $('story-portrait');
    img.src = FTDD.PORTRAITS[line.portrait] || FTDD.PORTRAITS.narrator;
    img.onerror = function () {
      this.style.background = '#3d5a80';
    };
  }

  function openLevel(level) {
    pendingLevel = level;
    $('node-title').textContent = level.name;
    $('node-desc').textContent = level.desc;
    $('node-meta').textContent =
      (level.type === 'challenge' ? 'Challenge · ' : level.type === 'endless' ? 'Endless · ' : level.type === 'story' ? 'Story · ' : '') +
      'Reward: ' +
      level.essenceReward +
      ' Essence · Lives: ' +
      level.lives;
    $('map-node-panel').classList.remove('hidden');
  }

  function refreshTowerBar(force) {
    if (!match) return;
    const st = match.getState();
    const key =
      st.placingType +
      '|' +
      Math.floor(st.gold) +
      '|' +
      (save.unlockedTowers || []).join(',') +
      '|' +
      st.towers.length;
    if (!force && key === lastTowerBarKey) return;
    lastTowerBarKey = key;
    FTDD.Screens.buildTowerBar(match, save.unlockedTowers);
  }

  function updateHowToBanner() {
    const banner = $('howto-banner');
    if (!banner || !match) return;
    const st = match.getState();
    if (st.placingType) {
      const def = FTDD.TOWERS[st.placingType];
      banner.innerHTML =
        '<strong>Placing ' +
        (def ? def.name : st.placingType) +
        '</strong> — tap the grass <em>beside</em> the path (green circle = OK). Tap the tower button again to cancel.';
      banner.classList.add('active-place');
    } else if (st.towers.length === 0) {
      banner.innerHTML =
        '<strong>How to play:</strong> ① Tap a tower at the bottom ② Tap grass beside the brown path ③ Press <em>Start Wave</em>';
      banner.classList.remove('active-place');
    } else if (!st.waveActive && st.enemies.length === 0 && st.spawnQueue.length === 0) {
      banner.innerHTML =
        'Towers ready! Press <strong>Start Wave</strong> when you want enemies to come. You can still build more first.';
      banner.classList.remove('active-place');
    } else {
      banner.innerHTML =
        'Tap a placed tower to upgrade/sell · Tap a bottom tower then the map to build more · Path = enemies only';
      banner.classList.remove('active-place');
    }
  }

  function showHelpOverlay() {
    const el = $('help-overlay');
    if (el) el.classList.remove('hidden');
    if (match) match.setPaused(true);
  }

  function hideHelpOverlay() {
    const el = $('help-overlay');
    if (el) el.classList.add('hidden');
    if (match) {
      match.setPaused(false);
      lastTs = 0;
    }
  }

  function beginMatch(level) {
    pendingLevel = level;
    const start = function () {
      match = FTDD.createMatch(level, {
        towerLevels: save.towerLevels,
        unlockedTowers: save.unlockedTowers,
      });
      lastTowerBarKey = '';
      placeFlash = null;
      hover = null;
      FTDD.Screens.show('screen-match');
      $('pause-overlay').classList.add('hidden');
      $('result-overlay').classList.add('hidden');
      if ($('help-overlay')) $('help-overlay').classList.add('hidden');
      refreshTowerBar(true);
      FTDD.Screens.updateHud(match);
      updateHowToBanner();
      lastTs = 0;
      startMatchLoop();
      FTDD.Audio.click();

      // First-time / first-level tutorial: show help + pre-select Archer
      const showTutorial = !save.storyFlags.howto_seen || level.id === 'l01';
      if (showTutorial) {
        save.storyFlags.howto_seen = true;
        persist();
        // Pre-select cheapest unlocked tower so first tap places
        const pick = (save.unlockedTowers || []).find((id) => FTDD.TOWERS[id]) || 'archer';
        match.forcePlace(pick);
        refreshTowerBar(true);
        updateHowToBanner();
        showHelpOverlay();
      }
    };
    if (level.storyBefore && !save.storyFlags[level.storyBefore + '_seen']) {
      save.storyFlags[level.storyBefore + '_seen'] = true;
      persist();
      playStory(level.storyBefore, start);
    } else {
      start();
    }
  }

  function startMatchLoop() {
    stopMatchLoop();
    function frame(ts) {
      if (!match) return;
      if (!lastTs) lastTs = ts;
      let dt = (ts - lastTs) / 1000;
      lastTs = ts;
      if (dt > 0.1) dt = 0.1;
      const quality = save.settings.quality || 'medium';
      if (quality === 'low') dt = Math.min(dt, 0.05);

      const prevKills = match.getState().kills;
      match.step(dt);
      const st = match.getState();
      if (st.kills > prevKills && save.settings.sound) FTDD.Audio.death();

      if (placeFlash) {
        placeFlash.t -= dt;
        if (placeFlash.t <= 0) placeFlash = null;
      }

      FTDD.renderMatch($('game-canvas'), match, hover, placeFlash);
      FTDD.Screens.updateHud(match);
      // Rebuild tower bar only when gold / selection / count change (never every frame)
      refreshTowerBar(false);
      if (Math.floor(st.gold) !== lastGoldHud) lastGoldHud = Math.floor(st.gold);
      updateHowToBanner();

      if (st.status === 'won') {
        onMatchEnd(true);
        return;
      }
      if (st.status === 'lost') {
        onMatchEnd(false);
        return;
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }

  function stopMatchLoop() {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }

  function onMatchEnd(won) {
    stopMatchLoop();
    const level = FTDD.getLevel(match.getState().levelId);
    const stats = match.getResultStats();
    const overlay = $('result-overlay');
    overlay.classList.remove('hidden');
    if (won) {
      FTDD.Audio.win();
      const reward = FTDD.Save.applyVictory(save, level, stats);
      save = FTDD.Save.load();
      $('result-title').textContent = 'Victory!';
      $('result-stats').textContent =
        'Kills: ' +
        stats.kills +
        ' · Gold earned: ' +
        stats.goldEarned +
        ' · Waves: ' +
        stats.wavesCleared +
        ' · Lives left: ' +
        stats.livesLeft;
      let rewardText = '+' + reward.essenceGain + ' Essence';
      if (reward.newTowers && reward.newTowers.length) {
        rewardText +=
          ' · Unlocked: ' +
          reward.newTowers
            .map((id) => (FTDD.TOWERS[id] ? FTDD.TOWERS[id].name : id))
            .join(', ');
      }
      if (reward.newAchievements && reward.newAchievements.length) {
        rewardText +=
          ' · Achievements: ' + reward.newAchievements.map((a) => a.name).join(', ');
      }
      $('result-rewards').textContent = rewardText;
      pendingLevel = level;
    } else {
      FTDD.Audio.lose();
      FTDD.Save.applyDefeat(save, stats);
      save = FTDD.Save.load();
      $('result-title').textContent = 'Defeat…';
      $('result-stats').textContent =
        'Kills: ' + stats.kills + ' · Waves cleared: ' + stats.wavesCleared + ' · The castle fell. Try new towers or upgrades!';
      $('result-rewards').textContent = 'No essence reward — but kills still count toward achievements.';
      pendingLevel = null;
    }
  }

  function canvasToWorld(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function bind() {
    // Menu
    $('btn-continue').addEventListener('click', () => {
      FTDD.Audio.click();
      save.hasSave = true;
      persist();
      goMap();
    });
    $('btn-new-game').addEventListener('click', () => {
      FTDD.Audio.click();
      if (save.hasSave && save.completedLevels.length) {
        if (!confirm('Start a new game? This will reset all progress.')) return;
        save = FTDD.Save.reset();
      } else {
        save = FTDD.Save.load();
        save.hasSave = true;
        persist();
      }
      FTDD.Screens.refreshMenu(save);
      goMap();
      // intro story
      playStory('ch1_start', () => goMap());
    });
    $('btn-workshop').addEventListener('click', () => {
      FTDD.Audio.click();
      FTDD.Screens.show('screen-workshop');
      FTDD.Screens.buildWorkshop(save, (id) => {
        wsSelected = id;
        FTDD.Screens.showWorkshopDetail(save, id);
      });
      $('workshop-detail').classList.add('hidden');
    });
    $('btn-codex').addEventListener('click', () => {
      FTDD.Audio.click();
      FTDD.Screens.show('screen-codex');
      FTDD.Screens.buildCodex(save, (c) => FTDD.Screens.showCodexDetail(c));
      $('codex-detail').classList.add('hidden');
    });
    $('btn-settings').addEventListener('click', () => {
      FTDD.Audio.click();
      FTDD.Screens.show('screen-settings');
      FTDD.Screens.loadSettings(save);
    });

    $('btn-map-back').addEventListener('click', goMenu);
    $('btn-workshop-back').addEventListener('click', goMenu);
    $('btn-codex-back').addEventListener('click', goMenu);
    $('btn-settings-back').addEventListener('click', () => {
      persist();
      goMenu();
    });

    $('btn-story-next').addEventListener('click', () => {
      FTDD.Audio.click();
      showStoryLine();
    });

    // Map interaction
    const mapCanvas = $('map-canvas');
    function mapPointer(e) {
      const pt = canvasToWorld(mapCanvas, e.clientX || (e.touches && e.touches[0].clientX), e.clientY || (e.touches && e.touches[0].clientY));
      const node = FTDD.hitTestMapNode(save, pt.x, pt.y);
      if (node) openLevel(node);
    }
    mapCanvas.addEventListener('click', mapPointer);
    mapCanvas.addEventListener(
      'touchend',
      (e) => {
        if (e.changedTouches && e.changedTouches[0]) {
          e.preventDefault();
          const t = e.changedTouches[0];
          const pt = canvasToWorld(mapCanvas, t.clientX, t.clientY);
          const node = FTDD.hitTestMapNode(save, pt.x, pt.y);
          if (node) openLevel(node);
        }
      },
      { passive: false }
    );

    $('btn-close-node').addEventListener('click', () => $('map-node-panel').classList.add('hidden'));
    $('btn-play-level').addEventListener('click', () => {
      if (!pendingLevel) return;
      beginMatch(pendingLevel);
    });

    // Match canvas
    const gc = $('game-canvas');
    function onMove(e) {
      if (!match) return;
      const c = e.touches ? e.touches[0] : e;
      hover = canvasToWorld(gc, c.clientX, c.clientY);
    }
    gc.addEventListener('mousemove', onMove);
    gc.addEventListener('touchmove', onMove, { passive: true });
    gc.addEventListener('click', (e) => {
      if (!match) return;
      const pt = canvasToWorld(gc, e.clientX, e.clientY);
      handleMatchTap(pt);
    });
    gc.addEventListener(
      'touchend',
      (e) => {
        if (!match || !e.changedTouches[0]) return;
        e.preventDefault();
        const t = e.changedTouches[0];
        handleMatchTap(canvasToWorld(gc, t.clientX, t.clientY));
      },
      { passive: false }
    );

    function handleMatchTap(pt) {
      const st = match.getState();
      if (st.status !== 'playing' || st.paused) return;
      if (st.placingType) {
        const placing = st.placingType;
        const res = match.placeTower(placing, pt.x, pt.y);
        placeFlash = { x: pt.x, y: pt.y, ok: !!res.ok, t: 0.55, reason: res.reason };
        if (res.ok) {
          FTDD.Audio.place();
          save.stats.towersBuilt = (save.stats.towersBuilt || 0) + 1;
          // Stay in place mode for rapid building with same tower type
          match.forcePlace(placing);
        } else {
          FTDD.Audio.hit();
          const msg = $('place-toast');
          if (msg) {
            const why =
              res.reason === 'path'
                ? 'Too close to the path — place on the grass beside it.'
                : res.reason === 'gold'
                  ? 'Not enough gold.'
                  : res.reason === 'tower'
                    ? 'Too close to another tower.'
                    : res.reason === 'bounds'
                      ? 'Too close to the edge of the map.'
                      : 'Cannot place here.';
            msg.textContent = why;
            msg.classList.remove('hidden');
            clearTimeout(msg._hide);
            msg._hide = setTimeout(() => msg.classList.add('hidden'), 1800);
          }
        }
        FTDD.Screens.updateHud(match);
        refreshTowerBar(true);
        updateHowToBanner();
        return;
      }
      // select tower — generous touch radius
      let best = null;
      let bestD = 40;
      st.towers.forEach((t) => {
        const d = FTDD.dist(pt.x, pt.y, t.x, t.y);
        if (d < bestD) {
          bestD = d;
          best = t;
        }
      });
      if (best) {
        match.selectTower(best.id);
        FTDD.Audio.click();
      } else {
        match.selectTower(null);
        const toast = $('place-toast');
        if (toast) {
          toast.textContent = 'Select a tower from the bar below, then tap the grass beside the path.';
          toast.classList.remove('hidden');
          clearTimeout(toast._hide);
          toast._hide = setTimeout(() => toast.classList.add('hidden'), 2200);
        }
      }
      FTDD.Screens.updateHud(match);
      updateHowToBanner();
    }

    // Tower bar delegation
    $('tower-bar').addEventListener('click', (e) => {
      const slot = e.target.closest('.tower-slot');
      if (!slot || !match || slot.classList.contains('locked')) return;
      const id = slot.dataset.tower;
      match.selectPlace(id);
      FTDD.Audio.click();
      refreshTowerBar(true);
      FTDD.Screens.updateHud(match);
      updateHowToBanner();
      const toast = $('place-toast');
      if (toast && match.getState().placingType) {
        toast.textContent = 'Now tap the map grass beside the brown path to build.';
        toast.classList.remove('hidden');
        clearTimeout(toast._hide);
        toast._hide = setTimeout(() => toast.classList.add('hidden'), 2500);
      }
    });

    $('btn-upgrade').addEventListener('click', () => {
      if (!match) return;
      const r = match.upgradeSelected();
      if (r.ok) FTDD.Audio.upgrade();
      FTDD.Screens.updateHud(match);
    });
    $('btn-sell').addEventListener('click', () => {
      if (!match) return;
      match.sellSelected();
      FTDD.Audio.click();
      FTDD.Screens.updateHud(match);
    });
    $('btn-deselect').addEventListener('click', () => {
      if (!match) return;
      match.selectTower(null);
      FTDD.Screens.updateHud(match);
    });

    $('btn-pause').addEventListener('click', () => {
      if (!match) return;
      match.setPaused(true);
      $('pause-overlay').classList.remove('hidden');
    });
    $('btn-resume').addEventListener('click', () => {
      if (!match) return;
      match.setPaused(false);
      $('pause-overlay').classList.add('hidden');
      lastTs = 0;
    });
    if ($('btn-help')) {
      $('btn-help').addEventListener('click', () => {
        FTDD.Audio.click();
        showHelpOverlay();
      });
    }
    if ($('btn-help-close')) {
      $('btn-help-close').addEventListener('click', () => {
        FTDD.Audio.click();
        hideHelpOverlay();
      });
    }
    if ($('btn-menu-help')) {
      $('btn-menu-help').addEventListener('click', () => {
        FTDD.Audio.click();
        showHelpOverlay();
        // not in match — don't unpause nonsense
        if (!match) {
          /* keep overlay only */
        }
      });
    }
    $('btn-pause-quit').addEventListener('click', () => {
      stopMatchLoop();
      match = null;
      goMap();
    });
    $('btn-quit-match').addEventListener('click', () => {
      if (confirm('Retreat from this battle? Progress in this match will be lost.')) {
        stopMatchLoop();
        match = null;
        goMap();
      }
    });
    $('btn-speed').addEventListener('click', () => {
      if (!match) return;
      match.toggleSpeed();
      FTDD.Screens.updateHud(match);
    });
    $('btn-start-wave').addEventListener('click', () => {
      if (!match) return;
      const r = match.startWave();
      if (r.ok) FTDD.Audio.wave();
      FTDD.Screens.updateHud(match);
    });

    $('btn-result-continue').addEventListener('click', () => {
      $('result-overlay').classList.add('hidden');
      const level = pendingLevel;
      const after = level && match && match.getState().status === 'won' ? level.storyAfter : null;
      // reload save
      save = FTDD.Save.load();
      if (after) {
        playStory(after, () => goMap());
      } else {
        goMap();
      }
      match = null;
    });

    // Workshop
    $('btn-ws-close').addEventListener('click', () => $('workshop-detail').classList.add('hidden'));
    $('btn-ws-upgrade').addEventListener('click', () => {
      const id = $('btn-ws-upgrade').dataset.tower || wsSelected;
      if (!id) return;
      const r = FTDD.Save.upgradeTowerPermanent(save, id);
      save = FTDD.Save.load();
      if (r.ok) {
        FTDD.Audio.upgrade();
        FTDD.Screens.showWorkshopDetail(save, id);
        FTDD.Screens.buildWorkshop(save, (tid) => {
          wsSelected = tid;
          FTDD.Screens.showWorkshopDetail(save, tid);
        });
      }
    });

    $('btn-codex-close').addEventListener('click', () => $('codex-detail').classList.add('hidden'));

    // Settings
    $('set-sound').addEventListener('change', (e) => {
      save.settings.sound = e.target.checked;
      FTDD.Audio.setEnabled(e.target.checked);
      persist();
    });
    $('set-quality').addEventListener('change', (e) => {
      save.settings.quality = e.target.value;
      persist();
    });
    $('btn-reset-progress').addEventListener('click', () => {
      if (!confirm('Really erase ALL progress? Towers, map, essence, stats — everything?')) return;
      if (!confirm('Last chance. Reset progress?')) return;
      save = FTDD.Save.reset();
      FTDD.Audio.click();
      FTDD.Screens.loadSettings(save);
      alert('Progress reset.');
      goMenu();
    });
  }

  function init() {
    FTDD.Audio.setEnabled(save.settings.sound !== false);
    bind();
    FTDD.Screens.refreshMenu(save);
    // preload logo fallback
    const logo = $('logo-img');
    if (logo) {
      logo.onerror = function () {
        this.style.display = 'none';
      };
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // expose for debugging / tests in browser
  window.FTDD_APP = {
    getSave: () => save,
    getMatch: () => match,
  };
})();
