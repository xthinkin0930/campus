import Phaser from 'phaser';

/**
 * 摄像机跟随系统：绑定目标、设置世界边界与平滑跟随。
 */

/**
 * @param {Phaser.Scene} scene
 * @param {Phaser.GameObjects.GameObject} target
 * @param {number} worldWidth
 * @param {number} worldHeight
 * @param {{ lerpX?: number; lerpY?: number }} [opts]
 */
export function setupCameraFollow(scene, target, worldWidth, worldHeight, opts = {}) {
  const cam = scene.cameras.main;
  const lerpX = opts.lerpX ?? 0.12;
  const lerpY = opts.lerpY ?? 0.12;

  cam.setBounds(0, 0, worldWidth, worldHeight);
  cam.roundPixels = true;
  cam.startFollow(target, true, lerpX, lerpY);
  cam.setDeadzone(48, 40);
}
