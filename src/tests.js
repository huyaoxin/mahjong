import { getCaishenCount } from "./mahjong.js";
import { classifyWin, getListeningTiles, isWinningHand } from "./solver.js";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function normalCaishenInfo() {
  return {
    indicators: ["9m", "9p"],
    caishenTypes: ["9m", "9p"],
    maxCaishenCount: 6,
  };
}

function noCaishenInfo() {
  return {
    indicators: ["B", "B"],
    caishenTypes: ["B"],
    maxCaishenCount: 2,
  };
}

export function runTests() {
  const tests = [
    testBasicWin,
    testHonorSequenceRejected,
    testCaishenCompletesHand,
    testListeningTiles,
    testTripletsOnly,
    testCaishenHui,
  ];

  for (const test of tests) test();
  console.info(`通过 ${tests.length} 个测试`);
  return true;
}

function testBasicWin() {
  const hand = [
    "1m", "2m", "3m",
    "1p", "2p", "3p",
    "1s", "2s", "3s",
    "4m", "5m", "6m",
    "7p", "8p", "9p",
    "E", "E",
  ];
  assert(isWinningHand(hand, noCaishenInfo()), "普通 5 组 1 对应可胡");
  assert(classifyWin(hand, "E", noCaishenInfo()).labels.includes("硬牌"), "无财神应是硬牌");
}

function testHonorSequenceRejected() {
  const hand = [
    "E", "S", "W",
    "1m", "2m", "3m",
    "1p", "2p", "3p",
    "1s", "2s", "3s",
    "4m", "5m", "6m",
    "Z", "Z",
  ];
  assert(!isWinningHand(hand, noCaishenInfo()), "东南西不能按顺子胡");
}

function testCaishenCompletesHand() {
  const info = normalCaishenInfo();
  const hand = [
    "1m", "2m", "9m",
    "1p", "2p", "3p",
    "1s", "2s", "3s",
    "4m", "5m", "6m",
    "7p", "8p", "9p",
    "E", "E",
  ];
  assert(getCaishenCount(hand, info) === 2, "应识别两个财神");
  assert(isWinningHand(hand, info), "财神应可补牌胡");
}

function testListeningTiles() {
  const hand = [
    "1m", "2m", "3m",
    "1p", "2p", "3p",
    "1s", "2s", "3s",
    "4m", "5m", "6m",
    "7p", "8p", "9p",
    "E",
  ];
  const waits = getListeningTiles(hand, noCaishenInfo());
  assert(waits.includes("E"), "单东应听东做将");
}

function testTripletsOnly() {
  const hand = [
    "1m", "1m", "1m",
    "2p", "2p", "2p",
    "3s", "3s", "3s",
    "E", "E", "E",
    "Z", "Z", "Z",
    "5m", "5m",
  ];
  assert(classifyWin(hand, "5m", noCaishenInfo()).labels.includes("对对胡"), "全刻子应是对对胡");
}

function testCaishenHui() {
  const info = { indicators: ["9m", "8m"], caishenTypes: ["9m", "8m"], maxCaishenCount: 6 };
  const hand = [
    "9m", "9m", "9m",
    "1p", "2p", "3p",
    "1s", "2s", "3s",
    "4m", "5m", "6m",
    "7p", "8p", "9p",
    "E", "E",
  ];
  assert(classifyWin(hand, "E", info).labels.includes("财神汇"), "三财神独立成刻应是财神汇");
}

if (typeof window !== "undefined") {
  window.runTests = runTests;
}
