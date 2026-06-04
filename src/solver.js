import {
  TILE_TYPES,
  canAddTile,
  countTiles,
  drawRandomTiles,
  getCaishenCount,
  getCaishenInfo,
  isCaishen,
  isSuited,
  nextTile,
} from "./mahjong.js";

export function isWinningHand(hand, caishenInfo, options = {}) {
  if (hand.length % 3 !== 2) return false;
  const meldsNeeded = (hand.length - 2) / 3;
  return canFormStructure(getSolverState(hand, caishenInfo), meldsNeeded, true, options);
}

export function getListeningTiles(hand, caishenInfo) {
  if (hand.length !== 16) return [];
  return TILE_TYPES.filter((tile) => canAddTile(hand, tile, caishenInfo) && isWinningHand([...hand, tile], caishenInfo));
}

export function classifyWin(hand, winningTile, caishenInfo) {
  const labels = ["门清"];
  const nonCaishenTiles = hand.filter((tile) => !isCaishen(tile, caishenInfo));
  const suits = new Set(nonCaishenTiles.filter(isSuited).map((tile) => tile[1]));
  const hasHonors = nonCaishenTiles.some((tile) => !isSuited(tile));
  const caishenCount = getCaishenCount(hand, caishenInfo);

  if (nonCaishenTiles.length > 0 && suits.size === 1 && !hasHonors) labels.push("清一色");
  if (suits.size === 1 && hasHonors) labels.push("混一色");
  if (isWinningHand(hand, caishenInfo, { tripletsOnly: true })) labels.push("对对胡");
  if (caishenCount === 0) labels.push("硬牌");
  if (isCaishenHui(hand, caishenInfo)) labels.push("财神汇");

  return {
    tile: winningTile,
    labels,
  };
}

export function generateQuestion(rng = Math.random, maxAttempts = 10000) {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const caishenInfo = getCaishenInfo(rng);
    const hand = drawRandomTiles(16, caishenInfo, rng);
    if (hand.length !== 16) continue;
    const waits = getListeningTiles(hand, caishenInfo);
    if (waits.length > 0) {
      return {
        hand,
        caishenInfo,
        waits,
        winDetails: Object.fromEntries(waits.map((tile) => [tile, classifyWin([...hand, tile], tile, caishenInfo)])),
      };
    }
  }
  throw new Error("暂时没有生成出可听牌的题目，请再试一次。");
}

function getSolverState(hand, caishenInfo) {
  const counts = countTiles(hand);
  let wildcards = 0;
  for (const tile of caishenInfo.caishenTypes) {
    wildcards += counts[tile];
    counts[tile] = 0;
  }
  return { counts, wildcards };
}

function canFormStructure(state, meldsNeeded, needsPair, options = {}) {
  const memo = new Map();
  return search(state.counts, state.wildcards, meldsNeeded, needsPair, options, memo);
}

function search(counts, wildcards, meldsNeeded, needsPair, options, memo) {
  const key = makeMemoKey(counts, wildcards, meldsNeeded, needsPair);
  if (memo.has(key)) return memo.get(key);

  if (needsPair) {
    for (const tile of TILE_TYPES) {
      const have = counts[tile];
      const normalUsed = Math.min(have, 2);
      const neededWildcards = 2 - normalUsed;
      if (neededWildcards <= wildcards) {
        counts[tile] -= normalUsed;
        if (search(counts, wildcards - neededWildcards, meldsNeeded, false, options, memo)) {
          counts[tile] += normalUsed;
          memo.set(key, true);
          return true;
        }
        counts[tile] += normalUsed;
      }
    }

    if (wildcards >= 2 && search(counts, wildcards - 2, meldsNeeded, false, options, memo)) {
      memo.set(key, true);
      return true;
    }

    memo.set(key, false);
    return false;
  }

  if (meldsNeeded === 0) {
    const success = totalRemaining(counts) === 0;
    memo.set(key, success);
    return success;
  }

  const firstTile = TILE_TYPES.find((tile) => counts[tile] > 0);
  if (!firstTile) {
    const success = wildcards >= meldsNeeded * 3;
    memo.set(key, success);
    return success;
  }

  if (tryTriplet(counts, wildcards, firstTile, meldsNeeded, options, memo)) {
    memo.set(key, true);
    return true;
  }

  if (!options.tripletsOnly && trySequence(counts, wildcards, firstTile, meldsNeeded, options, memo)) {
    memo.set(key, true);
    return true;
  }

  memo.set(key, false);
  return false;
}

function tryTriplet(counts, wildcards, tile, meldsNeeded, options, memo) {
  const normalUsed = Math.min(counts[tile], 3);
  const neededWildcards = 3 - normalUsed;
  if (neededWildcards > wildcards) return false;
  counts[tile] -= normalUsed;
  const success = search(counts, wildcards - neededWildcards, meldsNeeded - 1, false, options, memo);
  counts[tile] += normalUsed;
  return success;
}

function trySequence(counts, wildcards, tile, meldsNeeded, options, memo) {
  if (!isSuited(tile)) return false;
  const second = nextTile(tile, 1);
  const third = nextTile(tile, 2);
  if (!second || !third || second[1] !== tile[1] || third[1] !== tile[1]) return false;

  const sequence = [tile, second, third];
  const used = [];
  let neededWildcards = 0;
  for (const sequenceTile of sequence) {
    if (counts[sequenceTile] > 0) {
      counts[sequenceTile] -= 1;
      used.push(sequenceTile);
    } else {
      neededWildcards += 1;
    }
  }

  const success = neededWildcards <= wildcards && search(counts, wildcards - neededWildcards, meldsNeeded - 1, false, options, memo);
  for (const usedTile of used) counts[usedTile] += 1;
  return success;
}

function isCaishenHui(hand, caishenInfo) {
  if (getCaishenCount(hand, caishenInfo) < 3) return false;
  const reducedHand = [...hand];
  let removed = 0;
  for (let index = reducedHand.length - 1; index >= 0 && removed < 3; index -= 1) {
    if (isCaishen(reducedHand[index], caishenInfo)) {
      reducedHand.splice(index, 1);
      removed += 1;
    }
  }
  return canFormStructure(getSolverState(reducedHand, caishenInfo), 4, true);
}

function totalRemaining(counts) {
  return TILE_TYPES.reduce((sum, tile) => sum + counts[tile], 0);
}

function makeMemoKey(counts, wildcards, meldsNeeded, needsPair) {
  return `${wildcards}|${meldsNeeded}|${needsPair ? 1 : 0}|${TILE_TYPES.map((tile) => counts[tile]).join("")}`;
}
