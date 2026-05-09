/**
 * 校园静态背景：将整张 `campus-map` 纹理铺满世界坐标系。
 * 使用 setDisplaySize 保持与逻辑世界 worldWidth/worldHeight 一致（等比或拉伸由 stretch 控制）。
 */

/**
 * @param {Phaser.Scene} scene
 * @param {string} textureKey 已在缓存中的地图纹理键
 * @param {number} worldWidth 世界宽度（与摄像机边界、触发器坐标一致）
 * @param {number} worldHeight 世界高度
 * @param {{ stretch?: boolean }} [opts] stretch=true 时强制铺满；false 时保持纹理宽高比居中（可能留边）
 * @returns {{ image: Phaser.GameObjects.Image; width: number; height: number }}
 */
export function createCampusBackground(scene, textureKey, worldWidth, worldHeight, opts = {}) {
  const stretch = opts.stretch ?? true;

  const image = scene.add.image(0, 0, textureKey).setOrigin(0, 0).setDepth(0);

  if (stretch) {
    image.setDisplaySize(worldWidth, worldHeight);
  } else {
    const tex = scene.textures.get(textureKey).getSourceImage();
    const scale = Math.min(worldWidth / tex.width, worldHeight / tex.height);
    image.setScale(scale);
    image.setPosition((worldWidth - tex.width * scale) / 2, (worldHeight - tex.height * scale) / 2);
  }

  return { image, width: worldWidth, height: worldHeight };
}
