import Phaser from 'phaser';

/**
 * 输入系统：统一键盘状态，供玩家移动、UI 快捷键等复用。
 * 后续可扩展手柄、触屏虚拟按键，仅需扩展 getMovementVector 等接口。
 */
export class InputSystem {
  /**
   * @param {Phaser.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    /** @type {Phaser.Types.Input.Keyboard.CursorKeys | undefined} */
    this.cursors = this.scene.input.keyboard?.createCursorKeys();
    /** @type {Phaser.Input.Keyboard.Key | undefined} */
    this.keyW = this.scene.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    /** @type {Phaser.Input.Keyboard.Key | undefined} */
    this.keyA = this.scene.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    /** @type {Phaser.Input.Keyboard.Key | undefined} */
    this.keyS = this.scene.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    /** @type {Phaser.Input.Keyboard.Key | undefined} */
    this.keyD = this.scene.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    /** @type {Phaser.Input.Keyboard.Key | undefined} */
    this.keyEsc = this.scene.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    /** @type {Phaser.Input.Keyboard.Key | undefined} */
    this.keySpace = this.scene.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  }

  /**
   * 归一化移动方向（八方向），无输入时返回 {x:0,y:0}
   * @returns {{ x: number; y: number }}
   */
  getMovementVector() {
    let x = 0;
    let y = 0;
    if (this.cursors?.left.isDown || this.keyA?.isDown) x -= 1;
    if (this.cursors?.right.isDown || this.keyD?.isDown) x += 1;
    if (this.cursors?.up.isDown || this.keyW?.isDown) y -= 1;
    if (this.cursors?.down.isDown || this.keyS?.isDown) y += 1;
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  }

  /**
   * ESC 是否在本帧按下（单次触发）
   * @returns {boolean}
   */
  isEscJustDown() {
    return Phaser.Input.Keyboard.JustDown(this.keyEsc);
  }

  /**
   * 空格是否在本帧按下（用于 NPC 对话）
   * @returns {boolean}
   */
  isSpaceJustDown() {
    return Phaser.Input.Keyboard.JustDown(this.keySpace);
  }
}
