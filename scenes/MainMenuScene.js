export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenuScene' });
  }

  preload() {
    this.load.on('loaderror', (file) => {
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.canvas.width = 64; ctx.canvas.height = 64;
      ctx.fillStyle = '#ff4444'; ctx.fillRect(0,0,64,64);
      ctx.fillStyle = '#fff'; ctx.font = '10px sans-serif'; ctx.fillText(file.key.slice(0,6), 4, 36);
      this.textures.addBase64(file.key, ctx.canvas.toDataURL());
    });

    this.load.image('background_space', 'assets/images/background_space.png');
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;

    // Background
    if (this.textures.exists('background_space')) {
      this.bg = this.add.image(w / 2, h / 2, 'background_space').setDisplaySize(w, h);
    } else {
      this.bg = this.add.rectangle(w / 2, h / 2, w, h, 0x0a0a2e);
    }

    // Animated stars
    this.stars = [];
    for (let i = 0; i < 80; i++) {
      const star = this.add.circle(
        Phaser.Math.Between(0, w),
        Phaser.Math.Between(0, h),
        Phaser.Math.Between(1, 3),
        0xffffff,
        Phaser.Math.FloatBetween(0.3, 1)
      );
      star.speedY = Phaser.Math.FloatBetween(0.2, 1);
      this.stars.push(star);
    }

    // Title
    this.titleText = this.add.text(w / 2, h * 0.2, 'GALACTIC DEFENDER', {
      fontSize: Math.max(28, Math.floor(w * 0.05)) + 'px',
      fontFamily: 'monospace',
      color: '#00ccff',
      fontStyle: 'bold',
      stroke: '#003366',
      strokeThickness: 4
    }).setOrigin(0.5);

    // Subtitle
    this.subtitleText = this.add.text(w / 2, h * 0.3, 'Defend the galaxy from alien invaders!', {
      fontSize: Math.max(14, Math.floor(w * 0.02)) + 'px',
      fontFamily: 'monospace',
      color: '#aaddff'
    }).setOrigin(0.5);

    // Title glow animation
    this.tweens.add({
      targets: this.titleText,
      alpha: { from: 0.7, to: 1 },
      scaleX: { from: 0.98, to: 1.02 },
      scaleY: { from: 0.98, to: 1.02 },
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Start button
    this.startBtn = this.createButton(w / 2, h * 0.5, 'START GAME', () => {
      this.scene.start('GamePlayScene');
    });

    // Help button
    this.helpBtn = this.createButton(w / 2, h * 0.63, 'HOW TO PLAY', () => {
      this.showHelp();
    });

    // Help panel (hidden)
    this.helpPanel = null;

    // Handle resize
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

  showHelp() {
    if (this.helpPanel) {
      this.helpPanel.destroy();
      this.helpPanel = null;
      return;
    }
    const w = this.scale.width;
    const h = this.scale.height;
    this.helpPanel = this.add.container(w / 2, h * 0.82);
    const panelBg = this.add.rectangle(0, 0, 350, 120, 0x0a0a2e, 0.9)
      .setStrokeStyle(2, 0x00ccff);
    const helpText = this.add.text(0, 0,
      'Move: Arrow Keys / WASD\nShoot: Space / Left Click\nSurvive as long as you can!',
      {
        fontSize: '14px',
        fontFamily: 'monospace',
        color: '#ccddff',
        align: 'center',
        lineSpacing: 6
      }
    ).setOrigin(0.5);
    this.helpPanel.add([panelBg, helpText]);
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
    if (this.bg) {
      if (this.bg.setDisplaySize) this.bg.setDisplaySize(w, h);
      this.bg.setPosition(w / 2, h / 2);
    }
    if (this.titleText) this.titleText.setPosition(w / 2, h * 0.2);
    if (this.subtitleText) this.subtitleText.setPosition(w / 2, h * 0.3);
    if (this.startBtn) this.startBtn.setPosition(w / 2, h * 0.5);
    if (this.helpBtn) this.helpBtn.setPosition(w / 2, h * 0.63);
    if (this.helpPanel) this.helpPanel.setPosition(w / 2, h * 0.82);
  }
}
