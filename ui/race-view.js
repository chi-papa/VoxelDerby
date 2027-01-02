(function (global) {
  'use strict';

  var K = global.VoxelDerbyKernel;
  var VF = global.VoxelFactory;
  var RP = global.RacePhysics;
  var TE = global.TrackEngine;

  var animId = null;
  var activeRace = null;
  var activeHorse = null;
  var camMode = 'auto';

  function stopLoop() {
    if (animId) { cancelAnimationFrame(animId); animId = null; }
  }

  function renderRaceView() {
    stopLoop();
    var root = document.getElementById('view-race');
    var st = K.getState();
    if (!root || !st) return;
    root.dataset.mountedByPlugin = 'true';

    var activeHorses = st.ownedHorses.filter(function (h) { return h.role === 'active'; });
    var monthRaces = K.getRegistry('races').filter(function (r) { return r.month === st.month; });
    var allRaces = K.getRegistry('races');

    if (!activeHorses.length) {
      root.innerHTML = '<div class="card"><h2 class="card-title">🏁 レース</h2><p class="card-sub">出走できる現役馬がいません。2歳馬を「牧場」から入厩させてください。</p></div>';
      return;
    }

    if (!activeHorse || !activeHorses.some(function (h) { return h.id === activeHorse.id; })) {
      activeHorse = activeHorses[0];
    }

    var horseOpts = activeHorses.map(function (h) {
      return '<option value="' + h.id + '"' + (h.id === activeHorse.id ? ' selected' : '') + '>' + h.name + '（' + h.age + '歳）</option>';
    }).join('');

    var raceCards = (monthRaces.length ? monthRaces : allRaces.slice(0, 4)).map(function (r) {
      var isPlanned = activeHorse.plannedRaceId === r.id;
      var goalTag = r.isGoalTarget ? '<span style="color:var(--gold);font-weight:800;font-size:11px;">★ 最終目標レース</span>' : '<span class="card-sub">' + r.grade + '</span>';
      return '<div class="card">' +
        '<div class="card-header"><strong style="font-size:15px;">' + r.name + '</strong>' + goalTag + '</div>' +
        '<div class="card-sub">' + r.month + '月 ／ ' + r.courseName + ' ／ ' + r.distance + 'm ／ 1着賞金 ' + K.formatFunds(r.prize) + '</div>' +
        (isPlanned ? '<div style="margin-top:6px;font-size:12px;color:var(--turf);font-weight:700;">✓ 調教師の予定レース</div>' : '') +
        '<div class="btn-row" style="margin-top:12px;">' +
          '<button class="btn btn-surface btn-sm" data-start-paddock="' + r.id + '">パドックから観戦</button>' +
          '<button class="btn btn-primary btn-sm" data-start-race="' + r.id + '">そのまま出走する</button>' +
        '</div>' +
      '</div>';
    }).join('');

    root.innerHTML =
      '<div class="card">' +
        '<div class="card-header"><h2 class="card-title">🏁 レース出走（' + st.month + '月開催）</h2></div>' +
        '<div class="form-group"><label class="form-label">出走させる馬</label><select id="sel-race-horse" class="input">' + horseOpts + '</select></div>' +
      '</div>' +
      '<div class="grid-cards">' + raceCards + '</div>';

    root.querySelector('#sel-race-horse').addEventListener('change', function (e) {
      activeHorse = activeHorses.find(function (h) { return h.id === e.target.value; });
      renderRaceView();
    });

    root.querySelectorAll('[data-start-paddock]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeRace = K.getById('races', btn.getAttribute('data-start-paddock'));
        launchPaddockScene();
      });
    });

    root.querySelectorAll('[data-start-race]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeRace = K.getById('races', btn.getAttribute('data-start-race'));
        launch3DRaceScene();
      });
    });
  }

  // パドック（カメラ位置・馬の軌道を完璧に最適化）
  function launchPaddockScene() {
    stopLoop();
    var root = document.getElementById('view-race');
    if (!activeRace) activeRace = K.getRegistry('races')[0];
    if (!activeHorse) {
      var st = K.getState();
      activeHorse = st.ownedHorses.filter(function (h) { return h.role === 'active'; })[0];
    }

    root.innerHTML =
      '<div class="card">' +
        '<div class="card-header">' +
          '<div><h2 class="card-title">パドック：' + activeRace.name + '</h2><div class="card-sub">出走馬：' + activeHorse.name + '（斜め上から見下ろし）</div></div>' +
          '<div class="btn-row">' +
            '<button id="btn-tomare" class="btn btn-surface btn-sm">📣 とまーれー！（騎乗）</button>' +
            '<button id="btn-to-race" class="btn btn-primary btn-sm">本馬場・レースへ ▶</button>' +
          '</div>' +
        '</div>' +
        '<div id="race-3d-mount" style="width:100%;height:380px;border-radius:14px;overflow:hidden;background:#88ccf8;"></div>' +
      '</div>';

    document.getElementById('btn-tomare').addEventListener('click', function (e) {
      e.target.textContent = '騎乗完了！';
      e.target.disabled = true;
      K.toast('📣 とまーれー！騎手が騎乗しました');
    });
    document.getElementById('btn-to-race').addEventListener('click', launch3DRaceScene);

    if (typeof window.THREE === 'undefined') return;
    var box = document.getElementById('race-3d-mount');
    var w = box.clientWidth || 640, h = 380;

    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x88ccf8);

    var camera = new THREE.PerspectiveCamera(40, w / h, 0.3, 400);
    // パドック中央(0, 0.8, 0)を、斜め上(0, 10.5, 15.0)から見下ろす
    camera.position.set(0, 10.5, 15.0);
    camera.lookAt(0, 0.8, 0);

    var renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    box.innerHTML = '';
    box.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xf0f9ff, 0x3b8c3e, 1.0));
    var sun = new THREE.DirectionalLight(0xfff7e2, 1.2);
    sun.position.set(15, 30, 15);
    scene.add(sun);

    var ground = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 0.3, 36), new THREE.MeshLambertMaterial({ color: 0x38414e }));
    ground.position.y = -0.15; scene.add(ground);
    var lawn = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 0.36, 32), new THREE.MeshLambertMaterial({ color: 0x3ab04a }));
    lawn.position.y = -0.12; scene.add(lawn);

    var jockey = K.getById('jockeys', activeHorse.jockeyId) || K.getRegistry('jockeys')[0];
    var rig = VF.create3DHorse(THREE, activeHorse, jockey);
    scene.add(rig.root);

    var clock = new THREE.Clock();
    function loop() {
      if (!document.body.contains(renderer.domElement)) return;
      animId = requestAnimationFrame(loop);
      var t = clock.getElapsedTime();
      
      var ang = t * 0.26;
      var radius = 6.2;
      var px = Math.cos(ang) * radius;
      var pz = Math.sin(ang) * radius;
      rig.root.position.set(px, 0, pz);

      var nextAng = ang + 0.05;
      rig.root.lookAt(Math.cos(nextAng) * radius, 0.1, Math.sin(nextAng) * radius);

      VF.animate3DHorse(rig, t, 'walk');
      renderer.render(scene, camera);
    }
    loop();
  }

  // 3Dレース本番（初期化時の不具合を完全解消）
  function launch3DRaceScene() {
    stopLoop();
    camMode = 'auto';
    var root = document.getElementById('view-race');
    var st = K.getState();

    if (!activeRace) activeRace = K.getRegistry('races')[0];
    if (!activeHorse) {
      activeHorse = st.ownedHorses.filter(function (h) { return h.role === 'active'; })[0];
    }

    var coursePlugin = K.getById('courses', activeRace.courseId);

    root.innerHTML =
      '<div class="card">' +
        '<div class="card-header">' +
          '<div><h2 class="card-title">🏁 ' + activeRace.name + '（' + activeRace.courseName + ' ' + activeRace.distance + 'm）</h2><div id="race-hud-live" class="card-sub">スタート準備中...</div></div>' +
          '<div class="btn-row">' +
            '<button id="btn-cam-mode" class="btn btn-surface btn-sm">カメラ: AUTO（高め斜め上）</button>' +
            '<button id="btn-race-exit" class="btn btn-surface btn-sm">戻る</button>' +
          '</div>' +
        '</div>' +
        '<div id="race-3d-mount" style="width:100%;height:460px;border-radius:14px;overflow:hidden;position:relative;background:#6ebef7;"></div>' +
        '<div id="race-result-box" class="hidden" style="margin-top:16px;"></div>' +
      '</div>';

    document.getElementById('btn-race-exit').addEventListener('click', renderRaceView);
    document.getElementById('btn-cam-mode').addEventListener('click', function (e) {
      camMode = camMode === 'auto' ? 'overview' : (camMode === 'overview' ? 'goal' : 'auto');
      e.target.textContent = 'カメラ: ' + camMode.toUpperCase();
    });

    if (typeof window.THREE === 'undefined') return;
    var box = document.getElementById('race-3d-mount');
    var w = box.clientWidth || 720, h = 460;

    var scene = new THREE.Scene();
    var bgHex = (coursePlugin && coursePlugin.skyColor) || 0x72c2f5;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 260, 1400);

    var camera = new THREE.PerspectiveCamera(50, w / h, 0.5, 2200);
    var renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    box.innerHTML = '';
    box.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xf0f9ff, 0x3b8c3e, 0.9));
    var sun = new THREE.DirectionalLight(0xfff7e2, 1.2); sun.position.set(120, 180, 110); scene.add(sun);

    var ground = new THREE.Mesh(new THREE.PlaneGeometry(3600, 3600), new THREE.MeshLambertMaterial({ color: (coursePlugin && coursePlugin.groundColor) || 0x4ca64a }));
    ground.rotation.x = -Math.PI * 0.5; ground.position.y = -0.15; scene.add(ground);

    var sampler = TE.createCourseSampler(coursePlugin, activeRace.distance);
    TE.buildTrackRibbon(THREE, scene, sampler, (coursePlugin && coursePlugin.surfaceVisual) || activeRace.surface);

    var sceneryRefs = (coursePlugin && typeof coursePlugin.buildScenery === 'function')
      ? coursePlugin.buildScenery(THREE, scene, sampler) : null;

    var runners = RP.createRunners(activeHorse, activeRace, K.getRegistry('jockeys'));
    runners.forEach(function (r) {
      r.meshRig = VF.create3DHorse(THREE, r.horse, r.jockey);
      scene.add(r.meshRig.root);
    });

    var initP = sampler.sample(sampler.S_START, 0);
    var smoothPos = new THREE.Vector3(initP.cx - initP.tx * 24 + initP.inX * 32, initP.cy + 22, initP.cz - initP.tz * 24 + initP.inZ * 32);
    var smoothLook = new THREE.Vector3(initP.cx + initP.tx * 18, initP.cy + 2, initP.cz + initP.tz * 18);

    var clock = new THREE.Clock();
    var raceOver = false;

    function loop() {
      if (!document.body.contains(renderer.domElement)) return;
      animId = requestAnimationFrame(loop);
      var dt = Math.min(clock.getDelta(), 0.05);
      var elapsed = clock.getElapsedTime();

      RP.stepRunners(runners, dt, elapsed, activeRace.distance, function (traveled) {
        return sampler.sample(sampler.S_START + traveled, 0).slope;
      });

      runners.forEach(function (r) {
        if (!r.meshRig || !r.meshRig.root) return;
        var sp = sampler.sample(sampler.S_START + r.traveled, r.lane);
        r.meshRig.root.position.set(sp.x, sp.y + 0.1, sp.z);
        r.meshRig.root.lookAt(sp.x + sp.tx * 5, sp.y + 0.1 + sp.ty * 5, sp.z + sp.tz * 5);
        if (sp.bank > 0) r.meshRig.root.rotation.z = sp.bank;
        VF.animate3DHorse(r.meshRig, elapsed + r.phase, 'gallop');
      });

      if (coursePlugin && typeof coursePlugin.updateScenery === 'function') {
        coursePlugin.updateScenery(sceneryRefs, dt, elapsed);
      }

      var sorted = runners.slice().sort(function (a, b) { return b.traveled - a.traveled; });
      var leader = sorted[0] || runners[0];
      var rem = Math.max(0, Math.round(activeRace.distance - leader.traveled));

      var camLabel = TE.updateRaceCamera(THREE, camera, sampler, leader, rem, camMode, dt, smoothPos, smoothLook);
      document.getElementById('race-hud-live').textContent =
        '残り ' + rem + 'm ／ 先頭：' + leader.horse.name + ' ／ カメラ：' + camLabel;

      var playerRunner = runners.find(function (r) { return r.isPlayer; });
      if (!raceOver && playerRunner && playerRunner.finished) {
        raceOver = true;
        var rank = sorted.findIndex(function (r) { return r.isPlayer; }) + 1;
        var res = RP.applyPostRaceEffects(activeHorse, rank, activeRace);
        var resBox = document.getElementById('race-result-box');
        resBox.classList.remove('hidden');
        resBox.innerHTML =
          '<div class="card" style="background:var(--bg-surface-2);">' +
            '<h3 class="card-title">🏆 レース結果：' + activeHorse.name + ' は ' + rank + '着！</h3>' +
            '<p class="card-sub" style="margin:6px 0;">獲得賞金：' + K.formatFunds(res.earned) + ' ／ レース経験でメンタル面が少し成長しました。</p>' +
            (res.unlockedNewTrainer ? '<p style="color:var(--turf);font-weight:800;margin:4px 0;">✨ GI勝利により新しい調教師が開放されました！</p>' : '') +
            (res.achievedGoal ? '<p style="color:var(--gold);font-weight:900;font-size:15px;margin:6px 0;">🎉 目標達成！オリジナルレース制覇おめでとうございます！</p>' : '') +
            '<button id="btn-result-ok" class="btn btn-primary btn-sm" style="margin-top:8px;">牧場・厩舎へ戻る</button>' +
          '</div>';
        document.getElementById('btn-result-ok').addEventListener('click', function () {
          K.emit('monthChanged', {});
          renderRaceView();
        });
      }

      renderer.render(scene, camera);
    }
    loop();
  }

  K.on('viewChanged', function (p) { if (p.view === 'race') renderRaceView(); });
  global.RaceView = { render: renderRaceView };
})(window);
