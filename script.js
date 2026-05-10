const cells = Array.from(document.querySelectorAll(".cell"));
const statusText = document.querySelector("#statusText");
const turnBadge = document.querySelector("#turnBadge");
const newRoundButton = document.querySelector("#newRound");
const resetScoreButton = document.querySelector("#resetScore");
const modeButtons = Array.from(document.querySelectorAll(".mode-button"));
const scoreX = document.querySelector("#scoreX");
const scoreO = document.querySelector("#scoreO");
const scoreDraw = document.querySelector("#scoreDraw");

const wins = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

let board = Array(9).fill("");
let currentPlayer = "X";
let active = true;
let mode = "friend";
let scores = { X: 0, O: 0, draw: 0 };

function setStatus(message, badgeText = `${currentPlayer} Turn`) {
  statusText.textContent = message;
  turnBadge.textContent = badgeText;
  turnBadge.classList.toggle("o", currentPlayer === "O" && active);
  turnBadge.classList.toggle("done", !active);
}

function render() {
  cells.forEach((cell, index) => {
    const value = board[index];
    cell.textContent = value;
    cell.classList.toggle("x", value === "X");
    cell.classList.toggle("o", value === "O");
    cell.disabled = Boolean(value) || !active || (mode === "cpu" && currentPlayer === "O");
  });

  scoreX.textContent = scores.X;
  scoreO.textContent = scores.O;
  scoreDraw.textContent = scores.draw;
}

function findWinner() {
  for (const combo of wins) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { player: board[a], combo };
    }
  }

  return null;
}

function finishRound(winner) {
  active = false;

  if (winner) {
    scores[winner.player] += 1;
    winner.combo.forEach((index) => cells[index].classList.add("win"));
    setStatus(`Player ${winner.player} wins the round.`, `${winner.player} Wins`);
  } else {
    scores.draw += 1;
    setStatus("The board is full. This round is a draw.", "Draw");
  }

  render();
}

function switchPlayer() {
  currentPlayer = currentPlayer === "X" ? "O" : "X";
  const opponent = mode === "cpu" && currentPlayer === "O" ? "CPU is scanning the board." : `Player ${currentPlayer}, make your move.`;
  setStatus(opponent);
}

function playMove(index) {
  if (!active || board[index]) {
    return;
  }

  board[index] = currentPlayer;
  const winner = findWinner();

  if (winner) {
    finishRound(winner);
    return;
  }

  if (board.every(Boolean)) {
    finishRound(null);
    return;
  }

  switchPlayer();
  render();

  if (mode === "cpu" && currentPlayer === "O") {
    window.setTimeout(playCpuMove, 420);
  }
}

function getWinningMove(player) {
  for (const combo of wins) {
    const values = combo.map((index) => board[index]);
    const emptyIndex = combo.find((index) => board[index] === "");

    if (emptyIndex !== undefined && values.filter((value) => value === player).length === 2) {
      return emptyIndex;
    }
  }

  return null;
}

function playCpuMove() {
  if (!active || currentPlayer !== "O") {
    return;
  }

  const preferredMoves = [
    getWinningMove("O"),
    getWinningMove("X"),
    board[4] === "" ? 4 : null,
    ...[0, 2, 6, 8].filter((index) => board[index] === ""),
    ...[1, 3, 5, 7].filter((index) => board[index] === ""),
  ];

  const move = preferredMoves.find((index) => index !== null && board[index] === "");
  playMove(move);
}

function startNewRound() {
  board = Array(9).fill("");
  currentPlayer = "X";
  active = true;
  cells.forEach((cell) => cell.classList.remove("win"));
  setStatus("Player X, claim the first square.");
  render();
}

function resetScores() {
  scores = { X: 0, O: 0, draw: 0 };
  startNewRound();
}

cells.forEach((cell) => {
  cell.addEventListener("click", () => playMove(Number(cell.dataset.index)));
});

newRoundButton.addEventListener("click", startNewRound);
resetScoreButton.addEventListener("click", resetScores);

modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    mode = button.dataset.mode;
    modeButtons.forEach((item) => item.classList.toggle("active", item === button));
    startNewRound();
  });
});

render();
