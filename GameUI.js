const KEY_MAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
};

function detectSwipeDirection(startX, startY, endX, endY, threshold = 30) {
  const dx = endX - startX;
  const dy = endY - startY;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

export class GameUI {
  constructor(game, storage) {
    this.game = game;
    this.storage = storage;

    this.boardEl = document.getElementById('board');
    this.scoreEl = document.getElementById('score');
    this.bestEl = document.getElementById('best');
    this.gainEl = document.getElementById('score-gain');
    this.btnNew = document.getElementById('btn-new');
    this.btnUndo = document.getElementById('btn-undo');
    this.overlayEl = document.getElementById('overlay');
    this.overlayTitle = document.getElementById('overlay-title');
    this.overlayText = document.getElementById('overlay-text');
    this.overlayButtons = document.getElementById('overlay-buttons');

    this.cells = [];
    this._touchStart = null;

    this._buildGrid();
    this._bindEvents();
    this.render();
  }

  _buildGrid() {
    this.cells = [];
    this.boardEl.innerHTML = '';
    for (let r = 0; r < this.game.size; r++) {
      const row = [];
      for (let c = 0; c < this.game.size; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell tile-0';
        this.boardEl.appendChild(cell);
        row.push(cell);
      }
      this.cells.push(row);
    }
  }

  _bindEvents() {
    document.addEventListener('keydown', (e) => this._onKeyDown(e));

    this.boardEl.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      this._touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });

    this.boardEl.addEventListener('touchend', (e) => {
      if (!this._touchStart) return;
      const t = e.changedTouches[0];
      const dir = detectSwipeDirection(
        this._touchStart.x, this._touchStart.y, t.clientX, t.clientY
      );
      this._touchStart = null;
      if (dir) this.performMove(dir);
    }, { passive: true });

    this.btnNew.addEventListener('click', () => this.newGame());
    this.btnUndo.addEventListener('click', () => this.undo());
  }

  _onKeyDown(e) {
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
      e.preventDefault();
      this.undo();
      return;
    }
    const dir = KEY_MAP[e.code];
    if (!dir) return;
    e.preventDefault();
    this.performMove(dir);
  }

  performMove(direction) {
    const result = this.game.move(direction);
    if (!result.moved) return;

    this.render(result.spawned, result.gainedScore);
    this.storage.saveGameState(this.game.serialize());
    this.storage.saveBestScore(this.game.score);
    this._updateOverlay();
  }

  undo() {
    if (!this.game.undo()) return;
    this.render();
    this.storage.saveGameState(this.game.serialize());
    this._updateOverlay();
  }

  newGame() {
    this.storage.clearGameState();
    this.game.reset();
    this.render();
    this.storage.saveGameState(this.game.serialize());
    this._updateOverlay();
  }

  render(spawned = null, gainedScore = 0) {
    const { board, size } = this.game;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = this.cells[r][c];
        const value = board[r][c];

        cell.classList.remove('tile-new');

        const valueClass =
          value === 0 ? 'tile-0' : `tile-${value > 2048 ? 'super' : value}`;
        cell.className = `cell ${valueClass}`;
        cell.textContent = value === 0 ? '' : String(value);

        if (spawned && spawned.row === r && spawned.col === c) {
          void cell.offsetWidth;
          cell.classList.add('tile-new');
        }
      }
    }

    this.scoreEl.textContent = String(this.game.score);
    this.bestEl.textContent = String(this.storage.getBestScore());

    if (gainedScore > 0) {
      this.gainEl.textContent = `+${gainedScore}`;
      this.gainEl.classList.remove('animate');
      void this.gainEl.offsetWidth;
      this.gainEl.classList.add('animate');
    }

    const historyLen = this.game.history.length;
    this.btnUndo.disabled = historyLen === 0;
    this.btnUndo.textContent =
      historyLen > 0 ? `Отменить ход (${historyLen})` : 'Отменить ход';
  }

  _updateOverlay() {
    const { status } = this.game;

    if (status === 'won') {
      this._showOverlay(
        'Победа! 🎉',
        'Вы собрали 2048!',
        [
          { label: 'Продолжить игру', action: () => {
              this.game.continueGame();
              this._hideOverlay();
              this.render();
              this.storage.saveGameState(this.game.serialize());
            } },
          { label: 'Начать заново', action: () => this.newGame() },
        ]
      );
    } else if (status === 'lost') {
      const buttons = [];
      if (this.game.history.length > 0) {
        buttons.push({
          label: 'Отменить последний ход',
          action: () => this.undo(),
        });
      }
      buttons.push({ label: 'Попробовать снова', action: () => this.newGame() });
      this._showOverlay('Игра окончена', `Итоговый счёт: ${this.game.score}`, buttons);
    } else {
      this._hideOverlay();
    }
  }

  _showOverlay(title, text, buttons) {
    this.overlayTitle.textContent = title;
    this.overlayText.textContent = text;
    this.overlayButtons.innerHTML = '';
    for (const btn of buttons) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn';
      b.textContent = btn.label;
      b.addEventListener('click', btn.action);
      this.overlayButtons.appendChild(b);
    }
    this.overlayEl.hidden = false;
  }

  _hideOverlay() {
    this.overlayEl.hidden = true;
  }
}