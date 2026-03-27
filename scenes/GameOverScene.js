export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data) {
    this.finalScore = data.score || 0;
    this.finalWave = data.wave || 1;
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;

    // Dark background
    this.bgRect = this.add.rectangle(w / 2, h / 2, w, h, 0x050510);

    // Drifting stars
    this.stars = [];
    for (let i = 0; i < 50; i++) {
      const star = this.add.circle(
        Phaser.Math.Between(0, w),
        Phaser.Math.Between(0, h),
        Phaser.Math.Between(1, 2),
        0xffffff,
        Phaser.Math.FloatBetween(0.2, 0.6)
      );
      star.speedY = Phaser.Math.FloatBetween(0.2, 0.6);
      this.stars.push(star);
    }

    // Game Over title
    this.titleText = this.add.text(w / 2, h * 0.18, 'GAME OVER', {
      fontSize: Math.max(32, Math.floor(w * 0.06)) + 'px',
      fontFamily: 'monospace',
      color: '#ff3333',
      fontStyle: 'bold',
      stroke: '#660000',
      strokeThickness: 4
    }).setOrigin(0.5);

    // Pulse animation
    this.tweens.add({
      targets: this.titleText,
      alpha: { from: 0.6, to: 1 },
      scaleX: { from: 0.95, to: 1.05 },
      scaleY: { from: 0.95, to: 1.05 },
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Score display
    this.scoreLabel = this.add.text(w / 2, h * 0.35, 'FINAL SCORE', {
      fontSize: '16px',
      fontFamily: 'monospace',
      color: '#aaaacc'
    }).setOrigin(0.5);

    this.scoreValue = this.add.text(w / 2, h * 0.43, '0', {
      fontSize: Math.max(36, Math.floor(w * 0.06)) + 'px',
      fontFamily: 'monospace',
      color: '#00ffcc',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    // Animate score counting up
    this.tweens.addCounter({
      from: 0,
      to: this.finalScore,
      duration: 1500,
      ease: 'Power2',
      onUpdate: (tween) => {
        this.scoreValue.setText(Math.floor(tween.getValue()).toString());
      }
    });

    // Wave reached
    this.waveLabel = this.add.text(w / 2, h * 0.53, 'WAVE REACHED: ' + this.finalWave, {
      fontSize: '16px',
      fontFamily: 'monospace',
      color: '#ffcc00'
    }).setOrigin(0.5);

    // Restart button
    this.restartBtn = this.createButton(w / 2, h * 0.68, 'PLAY AGAIN', () => {
      this.scene.start('GamePlayScene');
    });

    // Menu button
    this.menuBtn = this.createButton(w / 2, h * 0.8, 'MAIN MENU', () => {
      this.scene.start('MainMenuScene');
    });

    // Fade in
    this.cameras.main.fadeIn(800, 0, 0, 0);

    // Resize
    this.scale.on('resize', this.handleResize, this);
  }

  createButton(x, y, label, callback) {
    const btnW = 220;
    const btnH = 50;
    const container = this.add.container(x, y);

    const bg = this.add.rectangle(0, 0, btnW, btnH, 0x1a3a5c)
      .setStrokeStyle(2, 0x00ccff);
    const text = this.add.text(0, 0, label, {
      fontSize: '18px',
      fontFamily: 'monospace',
      color: '#00ccff',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    container.add([bg, text]);
    container.setSize(btnW, btnH);
    container.setInteractive({ useHandCursor: true });

    container.on('pointerover', () => {
      bg.setFillStyle(0x2a5a8c);
      this.tweens.add({ targets: container, scaleX: 1.05, scaleY: 1.05, duration: 100 });
    });
    container.on('pointerout', () => {
      bg.setFillStyle(0x1a3a5c);
      this.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 100 });
    });
    container.on('pointerdown', callback);

    return container;
  }

  update() {
    const w = this.scale.width;
    const h = this.scale.height;
    for (const star of this.stars) {
      star.y += star.speedY;
      if (star.y > h + 5) {
        star.y = -5;
        star.x = Phaser.Math.Between(0, w);
      }
    }
  }

  handleResize(gameSize) {
    const w = gameSize.width;
    const h = gameSize.height;
    if (this.bgRect) this.bgRect.setPosition(w / 2, h / 2).setSize(w, h);
    if (this.titleText) this.titleText.setPosition(w / 2, h * 0.18);
    if (this.scoreLabel) this.scoreLabel.setPosition(w / 2, h * 0.35);
    if (this.scoreValue) this.scoreValue.setPosition(w / 2, h * 0.43);
    if (this.waveLabel) this.waveLabel.setPosition(w / 2, h * 0.53);
    if (this.restartBtn) this.restartBtn.setPosition(w / 2, h * 0.68);
    if (this.menuBtn) this.menuBtn.setPosition(w / 2, h * 0.8);
  }
}
