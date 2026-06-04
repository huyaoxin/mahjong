import {
  formatTileList,
  getCaishenCount,
  isCaishen,
  sortHandTiles,
  tileToFilename,
  tileToLabel,
  tileToShortLabel,
} from "./mahjong.js";
import { generateQuestion } from "./solver.js";
import "./tests.js";

const elements = {
  newQuestion: document.querySelector("#new-question"),
  caishenNote: document.querySelector("#caishen-note"),
  caishenTiles: document.querySelector("#caishen-tiles"),
  hand: document.querySelector("#hand"),
  waitCount: document.querySelector("#wait-count"),
  newQuestionBottom: document.querySelector("#new-question-bottom"),
  showAnswer: document.querySelector("#show-answer"),
  result: document.querySelector("#result"),
};

let state = {
  question: null,
  revealed: false,
};

function start() {
  elements.newQuestion.addEventListener("click", newQuestion);
  elements.newQuestionBottom.addEventListener("click", newQuestion);
  elements.showAnswer.addEventListener("click", showAnswer);
  newQuestion();
}

function newQuestion() {
  state = {
    question: generateQuestion(),
    revealed: false,
  };
  render();
}

function showAnswer() {
  state.revealed = true;
  render();
}

function render() {
  renderCaishen();
  renderHand();
  renderResult();
}

function renderCaishen() {
  const { caishenInfo } = state.question;
  elements.caishenTiles.replaceChildren(...caishenInfo.indicators.map((tile) => createTile(tile, { caishen: true })));
  const typeText = caishenInfo.caishenTypes.map(tileToLabel).join("、");
  elements.caishenNote.textContent = `财神：${typeText}。本题最多可出现 ${caishenInfo.maxCaishenCount} 张财神。`;
}

function renderHand() {
  const { hand, caishenInfo, waits } = state.question;
  elements.waitCount.textContent = state.revealed ? `${waits.length} 门` : "?";
  elements.waitCount.classList.toggle("hidden-score", !state.revealed);
  elements.hand.replaceChildren(
    ...sortHandTiles(hand, caishenInfo).map((tile) => createTile(tile, { caishen: isCaishen(tile, caishenInfo) })),
  );
}

function renderResult() {
  const { waits, winDetails, caishenInfo, hand } = state.question;

  if (!state.revealed) {
    elements.result.innerHTML = `
      <div class="status-title">请先自己算</div>
      <div class="status-text">本题手牌中有 ${getCaishenCount(hand, caishenInfo)} 张财神。想好后点“查看听牌”。</div>
    `;
    return;
  }

  elements.result.innerHTML = `
    <div class="status-title">听牌：${formatTileList(waits)}</div>
    ${renderWinDetails(waits, winDetails)}
  `;
}

function renderLine(label, tiles) {
  if (!tiles.length) return `<p><strong>${label}：</strong>无</p>`;
  const imgs = tiles.map((tile) => `<img class="win-tile-img inline" src="${tileToFilename(tile)}" alt="${tileToLabel(tile)}" title="${tileToLabel(tile)}">`).join("");
  return `<p><strong>${label}：</strong><span class="tile-inline-row">${imgs}</span></p>`;
}

function renderWinDetails(waits, winDetails) {
  const items = waits.map((tile) => {
    const labels = winDetails[tile].labels.join("、");
    return `<li><img class="win-tile-img" src="${tileToFilename(tile)}" alt="${tileToLabel(tile)}" title="${tileToLabel(tile)}"><small>${labels}</small></li>`;
  });
  return `<ul class="win-list">${items.join("")}</ul>`;
}

function createTile(tile, options = {}) {
  const element = document.createElement(options.button ? "button" : "span");
  element.className = "tile";
  element.title = tileToShortLabel(tile);
  if (options.button) element.type = "button";
  if (options.selected) element.classList.add("selected");
  if (options.caishen) element.classList.add("caishen");

  const img = document.createElement("img");
  img.src = tileToFilename(tile);
  img.alt = tileToLabel(tile);
  img.draggable = false;
  element.append(img);

  return element;
}

start();
