(function (global) {
  'use strict';

  var COAT_PALETTE = {
    '鹿毛':        { body: '#8d4b24', mane: '#1b1614', legs: '#1f1815', pat: '#f8fafc' },
    '黒鹿毛':      { body: '#4a2819', mane: '#14100e', legs: '#171210', pat: '#f8fafc' },
    '青鹿毛':      { body: '#2e201b', mane: '#110e0d', legs: '#14100f', pat: '#f8fafc' },
    '青毛':        { body: '#1e1f24', mane: '#0e0f12', legs: '#141519', pat: '#f8fafc' },
    '栗毛':        { body: '#b35927', mane: '#7c3716', legs: '#9c4c20', pat: '#fff7ed' },
    '栃栗毛':      { body: '#6b331b', mane: '#3d1c0e', legs: '#522614', pat: '#fef3c7' },
    '尾花栗毛':    { body: '#c47431', mane: '#f5e6c4', legs: '#b36629', pat: '#fffbeb' },
    '芦毛':        { body: '#cfd5dc', mane: '#949ca8', legs: '#aeb6c2', pat: '#64748b' },
    '白毛':        { body: '#f8fafc', mane: '#e2e8f0', legs: '#f1f5f9', pat: '#334155' },
    '黒芦毛':      { body: '#646d7a', mane: '#2b303a', legs: '#434b57', pat: '#e2e8f0' },
    '紅芦毛':      { body: '#b89b9a', mane: '#785e60', legs: '#8c7273', pat: '#fff1f2' },
    '月毛':        { body: '#dbb15c', mane: '#fbf6e8', legs: '#cca04b', pat: '#fffbeb' },
    '河原毛':      { body: '#cca266', mane: '#1c1815', legs: '#261f1a', pat: '#292524' },
    '佐目毛':      { body: '#f5ebd1', mane: '#fffdf7', legs: '#efe3c6', pat: '#b45309' },
    '薄墨毛':      { body: '#7c7872', mane: '#21201e', legs: '#2b2926', pat: '#1f2937' },
    '銀栗毛':      { body: '#6e5243', mane: '#e5e7eb', legs: '#543f34', pat: '#e2e8f0' },
    'シャンパン':  { body: '#d9c298', mane: '#c4ab7e', legs: '#bfa77e', pat: '#ffffff' },
    '粕毛':        { body: '#b87668', mane: '#69342a', legs: '#8c483b', pat: '#fff1f2' },
    '桜白毛':      { body: '#fce7f3', mane: '#fbcfe8', legs: '#fce7f3', pat: '#ec4899' },
    '翡翠アッシュ':{ body: '#6fa394', mane: '#253d37', legs: '#43695f', pat: '#ecfdf5' },
    '群青ナイト':  { body: '#1e2952', mane: '#0b1024', legs: '#141c3b', pat: '#facc15' },
    '黄金ソレイユ':{ body: '#eab308', mane: '#fef08a', legs: '#ca8a04', pat: '#ffffff' },
    'ローズブロンズ':{ body: '#9d535c', mane: '#3b191e', legs: '#6b333a', pat: '#fde68a' },
    'ラベンダー':  { body: '#a799c9', mane: '#4d4166', legs: '#756894', pat: '#faf5ff' }
  };

  var PATTERN_LABELS = {
    solid: '無地', dapple: '連銭ダップル', tobiano: 'トビアーノ', overo: 'オベロ',
    blanket: 'ブランケット', leopard: 'レオパード', roan_frost: '粕毛フロスト',
    dun_primitive: '鰻線＆脚縞', snowflake: 'スノーフレーク', brindle: '虎毛',
    cow_patch: '牛柄パッチ', half_bicolor: 'バイカラー', lightning: '稲妻',
    stardust: '星屑', sakura_petals: '桜吹雪', checker_flank: 'チェッカー'
  };

  function getPalette(coatName) {
    return COAT_PALETTE[coatName] || COAT_PALETTE['鹿毛'];
  }

  // 一覧カード用の超軽量ボクセル馬SVGサムネイル（24毛色×16柄対応）
  function renderHorseThumbnailSVG(horse) {
    var pal = getPalette(horse.coat);
    var pat = horse.pattern || 'solid';
    var patSvg = '';

    if (pat === 'dapple' || pat === 'leopard' || pat === 'stardust' || pat === 'snowflake') {
      patSvg = '<rect x="30" y="34" width="6" height="6" fill="' + pal.pat + '"/>' +
               '<rect x="44" y="42" width="6" height="6" fill="' + pal.pat + '"/>' +
               '<rect x="58" y="35" width="6" height="6" fill="' + pal.pat + '"/>';
    } else if (pat === 'tobiano' || pat === 'cow_patch' || pat === 'overo') {
      patSvg = '<rect x="32" y="30" width="16" height="18" fill="' + pal.pat + '"/>' +
               '<rect x="56" y="32" width="12" height="14" fill="' + pal.pat + '"/>';
    } else if (pat === 'blanket' || pat === 'half_bicolor') {
      patSvg = '<rect x="24" y="30" width="24" height="22" fill="' + pal.pat + '"/>';
    } else if (pat === 'lightning') {
      patSvg = '<polygon points="28,44 44,36 42,42 62,34 46,46 48,40" fill="' + pal.pat + '"/>';
    } else if (pat === 'sakura_petals') {
      patSvg = '<circle cx="34" cy="38" r="3" fill="#f472b6"/><circle cx="48" cy="43" r="2.5" fill="#f472b6"/><circle cx="60" cy="36" r="3" fill="#f472b6"/>';
    } else if (pat === 'brindle' || pat === 'dun_primitive') {
      patSvg = '<rect x="32" y="30" width="3" height="22" fill="' + pal.pat + '"/>' +
               '<rect x="44" y="30" width="3" height="22" fill="' + pal.pat + '"/>' +
               '<rect x="56" y="30" width="3" height="22" fill="' + pal.pat + '"/>';
    } else if (pat === 'checker_flank') {
      patSvg = '<rect x="26" y="32" width="6" height="6" fill="' + pal.pat + '"/><rect x="38" y="32" width="6" height="6" fill="' + pal.pat + '"/>' +
               '<rect x="32" y="38" width="6" height="6" fill="' + pal.pat + '"/><rect x="26" y="44" width="6" height="6" fill="' + pal.pat + '"/>';
    }

    var faceWhite = (horse.faceMark === 'blaze' || horse.faceMark === 'stripe' || horse.faceMark === 'bald_face')
      ? '<rect x="78" y="18" width="6" height="10" fill="#ffffff"/>' : '';

    return '<svg viewBox="0 0 100 76" width="84" height="64" style="display:block;flex-shrink:0;">' +
      '<rect x="14" y="34" width="10" height="22" rx="2" fill="' + pal.mane + '"/>' +
      '<rect x="24" y="30" width="46" height="22" rx="3" fill="' + pal.body + '"/>' +
      patSvg +
      '<rect x="62" y="14" width="14" height="24" rx="2" fill="' + pal.body + '"/>' +
      '<rect x="58" y="14" width="5" height="20" fill="' + pal.mane + '"/>' +
      '<rect x="70" y="12" width="18" height="14" rx="2" fill="' + pal.body + '"/>' +
      faceWhite +
      '<rect x="76" y="17" width="3" height="3" fill="#111827"/>' +
      '<rect x="28" y="50" width="7" height="20" fill="' + pal.legs + '"/>' +
      '<rect x="39" y="50" width="7" height="20" fill="' + pal.legs + '"/>' +
      '<rect x="56" y="50" width="7" height="20" fill="' + pal.legs + '"/>' +
      '<rect x="65" y="50" width="7" height="20" fill="' + pal.legs + '"/>' +
    '</svg>';
  }

  // Three.js 3Dボクセル馬ビルダー（厩舎・パドック・レース共通）
  var sharedBox = null;
  var matCache = {};

  function getBox(THREE) {
    if (!sharedBox) sharedBox = new THREE.BoxGeometry(1, 1, 1);
    return sharedBox;
  }

  function getMat(THREE, hex) {
    if (!matCache[hex]) matCache[hex] = new THREE.MeshLambertMaterial({ color: hex });
    return matCache[hex];
  }

  function addVox(THREE, parent, x, y, z, sx, sy, sz, hex, rx) {
    var m = new THREE.Mesh(getBox(THREE), getMat(THREE, hex));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    if (rx) m.rotation.x = rx;
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function create3DHorse(THREE, horse, jockey) {
    var pal = getPalette(horse.coat);
    var root = new THREE.Group();
    var bodyGroup = new THREE.Group();
    bodyGroup.position.y = 1.4;
    root.add(bodyGroup);

    // Body
    addVox(THREE, bodyGroup, 0, 0.04, 0.62, 0.86, 0.86, 0.82, pal.body);
    addVox(THREE, bodyGroup, 0, 0.0, 0.0, 0.82, 0.82, 0.96, pal.body);
    addVox(THREE, bodyGroup, 0, 0.06, -0.64, 0.88, 0.88, 0.84, pal.body);

    // Pattern Overlay
    var pat = horse.pattern || 'solid';
    if (pat !== 'solid') {
      [-0.44, 0.44].forEach(function (sx) {
        if (pat === 'tobiano' || pat === 'cow_patch' || pat === 'overo') {
          addVox(THREE, bodyGroup, sx, 0.08, 0.32, 0.06, 0.56, 0.52, pal.pat);
          addVox(THREE, bodyGroup, sx, 0.02, -0.52, 0.06, 0.48, 0.48, pal.pat);
        } else if (pat === 'blanket' || pat === 'half_bicolor') {
          addVox(THREE, bodyGroup, sx, 0.06, -0.56, 0.06, 0.72, 0.82, pal.pat);
        } else if (pat === 'lightning') {
          addVox(THREE, bodyGroup, sx, 0.2, 0.4, 0.06, 0.12, 0.45, pal.pat);
          addVox(THREE, bodyGroup, sx, 0.0, -0.1, 0.06, 0.12, 0.45, pal.pat);
          addVox(THREE, bodyGroup, sx, -0.12, -0.55, 0.06, 0.12, 0.45, pal.pat);
        } else {
          addVox(THREE, bodyGroup, sx, 0.16, 0.36, 0.06, 0.16, 0.16, pal.pat);
          addVox(THREE, bodyGroup, sx, -0.06, -0.08, 0.06, 0.16, 0.16, pal.pat);
          addVox(THREE, bodyGroup, sx, 0.14, -0.58, 0.06, 0.16, 0.16, pal.pat);
        }
      });
    }

    // Neck & Head
    var neckPivot = new THREE.Group();
    neckPivot.position.set(0, 0.28, 0.86);
    bodyGroup.add(neckPivot);
    addVox(THREE, neckPivot, 0, 0.36, 0.18, 0.46, 0.82, 0.52, pal.body, 0.34);
    addVox(THREE, neckPivot, 0, 0.44, -0.04, 0.16, 0.78, 0.22, pal.mane, 0.34);
    addVox(THREE, neckPivot, 0, 0.84, 0.56, 0.40, 0.40, 0.86, pal.body, 0.26);
    addVox(THREE, neckPivot, -0.14, 1.12, 0.36, 0.10, 0.24, 0.10, pal.body);
    addVox(THREE, neckPivot,  0.14, 1.12, 0.36, 0.10, 0.24, 0.10, pal.body);

    // Tail
    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.24, -1.04);
    bodyGroup.add(tailPivot);
    addVox(THREE, tailPivot, 0, -0.35, -0.14, 0.20, 0.82, 0.20, pal.mane, -0.3);

    // 4 Legs
    var legs = [
      { x: -0.30, z: 0.74 }, { x: 0.30, z: 0.74 },
      { x: -0.32, z: -0.74 }, { x: 0.32, z: -0.74 }
    ].map(function (ld) {
      var hip = new THREE.Group();
      hip.position.set(ld.x, -0.24, ld.z);
      bodyGroup.add(hip);
      addVox(THREE, hip, 0, -0.58, 0, 0.22, 1.16, 0.24, pal.legs);
      return hip;
    });

    // Optional Jockey
    if (jockey) {
      var silks = jockey.silks || { primary: '#1d4ed8', secondary: '#ffffff', sleeves: '#1d4ed8' };
      var jGrp = new THREE.Group();
      jGrp.position.set(0, 0.52, -0.02);
      bodyGroup.add(jGrp);
      addVox(THREE, jGrp, 0, 0.32, 0.08, 0.52, 0.62, 0.38, silks.primary, 0.45);
      addVox(THREE, jGrp, 0, 0.76, 0.28, 0.42, 0.40, 0.42, silks.secondary);
    }

    return { root: root, bodyGroup: bodyGroup, neckPivot: neckPivot, tailPivot: tailPivot, legs: legs };
  }

  function animate3DHorse(rig, t, gait) {
    if (!rig) return;
    if (gait === 'gallop') {
      var g = Math.sin(t * 15);
      rig.bodyGroup.position.y = 1.4 + Math.abs(g) * 0.22;
      rig.legs[0].rotation.x = g * 0.76;
      rig.legs[1].rotation.x = g * 0.62;
      rig.legs[2].rotation.x = -g * 0.76;
      rig.legs[3].rotation.x = -g * 0.62;
      rig.neckPivot.rotation.x = 0.16 + Math.sin(t * 15 - 0.5) * 0.16;
    } else {
      var w = t * 4.5;
      rig.bodyGroup.position.y = 1.4 + Math.abs(Math.sin(w)) * 0.04;
      rig.legs[0].rotation.x = Math.sin(w) * 0.32;
      rig.legs[3].rotation.x = Math.sin(w + Math.PI * 0.5) * 0.32;
      rig.legs[1].rotation.x = Math.sin(w + Math.PI) * 0.32;
      rig.legs[2].rotation.x = Math.sin(w + Math.PI * 1.5) * 0.32;
      rig.neckPivot.rotation.x = Math.sin(w * 2) * 0.06;
      rig.tailPivot.rotation.z = Math.sin(w) * 0.14;
    }
  }

  global.VoxelFactory = {
    COAT_PALETTE: COAT_PALETTE,
    PATTERN_LABELS: PATTERN_LABELS,
    getPalette: getPalette,
    renderHorseThumbnailSVG: renderHorseThumbnailSVG,
    create3DHorse: create3DHorse,
    animate3DHorse: animate3DHorse
  };
})(window);
