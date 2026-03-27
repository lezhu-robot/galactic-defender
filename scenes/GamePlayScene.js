import { PLAYER_SPEED, BULLET_SPEED, ENEMY_SPEED_MIN, ENEMY_SPEED_MAX, PLAYER_MAX_HP, FIRE_RATE, ENEMY_SPAWN_INITIAL, ENEMY_SPAWN_MIN, ENEMY_BULLET_SPEED, ENEMY_FIRE_RATE, SCORE_PER_KILL, DIFFICULTY_INTERVAL, STAR_COUNT, PARALLAX_SPEED_SLOW, PARALLAX_SPEED_FAST } from '../GameConfig.js';
import { HealthBar } from '../components/HealthBar.js';
import { VirtualJoystick } from '../components/VirtualJoystick.js';

export class GamePlayScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GamePlayScene' });
  }

  init() {
    this.score = 0;
    this.playerHp = PLAYER_MAX_HP;
    this.lastFired = 0;
    this.enemySpawnDelay = ENEMY_SPAWN_INITIAL;
    this.difficultyLevel = 1;
    this.isInvincible = false;
    this.gameActive = true;
  }

  preload() {
    this.load.on('loaderror', (file) => {
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.canvas.width = 64; ctx.canvas.height = 64;
      ctx.fillStyle = '#ff4444'; ctx.fillRect(0,0,64,64);
      ctx.fillStyle = '#fff'; ctx.font = '10px sans-serif'; ctx.fillText(file.key.slice(0,6), 4, 36);
      this.textures.addBase64(file.key, ctx.canvas.toDataURL());
    });

    this.load.image('player_ship', 'assets/images/player_ship.png');
    this.load.image('enemy_ship', 'assets/images/enemy_ship.png');
    this.load.image('background_space', 'assets/images/background_space.png');

    // Code-driven assets: bullet
    this.createBulletTexture();
    this.createEnemyBulletTexture();
    this.createExplosionParticle();
  }

  createBulletTexture() {
    const g = this.add.graphics();
    g.fillStyle(0xffdd00, 1);
    g.fillRect(0, 0, 8, 16);
    g.fillStyle(0xffffff, 0.8);
    g.fillRect(2, 0, 4, 6);
    g.generateTexture('bullet', 8, 16);
    g.destroy();
  }

  createEnemyBulletTexture() {
    const g = this.add.graphics();
    g.fillStyle(0xff3333, 1);
    g.fillRect(0, 0, 6, 14);
    g.fillStyle(0xff8888, 0.8);
    g.fillRect(1, 0, 4, 5);
    g.generateTexture('enemy_bullet', 6, 14);
    g.destroy();
  }

  createExplosionParticle() {
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(4, 4, 4);
    g.generateTexture('particle_white', 8, 8);
    g.destroy();

    const g2 = this.add.graphics();
    g2.fillStyle(0xff6600, 1);
    g2.fillCircle(4, 4, 4);
    g2.generateTexture('particle_orange', 8, 8);
    g2.destroy();

    const g3 = this.add.graphics();
    g3.fillStyle(0xffff00, 1);
    g3.fillCircle(3, 3, 3);
    g3.generateTexture('particle_yellow', 6, 6);
    g3.destroy();
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;

    // Background
    if (this.textures.exists('background_space') && this.textures.get('background_space').key !== '__MISSING') {
      this.bg = this.add.tileSprite(w / 2, h / 2, w, h, 'background_space').setDepth(-10);
    } else {
      this.bg = this.add.rectangle(w / 2, h / 2, w, h, 0x050520).setDepth(-10);
    }

    // Parallax star layers
    this.starsSlowLayer = [];
    this.starsFastLayer = [];
    for (let i = 0; i < STAR_COUNT; i++) {
      const isSlow = i < STAR_COUNT * 0.6;
      const star = this.add.circle(
        Phaser.Math.Between(0, w),
        Phaser.Math.Between(0, h),
        isSlow ? Phaser.Math.Between(1, 2) : Phaser.Math.Between(1, 3),
        0xffffff,
        isSlow ? Phaser.Math.FloatBetween(0.2, 0.5) : Phaser.Math.FloatBetween(0.5, 1)
      ).setDepth(-5);
      if (isSlow) {
        star.speedY = PARALLAX_SPEED_SLOW;
        this.starsSlowLayer.push(star);
      } else {
        star.speedY = PARALLAX_SPEED_FAST;
        this.starsFastLayer.push(star);
      }
    }

    // Player
    this.player = this.physics.add.sprite(w / 2, h * 0.85, 'player_ship');
    this.player.setCollideWorldBounds(true);
    this.player.setDepth(10);
    this.player.setDisplaySize(52, 52);

    // Engine glow effect
    this.engineGlow = this.add.circle(0, 0, 8, 0x3399ff, 0.6).setDepth(9);
    this.tweens.add({
      targets: this.engineGlow,
      alpha: { from: 0.3, to: 0.8 },
      scaleX: { from: 0.8, to: 1.3 },
      scaleY: { from: 0.8, to: 1.5 },
      duration: 200,
      yoyo: true,
      repeat: -1
    });

    // Groups
    this.bullets = this.physics.add.group({ defaultKey: 'bullet', maxSize: 50 });
    this.enemyBullets = this.physics.add.group({ defaultKey: 'enemy_bullet', maxSize: 80 });
    this.enemies = this.physics.add.group();

    // Collisions
    this.physics.add.overlap(this.bullets, this.enemies, this.onBulletHitEnemy, null, this);
    this.physics.add.overlap(this.player, this.enemies, this.onPlayerHitEnemy, null, this);
    this.physics.add.overlap(this.player, this.enemyBullets, this.onPlayerHitByBullet, null, this);

    // Input
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = {
      up: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      down: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D)
    };
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.isShooting = false;
    this.input.on('pointerdown', (pointer) => {
      if (pointer.x > this.scale.width * 0.5 || !this.sys.game.device.input.touch) {
        this.isShooting = true;
      }
    });
    this.input.on('pointerup', () => { this.isShooting = false; });

    // Virtual Joystick for touch
    this.joystick = new VirtualJoystick(this, 100, h - 120, 60);
    if (!this.sys.game.device.input.touch) {
      this.joystick.setVisible(false);
    }

    // UI - Health Bar
    this.healthBar = new HealthBar(this, 15, 15, PLAYER_MAX_HP, 150, 20);

    // UI - Score
    this.scoreText = this.add.text(w - 15, 15, 'SCORE: 0', {
      fontSize: '18px',
      fontFamily: 'monospace',
      color: '#00ffcc',
      fontStyle: 'bold'
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(100);

    // UI - Wave indicator
    this.waveText = this.add.text(w / 2, 15, 'WAVE 1', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#ffcc00'
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(100);

    // Enemy spawn timer
    this.enemySpawnTimer = this.time.addEvent({
      delay: this.enemySpawnDelay,
      callback: this.spawnEnemy,
      callbackScope: this,
      loop: true
    });

    // Difficulty timer
    this.difficultyTimer = this.time.addEvent({
      delay: DIFFICULTY_INTERVAL,
      callback: this.increaseDifficulty,
      callbackScope: this,
      loop: true
    });

    // Enemy fire timer
    this.enemyFireTimer = this.time.addEvent({
      delay: ENEMY_FIRE_RATE,
      callback: this.enemiesShoot,
      callbackScope: this,
      loop: true
    });

    // Resize handler
    this.scale.on('resize', this.handleResize, this);
  }

  update(time, delta) {
    if (!this.gameActive) return;

    const w = this.scale.width;
    const h = this.scale.height;

    // Parallax stars
    for (const star of this.starsSlowLayer) {
      star.y += star.speedY * (delta / 16);
      if (star.y > h + 5) { star.y = -5; star.x = Phaser.Math.Between(0, w); }
    }
    for (const star of this.starsFastLayer) {
      star.y += star.speedY * (delta / 16);
      if (star.y > h + 5) { star.y = -5; star.x = Phaser.Math.Between(0, w); }
    }

    // Scroll tileSprite background
    if (this.bg && this.bg.tilePositionY !== undefined) {
      this.bg.tilePositionY -= 0.5;
    }

    // Player movement
    let vx = 0;
    let vy = 0;

    if (this.cursors.left.isDown || this.wasd.left.isDown) vx = -1;
    else if (this.cursors.right.isDown || this.wasd.right.isDown) vx = 1;

    if (this.cursors.up.isDown || this.wasd.up.isDown) vy = -1;
    else if (this.cursors.down.isDown || this.wasd.down.isDown) vy = 1;

    // Joystick input
    if (this.joystick.isActive) {
      vx = this.joystick.forceX;
      vy = this.joystick.forceY;
    }

    // Normalize diagonal
    const mag = Math.sqrt(vx * vx + vy * vy);
    if (mag > 0) {
      vx = (vx / mag);
      vy = (vy / mag);
    }

    this.player.setVelocity(vx * PLAYER_SPEED, vy * PLAYER_SPEED);

    // Slight tilt when moving
    this.player.setRotation(vx * 0.15);

    // Engine glow follows player
    this.engineGlow.setPosition(this.player.x, this.player.y + 28);

    // Shooting
    if ((this.spaceKey.isDown || this.isShooting) && time > this.lastFired + FIRE_RATE) {
      this.fireBullet();
      this.lastFired = time;
    }

    // Cleanup off-screen bullets
    this.bullets.getChildren().forEach(b => {
      if (b.active && (b.y < -20 || b.y > h + 20 || b.x < -20 || b.x > w + 20)) {
        b.destroy();
      }
    });

    this.enemyBullets.getChildren().forEach(b => {
      if (b.active && (b.y < -20 || b.y > h + 20 || b.x < -20 || b.x > w + 20)) {
        b.destroy();
      }
    });

    // Cleanup off-screen enemies
    this.enemies.getChildren().forEach(e => {
      if (e.active && e.y > h + 80) {
        e.destroy();
      }
    });
  }

  fireBullet() {
    const bullet = this.bullets.create(this.player.x, this.player.y - 25, 'bullet');
    if (bullet) {
      bullet.setActive(true).setVisible(true);
      bullet.setVelocityY(BULLET_SPEED);
      bullet.setDepth(8);
      // Muzzle flash
      const flash = this.add.circle(this.player.x, this.player.y - 30, 6, 0xffff00, 0.8).setDepth(9);
      this.tweens.add({ targets: flash, alpha: 0, scaleX: 2, scaleY: 2, duration: 100, onComplete: () => flash.destroy() });
    }
  }

  spawnEnemy() {
    if (!this.gameActive) return;
    const w = this.scale.width;
    const spawnType = Phaser.Math.Between(0, 10);
    let x, y, vx, vy;

    if (spawnType < 7) {
      // Top spawn
      x = Phaser.Math.Between(40, w - 40);
      y = -40;
      vx = Phaser.Math.Between(-30, 30);
      vy = Phaser.Math.Between(ENEMY_SPEED_MIN, ENEMY_SPEED_MAX) + (this.difficultyLevel - 1) * 15;
    } else if (spawnType < 9) {
      // Left side
      x = -40;
      y = Phaser.Math.Between(20, this.scale.height * 0.4);
      vx = Phaser.Math.Between(60, 120);
      vy = Phaser.Math.Between(40, 100);
    } else {
      // Right side
      x = w + 40;
      y = Phaser.Math.Between(20, this.scale.height * 0.4);
      vx = Phaser.Math.Between(-120, -60);
      vy = Phaser.Math.Between(40, 100);
    }

    const enemy = this.physics.add.sprite(x, y, 'enemy_ship');
    enemy.setDisplaySize(48, 48);
    enemy.setVelocity(vx, vy);
    enemy.setDepth(10);
    enemy.hp = 1 + Math.floor(this.difficultyLevel / 3);
    this.enemies.add(enemy);

    // Slight wobble
    this.tweens.add({
      targets: enemy,
      angle: { from: -5, to: 5 },
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  enemiesShoot() {
    if (!this.gameActive) return;
    this.enemies.getChildren().forEach(enemy => {
      if (enemy.active && enemy.y > 0 && enemy.y < this.scale.height * 0.7) {
        if (Phaser.Math.Between(0, 100) < 40 + this.difficultyLevel * 5) {
          const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
          const eb = this.enemyBullets.create(enemy.x, enemy.y + 20, 'enemy_bullet');
          if (eb) {
            eb.setActive(true).setVisible(true);
            eb.setVelocity(
              Math.cos(angle) * ENEMY_BULLET_SPEED,
              Math.sin(angle) * ENEMY_BULLET_SPEED
            );
            eb.setDepth(8);
          }
        }
      }
    });
  }

  onBulletHitEnemy(bullet, enemy) {
    bullet.destroy();
    enemy.hp--;

    // Hit flash
    enemy.setTint(0xffffff);
    this.time.delayedCall(60, () => {
      if (enemy.active) enemy.clearTint();
    });

    if (enemy.hp <= 0) {
      this.spawnExplosion(enemy.x, enemy.y);
      enemy.destroy();
      this.score += SCORE_PER_KILL * this.difficultyLevel;
      this.scoreText.setText('SCORE: ' + this.score);

      // Score pop
      const pop = this.add.text(enemy.x, enemy.y, '+' + (SCORE_PER_KILL * this.difficultyLevel), {
        fontSize: '16px', fontFamily: 'monospace', color: '#ffff00', fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(50);
      this.tweens.add({ targets: pop, y: pop.y - 40, alpha: 0, duration: 600, onComplete: () => pop.destroy() });

      // Camera shake on kill
      this.cameras.main.shake(80, 0.005);
    }
  }

  onPlayerHitEnemy(player, enemy) {
    if (this.isInvincible) return;
    this.spawnExplosion(enemy.x, enemy.y);
    enemy.destroy();
    this.takeDamage(2);
  }

  onPlayerHitByBullet(player, bullet) {
    if (this.isInvincible) return;
    bullet.destroy();
    this.takeDamage(1);
  }

  takeDamage(amount) {
    if (this.isInvincible) return;
    this.playerHp -= amount;
    this.healthBar.setHp(this.playerHp);

    // Camera shake
    this.cameras.main.shake(200, 0.015);

    // Flash red
    this.cameras.main.flash(150, 255, 0, 0, false);

    // Invincibility frames
    this.isInvincible = true;
    this.tweens.add({
      targets: this.player,
      alpha: { from: 0.3, to: 1 },
      duration: 100,
      repeat: 8,
      onComplete: () => {
        this.isInvincible = false;
        this.player.setAlpha(1);
      }
    });

    if (this.playerHp <= 0) {
      this.gameOver();
    }
  }

  spawnExplosion(x, y) {
    const colors = ['particle_orange', 'particle_yellow', 'particle_white'];
    for (let i = 0; i < 12; i++) {
      const key = Phaser.Utils.Array.GetRandom(colors);
      const p = this.add.image(x, y, key).setDepth(20);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const speed = Phaser.Math.FloatBetween(50, 180);
      const scale = Phaser.Math.FloatBetween(0.5, 1.5);
      p.setScale(scale);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * speed,
        y: y + Math.sin(angle) * speed,
        alpha: 0,
        scaleX: 0,
        scaleY: 0,
        duration: Phaser.Math.Between(200, 500),
        ease: 'Power2',
        onComplete: () => p.destroy()
      });
    }

    // Central flash
    const flash = this.add.circle(x, y, 20, 0xffaa00, 0.9).setDepth(19);
    this.tweens.add({
      targets: flash,
      scaleX: 2.5,
      scaleY: 2.5,
      alpha: 0,
      duration: 250,
      onComplete: () => flash.destroy()
    });
  }

  increaseDifficulty() {
    this.difficultyLevel++;
    this.waveText.setText('WAVE ' + this.difficultyLevel);

    // Flash wave text
    this.tweens.add({
      targets: this.waveText,
      scaleX: 1.5, scaleY: 1.5,
      duration: 300,
      yoyo: true,
      ease: 'Back.easeOut'
    });

    // Increase spawn rate
    this.enemySpawnDelay = Math.max(ENEMY_SPAWN_MIN, this.enemySpawnDelay - 150);
    this.enemySpawnTimer.remove();
    this.enemySpawnTimer = this.time.addEvent({
      delay: this.enemySpawnDelay,
      callback: this.spawnEnemy,
      callbackScope: this,
      loop: true
    });
  }

  gameOver() {
    this.gameActive = false;
    this.player.setVelocity(0, 0);

    // Big explosion on player
    for (let i = 0; i < 3; i++) {
      this.time.delayedCall(i * 150, () => {
        this.spawnExplosion(
          this.player.x + Phaser.Math.Between(-20, 20),
          this.player.y + Phaser.Math.Between(-20, 20)
        );
      });
    }

    this.cameras.main.shake(500, 0.03);
    this.cameras.main.fade(1500, 0, 0, 0);

    this.time.delayedCall(200, () => {
      this.player.setVisible(false);
      this.engineGlow.setVisible(false);
    });

    this.time.delayedCall(1800, () => {
      // Cleanup
      this.enemySpawnTimer.remove();
      this.difficultyTimer.remove();
      this.enemyFireTimer.remove();
      this.scale.off('resize', this.handleResize, this);
      this.joystick.destroy();
      this.healthBar.destroy();
      this.scene.start('GameOverScene', { score: this.score, wave: this.difficultyLevel });
    });
  }

  handleResize(gameSize) {
    const w = gameSize.width;
    const h = gameSize.height;
    if (this.bg) {
      if (this.bg.setDisplaySize) this.bg.setDisplaySize(w, h);
      this.bg.setPosition(w / 2, h / 2);
    }
    if (this.scoreText) this.scoreText.setPosition(w - 15, 15);
    if (this.waveText) this.waveText.setPosition(w / 2, 15);
  }
}
