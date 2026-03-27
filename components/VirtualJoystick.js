export class VirtualJoystick {
  constructor(scene, x, y, radius) {
    this.scene = scene;
    this.baseRadius = radius || 60;
    this.thumbRadius = this.baseRadius * 0.45;
    this.x = x;
    this.y = y;
    this.forceX = 0;
    this.forceY = 0;
    this.isActive = false;
    this.pointerId = null;

    this.base = scene.add.circle(x, y, this.baseRadius, 0x333333, 0.5)
      .setScrollFactor(0).setDepth(200).setAlpha(0.6);
    this.thumb = scene.add.circle(x, y, this.thumbRadius, 0xaaaaaa, 0.7)
      .setScrollFactor(0).setDepth(201).setAlpha(0.8);

    scene.input.on('pointerdown', (pointer) => {
      if (pointer.x < scene.scale.width * 0.5 && !this.isActive) {
        this.isActive = true;
        this.pointerId = pointer.id;
        this.base.setPosition(pointer.x, pointer.y);
        this.thumb.setPosition(pointer.x, pointer.y);
        this.x = pointer.x;
        this.y = pointer.y;
      }
    });

    scene.input.on('pointermove', (pointer) => {
      if (this.isActive && pointer.id === this.pointerId) {
        const dx = pointer.x - this.x;
        const dy = pointer.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const maxDist = this.baseRadius;
        if (dist > maxDist) {
          this.thumb.setPosition(
            this.x + (dx / dist) * maxDist,
            this.y + (dy / dist) * maxDist
          );
          this.forceX = dx / dist;
          this.forceY = dy / dist;
        } else {
          this.thumb.setPosition(pointer.x, pointer.y);
          this.forceX = dx / maxDist;
          this.forceY = dy / maxDist;
        }
      }
    });

    scene.input.on('pointerup', (pointer) => {
      if (pointer.id === this.pointerId) {
        this.isActive = false;
        this.pointerId = null;
        this.forceX = 0;
        this.forceY = 0;
        this.thumb.setPosition(this.x, this.y);
      }
    });
  }

  setVisible(v) {
    this.base.setVisible(v);
    this.thumb.setVisible(v);
  }

  destroy() {
    this.base.destroy();
    this.thumb.destroy();
  }
}
