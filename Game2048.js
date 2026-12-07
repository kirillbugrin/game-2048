export class Game2048 {
  constructor(size = 4, maxHistory = 10) {
    this.size = size;
    this.maxHistory = maxHistory;
    this.board = [];
    this.score = 0;
    this.status = 'playing';
    this.keepPlaying = false;
    this.history = [];
    this.reset();
  }

  static cloneBoard(board) {
    return board.map((row) => [...row]);
  }

  static transpose(board) {
    return board[0].map((_, colIndex) => board.map((row) => row[colIndex]));
  }

  slideAndMergeRow(row) {
    const filtered = row.filter((val) => val !== 0);
    const merged = [];
    let gained = 0;

    for (let i = 0; i < filtered.length; i++) {
      if (filtered[i] === filtered[i + 1]) {
        const value = filtered[i] * 2;
        merged.push(value);
        gained += value;
        i++;
      } else {
        merged.push(filtered[i]);
      }
    }

    while (merged.length < this.size) merged.push(0);

    return { row: merged, gained };
  }

  reset() {
    this.board = Array.from({ length: this.size }, () =>
      Array(this.size).fill(0)
    );
    this.score = 0;
    this.status = 'playing';
    this.keepPlaying = false;
    this.history = [];
    this.spawnTile();
    this.spawnTile();
  }

  spawnTile() {
    const empty = [];
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        if (this.board[r][c] === 0) empty.push({ row: r, col: c });
      }
    }
    if (empty.length === 0) return null;

    const { row, col } = empty[Math.floor(Math.random() * empty.length)];
    const value = Math.random() < 0.9 ? 2 : 4;
    this.board[row][col] = value;
    return { row, col, value };
  }

  _isBlocked() {
    return (
      this.status === 'lost' ||
      (this.status === 'won' && !this.keepPlaying)
    );
  }

  move(direction) {
    const fail = { moved: false, gainedScore: 0, spawned: null };
    if (this._isBlocked()) return fail;

    const oldBoard = Game2048.cloneBoard(this.board);
    const oldScore = this.score;

    let newBoard;
    let gainedScore = 0;

    const reverseRows = (matrix) => matrix.map((row) => [...row].reverse());
    const slideRows = (matrix) => {
      let totalGain = 0;
      const result = matrix.map((row) => {
        const { row: newRow, gained } = this.slideAndMergeRow(row);
        totalGain += gained;
        return newRow;
      });
      return { matrix: result, gain: totalGain };
    };

    switch (direction) {
      case 'left': {
        const r = slideRows(this.board);
        newBoard = r.matrix;
        gainedScore = r.gain;
        break;
      }
      case 'right': {
        const r = slideRows(reverseRows(this.board));
        newBoard = reverseRows(r.matrix);
        gainedScore = r.gain;
        break;
      }
      case 'up': {
        const t = Game2048.transpose(this.board);
        const r = slideRows(t);
        newBoard = Game2048.transpose(r.matrix);
        gainedScore = r.gain;
        break;
      }
      case 'down': {
        const t = Game2048.transpose(this.board);
        const rev = reverseRows(t);
        const r = slideRows(rev);
        newBoard = Game2048.transpose(reverseRows(r.matrix));
        gainedScore = r.gain;
        break;
      }
      default:
        return fail;
    }

    let changed = false;
    outer: for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        if (newBoard[r][c] !== oldBoard[r][c]) {
          changed = true;
          break outer;
        }
      }
    }

    if (!changed) return fail;

    this.history.push({ board: oldBoard, score: oldScore });
    if (this.history.length > this.maxHistory) this.history.shift();

    this.board = newBoard;
    this.score += gainedScore;

    const spawned = this.spawnTile();
    this.updateStatus();

    return { moved: true, gainedScore, spawned };
  }

  hasAvailableMoves() {
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        if (this.board[r][c] === 0) return true;
        if (c + 1 < this.size && this.board[r][c] === this.board[r][c + 1]) return true;
        if (r + 1 < this.size && this.board[r][c] === this.board[r + 1][c]) return true;
      }
    }
    return false;
  }

  updateStatus() {
    if (!this.keepPlaying) {
      for (let r = 0; r < this.size; r++) {
        for (let c = 0; c < this.size; c++) {
          if (this.board[r][c] >= 2048) {
            this.status = 'won';
            return;
          }
        }
      }
    }
    if (!this.hasAvailableMoves()) {
      this.status = 'lost';
    } else if (this.status !== 'won') {
      this.status = 'playing';
    }
  }

  continueGame() {
    this.keepPlaying = true;
    this.status = 'playing';
    return this.status;
  }

  undo() {
    if (this.history.length === 0) return false;
    const snapshot = this.history.pop();
    this.board = snapshot.board;
    this.score = snapshot.score;
    this.status = 'playing';
    return true;
  }

  serialize() {
    return {
      board: Game2048.cloneBoard(this.board),
      score: this.score,
      status: this.status,
      keepPlaying: this.keepPlaying,
    };
  }

  restore(snapshot) {
    if (!this._isValidSnapshot(snapshot)) return false;
    this.board = Game2048.cloneBoard(snapshot.board);
    this.score = snapshot.score;
    this.status = snapshot.status;
    this.keepPlaying = !!snapshot.keepPlaying;
    this.history = [];
    this.updateStatus();
    return true;
  }

  _isValidSnapshot(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') return false;
    const { board } = snapshot;
    if (!Array.isArray(board) || board.length !== this.size) return false;
    for (const row of board) {
      if (!Array.isArray(row) || row.length !== this.size) return false;
      for (const v of row) {
        if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) return false;
      }
    }
    return true;
  }
}