/**
 * 玩家移动与动画：与 InputSystem 解耦，便于后续接入虚拟摇杆。
 */

/**
 * @param {Phaser.Types.Physics.Arcade.SpriteWithDynamicBody} player
 * @param {{ getMovementVector: () => { x: number; y: number } }} inputSystem
 * @param {number} speed
 */
export function applyPlayerMovement(player, inputSystem, speed = 230) {
  const v = inputSystem.getMovementVector();
  player.setVelocity(v.x * speed, v.y * speed);
}

/**
 * 根据输入更新行走/待机帧动画（左右共用下行走并 flipX）。
 * @param {Phaser.Types.Physics.Arcade.SpriteWithDynamicBody} player
 * @param {{ getMovementVector: () => { x: number; y: number } }} inputSystem
 */
export function updatePlayerMoveAnimation(player, inputSystem) {
  const v = inputSystem.getMovementVector();
  const moving = Math.abs(v.x) > 0.02 || Math.abs(v.y) > 0.02;

  if (!moving) {
    const last = player.getData('lastVert') === 'up' ? 'up' : 'down';
    if (last === 'up') player.anims.play('player-idle-up', true);
    else player.anims.play('player-idle-down', true);
    return;
  }

  if (v.y > 0.02) {
    player.setData('lastVert', 'down');
    player.setFlipX(false);
    player.anims.play('player-walk-down', true);
  } else if (v.y < -0.02) {
    player.setData('lastVert', 'up');
    player.setFlipX(false);
    player.anims.play('player-walk-up', true);
  } else {
    player.setFlipX(v.x < -0.02);
    player.anims.play('player-walk-down', true);
  }
}
