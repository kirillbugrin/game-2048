export class StorageService {
  constructor(prefix = 'game2048_') {
    this.prefix = prefix;
    this.bestKey = `${prefix}best`;
    this.stateKey = `${prefix}state`;
  }

  _safeGet(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  _safeSet(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  _safeRemove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }

  getBestScore() {
    const raw = this._safeGet(this.bestKey);
    if (raw === null) return 0;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }

  saveBestScore(score) {
    if (!Number.isFinite(score) || score <= 0) return;
    const current = this.getBestScore();
    if (score > current) this._safeSet(this.bestKey, String(score));
  }

  loadGameState() {
    const raw = this._safeGet(this.stateKey);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  saveGameState(state) {
    try {
      this._safeSet(this.stateKey, JSON.stringify(state));
    } catch {
      
    }
  }

  clearGameState() {
    this._safeRemove(this.stateKey);
  }
}