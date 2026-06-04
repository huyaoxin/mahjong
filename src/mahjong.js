export const SUITS = ["m", "p", "s"];
export const HONORS = ["E", "S", "W", "N", "Z", "F", "B"];
export const TILE_TYPES = [
  ...SUITS.flatMap((suit) => Array.from({ length: 9 }, (_, index) => `${index + 1}${suit}`)),
  ...HONORS,
];

const SUIT_NAMES = {
  m: "万",
  p: "筒",
  s: "条",
};

const NUMBER_NAMES = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
const DOT_LABELS = ["", "①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨"];
const HONOR_LABELS = {
  E: "东",
  S: "南",
  W: "西",
  N: "北",
  Z: "中",
  F: "发",
  B: "白",
};

const TILE_INDEX = new Map(TILE_TYPES.map((tile, index) => [tile, index]));

const TILE_FILENAMES = {
  E: "Ton", S: "Nan", W: "Shaa", N: "Pei",
  Z: "Chun", F: "MJlan", B: "MJbai",
};

export function tileToFilename(tile) {
  if (TILE_FILENAMES[tile]) return `./public/tiles/${TILE_FILENAMES[tile]}.svg`;
  const { rank, suit } = parseSuitedTile(tile);
  const prefix = suit === "m" ? "Man" : suit === "p" ? "Pin" : "Sou";
  return `./public/tiles/${prefix}${rank}.svg`;
}

export function tileToLabel(tile) {
  if (HONOR_LABELS[tile]) return HONOR_LABELS[tile];
  const { rank, suit } = parseSuitedTile(tile);
  if (suit === "p") return DOT_LABELS[rank];
  return `${NUMBER_NAMES[rank]}${SUIT_NAMES[suit]}`;
}

export function tileToShortLabel(tile) {
  if (HONOR_LABELS[tile]) return HONOR_LABELS[tile];
  const { rank, suit } = parseSuitedTile(tile);
  return `${rank}${SUIT_NAMES[suit]}`;
}

export function sortTiles(tiles) {
  return [...tiles].sort((a, b) => TILE_INDEX.get(a) - TILE_INDEX.get(b));
}

const HAND_SORT_ORDER = [
  ...["m", "s", "p"].flatMap((suit) => Array.from({ length: 9 }, (_, i) => `${i + 1}${suit}`)),
  ...HONORS,
];
const HAND_SORT_INDEX = new Map(HAND_SORT_ORDER.map((tile, i) => [tile, i]));

export function sortHandTiles(tiles, caishenInfo) {
  return [...tiles].sort((a, b) => {
    const ac = isCaishen(a, caishenInfo) ? 0 : 1;
    const bc = isCaishen(b, caishenInfo) ? 0 : 1;
    if (ac !== bc) return ac - bc;
    return HAND_SORT_INDEX.get(a) - HAND_SORT_INDEX.get(b);
  });
}

export function countTiles(tiles) {
  const counts = Object.fromEntries(TILE_TYPES.map((tile) => [tile, 0]));
  for (const tile of tiles) counts[tile] += 1;
  return counts;
}

export function isSuited(tile) {
  return /^[1-9][mps]$/.test(tile);
}

export function parseSuitedTile(tile) {
  return { rank: Number(tile[0]), suit: tile[1] };
}

export function nextTile(tile, offset) {
  if (!isSuited(tile)) return null;
  const { rank, suit } = parseSuitedTile(tile);
  const nextRank = rank + offset;
  if (nextRank < 1 || nextRank > 9) return null;
  return `${nextRank}${suit}`;
}

export function isCaishen(tile, caishenInfo) {
  return caishenInfo.caishenTypes.includes(tile);
}

export function getCaishenCount(tiles, caishenInfo) {
  return tiles.filter((tile) => isCaishen(tile, caishenInfo)).length;
}

export function getAvailableCounts(caishenInfo) {
  const counts = Object.fromEntries(TILE_TYPES.map((tile) => [tile, 4]));
  for (const indicator of caishenInfo.indicators) counts[indicator] -= 1;
  return counts;
}

export function canAddTile(tiles, tile, caishenInfo) {
  const handCounts = countTiles(tiles);
  const availableCounts = getAvailableCounts(caishenInfo);
  if (handCounts[tile] + 1 > availableCounts[tile]) return false;
  if (isCaishen(tile, caishenInfo)) {
    return getCaishenCount(tiles, caishenInfo) + 1 <= caishenInfo.maxCaishenCount;
  }
  return true;
}

export function randomTileType(rng = Math.random) {
  return TILE_TYPES[Math.floor(rng() * TILE_TYPES.length)];
}

export function getCaishenInfo(rng = Math.random) {
  const indicators = [randomTileType(rng), randomTileType(rng)];
  const caishenTypes = [...new Set(indicators)];
  return {
    indicators,
    caishenTypes,
    maxCaishenCount: indicators[0] === indicators[1] ? 2 : 6,
  };
}

export function buildWall(caishenInfo) {
  const availableCounts = getAvailableCounts(caishenInfo);
  return TILE_TYPES.flatMap((tile) => Array.from({ length: availableCounts[tile] }, () => tile));
}

export function drawRandomTiles(count, caishenInfo, rng = Math.random) {
  const wall = buildWall(caishenInfo);
  const hand = [];
  while (hand.length < count && wall.length > 0) {
    const index = Math.floor(rng() * wall.length);
    const [tile] = wall.splice(index, 1);
    if (isCaishen(tile, caishenInfo) && getCaishenCount(hand, caishenInfo) >= caishenInfo.maxCaishenCount) {
      continue;
    }
    hand.push(tile);
  }
  return sortTiles(hand);
}

export function formatTileList(tiles) {
  return tiles.map(tileToLabel).join("、");
}
