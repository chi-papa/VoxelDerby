(function (global) {
  'use strict';

  // 障害物に邪魔されない「やや高めの斜め上」カメラ＆共通コースサンプラー
  function createCourseSampler(coursePlugin, raceDist) {
    var kind = (coursePlugin && coursePlugin.shape) || 'oval';
    var L = (coursePlugin && coursePlugin.straightLen) || 400;
    var R = (coursePlugin && coursePlugin.radius) || 120;
    var halfW = (coursePlugin && coursePlugin.halfWidth) || 14;
    var maxBank = (coursePlugin && coursePlugin.maxBankRad) || 0;
    var elevFn = (coursePlugin && coursePlugin.evalElevation) || function () { return 0; };

    var ARC = Math.PI * R;
    var PERIM = kind === 'straight' ? (raceDist + 200) : (2 * L + 2 * ARC);
    var S_FINISH = kind === 'straight' ? raceDist : (L * 0.78);
    var S_START = kind === 'straight' ? 0 : (((S_FINISH - raceDist) % PERIM) + PERIM) % PERIM;

    function sample(sRaw, lane) {
      var laneOff = lane || 0;
      var cx, cz, tx, tz, outX, outZ;
      var bank = 0;

      if (kind === 'straight') {
        cx = sRaw;
        cz = 0;
        tx = 1; tz = 0;
        outX = 0; outZ = -1; // North = Stand side, South (+Z) = Open camera side
      } else {
        var s = ((sRaw % PERIM) + PERIM) % PERIM;
        if (s < L) {
          cx = -L * 0.5 + s; cz = -R; tx = 1; tz = 0; outX = 0; outZ = -1;
        } else if (s < L + ARC) {
          var a1 = -Math.PI * 0.5 + (s - L) / R;
          cx = L * 0.5 + R * Math.cos(a1); cz = R * Math.sin(a1);
          tx = -Math.sin(a1); tz = Math.cos(a1);
          outX = Math.cos(a1); outZ = Math.sin(a1);
          if (maxBank > 0) bank = maxBank * Math.sin(Math.PI * ((s - L) / ARC));
        } else if (s < 2 * L + ARC) {
          cx = L * 0.5 - (s - L - ARC); cz = R; tx = -1; tz = 0; outX = 0; outZ = 1;
        } else {
          var a2 = Math.PI * 0.5 + (s - 2 * L - ARC) / R;
          cx = -L * 0.5 + R * Math.cos(a2); cz = R * Math.sin(a2);
          tx = -Math.sin(a2); tz = Math.cos(a2);
          outX = Math.cos(a2); outZ = Math.sin(a2);
          if (maxBank > 0) bank = maxBank * Math.sin(Math.PI * ((s - 2 * L - ARC) / ARC));
        }
      }

      var y = elevFn(sRaw, PERIM);
      var yNext = elevFn(sRaw + 1.0, PERIM);
      var slope = yNext - y;
      var bankLift = bank > 0 ? Math.sin(bank) * (laneOff + halfW) : 0;

      return {
        cx: cx, cy: y, cz: cz,
        x: cx + outX * laneOff,
        y: y + bankLift,
        z: cz + outZ * laneOff,
        tx: tx, ty: slope, tz: tz,
        outX: outX, outZ: outZ,
        inX: -outX, inZ: -outZ,
        slope: slope,
        bank: bank
      };
    }

    return {
      kind: kind,
      halfW: halfW,
      PERIM: PERIM,
      S_START: S_START,
      S_FINISH: S_FINISH,
      sample: sample
    };
  }

  // 共通トラックリボン＆白ラチ生成（DoubleSideで確実描画）
  function buildTrackRibbon(THREE, scene, sampler, surfaceType) {
    var segs = sampler.kind === 'straight' ? 80 : 180;
    var pos = [], idx = [];
    var hw = sampler.halfW;

    for (var i = 0; i <= segs; i++) {
      var s = (i / segs) * sampler.PERIM;
      var pIn = sampler.sample(s, -hw);
      var pOut = sampler.sample(s, hw);
      pos.push(pIn.x, pIn.y + 0.08, pIn.z, pOut.x, pOut.y + 0.08, pOut.z);
      if (i < segs) {
        var a = i * 2, b = a + 1, c = (i + 1) * 2, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();

    var col = surfaceType === 'dirt' ? 0xd9c29e : (surfaceType === 'bank' ? 0xcbd5e1 : 0x35b347);
    var mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide }));
    mesh.receiveShadow = true;
    scene.add(mesh);

    // ゴールライン
    var fp = sampler.sample(sampler.S_FINISH, 0);
    var gLine = new THREE.Mesh(
      new THREE.PlaneGeometry(hw * 2, 2.4),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
    );
    gLine.rotation.x = -Math.PI * 0.5;
    gLine.rotation.z = Math.atan2(fp.tx, fp.tz);
    gLine.position.set(fp.cx, fp.cy + 0.14, fp.cz);
    scene.add(gLine);
  }

  // 障害物のない「やや高めの斜め上」カメラ更新（CHASE DRONE / GOAL CAM / OVERVIEW）
  function updateRaceCamera(THREE, camera, sampler, leader, remMeters, mode, dt, smoothPos, smoothLook) {
    var focusS = sampler.S_START + leader.traveled;
    var fp = sampler.sample(focusS, 0);
    var goalP = sampler.sample(sampler.S_FINISH, 0);
    var alpha = 1 - Math.exp(-5.0 * dt);

    var targetPos = new THREE.Vector3();
    var targetLook = new THREE.Vector3();

    var useGoal = (mode === 'goal') || (mode === 'auto' && remMeters <= 180);

    if (mode === 'overview') {
      // 高めの斜め上俯瞰（コース全体と馬群を障害物ゼロで一望）
      targetPos.set(fp.cx + fp.inX * 75 - fp.tx * 55, fp.cy + 68, fp.cz + fp.inZ * 75 - fp.tz * 55);
      targetLook.set(fp.cx + fp.tx * 15, fp.cy + 2, fp.cz + fp.tz * 15);
    } else if (useGoal) {
      // GOAL CAM：ゴール先+28m、内馬場側+18m、やや高めの+15m斜め上から直線全体を見下ろす
      targetPos.set(
        goalP.cx + goalP.tx * 28 + goalP.inX * (sampler.halfW + 18),
        goalP.cy + 15.0,
        goalP.cz + goalP.tz * 28 + goalP.inZ * (sampler.halfW + 18)
      );
      targetLook.set(leader.meshRig.root.position.x, leader.meshRig.root.position.y + 2.0, leader.meshRig.root.position.z);
    } else {
      // CHASE DRONE：後方-24m、内馬場側+18m、やや高めの+22m斜め上（スタンドや外柵を完全回避）
      targetPos.set(
        fp.cx - fp.tx * 24 + fp.inX * (sampler.halfW + 18),
        fp.cy + 22.0,
        fp.cz - fp.tz * 24 + fp.inZ * (sampler.halfW + 18)
      );
      targetLook.set(
        fp.cx + fp.tx * 18,
        fp.cy + 2.0,
        fp.cz + fp.tz * 18
      );
    }

    smoothPos.lerp(targetPos, alpha);
    smoothLook.lerp(targetLook, alpha);
    camera.position.copy(smoothPos);
    camera.up.set(0, 1, 0);
    camera.lookAt(smoothLook);
    return useGoal ? 'GOAL CAM' : (mode === 'overview' ? 'OVERVIEW' : 'CHASE DRONE');
  }

  global.TrackEngine = {
    createCourseSampler: createCourseSampler,
    buildTrackRibbon: buildTrackRibbon,
    updateRaceCamera: updateRaceCamera
  };
})(window);
