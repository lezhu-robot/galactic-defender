export class HealthBar {
  constructor(scene, x, y, maxHp, width, height) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.maxHp = maxHp;
    this.currentHp = maxHp;
    this.barWidth = width || 160;
    this.barHeight = height || 18;

    this.bgBar = scene.add.rectangle(x + this.barWidth / 2, y + this.barHeight / 2, this.barWidth, this.barHeight, 0x222222)
      .setScrollFactor(0).setDepth(100).setOrigin(0.5);
    this.bgBar.setStrokeStyle(2, 0x888888);

    this.fillBar = scene.add.rectangle(x + 2, y + 2, this.barWidth - 4, this.barHeight - 4, 0x00ff44)
      .setScrollFactor(0).setDepth(101).setOrigin(0, 0);

    this.hpText = scene.add.text(x + this.barWidth / 2, y + this.barHeight / 2, `${this.currentHp}/${this.maxHp}`, {
      fontSize: '12px', fontFamily: 'monospace', color: '#ffffff'
    }).setScrollFactor(0).setDepth(102).setOrigin(0.5);
  }

  setHp(hp) {
    this.currentHp = Phaser.Math.Clamp(hp, 0, this.maxHp);
    const ratio = this.currentHp / this.maxHp;
    this.fillBar.width = (this.barWidth - 4) * ratio;
    if (ratio > 0.5) this.fillBar.setFillStyle(0x00ff44);
    else if (ratio > 0.25) this.fillBar.setFillStyle(0xffaa00);
    else this.fillBar.setFillStyle(0xff2222);
    this.hpText.setText(`${this.currentHp}/${this.maxHp}`);
  }

  updatePosition(x, y) {
    this.x = x;
    this.y = y;
    this.bgBar.setPosition(x + this.barWidth / 2, y + this.barHeight / 2);
    this.fillBar.setPosition(x + 2, y + 2);
    this.hpText.setPosition(x + this.barWidth / 2, y + this.barHeight / 2);
  }

  destroy() {
    this.bgBar.destroy();
    this.fillBar.destroy();
    this.hpText.destroy();
  }
}
