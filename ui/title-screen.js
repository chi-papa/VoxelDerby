(function (global) {
  'use strict';

  var K = global.VoxelDerbyKernel;
  var T = global.TimeEngine;

  // =========================================================================
  // 1. World Map + Voxel Horses Forming "VOXEL DERBY" (High-DPI 2D Canvas)
  // =========================================================================
  var animId = null;
  var titleActive = true;

  // 5x5 Pixel Bitmap Font for "VOXEL" & "DERBY"
  var FONT = {
    V: ['10001','10001','10001','01010','00100'],
    O: ['01110','10001','10001','10001','01110'],
    X: ['10001','01010','00100','01010','10001'],
    E: ['11111','10000','11110','10000','11111'],
    L: ['10000','10000','10000','10000','11111'],
    D: ['11110','10001','10001','10001','11110'],
    R: ['11110','10001','11110','10100','10010'],
    B: ['11110','10001','11110','10001','11110'],
    Y: ['10001','01010','00100','00100','00100']
  };

  // Stylized Dot World Map Blocks (normalized x, y, w, h)
  var CONTINENTS = [
    [0.08, 0.22, 0.16, 0.22], [0.14, 0.44, 0.08, 0.10], // North America
    [0.21, 0.54, 0.09, 0.26],                           // South America
    [0.44, 0.20, 0.14, 0.16],                           // Europe
    [0.45, 0.38, 0.14, 0.28],                           // Africa
    [0.58, 0.18, 0.26, 0.26], [0.74, 0.44, 0.08, 0.10], // Asia + Japan
    [0.77, 0.62, 0.11, 0.14]                            // Australia
  ];

  var HORSE_COATS = ['#a65b31', '#f8fafc', '#262932', '#d99b43', '#cbd5e1', '#7c3716', '#f472b6'];

  function startTitleCanvas() {
    var canvas = document.getElementById('title-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var horses = [];
    var w = 0, h = 0, dpr = 1;

    function buildTargets() {
      horses = [];
      var line1 = 'VOXEL';
      var line2 = 'DERBY';

      // スマホ縦画面でも絶対に左右・上下にはみ出さないセルサイズ計算
      var totalCols = 29; // 5文字 × 6 - 1
      var maxCellW = Math.floor((w * 0.86) / totalCols);
      var maxCellH = Math.floor((h * 0.32) / 12);
      var cell = Math.max(5, Math.min(16, maxCellW, maxCellH));

      // 上部バッジのすぐ下〜画面中央より上に綺麗に収める
      var blockHeight = cell * 11.4;
      var topY = Math.max(56, (h * 0.48 - blockHeight) * 0.5 + 24);

      function addLine(str, yBase) {
        var startX = (w - totalCols * cell) * 0.5;
        for (var ci = 0; ci < str.length; ci++) {
          var bmp = FONT[str[ci]];
          for (var r = 0; r < 5; r++) {
            for (var c = 0; c < 5; c++) {
              if (bmp[r][c] === '1') {
                var tx = startX + (ci * 6 + c) * cell;
                var ty = yBase + r * cell;
                horses.push({
                  x: -30 - Math.random() * w * 0.6,
                  y: ty + (Math.random() - 0.5) * 60,
                  tx: tx,
                  ty: ty,
                  size: cell,
                  coat: HORSE_COATS[(ci + r + c) % HORSE_COATS.length],
                  phase: Math.random() * Math.PI * 2
                });
              }
            }
          }
        }
      }

      addLine(line1, topY);
      addLine(line2, topY + cell * 6.4);
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth || window.innerWidth;
      h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildTargets();
    }

    window.addEventListener('resize', resize);
    resize();

    function drawMiniVoxelHorse(x, y, s, coat, t, phase) {
      var bob = Math.sin(t * 10 + phase) * 1.4;
      // Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(x, y + s * 0.82, s * 0.9, s * 0.22);
      // Body
      ctx.fillStyle = coat;
      ctx.fillRect(x + s * 0.08, y + s * 0.22 + bob, s * 0.78, s * 0.48);
      // Head
      ctx.fillRect(x + s * 0.62, y + bob, s * 0.32, s * 0.32);
      // Legs
      ctx.fillRect(x + s * 0.14, y + s * 0.66 + bob, s * 0.16, s * 0.24);
      ctx.fillRect(x + s * 0.64, y + s * 0.66 + bob, s * 0.16, s * 0.24);
      // Highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(x + s * 0.12, y + s * 0.24 + bob, s * 0.68, s * 0.12);
    }

    var startTs = performance.now();
    function frame(now) {
      if (!titleActive) return;
      animId = requestAnimationFrame(frame);
      var t = (now - startTs) / 1000;

      // Deep Ocean Background
      var bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#0b1426');
      bgGrad.addColorStop(1, '#12263f');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle Latitude/Longitude Grid
      ctx.strokeStyle = 'rgba(79, 140, 255, 0.09)';
      ctx.lineWidth = 1;
      for (var gx = 0; gx < w; gx += 48) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (var gy = 0; gy < h; gy += 48) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      // Voxel World Map Continents
      ctx.fillStyle = 'rgba(52, 179, 122, 0.18)';
      ctx.strokeStyle = 'rgba(52, 179, 122, 0.35)';
      CONTINENTS.forEach(function (c) {
        var rx = c[0] * w, ry = c[1] * h, rw = c[2] * w, rh = c[3] * h;
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeRect(rx, ry, rw, rh);
      });

      // Voxel Horses Galloping into "VOXEL DERBY" Formation
      for (var i = 0; i < horses.length; i++) {
        var hs = horses[i];
        hs.x += (hs.tx - hs.x) * 0.08;
        hs.y += (hs.ty - hs.y) * 0.08;
        drawMiniVoxelHorse(hs.x, hs.y, hs.size, hs.coat, t, hs.phase);
      }
    }
    animId = requestAnimationFrame(frame);
  }

  // =========================================================================
  // 2. Shell Navigation & HUD Sync
  // =========================================================================
  var activeView = 'farm';

  function switchView(viewId) {
    activeView = viewId;
    document.querySelectorAll('.view-pane').forEach(function (el) {
      el.classList.toggle('active', el.id === 'view-' + viewId);
    });
    document.querySelectorAll('.nav-item').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-view') === viewId);
    });
    K.emit('viewChanged', { view: viewId });
  }

  function renderPlaceholderViews() {
    var st = K.getState();
    if (!st) return;

    var farmEl = document.getElementById('view-farm');
    if (!farmEl.dataset.mountedByPlugin) {
      var horseCards = st.ownedHorses.map(function (h) {
        return '<div class="card">' +
          '<div class="card-header"><h3 class="card-title">' + h.name + '</h3><span class="card-sub">' + h.age + '歳・' + (h.sex === 'male' ? '牡' : '牝') + '</span></div>' +
          '<div class="card-sub">毛色：' + h.coat + ' ／ 柄：' + h.pattern + '</div>' +
          '<p style="font-size:12.5px;color:var(--text-muted);margin:10px 0 0;">' + (h.memo || '') + '</p>' +
          '</div>';
      }).join('');
      farmEl.innerHTML =
        '<div class="card"><div class="card-header"><h2 class="card-title">🏡 ' + st.farmName + '（牧場ホーム）</h2><span class="card-sub">所有馬 ' + st.ownedHorses.length + '頭</span></div>' +
        '<p class="card-sub" style="margin:0;">4〜5月は種付けシーズン、7月は当歳馬セールが開催されます。</p></div>' +
        '<div class="grid-cards">' + horseCards + '</div>';
    }

    var stableEl = document.getElementById('view-stable');
    if (!stableEl.dataset.mountedByPlugin) {
      stableEl.innerHTML = '<div class="card"><h2 class="card-title">🏇 厩舎（2歳から入厩可能）</h2><p class="card-sub">入厩している馬はいません。</p></div>';
    }

    var raceEl = document.getElementById('view-race');
    if (!raceEl.dataset.mountedByPlugin) {
      raceEl.innerHTML = '<div class="card"><h2 class="card-title">🏁 レース＆パドック</h2><p class="card-sub">現役馬が入厩すると出走できます。</p></div>';
    }

    var pedEl = document.getElementById('view-pedigree');
    if (!pedEl.dataset.mountedByPlugin) {
      pedEl.innerHTML = '<div class="card"><h2 class="card-title">📜 血統・馬主プロフィール</h2>' +
        '<p class="card-sub">馬主：' + st.ownerName + ' ／ 牧場：' + st.farmName + '（馬主パラメータは内部保持済・数値非表示）</p></div>';
    }
  }

  function syncHeaderHUD() {
    var st = K.getState();
    if (!st) return;
    var season = T.getSeasonInfo(st.month);
    document.getElementById('hud-farm-name').textContent = st.farmName;
    document.getElementById('hud-date').textContent = st.year + '年 ' + st.month + '月（' + season.label + '）';
    document.getElementById('hud-funds').textContent = K.formatFunds(st.funds);
    document.getElementById('hud-g1-wins').textContent = st.g1Wins + '勝';
    document.getElementById('hud-goal-status').textContent = st.originalRaceWon ? '★ 達成済' : 'オリジナル制覇';

    // Seasonal Action Banner
    var banner = document.getElementById('season-banner');
    var bText = document.getElementById('season-banner-text');
    var bBtn = document.getElementById('season-banner-action');
    if (st.month === 4 || st.month === 5) {
      banner.classList.remove('hidden');
      bText.textContent = '🌸 ' + st.month + '月は種付けシーズンです。牧場で繁殖牝馬の配合を行えます。';
      bBtn.textContent = '牧場へ';
      bBtn.onclick = function () { switchView('farm'); };
    } else if (st.month === 7) {
      banner.classList.remove('hidden');
      bText.textContent = '🐴 7月限定「当歳馬（0歳）セール」が開催中です！';
      bBtn.textContent = 'セールを見る';
      bBtn.onclick = function () { switchView('farm'); };
    } else {
      banner.classList.add('hidden');
    }

    renderPlaceholderViews();
  }

  function enterGameShell() {
    titleActive = false;
    if (animId) cancelAnimationFrame(animId);
    document.getElementById('title-screen').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    syncHeaderHUD();
    switchView('farm');
  }

  function toggleTheme() {
    var root = document.documentElement;
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    K.toast(next === 'dark' ? 'ダークテーマに切り替えました' : 'アイボリー（ライト）に切り替えました');
  }

  // =========================================================================
  // 3. Event Bindings
  // =========================================================================
  document.addEventListener('DOMContentLoaded', function () {
    if (K.hasSaveData()) {
      document.getElementById('btn-continue').classList.remove('hidden');
    }
    startTitleCanvas();

    document.getElementById('btn-new-game').addEventListener('click', function () {
      document.getElementById('title-menu-box').classList.add('hidden');
      document.getElementById('title-setup-box').classList.remove('hidden');
    });
    document.getElementById('btn-setup-back').addEventListener('click', function () {
      document.getElementById('title-setup-box').classList.add('hidden');
      document.getElementById('title-menu-box').classList.remove('hidden');
    });
    document.getElementById('btn-setup-start').addEventListener('click', function () {
      var farm = document.getElementById('inp-farm-name').value.trim() || 'みどり牧場';
      var owner = document.getElementById('inp-owner-name').value.trim() || '新人オーナー';
      K.createNewGame(farm, owner);
      enterGameShell();
      K.toast('「' + farm + '」を開設しました！');
    });
    document.getElementById('btn-continue').addEventListener('click', function () {
      if (K.loadGame()) enterGameShell();
    });

    document.querySelectorAll('.nav-item').forEach(function (btn) {
      btn.addEventListener('click', function () { switchView(btn.getAttribute('data-view')); });
    });

    document.getElementById('btn-next-month').addEventListener('click', function () {
      T.advanceMonth();
      syncHeaderHUD();
    });

    // Settings & JSON Import/Export
    var modal = document.getElementById('modal-settings');
    document.getElementById('btn-settings').addEventListener('click', function () { modal.classList.remove('hidden'); });
    document.getElementById('btn-close-settings').addEventListener('click', function () { modal.classList.add('hidden'); });
    modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.add('hidden'); });

    document.getElementById('btn-theme-title').addEventListener('click', toggleTheme);
    document.getElementById('btn-theme-toggle').addEventListener('click', toggleTheme);
    document.getElementById('btn-save-now').addEventListener('click', function () {
      K.saveGame();
      K.toast('セーブしました');
    });
    document.getElementById('btn-export-json').addEventListener('click', function () { K.exportSaveJSON(); });

    var fileInput = document.getElementById('file-import-input');
    function openImport() { fileInput.value = ''; fileInput.click(); }
    document.getElementById('btn-import-title').addEventListener('click', openImport);
    document.getElementById('btn-import-json').addEventListener('click', openImport);
    fileInput.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          K.importSaveJSON(reader.result);
          modal.classList.add('hidden');
          enterGameShell();
          K.toast('JSONから復元しました');
        } catch (err) {
          K.toast('読込エラー：' + err.message);
        }
      };
      reader.readAsText(file);
    });

    document.getElementById('btn-back-title').addEventListener('click', function () {
      K.saveGame();
      modal.classList.add('hidden');
      document.getElementById('app-shell').classList.add('hidden');
      document.getElementById('title-screen').classList.remove('hidden');
      document.getElementById('title-setup-box').classList.add('hidden');
      document.getElementById('title-menu-box').classList.remove('hidden');
      document.getElementById('btn-continue').classList.remove('hidden');
      titleActive = true;
      startTitleCanvas();
    });

    K.on('monthChanged', syncHeaderHUD);
  });
})(window);
