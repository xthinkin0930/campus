import Phaser from 'phaser';

/**
 * 预加载场景。
 *
 * 地图背景（campus-map.png）推荐做法：
 * 1. 将图片放到项目根目录的 `public/campus-map.png`（与 index.html 同级）
 * 2. 取消下面 preload() 中被注释的一行 `this.load.image('campus_map', ...)`
 *
 * 若未放置图片或未开启加载，则在 create() 中生成绿色占位纹理并拉伸至世界尺寸。
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  preload() {
    // 使用真实校园平面图时，取消下一行注释，并将 campus-map.png 放入 public/ 目录：
    this.load.image('campus_map', '/campus-map.png');
  }

  create() {
    if (!this.textures.exists('campus_map')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0x166534, 1);
      g.fillRect(0, 0, 512, 512);
      g.fillStyle(0x22c55e, 0.35);
      for (let i = 0; i < 12; i++) {
        g.fillCircle(40 + i * 42, 80 + (i % 3) * 30, 18);
      }
      g.generateTexture('campus_map', 512, 512);
      g.destroy();
    }

    this.scene.start('GameScene');
  }
}
