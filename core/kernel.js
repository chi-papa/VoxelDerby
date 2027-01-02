(function (global) {
  'use strict';

  var listeners = {};
  var registries = {
    courses: {},
    races: {},
    horses: {},
    jockeys: {},
    trainers: {},
    scenes: {}
  };

  // セーブ対象となるゲーム進行状態
  var gameState = null;

  function on(event, fn) {
    if (!listeners[event]) listeners[event] = [];
    listeners[event].push(fn);
    return function () {
      listeners[event] = (listeners[event] || []).filter(function (f) { return f !== fn; });
    };
  }

  function emit(event, payload) {
    (listeners[event] || []).forEach(function (fn) {
      try { fn(payload); } catch (e) { console.error('[VoxelDerbyKernel]', e); }
    });
  }

  function register(type, item) {
    if (!registries[type] || !item || !item.id) {
      throw new Error('Invalid plugin registration: ' + type);
    }
    registries[type][item.id] = item;
    emit('pluginRegistered', { type: type, item: item });
    return item;
  }

  function getRegistry(type) {
    return Object.keys(registries[type] || {}).map(function (k) { return registries[type][k]; });
  }

  function getById(type, id) {
    return (registries[type] && registries[type][id]) || null;
  }

  // 初期馬主パラメータ生成（後続プラグインで回収。UIには数値非表示）
  function rollOwnerParams() {
    function r() { return 40 + Math.floor(Math.random() * 41); }
    return {
      luck: r(),
      community: r(),
      wealth: r(),
      fame: 10,
      reputation: r(),
      charisma: r()
    };
  }

  // 初期の低能力ランダム牝馬を生成
  function createStarterMare() {
    var cfg = global.GAME_BALANCE_CONFIG.stats.starterMareRange;
    function lowStat() { return cfg[0] + Math.floor(Math.random() * (cfg[1] - cfg[0] + 1)); }
    var coats = ['鹿毛', '黒鹿毛', '栗毛', '芦毛', '尾花栗毛', '河原毛'];
    var patterns = ['solid', 'dapple', 'tobiano', 'blaze', 'roan_frost', 'snowflake'];
    var names = ['ハルカゼノユメ', 'ワカバノツユ', 'ミドリノホシ', 'アオゾラノハナ', 'ソヨカゼヒメ'];

    return {
      id: 'mare_starter_' + Date.now(),
      name: names[Math.floor(Math.random() * names.length)],
      sex: 'female',
      role: 'broodmare',
      age: 4,
      coat: coats[Math.floor(Math.random() * coats.length)],
      pattern: patterns[Math.floor(Math.random() * patterns.length)],
      faceMark: 'stripe',
      legMark: 'hind_both',
      style: 'stalker',
      surface: 'turf',
      distance: 'mile',
      growthType: 'normal',
      sireId: 'm_m01',
      damId: 'm_f01',
      fatigue: 0,
      lastRaceMonthIndex: null,
      trainerId: null,
      pregnant: null,
      stats: {
        stamina: lowStat(),
        speed: lowStat(),
        burst: lowStat(),
        guts: lowStat(),
        temper: 55 + Math.floor(Math.random() * 25),
        growth: lowStat(),
        libido: 75 + Math.floor(Math.random() * 18)
      },
      memo: '牧場開設時に迎え入れた最初の繁殖牝馬。素質は控えめだが、血統次第で名馬を生む可能性を秘めている。'
    };
  }

  function createNewGame(farmName, ownerName) {
    var startCfg = global.GAME_BALANCE_CONFIG.start;
    var starterMare = createStarterMare();
    gameState = {
      version: 1,
      farmName: farmName || 'みどり牧場',
      ownerName: ownerName || '新人オーナー',
      year: startCfg.year,
      month: startCfg.month,
      monthIndex: 0,
      funds: startCfg.initialFunds,
      g1Wins: 0,
      originalRaceWon: false,
      ownerParams: rollOwnerParams(),
      ownedHorses: [starterMare],
      soldOutStallions: [],
      foalMarket: [],
      trainerMessages: [
        {
          id: 'msg_welcome',
          dateLabel: startCfg.year + '年4月',
          from: '牧場スタッフ',
          text: '牧場開設おめでとうございます！まずは4〜5月の間に繁殖牝馬の種付けを検討しましょう。7月には当歳馬の市場も開かれます。'
        }
      ]
    };
    saveGame();
    emit('gameStarted', gameState);
    return gameState;
  }

  function saveGame() {
    if (!gameState) return false;
    try {
      localStorage.setItem(global.GAME_BALANCE_CONFIG.storageKey, JSON.stringify(gameState));
      emit('gameSaved', gameState);
      return true;
    } catch (e) {
      console.error('Save failed:', e);
      return false;
    }
  }

  function loadGame() {
    try {
      var raw = localStorage.getItem(global.GAME_BALANCE_CONFIG.storageKey);
      if (!raw) return null;
      gameState = JSON.parse(raw);
      emit('gameLoaded', gameState);
      return gameState;
    } catch (e) {
      return null;
    }
  }

  function hasSaveData() {
    return !!localStorage.getItem(global.GAME_BALANCE_CONFIG.storageKey);
  }

  function exportSaveJSON() {
    if (!gameState) return;
    var blob = new Blob([JSON.stringify(gameState, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'voxelderby_' + gameState.year + '_' + gameState.month + '.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  function importSaveJSON(jsonText) {
    var parsed = JSON.parse(jsonText);
    if (!parsed || !parsed.farmName || !Array.isArray(parsed.ownedHorses)) {
      throw new Error('セーブデータの形式が正しくありません。');
    }
    gameState = parsed;
    saveGame();
    emit('gameLoaded', gameState);
    return gameState;
  }

  function formatFunds(manYen) {
    var oku = Math.floor(manYen / 10000);
    var rem = manYen % 10000;
    if (oku > 0) return oku + '億' + rem.toLocaleString() + '万円';
    return rem.toLocaleString() + '万円';
  }

  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  global.VoxelDerbyKernel = {
    on: on,
    emit: emit,
    register: register,
    getRegistry: getRegistry,
    getById: getById,
    createNewGame: createNewGame,
    saveGame: saveGame,
    loadGame: loadGame,
    hasSaveData: hasSaveData,
    exportSaveJSON: exportSaveJSON,
    importSaveJSON: importSaveJSON,
    getState: function () { return gameState; },
    formatFunds: formatFunds,
    toast: toast
  };
})(window);
