import Phaser from 'phaser';

/**
 * 建筑触发区域管理：
 * - 根据逻辑矩形检测进出
 * - 检测玩家中心点进出区域
 * - 进入时请求打开弹窗；ESC 关闭后同区域内不再重复弹出，直到离开再进入
 */

/**
 * @typedef {{ id: string; name: string; description: string; purpose?: string; zone: { x: number; y: number; width: number; height: number }; color?: string }} BuildingRecord
 */

/**
 * @param {Phaser.Types.Physics.Arcade.SpriteWithDynamicBody | Phaser.GameObjects.Sprite} player
 * @param {{ x: number; y: number; width: number; height: number }} zone
 */
function isPlayerInZone(player, zone) {
  const rect = new Phaser.Geom.Rectangle(zone.x, zone.y, zone.width, zone.height);
  return Phaser.Geom.Rectangle.Contains(rect, player.x, player.y);
}

export class BuildingTriggerManager {
  /**
   * @param {Phaser.Scene} scene
   * @param {Array<BuildingRecord>} buildings
   * @param {{ onBuildingEnter: (building: BuildingRecord) => void; onBuildingExit?: (buildingId: string) => void }} handlers
   */
  constructor(scene, buildings, handlers) {
    this.scene = scene;
    this.buildings = buildings;
    this.handlers = handlers;

    /** @type {string | null} */
    this._insideId = null;
    /** ESC 关闭后抑制同区域再次弹出，直到离开 */
    this._suppressReopenForId = null;
  }

  /**
   * 每帧调用：由 GameScene.update 转发
   * @param {Phaser.Types.Physics.Arcade.SpriteWithDynamicBody | Phaser.GameObjects.Sprite} player
   */
  update(player) {
    const inside = this.buildings.find((b) => isPlayerInZone(player, b.zone));

    if (inside) {
      if (this._insideId !== inside.id) {
        this._insideId = inside.id;
        if (this._suppressReopenForId !== inside.id) {
          this.handlers.onBuildingEnter(inside);
        }
      }
    } else if (this._insideId) {
      const leftId = this._insideId;
      this._insideId = null;
      if (this._suppressReopenForId === leftId) {
        this._suppressReopenForId = null;
      }
      this.handlers.onBuildingExit?.(leftId);
    }
  }

  /**
   * 当玩家在本区域内按 ESC 关闭弹窗时调用，避免同区域反复弹出。
   * @param {string} buildingId
   */
  notifyPopupClosedByEsc(buildingId) {
    if (this._insideId === buildingId) {
      this._suppressReopenForId = buildingId;
    }
  }

  /**
   * 点击上传图片后立即视为打卡成功，允许当前区域保持已完成状态。
   * @param {string} buildingId
   */
  notifyCheckedIn(buildingId) {
    if (this._insideId === buildingId) {
      this._suppressReopenForId = buildingId;
    }
  }

  /**
   * 调试：绘制半透明触发框（可选在 GameScene 中开关）。
   * @param {Phaser.Scene} scene
   * @param {Array<BuildingRecord>} buildings
   * @param {boolean} visible
   */
  static setDebugZonesVisible(scene, buildings, visible) {
    if (!scene.__debugZoneGraphics) {
      scene.__debugZoneGraphics = scene.add.graphics().setDepth(5);
    }
    const graphics = scene.__debugZoneGraphics;
    graphics.clear();
    if (!visible) return;

    buildings.forEach((b) => {
      const { x, y, width, height } = b.zone;
      graphics.fillStyle(0x22c55e, 0.4);
      graphics.lineStyle(2, 0x16a34a, 0.9);
      graphics.fillRect(x, y, width, height);
      graphics.strokeRect(x, y, width, height);
    });
  }
}
