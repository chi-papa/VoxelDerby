(function (global) {
  'use strict';

  var K = global.VoxelDerbyKernel;

  // 共通の簡易ボクセル配置ヘルパー
  function makeHelpers(THREE, scene) {
    var boxGeo = new THREE.BoxGeometry(1, 1, 1);
    var cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
    var coneGeo = new THREE.ConeGeometry(0.5, 1, 12);
    var matCache = {};

    function mat(hex, basic) {
      var key = (basic ? 'B_' : 'L_') + hex;
      if (!matCache[key]) {
        matCache[key] = basic
          ? new THREE.MeshBasicMaterial({ color: hex })
          : new THREE.MeshLambertMaterial({ color: hex });
      }
      return matCache[key];
    }

    function box(x, y, z, sx, sy, sz, hex, rotY, basic) {
      var m = new THREE.Mesh(boxGeo, mat(hex, basic));
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      if (rotY) m.rotation.y = rotY;
      scene.add(m);
      return m;
    }

    function cyl(x, y, z, rx, h, rz, hex, basic) {
      var m = new THREE.Mesh(cylGeo, mat(hex, basic));
      m.position.set(x, y, z);
      m.scale.set(rx * 2, h, rz * 2);
      scene.add(m);
      return m;
    }

    function cone(x, y, z, rx, h, rz, hex) {
      var m = new THREE.Mesh(coneGeo, mat(hex, false));
      m.position.set(x, y, z);
      m.scale.set(rx * 2, h, rz * 2);
      scene.add(m);
      return m;
    }

    // 北側（カメラの奥側）に配置する共通グランドスタンド
    function addNorthStand(centerX, zPos, length, accentHex, darkMode) {
      var baseCol = darkMode ? 0x1e293b : 0xf8fafc;
      var roofCol = darkMode ? 0x334155 : 0xffffff;
      for (var t = 0; t < 5; t++) {
        box(centerX, 2.5 + t * 2.8, zPos - t * 3.8, length, 2.4, 3.8, baseCol);
      }
      box(centerX, 21.5, zPos - 9, length + 10, 1.8, 24, roofCol);
      box(centerX, 20.4, zPos + 2.8, length + 10, 0.8, 0.8, accentHex || 0x15803d, 0, darkMode);
    }

    return { box: box, cyl: cyl, cone: cone, addNorthStand: addNorthStand };
  }

  // =========================================================================
  // 1. 東京競馬場（府中の直線・富士山・大欅）
  // =========================================================================
  K.register('courses', {
    id: 'tokyo',
    name: '東京競馬場',
    shape: 'oval',
    straightLen: 520,
    radius: 145,
    halfWidth: 16,
    skyColor: 0x6ebef7,
    groundColor: 0x4ca64a,
    surfaceVisual: 'turf',
    evalElevation: function (sRaw, perim) {
      var s = ((sRaw % perim) + perim) % perim;
      if (s > 120 && s < 280) return 3.4 * (0.5 - 0.5 * Math.cos(Math.PI * (s - 120) / 160));
      if (s >= 280 && s < 520) return 3.4;
      return 0;
    },
    buildScenery: function (THREE, scene) {
      var h = makeHelpers(THREE, scene);
      h.addNorthStand(40, -185, 340, 0x15803d, false);
      // 遠景の富士山（北西）
      for (var i = 0; i < 6; i++) {
        var f = i / 6;
        h.box(-750, i * 32 + 16, -650, 420 * (1 - f * 0.8), 34, 420 * (1 - f * 0.8), i >= 4 ? 0xf8fafc : 0x567ba6);
      }
      // 3コーナー内側の「大欅」
      h.box(-220, 7, 65, 6, 14, 6, 0x5c3a21);
      h.box(-220, 18, 65, 24, 10, 24, 0x166534);
      // 内馬場の池
      h.cyl(20, 0.1, 10, 55, 0.15, 34, 0x38bdf8, true);
    }
  });

  // =========================================================================
  // 2. 阪神競馬場（仁川の急坂・六甲山＆甲山・桜並木）
  // =========================================================================
  K.register('courses', {
    id: 'hanshin',
    name: '阪神競馬場',
    shape: 'oval',
    straightLen: 470,
    radius: 145,
    halfWidth: 15,
    skyColor: 0x72c4f8,
    groundColor: 0x52a84b,
    surfaceVisual: 'turf',
    evalElevation: function (sRaw, perim) {
      var s = ((sRaw % perim) + perim) % perim;
      // ゴール前急坂 (+6.2m)
      if (s > 220 && s < 370) return 6.2 * (0.5 - 0.5 * Math.cos(Math.PI * (s - 220) / 150));
      if (s >= 370 && s < 470) return 6.2;
      return 0;
    },
    buildScenery: function (THREE, scene) {
      var h = makeHelpers(THREE, scene);
      h.addNorthStand(30, -185, 320, 0xf472b6, false);
      // 甲山（丸いドーム型のシルエット）
      h.cyl(90, 45, -480, 110, 90, 90, 0x3b7a47);
      h.cyl(90, 95, -480, 62, 32, 52, 0x4c9458);
      // 桜並木
      for (var i = -240; i <= 260; i += 48) {
        h.box(i, 3, -225, 1.5, 6, 1.5, 0x5c3a21);
        h.box(i, 8, -225, 7, 5, 7, 0xffb3d9);
      }
      // 内馬場セントウル噴水
      h.cyl(-20, 0.1, 10, 42, 0.15, 30, 0x38bdf8, true);
      h.box(-20, 5, 10, 5, 10, 5, 0xfacc15);
    }
  });

  // =========================================================================
  // 3. 京都競馬場（3角「淀の坂」・紅葉・五重塔・白鳥の池）
  // =========================================================================
  K.register('courses', {
    id: 'kyoto',
    name: '京都競馬場',
    shape: 'oval',
    straightLen: 420,
    radius: 135,
    halfWidth: 14,
    skyColor: 0x6ab9f5,
    groundColor: 0x56a34a,
    surfaceVisual: 'turf',
    evalElevation: function (sRaw, perim) {
      var s = ((sRaw % perim) + perim) % perim;
      // 3コーナーの淀の坂 (+7.5m) → 最終直線は完全平坦
      if (s > perim * 0.62 && s < perim * 0.80) {
        return 7.5 * (0.5 - 0.5 * Math.cos(Math.PI * (s - perim * 0.62) / (perim * 0.18)));
      }
      if (s >= perim * 0.80 && s < perim * 0.96) {
        return 7.5 * (0.5 + 0.5 * Math.cos(Math.PI * (s - perim * 0.80) / (perim * 0.16)));
      }
      return 0;
    },
    buildScenery: function (THREE, scene) {
      var h = makeHelpers(THREE, scene);
      h.addNorthStand(20, -175, 310, 0x581c87, false);
      // 遠景の五重塔
      for (var f = 0; f < 5; f++) {
        h.box(460, 10 + f * 10, -320, 14 - f, 6, 14 - f, 0x991b1b);
        h.box(460, 14 + f * 10, -320, 22 - f * 1.5, 2.2, 22 - f * 1.5, 0x334155);
      }
      // 白鳥の池＆紅葉
      h.cyl(-10, 0.1, 8, 68, 0.15, 42, 0x2596be, true);
      var autCols = [0xdc2626, 0xea580c, 0xf59e0b];
      for (var a = 0; a < 10; a++) {
        var ang = (a / 10) * Math.PI * 2;
        h.box(Math.cos(ang) * 90, 5, Math.sin(ang) * 55, 6, 5, 6, autCols[a % 3]);
      }
    }
  });

  // =========================================================================
  // 4. 小倉競馬場（真夏の小倉・北九州モノレール・ひまわり畑）
  // =========================================================================
  K.register('courses', {
    id: 'kokura',
    name: '小倉競馬場',
    shape: 'oval',
    straightLen: 340,
    radius: 125,
    halfWidth: 14,
    skyColor: 0x48b2f8,
    groundColor: 0x4cb04c,
    surfaceVisual: 'turf',
    evalElevation: function (sRaw, perim) {
      var s = ((sRaw % perim) + perim) % perim;
      // 2角頂上 (+5.5m) から連続下り
      if (s > 300 && s < 650) return 5.5 * (0.5 - 0.5 * Math.cos(Math.PI * (s - 300) / 350));
      if (s >= 650 && s < perim * 0.92) return 5.5 * (0.5 + 0.5 * Math.cos(Math.PI * (s - 650) / (perim * 0.92 - 650)));
      return 0;
    },
    buildScenery: function (THREE, scene) {
      var h = makeHelpers(THREE, scene);
      h.addNorthStand(10, -162, 260, 0x0284c7, false);
      // 北九州モノレール高架＆列車
      h.box(0, 24, -215, 900, 2.4, 6, 0xcbd5e1);
      var train = new THREE.Group();
      for (var c = 0; c < 4; c++) {
        var car = new THREE.Mesh(new THREE.BoxGeometry(14, 4.5, 4), new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
        car.position.set(c * 15, 27.5, -215);
        train.add(car);
      }
      scene.add(train);
      // 内馬場のひまわり畑
      h.box(55, 0.4, 15, 34, 0.8, 22, 0xfacc15);
      return { train: train };
    },
    updateScenery: function (refs, dt, elapsed) {
      if (refs && refs.train) refs.train.position.x = -380 + ((elapsed * 32) % 760);
    }
  });

  // =========================================================================
  // 5. 中山競馬場（ゴール前急坂・内馬場障害イメージ）
  // =========================================================================
  K.register('courses', {
    id: 'nakayama',
    name: '中山競馬場',
    shape: 'oval',
    straightLen: 330,
    radius: 120,
    halfWidth: 14,
    skyColor: 0x87c7f5,
    groundColor: 0x4ca64a,
    surfaceVisual: 'turf',
    evalElevation: function (sRaw, perim) {
      var s = ((sRaw % perim) + perim) % perim;
      if (s > 140 && s < 270) return 5.3 * (0.5 - 0.5 * Math.cos(Math.PI * (s - 140) / 130));
      if (s >= 270 && s < 350) return 5.3;
      return 0;
    },
    buildScenery: function (THREE, scene) {
      var h = makeHelpers(THREE, scene);
      h.addNorthStand(20, -160, 260, 0x15803d, false);
      // 内馬場の障害大竹柵・大生垣
      h.box(-40, 1.5, -20, 16, 3, 2.5, 0xa16207, 0.5);
      h.box(40, 1.5, 20, 16, 3, 3, 0x166534, 0.5);
    }
  });

  // =========================================================================
  // 6. 大井競馬場（トゥインクルナイター・白砂ダート・メガイルミ）
  // =========================================================================
  K.register('courses', {
    id: 'ooi',
    name: '大井競馬場',
    shape: 'oval',
    straightLen: 420,
    radius: 112,
    halfWidth: 14,
    skyColor: 0x071024,
    groundColor: 0x13241c,
    surfaceVisual: 'dirt',
    evalElevation: function () { return 0; },
    buildScenery: function (THREE, scene) {
      var h = makeHelpers(THREE, scene);
      h.addNorthStand(20, -155, 310, 0xfacc15, true);
      // ナイター照明塔
      [[-150, -145], [0, -145], [150, -145], [-150, 145], [150, 145]].forEach(function (p) {
        h.box(p[0], 20, p[1], 2, 40, 2, 0x64748b);
        h.box(p[0], 41, p[1], 12, 4, 2, 0xfff8e0, 0, true);
      });
      // 内馬場メガイルミ
      h.cyl(-20, 0.2, 10, 40, 0.2, 26, 0x0c2d52, true);
      h.box(30, 3.5, 12, 6, 6, 6, 0xfde047, 0, true); // カボチャ馬車
    }
  });

  // =========================================================================
  // 7. オリジナル：メルヘン直線1200m（おとぎの城・風車・虹）
  // =========================================================================
  K.register('courses', {
    id: 'marchen',
    name: 'メルヘン直線1200m',
    shape: 'straight',
    straightLen: 1200,
    radius: 100,
    halfWidth: 16,
    skyColor: 0xc2e6ff,
    groundColor: 0x9be89d,
    surfaceVisual: 'turf',
    evalElevation: function () { return 0; },
    buildScenery: function (THREE, scene) {
      var h = makeHelpers(THREE, scene);
      // きのこハウス群（北側）
      [120, 260, 420].forEach(function (x, i) {
        h.cyl(x, 3.5, -40, 4, 7, 4, 0xfffbeb);
        h.cone(x, 9, -40, 7, 5, 7, i % 2 === 0 ? 0xf43f5e : 0xf472b6);
      });
      // ゴール奥のおとぎの城
      h.box(1160, 14, -78, 42, 28, 22, 0xfffbeb);
      h.cone(1160, 36, -78, 12, 18, 12, 0x7dd3fc);
      h.cone(1140, 30, -74, 8, 14, 8, 0xf472b6);
      h.cone(1180, 30, -74, 8, 14, 8, 0xf472b6);
    }
  });

  // =========================================================================
  // 8. オリジナル：競輪バンクGP（最大33度カント・打鐘ブース）
  // =========================================================================
  K.register('courses', {
    id: 'keirin_bank',
    name: '競輪バンクGP',
    shape: 'oval',
    straightLen: 120,
    radius: 56,
    halfWidth: 12,
    maxBankRad: 0.55, // 31〜33度カント
    skyColor: 0x6eb8eb,
    groundColor: 0x69b85b,
    surfaceVisual: 'bank',
    evalElevation: function () { return 0; },
    buildScenery: function (THREE, scene) {
      var h = makeHelpers(THREE, scene);
      h.addNorthStand(0, -90, 130, 0x0284c7, false);
      // 打鐘ブース
      h.box(-20, 5, -8, 5, 10, 5, 0x334155);
      var bell = h.box(-20, 12, -8, 2.5, 2.5, 2.5, 0xfacc15, 0, true);
      return { bell: bell };
    },
    updateScenery: function (refs, dt, elapsed) {
      if (refs && refs.bell) refs.bell.rotation.z = Math.sin(elapsed * 12) * 0.5;
    }
  });

  // =========================================================================
  // 9. オリジナル：天空のアルプス林道（海・灯台・高原）
  // =========================================================================
  K.register('courses', {
    id: 'alpine_skyline',
    name: '天空のアルプス林道',
    shape: 'oval',
    straightLen: 460,
    radius: 140,
    halfWidth: 15,
    skyColor: 0x6eb8eb,
    groundColor: 0x0b63a8, // 周囲は海
    surfaceVisual: 'dirt',
    evalElevation: function (sRaw, perim) {
      return 18 + Math.sin((sRaw / perim) * Math.PI * 2) * 10;
    },
    buildScenery: function (THREE, scene) {
      var h = makeHelpers(THREE, scene);
      // 高原の鏡池
      h.cyl(0, 14, 0, 55, 0.4, 40, 0x38bdf8, true);
      // 岬の灯台
      for (var i = 0; i < 6; i++) {
        h.box(320, 4 + i * 5, -240, 7, 5, 7, i % 2 === 0 ? 0xffffff : 0xdc2626);
      }
      h.box(320, 35, -240, 5, 4, 5, 0xfef08a, 0, true);
    }
  });

  // =========================================================================
  // 10. オリジナル：夕焼けのイタリア絶景（夕陽・カラフルな街並み）
  // =========================================================================
  K.register('courses', {
    id: 'tramonto',
    name: '夕焼けのイタリア絶景',
    shape: 'oval',
    straightLen: 440,
    radius: 130,
    halfWidth: 14,
    skyColor: 0xd98a7c,
    groundColor: 0x26486b,
    surfaceVisual: 'dirt',
    evalElevation: function (sRaw, perim) {
      return 8 + Math.sin((sRaw / perim) * Math.PI * 2) * 6;
    },
    buildScenery: function (THREE, scene) {
      var h = makeHelpers(THREE, scene);
      var cols = [0xd9534f, 0xe89b3c, 0xf6c95e, 0x8cc9a8, 0xd46a43];
      for (var i = -180; i <= 180; i += 36) {
        h.box(i, 12, -175, 20, 22, 16, cols[Math.abs(i) % cols.length]);
      }
      // ブラーノ島の傾いた鐘楼
      var tower = h.box(0, 26, 10, 10, 48, 10, 0xb44c33);
      tower.rotation.z = 0.08;
    }
  });

  // =========================================================================
  // 11. オリジナル：山岳激坂オーバル（登りゴール・アルプス連峰）
  // =========================================================================
  K.register('courses', {
    id: 'alpine_peak',
    name: '山岳激坂オーバル',
    shape: 'oval',
    straightLen: 260,
    radius: 90,
    halfWidth: 15,
    skyColor: 0x79c4ff,
    groundColor: 0x5da949,
    surfaceVisual: 'turf',
    evalElevation: function (sRaw, perim) {
      var s = ((sRaw % perim) + perim) % perim;
      // ゴールへ向けて最大+24mの激坂登り
      if (s < 240) return 24 * (0.5 - 0.5 * Math.cos(Math.PI * s / 240));
      return 24 * (0.5 + 0.5 * Math.cos(Math.PI * (s - 240) / (perim - 240)));
    },
    buildScenery: function (THREE, scene) {
      var h = makeHelpers(THREE, scene);
      // 遠景の雪山連峰
      [[-240, -240, 110], [0, -280, 140], [240, -240, 115]].forEach(function (p) {
        h.cone(p[0], p[2] * 0.5, p[1], 70, p[2], 70, 0x64748b);
        h.cone(p[0], p[2] * 0.85, p[1], 24, p[2] * 0.35, 24, 0xf8fafc);
      });
      // 内馬場のエメラルド湖
      h.cyl(0, 0.2, 0, 32, 0.2, 24, 0x14b8a6, true);
    }
  });
})(window);
