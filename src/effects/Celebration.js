import Phaser from 'phaser';

/**
 * 任务完成庆祝效果：中心提示 + 星点粒子动画。
 * @param {Phaser.Scene} scene
 */
export function playQuestCompleteCelebration(scene) {
  const cx = scene.scale.width / 2;
  const cy = scene.scale.height / 2;

  const text = scene.add
    .text(cx, cy - 40, '🎉 打卡任务完成！', {
      fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
      fontSize: '32px',
      fontStyle: 'bold',
      color: '#fde68a',
      stroke: '#7c2d12',
      strokeThickness: 6,
    })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(2600)
    .setAlpha(0);

  const particles = scene.add.particles(cx, cy + 20, '__WHITE', {
    speed: { min: 40, max: 220 },
    angle: { min: 0, max: 360 },
    scale: { start: 0.4, end: 0 },
    lifespan: 900,
    quantity: 6,
    blendMode: 'ADD',
    emitting: false,
  });
  particles.setScrollFactor(0);
  particles.setDepth(2550);

  scene.tweens.add({
    targets: text,
    alpha: 1,
    y: cy - 60,
    duration: 260,
    ease: 'Quad.easeOut',
    onComplete: () => {
      particles.explode(40, cx, cy + 20);
      scene.time.delayedCall(1200, () => {
        scene.tweens.add({
          targets: text,
          alpha: 0,
          duration: 380,
          onComplete: () => text.destroy(),
        });
        scene.time.delayedCall(500, () => particles.destroy());
      });
    },
  });
}
