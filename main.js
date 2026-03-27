import { MainMenuScene } from './scenes/MainMenuScene.js';
import { GamePlayScene } from './scenes/GamePlayScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';

const config = {
  type: Phaser.AUTO,
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: '100%',
    height: '100%',
    parent: 'game-container'
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug: false
    }
  },
  scene: [MainMenuScene, GamePlayScene, GameOverScene]
};

const game = new Phaser.Game(config);
