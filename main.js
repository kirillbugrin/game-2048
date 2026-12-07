import { Game2048 } from './Game2048.js';
import { StorageService } from './StorageService.js';
import { GameUI } from './GameUI.js';

const storage = new StorageService();
const game = new Game2048(4, 10);

const saved = storage.loadGameState();
if (saved) {
  game.restore(saved);
}

const ui = new GameUI(game, storage);
ui._updateOverlay();