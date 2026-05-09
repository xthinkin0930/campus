import Phaser from 'phaser';

/**
 * 建筑介绍弹窗（自动打卡版）：
 * 1) 固定在屏幕中心（scrollFactor = 0）
 * 2) 半透明遮罩 + 居中面板
 * 3) 进入任务建筑后自动进入“打卡成功”并发出事件
 */
export class BuildingPopup {
  constructor(scene) {
    this.scene = scene;
    this.root = null;
    this.overlay = null;
    this.titleText = null;
    this.bodyText = null;
    this.statusText = null;
    this.currentBuildingId = null;

    this._currentBuilding = null;
    this._lockedAfterSuccess = false;

    this.build();
  }

  build() {
    const w = this.scene.scale.width;
    const h = this.scene.scale.height;

    this.root = this.scene.add.container(w / 2, h / 2);
    this.root.setScrollFactor(0);
    this.root.setDepth(2000);
    this.root.setVisible(false);

    this.overlay = this.scene.add.rectangle(0, 0, w, h, 0x000000, 0.45).setOrigin(0.5);

    const panelW = Math.min(560, w - 48);
    const panelH = 300;
    const panel = this.scene.add.rectangle(0, 0, panelW, panelH, 0x0f172a, 0.94);
    panel.setStrokeStyle(2, 0x38bdf8, 0.9);

    this.titleText = this.scene.add.text(0, -panelH / 2 + 24, '', {
      fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
      fontSize: '24px',
      color: '#f8fafc',
      fontStyle: 'bold',
    });
    this.titleText.setOrigin(0.5, 0);

    this.bodyText = this.scene.add.text(0, -panelH / 2 + 72, '', {
      fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
      fontSize: '16px',
      color: '#e2e8f0',
      wordWrap: { width: panelW - 56 },
      align: 'left',
      lineSpacing: 8,
    });
    this.bodyText.setOrigin(0.5, 0);

    this.statusText = this.scene.add
      .text(0, panelH / 2 - 52, '', {
        fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
        fontSize: '16px',
        color: '#86efac',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const hint = this.scene.add.text(0, panelH / 2 - 24, '按 ESC 关闭', {
      fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
      fontSize: '13px',
      color: '#94a3b8',
    });
    hint.setOrigin(0.5);

    this.root.add([this.overlay, panel, this.titleText, this.bodyText, this.statusText, hint]);

    this.scene.scale.on('resize', this.onResize, this);
  }

  onResize(gameSize) {
    if (!this.root || !this.overlay) return;
    this.root.setPosition(gameSize.width / 2, gameSize.height / 2);
    this.overlay.setSize(gameSize.width, gameSize.height);
  }

  /**
   * 显示建筑弹窗。若是任务建筑，将自动触发打卡成功并广播事件。
   * @param {{id:string,name:string,description:string,purpose?:string}} building
   * @param {{isTaskTarget?:boolean,alreadyCheckedIn?:boolean}} opts
   */
  show(building, opts = {}) {
    if (!this.root || !this.titleText || !this.bodyText || !this.statusText) return;

    this._currentBuilding = {
      ...building,
      isTaskTarget: Boolean(opts.isTaskTarget),
    };
    this.currentBuildingId = building.id;
    this._lockedAfterSuccess = Boolean(opts.alreadyCheckedIn);

    this.titleText.setText(building.name);
    this.bodyText.setText([
      `建筑介绍：${building.description}`,
      `建筑用途：${building.purpose ?? '暂无说明'}`,
    ].join('\n\n'));

    this.root.setVisible(true);

    if (this._currentBuilding.isTaskTarget) {
      if (this._lockedAfterSuccess) {
        this.statusText.setText('✅ 打卡成功（已完成）');
      } else {
        this.statusText.setText('正在打卡中...');
        this.scene.time.delayedCall(220, () => {
          if (this.root?.visible && this.currentBuildingId === building.id) {
            this._enterSuccessStateAndEmit();
          }
        });
      }
    } else {
      this.statusText.setText('');
    }
  }

  _enterSuccessStateAndEmit() {
    if (this._lockedAfterSuccess) return;

    this._lockedAfterSuccess = true;
    this.statusText?.setText('✅ 打卡成功（任务进度已记录）');

    if (this.currentBuildingId && this._currentBuilding?.isTaskTarget) {
      this.scene.events.emit('BUILDING_CHECKIN_COMPLETE', { buildingId: this.currentBuildingId });
    }
  }

  hide() {
    if (!this.root) return;
    this.root.setVisible(false);
    this.currentBuildingId = null;
    this._currentBuilding = null;
    this._lockedAfterSuccess = false;
    this.statusText?.setText('');
  }

  isVisible() {
    return this.root?.visible ?? false;
  }

  destroy() {
    this.scene.scale.off('resize', this.onResize, this);
    this.root?.destroy(true);
    this.root = null;
    this.overlay = null;
    this.titleText = null;
    this.bodyText = null;
    this.statusText = null;
    this.currentBuildingId = null;
    this._currentBuilding = null;
  }
}
