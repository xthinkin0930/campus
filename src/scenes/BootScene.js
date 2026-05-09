import Phaser from 'phaser';

/**
 * 启动场景：仅负责切换到预加载场景。
 * 若以后需要首屏 Logo、用户协议等，可在此扩展。
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create() {
    this.scene.start('PreloadScene');
  }
}
