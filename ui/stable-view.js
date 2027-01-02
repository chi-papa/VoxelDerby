(function (global) {
  'use strict';

  var K = global.VoxelDerbyKernel;
  var Tr = global.TrainerPlugin;
  var Jk = global.JockeyPlugin;
  var VF = global.VoxelFactory;

  var selectedHorseId = null;
  var previewAnimId = null;

  function renderStableView() {
    var root = document.getElementById('view-stable');
    var st = K.getState();
    if (!root || !st) return;
    root.dataset.mountedByPlugin = 'true';

    var activeHorses = st.ownedHorses.filter(function (h) { return h.role === 'active'; });

    if (!activeHorses.length) {
      root.innerHTML =
        '<div class="card">' +
          '<h2 class="card-title">🏇 厩舎（お任せ調教・レース相談）</h2>' +
          '<p class="card-sub" style="margin-top:8px;">現在入厩している馬はいません。2歳になった馬を「牧場」画面から入厩させると、ここから厩務員のコメントや調教師のレース提案を確認できます。</p>' +
        '</div>' +
        renderMessagesCard(st);
      return;
    }

    if (!activeHorses.some(function (h) { return h.id === selectedHorseId; })) {
      selectedHorseId = activeHorses[0].id;
    }
    var horse = activeHorses.find(function (h) { return h.id === selectedHorseId; });
    var trainer = K.getById('trainers', horse.trainerId);
    var jockey = K.getById('jockeys', horse.jockeyId) || K.getRegistry('jockeys')[0];
    var plannedRace = horse.plannedRaceId ? K.getById('races', horse.plannedRaceId) : null;
    var comments = Tr.getGroomComments(horse);
    var compat = Jk.evaluateBuffReceptivity(horse, jockey);

    // 3カ月以上の間隔チェック（数値は出さず「休み明け」として通知）
    var layoffNote = (horse.lastRaceMonthIndex !== null && (st.monthIndex - horse.lastRaceMonthIndex) >= 3)
      ? '<span style="color:var(--gold);font-weight:700;">※ 休み明け（鉄砲得意な騎手だと安心）</span>' : '';

    var tabsHtml = activeHorses.map(function (h) {
      return '<button class="btn btn-sm ' + (h.id === horse.id ? 'btn-primary' : 'btn-surface') + '" data-shorse="' + h.id + '">' + h.name + '（' + h.age + '歳）</button>';
    }).join('');

    var jockeyOpts = K.getRegistry('jockeys').map(function (j) {
      return '<option value="' + j.id + '"' + (j.id === jockey.id ? ' selected' : '') + '>' + j.name + '（' + j.specialty + '）</option>';
    }).join('');

    var raceOpts = K.getRegistry('races').map(function (r) {
      return '<option value="' + r.id + '"' + (plannedRace && r.id === plannedRace.id ? ' selected' : '') + '>' +
        r.month + '月 ' + r.name + '（' + r.courseName + '）</option>';
    }).join('');

    root.innerHTML =
      '<div class="card">' +
        '<div class="card-header"><h2 class="card-title">🏇 厩舎（お任せ調教）</h2><div class="btn-row">' + tabsHtml + '</div></div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:18px;align-items:start;">' +
          // 左：3D/SVGビジュアル＋厩務員コメント
          '<div>' +
            '<div id="stable-3d-stage" style="width:100%;height:220px;border-radius:14px;background:var(--bg-surface-2);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;overflow:hidden;"></div>' +
            '<div style="margin-top:12px;padding:14px;border-radius:12px;background:var(--bg-surface-2);border:1px solid var(--border);">' +
              '<div style="font-size:12px;font-weight:800;color:var(--accent-text);margin-bottom:6px;">💬 厩務員のコメント（素質・状態の見立て）</div>' +
              comments.map(function (c) { return '<p style="margin:0 0 6px;font-size:13px;">「' + c + '」</p>'; }).join('') +
              layoffNote +
            '</div>' +
          '</div>' +

          // 右：調教師・騎手・レース提案
          '<div style="display:flex;flex-direction:column;gap:14px;">' +
            '<div style="padding:14px;border-radius:12px;background:var(--bg-surface-2);border:1px solid var(--border);">' +
              '<div class="card-sub">担当調教師（調教はお任せ）</div>' +
              '<div style="font-size:15px;font-weight:800;margin-top:2px;">' + (trainer ? trainer.name : '-') + '</div>' +
              '<div class="card-sub" style="margin-top:4px;">方針：' + (trainer ? trainer.typeLabel : '-') + '</div>' +
            '</div>' +

            '<div style="padding:14px;border-radius:12px;background:var(--bg-surface-2);border:1px solid var(--border);">' +
              '<div class="card-sub">騎乗予定の騎手</div>' +
              '<select id="sel-stable-jockey" class="input" style="margin-top:6px;">' + jockeyOpts + '</select>' +
              '<div class="card-sub" style="margin-top:8px;">馬との相性（バフ受け皿）：<strong style="color:var(--turf);">' + compat.label + '</strong></div>' +
            '</div>' +

            '<div style="padding:14px;border-radius:12px;background:var(--bg-surface-2);border:1px solid var(--border);">' +
              '<div class="card-sub">次走予定（調教師からの提案）</div>' +
              '<div style="font-size:15px;font-weight:800;margin:4px 0 10px;">' + (plannedRace ? (plannedRace.month + '月 ' + plannedRace.name) : '休養・調整中') + '</div>' +
              '<div class="form-group">' +
                '<label class="form-label">希望レースを調教師に伝える</label>' +
                '<div style="display:flex;gap:8px;">' +
                  '<select id="sel-desired-race" class="input" style="flex:1;min-height:38px;font-size:12px;">' + raceOpts + '</select>' +
                  '<button id="btn-request-race" class="btn btn-primary btn-sm">希望を伝える</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      renderMessagesCard(st);

    mountStableVisual(horse, jockey);

    root.querySelectorAll('[data-shorse]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedHorseId = btn.getAttribute('data-shorse');
        renderStableView();
      });
    });

    var jSel = root.querySelector('#sel-stable-jockey');
    if (jSel) {
      jSel.addEventListener('change', function (e) {
        horse.jockeyId = e.target.value;
        K.saveGame();
        renderStableView();
      });
    }

    var reqBtn = root.querySelector('#btn-request-race');
    if (reqBtn) {
      reqBtn.addEventListener('click', function () {
        var rId = root.querySelector('#sel-desired-race').value;
        var res = Tr.requestDesiredRace(horse.id, rId);
        K.toast(res.message);
        renderStableView();
      });
    }
  }

  function renderMessagesCard(st) {
    var msgs = (st.trainerMessages || []).slice(0, 6);
    var rows = msgs.map(function (m) {
      return '<div style="padding:10px 12px;border-radius:10px;background:var(--bg-surface-2);border:1px solid var(--border);margin-bottom:8px;">' +
        '<div style="font-size:11px;color:var(--text-muted);font-weight:700;">' + m.dateLabel + ' ／ ' + m.from + '</div>' +
        '<div style="font-size:13px;margin-top:2px;">' + m.text + '</div>' +
      '</div>';
    }).join('');
    return '<div class="card"><h3 class="card-title" style="margin-bottom:12px;">📩 調教師・牧場からの連絡</h3>' + (rows || '<div class="card-sub">連絡はまだありません。</div>') + '</div>';
  }

  function mountStableVisual(horse, jockey) {
    if (previewAnimId) cancelAnimationFrame(previewAnimId);
    var box = document.getElementById('stable-3d-stage');
    if (!box) return;

    if (typeof window.THREE === 'undefined') {
      box.innerHTML = VF.renderHorseThumbnailSVG(horse);
      return;
    }

    var w = box.clientWidth || 320;
    var h = box.clientHeight || 220;
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 60);
    camera.position.set(3.6, 2.2, 4.0);
    camera.lookAt(0, 1.45, 0);

    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    box.innerHTML = '';
    box.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xf8fbff, 0x4b7f52, 1.0));
    var sun = new THREE.DirectionalLight(0xfff7e2, 1.1);
    sun.position.set(5, 8, 6);
    scene.add(sun);

    var rig = VF.create3DHorse(THREE, horse, jockey);
    scene.add(rig.root);

    var clock = new THREE.Clock();
    function loop() {
      if (!document.body.contains(renderer.domElement)) return;
      previewAnimId = requestAnimationFrame(loop);
      var t = clock.getElapsedTime();
      rig.root.rotation.y = t * 0.35;
      VF.animate3DHorse(rig, t, 'walk');
      renderer.render(scene, camera);
    }
    loop();
  }

  K.on('viewChanged', function (p) { if (p.view === 'stable') renderStableView(); });
  K.on('monthChanged', function () {
    if (document.getElementById('view-stable').classList.contains('active')) renderStableView();
  });

  global.StableView = { render: renderStableView };
})(window);
