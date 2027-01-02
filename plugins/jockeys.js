(function (global) {
  'use strict';

  var K = global.VoxelDerbyKernel;

  // 騎手16名（鉄砲得意＝休み明けデバフ軽減、気性難得意＝掛かり抑制＆バフなど個性を付与）
  var JOCKEY_LIST = [
    { id: 'takahashi', name: '高橋 隼人', region: '美浦', style: 'front',   specialty: '大舞台・府中巧者',   skills: ['turf_ace'],         startBoost: 1.03, paceStability: 0.92, cornerEfficiency: 0.91, spurtPower: 1.05, calmControl: 0.89, staminaSave: 0.90, layoffGuard: 0.3, silks: { primary: '#1d4ed8', secondary: '#ffffff', sleeves: '#1d4ed8', pattern: 'stripes' } },
    { id: 'kazama',    name: '風間 駿',   region: '美浦', style: 'escape',  specialty: '逃げ・鉄砲得意',     skills: ['layoff_master'],    startBoost: 1.08, paceStability: 0.93, cornerEfficiency: 0.89, spurtPower: 1.01, calmControl: 0.84, staminaSave: 0.88, layoffGuard: 1.0, silks: { primary: '#ea580c', secondary: '#fef08a', sleeves: '#ea580c', pattern: 'diamond' } },
    { id: 'kisaragi',  name: '如月 怜',   region: '美浦', style: 'closer',  specialty: '直線一気',           skills: ['spurt_ace'],        startBoost: 0.98, paceStability: 0.87, cornerEfficiency: 0.86, spurtPower: 1.09, calmControl: 0.90, staminaSave: 0.89, layoffGuard: 0.2, silks: { primary: '#4c1d95', secondary: '#c4b5fd', sleeves: '#1e1b4b', pattern: 'sash' } },
    { id: 'morimoto',  name: '森本 颯太', region: '美浦', style: 'stalker', specialty: '若手・減量ダッシュ', skills: ['young_dash'],       startBoost: 1.04, paceStability: 0.77, cornerEfficiency: 0.80, spurtPower: 1.03, calmControl: 0.72, staminaSave: 0.78, layoffGuard: 0.2, silks: { primary: '#10b981', secondary: '#ffffff', sleeves: '#059669', pattern: 'solid' } },
    { id: 'kuroda',    name: '黒田 蓮',   region: '栗東', style: 'stalker', specialty: '精密ペース・気性難得意', skills: ['temper_master'], startBoost: 1.02, paceStability: 0.96, cornerEfficiency: 0.92, spurtPower: 1.04, calmControl: 0.96, staminaSave: 0.94, layoffGuard: 0.5, silks: { primary: '#1e3a5f', secondary: '#e5b84b', sleeves: '#1e3a5f', pattern: 'sash' } },
    { id: 'shindo',    name: '進藤 晴馬', region: '栗東', style: 'front',   specialty: '剛腕の追い出し',     skills: ['guts_push'],        startBoost: 1.03, paceStability: 0.89, cornerEfficiency: 0.90, spurtPower: 1.07, calmControl: 0.86, staminaSave: 0.91, layoffGuard: 0.4, silks: { primary: '#991b1b', secondary: '#f8fafc', sleeves: '#991b1b', pattern: 'chevron' } },
    { id: 'minase',    name: '水瀬 かのん',region: '栗東', style: 'escape', specialty: 'ロケットスタート',   skills: ['start_rocket'],     startBoost: 1.09, paceStability: 0.83, cornerEfficiency: 0.85, spurtPower: 1.00, calmControl: 0.86, staminaSave: 0.80, layoffGuard: 0.3, silks: { primary: '#0ea5e9', secondary: '#f472b6', sleeves: '#ffffff', pattern: 'stars' } },
    { id: 'takanashi', name: '高梨 剛',   region: '栗東', style: 'front',   specialty: '長距離・鉄砲得意',   skills: ['layoff_master'],    startBoost: 1.00, paceStability: 0.91, cornerEfficiency: 0.88, spurtPower: 1.02, calmControl: 0.93, staminaSave: 0.96, layoffGuard: 0.9, silks: { primary: '#14532d', secondary: '#facc15', sleeves: '#14532d', pattern: 'hoops' } },
    { id: 'oniwa',     name: '大庭 鉄雄', region: '地方', style: 'front',   specialty: 'ダートの鉄人',       skills: ['dirt_ace'],         startBoost: 1.03, paceStability: 0.91, cornerEfficiency: 0.94, spurtPower: 1.05, calmControl: 0.89, staminaSave: 0.90, layoffGuard: 0.5, silks: { primary: '#0f172a', secondary: '#f59e0b', sleeves: '#0f172a', pattern: 'stars' } },
    { id: 'sasaki',    name: '佐々木 浩二',region: '地方', style: 'escape', specialty: '小回り職人',         skills: ['corner_master'],    startBoost: 1.05, paceStability: 0.88, cornerEfficiency: 0.96, spurtPower: 1.01, calmControl: 0.88, staminaSave: 0.86, layoffGuard: 0.4, silks: { primary: '#b45309', secondary: '#fef3c7', sleeves: '#78350f', pattern: 'hoops' } },
    { id: 'yukimura',  name: '雪村 蒼',   region: '地方', style: 'stalker', specialty: '気性難マイスター',   skills: ['temper_master'],    startBoost: 1.01, paceStability: 0.86, cornerEfficiency: 0.87, spurtPower: 1.03, calmControl: 0.98, staminaSave: 0.87, layoffGuard: 0.4, silks: { primary: '#0284c7', secondary: '#e0f2fe', sleeves: '#0369a1', pattern: 'diamond' } },
    { id: 'gallagher', name: 'L. ギャラガー',region: '海外', style: 'stalker', specialty: '道悪・鉄砲得意',  skills: ['layoff_master'],    startBoost: 1.01, paceStability: 0.93, cornerEfficiency: 0.90, spurtPower: 1.08, calmControl: 0.91, staminaSave: 0.95, layoffGuard: 1.0, silks: { primary: '#166534', secondary: '#facc15', sleeves: '#14532d', pattern: 'chevron' } },
    { id: 'moreau',    name: 'C. モロー', region: '海外', style: 'front',   specialty: '精密ペースメーカー', skills: ['pace_master'],      startBoost: 1.04, paceStability: 0.96, cornerEfficiency: 0.93, spurtPower: 1.04, calmControl: 0.93, staminaSave: 0.91, layoffGuard: 0.6, silks: { primary: '#be123c', secondary: '#fda4af', sleeves: '#881337', pattern: 'sash' } },
    { id: 'vance',     name: 'M. ヴァンス',region: '海外', style: 'escape', specialty: 'ダート電撃戦',       skills: ['dirt_ace'],         startBoost: 1.07, paceStability: 0.88, cornerEfficiency: 0.89, spurtPower: 1.04, calmControl: 0.85, staminaSave: 0.88, layoffGuard: 0.5, silks: { primary: '#1e40af', secondary: '#ef4444', sleeves: '#ffffff', pattern: 'stripes' } },
    { id: 'sora',      name: '空木 翔',   region: 'オリジナル', style: 'stalker', specialty: 'オリジナル巧者', skills: ['original_ace'],    startBoost: 1.03, paceStability: 0.91, cornerEfficiency: 0.92, spurtPower: 1.06, calmControl: 0.90, staminaSave: 0.92, layoffGuard: 0.6, silks: { primary: '#0d9488', secondary: '#fde047', sleeves: '#115e59', pattern: 'stars' } },
    { id: 'hoshino',   name: '星野 ミライ',region: 'オリジナル', style: 'escape', specialty: '流星スタート',   skills: ['start_rocket'],     startBoost: 1.09, paceStability: 0.84, cornerEfficiency: 0.88, spurtPower: 1.03, calmControl: 0.84, staminaSave: 0.82, layoffGuard: 0.4, silks: { primary: '#7c3aed', secondary: '#f472b6', sleeves: '#6d28d9', pattern: 'diamond' } }
  ];

  JOCKEY_LIST.forEach(function (j) { K.register('jockeys', j); });

  // 騎手バフの「受け皿」計算：馬の素直さ（気性）× 騎手との脚質相性
  function evaluateBuffReceptivity(horse, jockey) {
    var obedience = Math.max(0.35, Math.min(1.0, (horse.stats.temper || 60) / 85));
    var styleMatch = (horse.style === jockey.style) ? 1.15 : 0.92;
    var temperBonus = (jockey.skills.indexOf('temper_master') !== -1 && horse.stats.temper < 65) ? 0.25 : 0;
    var receptivity = Math.min(1.25, obedience * styleMatch + temperBonus);
    var label = receptivity >= 1.05 ? '抜群の呼吸' : (receptivity >= 0.82 ? '良好な相性' : '少し折り合いに課題');
    return { receptivity: receptivity, label: label };
  }

  global.JockeyPlugin = {
    evaluateBuffReceptivity: evaluateBuffReceptivity
  };
})(window);
