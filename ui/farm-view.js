(function (global) {
  'use strict';

  var K = global.VoxelDerbyKernel;
  var P = global.PedigreePlugin;
  var Tr = global.TrainerPlugin;
  var VF = global.VoxelFactory;

  var farmSubTab = 'horses'; // 'horses' | 'breeding' | 'sale'
  var selectedDamId = null;

  function renderFarmView() {
    var root = document.getElementById('view-farm');
    var st = K.getState();
    if (!root || !st) return;
    root.dataset.mountedByPlugin = 'true';

    var canBreed = (st.month === 4 || st.month === 5);
    var isSaleMonth = (st.month === 7);

    // 季節に応じたサブタブの自動切替サポート
    if (farmSubTab === 'sale' && !isSaleMonth) farmSubTab = 'horses';

    var mares = st.ownedHorses.filter(function (h) { return h.role === 'broodmare'; });
    var youngs = st.ownedHorses.filter(function (h) { return h.role === 'young'; });
    var actives = st.ownedHorses.filter(function (h) { return h.role === 'active'; });

    if (!selectedDamId && mares[0]) selectedDamId = mares[0].id;

    var html =
      '<div class="card">' +
        '<div class="card-header">' +
          '<div>' +
            '<h2 class="card-title">🏡 ' + st.farmName + '</h2>' +
            '<div class="card-sub">繁殖牝馬 ' + mares.length + '頭 ／ 育成・幼駒 ' + youngs.length + '頭 ／ 現役 ' + actives.length + '頭</div>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button class="btn btn-sm ' + (farmSubTab === 'horses' ? 'btn-primary' : 'btn-surface') + '" data-ftab="horses">所有馬一覧</button>' +
            '<button class="btn btn-sm ' + (farmSubTab === 'breeding' ? 'btn-primary' : 'btn-surface') + '" data-ftab="breeding">🌸 種付け' + (canBreed ? '（受付中）' : '（4〜5月）') + '</button>' +
            (isSaleMonth ? '<button class="btn btn-sm ' + (farmSubTab === 'sale' ? 'btn-primary' : 'btn-surface') + '" data-ftab="sale">🐴 7月 当歳馬セール</button>' : '') +
          '</div>' +
        '</div>' +
      '</div>';

    if (farmSubTab === 'horses') {
      html += renderOwnedHorsesSection(st);
    } else if (farmSubTab === 'breeding') {
      html += renderBreedingSection(st, mares, canBreed);
    } else if (farmSubTab === 'sale') {
      html += renderJulySaleSection(st);
    }

    root.innerHTML = html;
    bindFarmEvents(root);
  }

  function renderOwnedHorsesSection(st) {
    var trainers = Tr.getUnlockedTrainers();
    var cards = st.ownedHorses.map(function (h) {
      var patLbl = VF.PATTERN_LABELS[h.pattern] || '無地';
      var roleTag = h.role === 'broodmare' ? '繁殖牝馬' : (h.role === 'active' ? '入厩中' : (h.age >= 2 ? '入厩可能' : '牧場育成'));
      var pregText = h.pregnant ? ('<div style="margin-top:8px;font-size:12px;color:var(--turf);font-weight:700;">🌸 受胎中（父：' + h.pregnant.sireName + ' ／ 来年4月出産予定）</div>') : '';

      var enrollUI = '';
      if (h.role === 'young' && h.age >= 2) {
        var opts = trainers.map(function (t) { return '<option value="' + t.id + '">' + t.name + '（' + t.typeLabel + '）</option>'; }).join('');
        enrollUI =
          '<div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border);display:flex;gap:8px;flex-wrap:wrap;">' +
            '<select class="input" style="flex:1;min-height:36px;font-size:12px;" data-enroll-sel="' + h.id + '">' + opts + '</select>' +
            '<button class="btn btn-primary btn-sm" data-enroll-btn="' + h.id + '">入厩させる</button>' +
          '</div>';
      }

      return '<div class="card">' +
        '<div style="display:flex;gap:12px;align-items:center;">' +
          VF.renderHorseThumbnailSVG(h) +
          '<div style="min-width:0;flex:1;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
              '<strong style="font-size:15px;">' + h.name + '</strong>' +
              '<span class="kpi-pill" style="padding:2px 10px;font-size:11px;">' + roleTag + '</span>' +
            '</div>' +
            '<div class="card-sub" style="margin-top:2px;">' + h.age + '歳・' + (h.sex === 'male' ? '牡' : '牝') + ' ／ ' + h.coat + '（' + patLbl + '）</div>' +
          '</div>' +
        '</div>' +
        '<p style="font-size:12.5px;color:var(--text-muted);margin:10px 0 0;">' + (h.memo || '') + '</p>' +
        pregText +
        enrollUI +
      '</div>';
    }).join('');

    return '<div class="grid-cards">' + cards + '</div>';
  }

  function renderBreedingSection(st, mares, canBreed) {
    if (!mares.length) {
      return '<div class="card"><p class="card-sub">繁殖牝馬がいません。</p></div>';
    }
    var dam = mares.find(function (m) { return m.id === selectedDamId; }) || mares[0];
    var stallions = K.getRegistry('horses').filter(function (h) { return h.role === 'stallion'; });

    var damSelect = mares.map(function (m) {
      return '<option value="' + m.id + '"' + (m.id === dam.id ? ' selected' : '') + '>' +
        m.name + '（' + m.age + '歳・' + m.coat + (m.pregnant ? '・受胎済' : '') + '）</option>';
    }).join('');

    var stallionCards = stallions.map(function (s) {
      var soldOut = P.isSoldOut(s.id);
      var conc = P.evaluateConception(s, dam);
      var patLbl = VF.PATTERN_LABELS[s.pattern] || '無地';
      var disabled = !canBreed || soldOut || !!dam.pregnant || st.funds < s.rightsPrice;

      return '<div class="card" style="' + (soldOut ? 'opacity:0.55;' : '') + '">' +
        '<div style="display:flex;gap:12px;align-items:center;">' +
          VF.renderHorseThumbnailSVG(s) +
          '<div style="min-width:0;flex:1;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
              '<strong style="font-size:14px;">' + s.name + '</strong>' +
              (soldOut ? '<span style="color:var(--danger);font-size:11px;font-weight:800;">売り切れ</span>' : '<span style="color:var(--gold);font-size:12px;font-weight:800;">' + K.formatFunds(s.rightsPrice) + '</span>') +
            '</div>' +
            '<div class="card-sub">' + s.line + ' ／ ' + s.coat + '（' + patLbl + '）</div>' +
            '<div class="card-sub">受胎見込み：<strong>' + conc.label + '</strong></div>' +
          '</div>' +
        '</div>' +
        '<p style="font-size:12px;color:var(--text-muted);margin:8px 0 12px;">' + s.memo + '</p>' +
        '<button class="btn btn-sm ' + (disabled ? 'btn-surface' : 'btn-primary') + '" style="width:100%;" data-breed-sire="' + s.id + '" ' + (disabled ? 'disabled' : '') + '>' +
          (soldOut ? '今年度 満口（売り切れ）' : (dam.pregnant ? '受胎済み' : (canBreed ? 'この種牡馬と種付けする' : '4月〜5月のみ可能'))) +
        '</button>' +
      '</div>';
    }).join('');

    return '<div class="card">' +
      '<div class="form-group">' +
        '<label class="form-label">種付けする繁殖牝馬</label>' +
        '<select id="sel-breeding-dam" class="input">' + damSelect + '</select>' +
      '</div>' +
    '</div>' +
    '<div class="grid-cards">' + stallionCards + '</div>';
  }

  function renderJulySaleSection(st) {
    var list = st.foalMarket || [];
    if (!list.length) list = P.generateJulyFoalSale();

    var cards = list.map(function (f) {
      var patLbl = VF.PATTERN_LABELS[f.pattern] || '無地';
      var canBuy = !f.sold && st.funds >= f.price;
      return '<div class="card" style="' + (f.sold ? 'opacity:0.5;' : '') + '">' +
        '<div style="display:flex;gap:12px;align-items:center;">' +
          VF.renderHorseThumbnailSVG(f) +
          '<div style="min-width:0;flex:1;">' +
            '<strong style="font-size:14px;">' + f.name + '</strong>' +
            '<div class="card-sub">0歳・' + (f.sex === 'male' ? '牡' : '牝') + ' ／ ' + f.coat + '（' + patLbl + '）</div>' +
            '<div class="card-sub">父：' + f.sireName + '</div>' +
          '</div>' +
        '</div>' +
        '<p style="font-size:12px;color:var(--text-muted);margin:10px 0 12px;">' + f.memo + '</p>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
          '<strong style="color:var(--gold);font-size:14px;">' + K.formatFunds(f.price) + '</strong>' +
          '<button class="btn btn-sm ' + (canBuy ? 'btn-primary' : 'btn-surface') + '" data-buy-foal="' + f.id + '" ' + (canBuy ? '' : 'disabled') + '>' +
            (f.sold ? '購入済' : 'この当歳馬を購入') +
          '</button>' +
        '</div>' +
      '</div>';
    }).join('');

    return '<div class="card"><div class="card-sub">7月限定の当歳馬（0歳）セールです。血統と牧場スタッフの見立てから将来の名馬を見極めてください。</div></div>' +
      '<div class="grid-cards">' + cards + '</div>';
  }

  function bindFarmEvents(root) {
    root.querySelectorAll('[data-ftab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        farmSubTab = btn.getAttribute('data-ftab');
        renderFarmView();
      });
    });

    var damSel = root.querySelector('#sel-breeding-dam');
    if (damSel) {
      damSel.addEventListener('change', function (e) {
        selectedDamId = e.target.value;
        renderFarmView();
      });
    }

    root.querySelectorAll('[data-breed-sire]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = P.executeBreeding(selectedDamId, btn.getAttribute('data-breed-sire'));
        K.toast(res.message);
        K.emit('monthChanged', {}); // HUD資金同期
        renderFarmView();
      });
    });

    root.querySelectorAll('[data-buy-foal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = P.buySaleFoal(btn.getAttribute('data-buy-foal'));
        K.toast(res.message);
        K.emit('monthChanged', {});
        renderFarmView();
      });
    });

    root.querySelectorAll('[data-enroll-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var hid = btn.getAttribute('data-enroll-btn');
        var sel = root.querySelector('[data-enroll-sel="' + hid + '"]');
        var res = Tr.enrollHorse(hid, sel ? sel.value : 'tr_suzuki');
        K.toast(res.message);
        renderFarmView();
      });
    });
  }

  K.on('viewChanged', function (p) { if (p.view === 'farm') renderFarmView(); });
  K.on('monthChanged', renderFarmView);
  K.on('gameStarted', renderFarmView);
  K.on('gameLoaded', renderFarmView);

  global.FarmView = { render: renderFarmView };
})(window);
