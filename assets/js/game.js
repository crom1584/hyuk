// 2048 게임 — 방향키/WASD/스와이프 지원, 최고점은 localStorage에 저장
const SIZE = 4;
const BEST_KEY = 'trendpick_2048_best';
const TILE_COLORS = {
  2: '#FFD9A0', 4: '#FFC177', 8: '#FFA94D', 16: '#FF922B', 32: '#FF7043',
  64: '#FF5C5C', 128: '#F0426B', 256: '#D6336C', 512: '#AE3EC9', 1024: '#7048E8', 2048: '#4C6EF5',
};

let board, score, best, isGameOver, hasWon, continueAfterWin;

function emptyBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

function cloneBoard(b) {
  return b.map((row) => row.slice());
}

function addRandomTile() {
  const empties = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] === 0) empties.push([r, c]);
    }
  }
  if (empties.length === 0) return;
  const [r, c] = empties[Math.floor(Math.random() * empties.length)];
  board[r][c] = Math.random() < 0.9 ? 2 : 4;
}

function initGame() {
  board = emptyBoard();
  score = 0;
  isGameOver = false;
  hasWon = false;
  continueAfterWin = false;
  best = Number(localStorage.getItem(BEST_KEY) || 0);
  addRandomTile();
  addRandomTile();
  render();
}

function slideRowLeft(row) {
  const nums = row.filter((v) => v !== 0);
  const result = [];
  let gained = 0;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === nums[i + 1]) {
      const merged = nums[i] * 2;
      result.push(merged);
      gained += merged;
      i++;
    } else {
      result.push(nums[i]);
    }
  }
  while (result.length < SIZE) result.push(0);
  return { row: result, gained };
}

function rotateCW(b) {
  const n = emptyBoard();
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) n[c][SIZE - 1 - r] = b[r][c];
  }
  return n;
}

function hasMoves() {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] === 0) return true;
      if (c < SIZE - 1 && board[r][c] === board[r][c + 1]) return true;
      if (r < SIZE - 1 && board[r][c] === board[r + 1][c]) return true;
    }
  }
  return false;
}

function move(direction) {
  if (isGameOver) return;

  const rotations = { up: 3, right: 2, down: 1, left: 0 }[direction];
  let working = cloneBoard(board);
  for (let i = 0; i < rotations; i++) working = rotateCW(working);

  let moved = false;
  let gainedTotal = 0;
  for (let r = 0; r < SIZE; r++) {
    const { row, gained } = slideRowLeft(working[r]);
    if (row.join(',') !== working[r].join(',')) moved = true;
    working[r] = row;
    gainedTotal += gained;
  }

  for (let i = 0; i < (4 - rotations) % 4; i++) working = rotateCW(working);
  if (!moved) return;

  board = working;
  score += gainedTotal;
  if (score > best) {
    best = score;
    localStorage.setItem(BEST_KEY, String(best));
  }
  addRandomTile();

  if (!hasWon && board.some((row) => row.some((v) => v === 2048))) hasWon = true;
  if (!hasMoves()) isGameOver = true;

  render();
}

function tileFontSize(v) {
  if (v >= 1024) return '17px';
  if (v >= 128) return '19px';
  return '22px';
}

function render() {
  const boardEl = document.getElementById('game-board');
  boardEl.innerHTML = '';
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const v = board[r][c];
      const cell = document.createElement('div');
      if (v === 0) {
        cell.className = 'game-cell';
      } else {
        cell.className = 'game-tile game-cell';
        cell.style.background = TILE_COLORS[v] || '#22201D';
        cell.style.fontSize = tileFontSize(v);
        cell.textContent = v;
      }
      boardEl.appendChild(cell);
    }
  }

  document.getElementById('score-val').textContent = score;
  document.getElementById('best-val').textContent = best;

  const overlay = document.getElementById('game-overlay');
  const overlayText = document.getElementById('overlay-text');
  const continueBtn = document.getElementById('overlay-continue-btn');

  if (hasWon && !continueAfterWin) {
    overlay.classList.remove('hidden');
    overlayText.textContent = '🎉 2048 달성!';
    continueBtn.style.display = 'inline-flex';
  } else if (isGameOver) {
    overlay.classList.remove('hidden');
    overlayText.textContent = '게임 종료';
    continueBtn.style.display = 'none';
  } else {
    overlay.classList.add('hidden');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initGame();

  document.addEventListener('keydown', (e) => {
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
    const dir = map[e.key];
    if (!dir) return;
    e.preventDefault();
    move(dir);
  });

  document.getElementById('new-game-btn').addEventListener('click', initGame);
  document.getElementById('overlay-retry-btn').addEventListener('click', initGame);
  document.getElementById('overlay-continue-btn').addEventListener('click', () => {
    continueAfterWin = true;
    render();
  });

  const boardWrap = document.getElementById('game-board-wrap');
  let touchStartX = 0, touchStartY = 0;
  boardWrap.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });
  boardWrap.addEventListener('touchmove', (e) => { e.preventDefault(); }, { passive: false });
  boardWrap.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    const threshold = 24;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return;
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
    else move(dy > 0 ? 'down' : 'up');
  });
});
