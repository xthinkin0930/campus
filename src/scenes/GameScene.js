import Phaser from 'phaser';
import campusData from '../data/campusData.json';
import { parseCampusData } from '../systems/BuildingData.js';
import { createPlayer } from '../player/Player.js';
import { applyPlayerMovement, updatePlayerMoveAnimation } from '../player/PlayerController.js';
import { createCampusBackground } from '../map/CampusBackground.js';
import { BuildingTriggerManager } from '../map/BuildingTriggerManager.js';
import { InputSystem } from '../systems/InputSystem.js';
import { setupCameraFollow } from '../systems/CameraFollowSystem.js';
import { BuildingPopup } from '../ui/BuildingPopup.js';
import { ensurePlayerSpriteSheet, registerPlayerAnimations, SHEET_KEY } from '../player/PlayerSprites.js';
import { playQuestCompleteCelebration } from '../effects/Celebration.js';

/**
 * 主场景：静态校园图作为世界背景，矩形区域触发建筑介绍 UI。
 */
export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });

    // 第一阶段：校园基础探索任务
    this.questTargets = new Set(['library', 'gym_main', 'edu_bldg_1']);

    // 第二阶段：前往22号楼报到任务（使用 21-22 楼宿舍区触发区域）
    this.followupTask = {
      id: 'report_22_dorm',
      targetBuildingId: 'living_west',
      started: false,
      completed: false,
    };

    // 统一任务状态管理（避免影响旧逻辑）
    this.taskState = {
      stage1Completed: false,
      stage2NpcSpawned: false,
      finalSettled: false,
    };

    this.visitedBuildings = new Set();
    this.checkedInBuildings = new Set();
    this._questCompleteCelebrated = false;
    this._welcomeShown = false;
  }

  create() {
    const { worldWidth, worldHeight, buildings } = parseCampusData(campusData);
    this.buildings = buildings;

    this.physics.world.setBounds(0, 0, worldWidth, worldHeight);
    createCampusBackground(this, 'campus_map', worldWidth, worldHeight, { stretch: true });

    this.inputSystem = new InputSystem(this);

    const south = buildings.find((b) => b.id === 'south_gate');
    const southCenterX = south ? south.zone.x + south.zone.width / 2 : worldWidth / 2;
    const southCenterY = south ? south.zone.y + south.zone.height / 2 : worldHeight - 80;

    this.player = createPlayer(this, southCenterX, southCenterY);

    setupCameraFollow(this, this.player, worldWidth, worldHeight, {
      lerpX: 0.14,
      lerpY: 0.14,
    });

    this.buildingPopup = new BuildingPopup(this);

    this.triggerManager = new BuildingTriggerManager(this, buildings, {
      onBuildingEnter: (building) => {
        this.visitedBuildings.add(building.id);

        // 进入建筑即自动打卡（由 BuildingPopup 自动发出事件）
        this.buildingPopup.show(building, {
          isTaskTarget: this.questTargets.has(building.id),
          alreadyCheckedIn: this.checkedInBuildings.has(building.id),
        });

        // 第二阶段：进入22号楼区域自动判定完成
        if (
          this.followupTask.started &&
          !this.followupTask.completed &&
          building.id === this.followupTask.targetBuildingId
        ) {
          this.completeFollowupTask();
        }
      },
      onBuildingExit: (buildingId) => {
        if (this.buildingPopup.isVisible() && this.buildingPopup.currentBuildingId === buildingId) {
          this.buildingPopup.hide();
        }
      },
    });

    this.events.on('BUILDING_CHECKIN_COMPLETE', this.onBuildingCheckinComplete, this);

    BuildingTriggerManager.setDebugZonesVisible(this, buildings, true);

    // 开局引导 NPC
    this.createGuideNpc(southCenterX, southCenterY);
    this.createNpcDialogUI();

    // 新增：任务栏 + 目标高亮 + 最终结算弹窗
    this.createTaskTrackerUI();
    this.createTargetHighlight();
    this.createFinalSettlementModal();

    this.createWelcomeOverlay();
    this.showWelcomeOverlayOnce();
  }

  createGuideNpc(southCenterX, southCenterY) {
    const npcX = southCenterX + 64;
    const npcY = southCenterY - 24;

    ensurePlayerSpriteSheet(this);
    registerPlayerAnimations(this);

    this.guideNPC = this.add.sprite(npcX, npcY, SHEET_KEY, 0).setDepth(20);
    this.guideNPC.setTint(0xfacc15);
    this.guideNPC.setData('lastVert', 'down');
    this.guideNPC.anims.play('player-idle-down');

    this.add
      .text(npcX, npcY - 34, 'GuideNPC', {
        fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
        fontSize: '12px',
        color: '#fef3c7',
      })
      .setOrigin(0.5)
      .setDepth(21);

    this.npcExclaim = this.add
      .text(npcX, npcY - 52, '!', {
        fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
        fontSize: '28px',
        color: '#fde047',
        fontStyle: 'bold',
        stroke: '#7c2d12',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(25);

    this.tweens.add({
      targets: this.npcExclaim,
      alpha: { from: 1, to: 0.25 },
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  // 新增：第二阶段 NPC（问鼎广场）
  createWendingNpc() {
    if (this.taskState.stage2NpcSpawned) return;

    const wending = this.buildings.find((b) => b.id === 'wending_square');
    if (!wending) return;

    this.taskState.stage2NpcSpawned = true;

    const npcX = wending.zone.x + wending.zone.width / 2;
    const npcY = wending.zone.y + wending.zone.height / 2 - 10;

    this.wendingNPC = this.add.sprite(npcX, npcY, SHEET_KEY, 0).setDepth(20);
    this.wendingNPC.setTint(0xfacc15);
    this.wendingNPC.setData('lastVert', 'down');
    this.wendingNPC.anims.play('player-idle-down');

    // 淡入动画
    this.wendingNPC.setAlpha(0);
    this.tweens.add({
      targets: this.wendingNPC,
      alpha: 1,
      duration: 650,
      ease: 'Sine.easeOut',
    });

    // 头顶“！”标记
    this.wendingNpcExclaim = this.add
      .text(npcX, npcY - 50, '!', {
        fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
        fontSize: '28px',
        color: '#fde047',
        fontStyle: 'bold',
        stroke: '#7c2d12',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(25)
      .setAlpha(0);

    this.tweens.add({
      targets: this.wendingNpcExclaim,
      alpha: 1,
      duration: 650,
      ease: 'Sine.easeOut',
    });

    this.tweens.add({
      targets: this.wendingNpcExclaim,
      y: this.wendingNpcExclaim.y - 4,
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  createNpcDialogUI() {
    this.npcDialogText = this.add
      .text(this.scale.width / 2, this.scale.height - 40, '', {
        fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
        fontSize: '16px',
        color: '#f8fafc',
        backgroundColor: '#0f172acc',
        padding: { left: 12, right: 12, top: 8, bottom: 8 },
        align: 'center',
        wordWrap: { width: Math.max(320, this.scale.width - 60) },
      })
      .setOrigin(0.5, 1)
      .setScrollFactor(0)
      .setDepth(2100)
      .setVisible(false);

    this.npcGuideArrow = this.add
      .text(this.scale.width - 30, 34, '⬅ 学长在这边', {
        fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
        fontSize: '18px',
        color: '#fde68a',
        backgroundColor: '#111827cc',
        padding: { left: 8, right: 8, top: 4, bottom: 4 },
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(2300)
      .setVisible(true);

    this.tweens.add({
      targets: this.npcGuideArrow,
      x: this.scale.width - 36,
      duration: 480,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  // 任务栏 UI
  createTaskTrackerUI() {
    this.taskTrackerText = this.add
      .text(16, 14, '', {
        fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
        fontSize: '15px',
        color: '#e2e8f0',
        backgroundColor: '#0f172acc',
        padding: { left: 10, right: 10, top: 8, bottom: 8 },
      })
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(2200);

    this.updateTaskTrackerText();
  }

  updateTaskTrackerText() {
    const doneCount = [...this.questTargets].filter((id) => this.checkedInBuildings.has(id)).length;

    let text = `任务进度：校园打卡 ${doneCount}/${this.questTargets.size}`;

    if (this.taskState.stage1Completed && !this.followupTask.completed) {
      text += '\n当前目标：前往22号楼寝室报道';
    }
    if (this.followupTask.completed) {
      text += '\n当前目标：已完成全部任务';
    }

    this.taskTrackerText?.setText(text);
  }

  // 地图高亮 + 小地图替代引导标记（若无小地图系统）
  createTargetHighlight() {
    this.targetHighlight = this.add.graphics().setDepth(60);
  }

  updateTargetHighlight() {
    if (!this.targetHighlight) return;
    this.targetHighlight.clear();

    if (!this.followupTask.started || this.followupTask.completed) return;

    const b = this.buildings.find((item) => item.id === this.followupTask.targetBuildingId);
    if (!b) return;

    // 地图高亮框
    this.targetHighlight.lineStyle(4, 0xf59e0b, 0.95);
    this.targetHighlight.strokeRect(b.zone.x, b.zone.y, b.zone.width, b.zone.height);

    // 引导标记（如果没有独立小地图系统，这里提供屏幕内导向）
    if (!this.followupGuideMarker) {
      this.followupGuideMarker = this.add
        .text(b.zone.x + b.zone.width / 2, b.zone.y - 14, '📍22号楼', {
          fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
          fontSize: '16px',
          color: '#fbbf24',
          backgroundColor: '#111827cc',
          padding: { left: 6, right: 6, top: 3, bottom: 3 },
        })
        .setOrigin(0.5, 1)
        .setDepth(80);

      this.tweens.add({
        targets: this.followupGuideMarker,
        y: this.followupGuideMarker.y - 6,
        duration: 500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  createWelcomeOverlay() {
    const w = this.scale.width;
    const h = this.scale.height;

    this.welcomeOverlay = this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.55).setScrollFactor(0).setDepth(3000);
    this.welcomePanel = this.add.rectangle(w / 2, h / 2, Math.min(760, w - 48), 220, 0x0f172a, 0.96).setScrollFactor(0).setDepth(3001);
    this.welcomePanel.setStrokeStyle(2, 0x60a5fa, 0.9);

    this.welcomeText = this.add
      .text(
        w / 2,
        h / 2 - 20,
        '恭喜你来到了杭州电子科技大学，\n接下来请在电子地图上找到学长领取你的打卡任务吧！',
        {
          fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
          fontSize: '24px',
          color: '#f8fafc',
          align: 'center',
          lineSpacing: 10,
          wordWrap: { width: Math.min(680, w - 90) },
        }
      )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(3002);

    this.welcomeHint = this.add
      .text(w / 2, h / 2 + 76, '按 空格 / ESC 继续', {
        fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
        fontSize: '16px',
        color: '#bfdbfe',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(3002);

    this.setWelcomeVisible(false);
  }

  setWelcomeVisible(visible) {
    this.welcomeOverlay?.setVisible(visible);
    this.welcomePanel?.setVisible(visible);
    this.welcomeText?.setVisible(visible);
    this.welcomeHint?.setVisible(visible);
  }

  showWelcomeOverlayOnce() {
    if (this._welcomeShown) return;
    this._welcomeShown = true;
    this.setWelcomeVisible(true);

    if (this.guideNPC) {
      this.cameras.main.pan(this.guideNPC.x, this.guideNPC.y, 900, 'Sine.easeInOut', false, (_cam, progress) => {
        if (progress >= 1) {
          this.time.delayedCall(700, () => {
            this.cameras.main.pan(this.player.x, this.player.y, 800, 'Sine.easeInOut');
          });
        }
      });
    }
  }

  onBuildingCheckinComplete(payload) {
    const buildingId = payload?.buildingId;
    if (!buildingId) return;

    this.checkedInBuildings.add(buildingId);
    this.updateTaskTrackerText();

    const allDone = [...this.questTargets].every((id) => this.checkedInBuildings.has(id));
    if (allDone && !this._questCompleteCelebrated) {
      this._questCompleteCelebrated = true;
      this.taskState.stage1Completed = true;
      playQuestCompleteCelebration(this);
      this.createWendingNpc(); // 仅第一阶段完成后生成一次
    }
  }

  startFollowupTask() {
    if (this.followupTask.started || this.followupTask.completed) return;
    this.followupTask.started = true;
    this.updateTaskTrackerText();
    this.updateTargetHighlight();
  }

  completeFollowupTask() {
    if (this.followupTask.completed) return;
    this.followupTask.completed = true;
    this.updateTaskTrackerText();

    this.followupGuideMarker?.destroy();
    this.followupGuideMarker = null;
    this.updateTargetHighlight();

    this.showFinalSettlementModal();
  }

  tryInteractWithGuideNpc() {
    if (!this.inputSystem?.isSpaceJustDown()) return;

    if (this.wendingNPC) {
      const dist2 = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.wendingNPC.x, this.wendingNPC.y);
      if (dist2 <= 90) {
        this.showNpcDialog('你已经完成了校园基础探索，\n接下来请前往 22 号楼寝室完成报到。');
        this.startFollowupTask();
        return;
      }
    }

    if (!this.guideNPC) return;
    const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.guideNPC.x, this.guideNPC.y);
    if (dist > 90) return;

    const completed = [...this.questTargets].every((id) => this.checkedInBuildings.has(id));
    if (completed) {
      this.showNpcDialog('基础探索已完成！请前往问鼎广场寻找下一位引导员。');
    } else {
      this.showNpcDialog('你好，新同学！请先去【图书馆】、【体育馆】和【1教】转转，完成校园打卡任务吧！');
    }
  }

  showNpcDialog(text) {
    if (!this.npcDialogText) return;
    this.npcDialogText.setText(text);
    this.npcDialogText.setVisible(true);

    if (this._npcDialogTimer) this._npcDialogTimer.remove(false);
    this._npcDialogTimer = this.time.delayedCall(3600, () => {
      this.npcDialogText?.setVisible(false);
    });
  }

  // 最终结算弹窗
  createFinalSettlementModal() {
    const w = this.scale.width;
    const h = this.scale.height;

    this.finalMask = this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.56).setScrollFactor(0).setDepth(4100).setVisible(false);

    this.finalPanel = this.add.container(w / 2, h / 2).setScrollFactor(0).setDepth(4101).setVisible(false);

    const panelBg = this.add.rectangle(0, 0, Math.min(660, w - 56), 260, 0x0f172a, 0.96);
    panelBg.setStrokeStyle(2, 0x22d3ee, 0.95);

    const title = this.add
      .text(0, -86, '恭喜完成校园探索！', {
        fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#f8fafc',
      })
      .setOrigin(0.5);

    const body = this.add
      .text(0, -20, '恭喜你已经基本了解杭电校园，\n接下来请开始你的校园生活吧！', {
        fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
        fontSize: '20px',
        align: 'center',
        color: '#e2e8f0',
      })
      .setOrigin(0.5);

    const btn = this.add
      .text(0, 72, '开始校园生活', {
        fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
        fontSize: '20px',
        color: '#082f49',
        backgroundColor: '#67e8f9',
        padding: { left: 14, right: 14, top: 8, bottom: 8 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    btn.on('pointerdown', () => {
      this.finalMask?.setVisible(false);
      this.finalPanel?.setVisible(false);
    });

    this.finalPanel.add([panelBg, title, body, btn]);
  }

  showFinalSettlementModal() {
    if (this.taskState.finalSettled) return;
    this.taskState.finalSettled = true;

    this.finalMask?.setVisible(true);
    this.finalPanel?.setVisible(true);
    this.finalPanel?.setScale(0.82);
    this.finalPanel?.setAlpha(0);

    this.tweens.add({
      targets: this.finalPanel,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 340,
      ease: 'Back.easeOut',
    });

    // 庆祝特效（复用现有粒子庆祝）
    playQuestCompleteCelebration(this);
  }

  update() {
    if (!this.player || !this.inputSystem || !this.triggerManager) return;

    if (this.welcomeOverlay?.visible) {
      this.player.setVelocity(0, 0);
      if (this.inputSystem.isEscJustDown() || this.inputSystem.isSpaceJustDown()) {
        this.setWelcomeVisible(false);
      }
      return;
    }

    applyPlayerMovement(this.player, this.inputSystem, 240);
    updatePlayerMoveAnimation(this.player, this.inputSystem);

    if (this.inputSystem.isEscJustDown() && this.buildingPopup?.isVisible()) {
      const id = this.buildingPopup.currentBuildingId;
      this.buildingPopup.hide();
      if (id) this.triggerManager.notifyPopupClosedByEsc(id);
    }

    this.triggerManager.update(this.player);
    this.tryInteractWithGuideNpc();
    this.updateTargetHighlight();

    if (this.npcGuideArrow && this.guideNPC) {
      const nearNpc = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.guideNPC.x, this.guideNPC.y) < 110;
      if (nearNpc) this.npcGuideArrow.setVisible(false);
    }
  }

  shutdown() {
    this.events.off('BUILDING_CHECKIN_COMPLETE', this.onBuildingCheckinComplete, this);
    this.buildingPopup?.destroy();
    this.npcDialogText?.destroy();
    this.npcGuideArrow?.destroy();
    this.npcExclaim?.destroy();
    this.welcomeOverlay?.destroy();
    this.welcomePanel?.destroy();
    this.welcomeText?.destroy();
    this.welcomeHint?.destroy();
    this.taskTrackerText?.destroy();
    this.targetHighlight?.destroy();
    this.followupGuideMarker?.destroy();
    this.wendingNpcExclaim?.destroy();
    this.wendingNPC?.destroy();
    this.finalMask?.destroy();
    this.finalPanel?.destroy();
    this._npcDialogTimer?.remove(false);
  }
}
