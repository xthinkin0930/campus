import Phaser from 'phaser';

/**
 * 运行时生成简易四向行走精灵表（32×48，共 8 帧：下行四帧 + 上行四帧）。
 * 左右行走复用下行动画并配合 flipX，减少资源量。
 */

const SHEET_KEY = 'player_sheet';

/**
 * @param {Phaser.Scene} scene
 */
export function ensurePlayerSpriteSheet(scene) {
  if (scene.textures.exists(SHEET_KEY)) return;

  if (typeof document === 'undefined') {
    throw new Error('PlayerSprites: 需要浏览器 DOM 以创建 Canvas 精灵表');
  }

  const fw = 32;
  const fh = 48;
  const cols = 4;
  const rows = 2;
  const canvas = document.createElement('canvas');
  canvas.width = fw * cols;
  canvas.height = fh * rows;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('PlayerSprites: 无法获取 Canvas 2D 上下文');

  /**
   * @param {number} col
   * @param {number} row
   * @param {number} bob
   */
  function drawCharacter(col, row, bob) {
    const bx = col * fw;
    const by = row * fh;
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(bx + 5, by + 14 + bob, 22, 22);
    ctx.fillStyle = '#fecdd3';
    ctx.beginPath();
    ctx.arc(bx + 16, by + 12 + bob, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#172554';
    ctx.fillRect(bx + 12, by + 10 + bob, 3, 3);
    ctx.fillRect(bx + 18, by + 10 + bob, 3, 3);
  }

  for (let i = 0; i < cols; i++) {
    drawCharacter(i, 0, (i % 2) * 2);
    drawCharacter(i, 1, (i % 2) * 2);
  }

  scene.textures.addSpriteSheet(SHEET_KEY, canvas, { frameWidth: fw, frameHeight: fh });
}

/**
 * 注册行走 / 待机动画（幂等：重复调用不会重复创建）。
 * @param {Phaser.Scene} scene
 */
export function registerPlayerAnimations(scene) {
  if (scene.anims.exists('player-walk-down')) return;

  scene.anims.create({
    key: 'player-walk-down',
    frames: scene.anims.generateFrameNumbers(SHEET_KEY, { start: 0, end: 3 }),
    frameRate: 9,
    repeat: -1,
  });

  scene.anims.create({
    key: 'player-walk-up',
    frames: scene.anims.generateFrameNumbers(SHEET_KEY, { start: 4, end: 7 }),
    frameRate: 9,
    repeat: -1,
  });

  scene.anims.create({
    key: 'player-idle-down',
    frames: [{ key: SHEET_KEY, frame: 0 }],
    frameRate: 1,
  });

  scene.anims.create({
    key: 'player-idle-up',
    frames: [{ key: SHEET_KEY, frame: 4 }],
    frameRate: 1,
  });
}

export { SHEET_KEY };
