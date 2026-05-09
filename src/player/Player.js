import Phaser from 'phaser';
import { ensurePlayerSpriteSheet, registerPlayerAnimations, SHEET_KEY } from './PlayerSprites.js';

/**
 * 玩家实体：使用运行时生成的精灵表 + Arcade 物理。
 */

/**
 * @param {Phaser.Scene} scene
 * @param {number} x
 * @param {number} y
 * @returns {Phaser.Types.Physics.Arcade.SpriteWithDynamicBody}
 */
export function createPlayer(scene, x, y) {
  ensurePlayerSpriteSheet(scene);
  registerPlayerAnimations(scene);

  const sprite = scene.physics.add.sprite(x, y, SHEET_KEY, 0);
  sprite.setCollideWorldBounds(true);
  sprite.setDrag(900);
  sprite.setMaxVelocity(260, 260);
  sprite.setDepth(20);
  sprite.setData('lastVert', 'down');
  return sprite;
}
