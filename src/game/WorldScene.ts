import Phaser from 'phaser';
import { gridToIso, isoToGrid, TILE_W, TILE_H } from './IsoMath';

export class WorldScene extends Phaser.Scene {
  private mapSize = 16;
  private playerGx = 8;
  private playerGy = 8;
  private targetGx = 8;
  private targetGy = 8;
  private playerContainer!: Phaser.GameObjects.Container;
  private marker!: Phaser.GameObjects.Graphics;

  constructor() {
    super('WorldScene');
  }

  create() {
    this.drawIsometricMap();
    this.createMoveMarker();
    this.createPlayer();

    // 手機點擊 / 滑鼠點擊地圖移動
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const { gx, gy } = isoToGrid(worldPoint.x, worldPoint.y);
      this.targetGx = Phaser.Math.Clamp(gx, 0, this.mapSize - 1);
      this.targetGy = Phaser.Math.Clamp(gy, 0, this.mapSize - 1);

      const targetIso = gridToIso(this.targetGx, this.targetGy);
      this.marker.setPosition(targetIso.x, targetIso.y);
      this.marker.setVisible(true);
    });

    // 鏡頭平滑跟隨角色
    this.cameras.main.startFollow(this.playerContainer, true, 0.1, 0.1);
  }

  private drawIsometricMap() {
    const g = this.add.graphics();
    for (let x = 0; x < this.mapSize; x++) {
      for (let y = 0; y < this.mapSize; y++) {
        const pos = gridToIso(x, y);
        const isPath = x === 8 || y === 8;
        const fillColor = isPath ? 0xc2b280 : (x + y) % 2 === 0 ? 0x5c913b : 0x528234;

        g.fillStyle(fillColor, 1);
        g.lineStyle(1, 0x3b6123, 0.4);
        g.beginPath();
        g.moveTo(pos.x, pos.y - TILE_H / 2);
        g.lineTo(pos.x + TILE_W / 2, pos.y);
        g.lineTo(pos.x, pos.y + TILE_H / 2);
        g.lineTo(pos.x - TILE_W / 2, pos.y);
        g.closePath();
        g.fillPath();
        g.strokePath();
      }
    }
    g.setDepth(-1000);
  }

  private createMoveMarker() {
    this.marker = this.add.graphics();
    this.marker.lineStyle(2, 0xfef08a, 0.9);
    this.marker.strokeEllipse(0, 0, 24, 12);
    this.marker.setVisible(false);
    this.marker.setDepth(-500);
  }

  private createPlayer() {
    const iso = gridToIso(this.playerGx, this.playerGy);
    const shadow = this.add.ellipse(0, 0, 28, 12, 0x000000, 0.35);
    const body = this.add.circle(0, -18, 14, 0x38bdf8).setStrokeStyle(2, 0xffffff);
    const label = this.add.text(0, -44, '初心者', {
      fontSize: '12px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);

    this.playerContainer = this.add.container(iso.x, iso.y, [shadow, body, label]);
  }

  update(_time: number, delta: number) {
    const dt = delta / 1000;
    const speed = 3.8;
    const dist = Phaser.Math.Distance.Between(this.playerGx, this.playerGy, this.targetGx, this.targetGy);

    if (dist > 0.05) {
      const angle = Math.atan2(this.targetGy - this.playerGy, this.targetGx - this.playerGx);
      this.playerGx += Math.cos(angle) * speed * dt;
      this.playerGy += Math.sin(angle) * speed * dt;
    } else {
      this.marker.setVisible(false);
    }

    const pIso = gridToIso(this.playerGx, this.playerGy);
    this.playerContainer.setPosition(pIso.x, pIso.y);
    this.playerContainer.setDepth(pIso.y);
  }
}
