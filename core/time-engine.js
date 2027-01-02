(function (global) {
  'use strict';

  var K = global.VoxelDerbyKernel;

  function getSeasonInfo(month) {
    if (month >= 3 && month <= 5) return { key: 'spring', label: '春' };
    if (month >= 6 && month <= 8) return { key: 'summer', label: '夏' };
    if (month >= 9 && month <= 11) return { key: 'autumn', label: '秋' };
    return { key: 'winter', label: '冬' };
  }

  function advanceMonth() {
    var st = K.getState();
    if (!st) return;

    st.month += 1;
    st.monthIndex += 1;

    // 年越し：実競馬と同じく1月に全馬+1歳
    if (st.month > 12) {
      st.month = 1;
      st.year += 1;
      st.ownedHorses.forEach(function (h) {
        h.age += 1;
      });
      st.soldOutStallions = [];
      K.emit('yearChanged', { year: st.year, state: st });
    }

    // 疲労の自然回復（牧場・厩舎共通）
    st.ownedHorses.forEach(function (h) {
      if (typeof h.fatigue === 'number' && h.fatigue > 0) {
        h.fatigue = Math.max(0, h.fatigue - 18);
      }
    });

    // 季節イベント発火
    if (st.month === 4) {
      K.emit('breedingSeasonOpened', { year: st.year, month: st.month });
    } else if (st.month === 7) {
      K.emit('foalSaleOpened', { year: st.year, month: st.month });
    }

    K.saveGame();
    K.emit('monthChanged', { year: st.year, month: st.month, season: getSeasonInfo(st.month) });
  }

  global.TimeEngine = {
    getSeasonInfo: getSeasonInfo,
    advanceMonth: advanceMonth
  };
})(window);
