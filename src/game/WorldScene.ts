import Phaser from 'phaser';
import { gridToIso, isoToGrid, TILE_W, TILE_H } from './IsoMath';
import { CombatEngine, CombatStats } from './CombatEngine';
import { EventBus, GameEvents } from './EventBus';
import { SaveManager } from '../storage/SaveManager';
import { JOB_SKILLS } from './Skills';
import { ITEM_DB, MONSTER_DROPS } from './Items';

interface Monster {
  name: string;
  gx: number;
  gy: number;
  hp: number;
  maxHp: number;
  baseExp: number;
  jobExp: number;
  zenyMin: number;
  zenyMax: number;
  stats: CombatStats;
  container: Phaser.GameObjects.Container;
  hpBar: Phaser.GameObjects.Graphics;
  alive: boolean;
}

interface MapConfig {
  id: string;
  name: string;
  tileA: number;
  tileB: number;
  pathColor: number;
  lineColor: number;
  portalGx: number;
  portalGy: number;
  portalTargetMap: string;
  portalTargetSpawn: { gx: number; gy: number };
  portalLabel: string;
  spawns: Array<{
    gx: number; gy: number; name: string; color: number;
    hp: number; bExp: number; jExp: number; zMin: number; zMax: number; def: number;
  }>;
}

const MAPS: Record<string, MapConfig> = {
  prontera_field: {
    id: 'prontera_field',
    name: '普隆德拉南門',
    tileA: 0x5c913b,
    tileB: 0x528234,
    pathColor: 0xc2b280,
    lineColor: 0x3b6123,
    portalGx: 14,
    portalGy: 2,
    portalTargetMap: 'sograt_desert',
    portalTargetSpawn: { gx: 3, gy: 13 },
    portalLabel: '往沙漠',
    spawns: [
      { gx: 11, gy: 8, name: '綠波利', color: 0x4ade80, hp: 100, bExp: 45, jExp: 35, zMin: 15, zMax: 35, def: 4 },
      { gx: 5, gy: 10, name: '綠波利', color: 0x4ade80, hp: 100, bExp: 45, jExp: 35, zMin: 15, zMax: 35, def: 4 },
      { gx: 10, gy: 12, name: '藍波利', color: 0x38bdf8, hp: 150, bExp: 65, jExp: 50, zMin: 25, zMax: 55, def: 6 },
      { gx: 12, gy: 5, name: '紅波利', color: 0xf87171, hp: 180, bExp: 80, jExp: 65, zMin: 35, zMax: 75, def: 7 },
    ],
  },
  sograt_desert: {
    id: 'sograt_desert',
    name: '蘇克拉特沙漠',
    tileA: 0xd9b36c,
    tileB: 0xcba155,
    pathColor: 0xa67c37,
    lineColor: 0x8f6b29,
    portalGx: 2,
    portalGy: 14,
    portalTargetMap: 'prontera_field',
    portalTargetSpawn: { gx: 13, gy: 3 },
    portalLabel: '回南門',
    spawns: [
      { gx: 9, gy: 9, name: '蝗蟲', color: 0x84cc16, hp: 220, bExp: 110, jExp: 85, zMin: 45, zMax: 85, def: 8 },
      { gx: 12, gy: 11, name: '大嘴鳥', color: 0xf59e0b, hp: 300, bExp: 150, jExp: 115, zMin: 65, zMax: 120, def: 10 },
      { gx: 7, gy: 6, name: '沙漠之狼', color: 0xb45309, hp: 380, bExp: 200, jExp: 150, zMin: 90, zMax: 160, def: 12 },
      { gx: 13, gy: 4, name: '沙漠之狼', color: 0x92400e, hp: 420, bExp: 220, jExp: 165, zMin: 100, zMax: 180, def: 14 },
    ],
  },
};

const JOB_CONFIG: Record<string, { name: string; color: number; baseAspd: number; weaponAtk: number }> = {
  novice: { name: '初心者', color: 0x38bdf8, baseAspd: 152, weaponAtk: 24 },
  swordsman: { name: '劍士', color: 0xef4444, baseAspd: 155, weaponAtk: 34 },
  mage: { name: '魔法師', color: 0xa855f7, baseAspd: 145, weaponAtk: 20 },
  archer: { name: '弓箭手', color: 0x22c55e, baseAspd: 154, weaponAtk: 30 },
  acolyte: { name: '服事', color: 0xfacc15, baseAspd: 148, weaponAtk: 22 },
  thief: { name: '盜賊', color: 0x64748b, baseAspd: 162, weaponAtk: 28 },
  merchant: { name: '商人', color: 0xf97316, baseAspd: 148, weaponAtk: 32 },
};

export class WorldScene extends Phaser.Scene {
  private mapSize = 16;
  private currentMapId = 'prontera_field';
  private playerGx = 8;
  private playerGy = 8;
  private targetGx = 8;
  private targetGy = 8;
  private targetMonster: Monster | null = null;
  private nextAttackTime = 0;
  private skillCooldownEnd = 0;
  private spRegenTimer = 0;
  private portalCooldown = 0;

  private mapGraphics!: Phaser.GameObjects.Graphics;
  private portalContainer!: Phaser.GameObjects.Container;
  private playerContainer!: Phaser.GameObjects.Container;
  private playerBody!: Phaser.GameObjects.Arc;
  private playerLabel!: Phaser.GameObjects.Text;
  private marker!: Phaser.GameObjects.Graphics;
  private hudText!: Phaser.GameObjects.Text;
  private monsters: Monster[] = [];

  private sp = 60;
  private maxSp = 60;

  private player = {
    jobId: 'novice',
    name: '初心者',
    baseLevel: 1,
    baseExp: 0,
    baseExpMax: 100,
    jobLevel: 1,
    jobExp: 0,
    jobExpMax: 80,
    statPoints: 12,
    skillPoints: 0,
    zeny: 0,
    refineLevel: 0,
    inventory: {} as Record<string, number>,
    stats: {
      baseLevel: 1,
      str: 5,
      agi: 5,
      vit: 5,
      int: 1,
      dex: 5,
      luk: 1,
      weaponAtk: 24,
      baseAspd: 152,
      def: 5,
      softDef: 3,
    } as CombatStats,
  };

  constructor() {
    super('WorldScene');
  }

  async create() {
    const saved = await SaveManager.load('main_char');
    if (saved) {
      this.player.jobId = saved.jobId || 'novice';
      this.player.name = saved.name || '初心者';
      this.player.baseLevel = saved.baseLevel;
      this.player.baseExp = saved.baseExp;
      this.player.baseExpMax = saved.baseExpMax;
      this.player.jobLevel = saved.jobLevel;
      this.player.jobExp = saved.jobExp;
      this.player.jobExpMax = saved.jobExpMax;
      this.player.statPoints = saved.statPoints;
      this.player.skillPoints = saved.skillPoints;
      this.player.zeny = saved.zeny ?? 0;
      this.player.refineLevel = saved.refineLevel ?? 0;
      this.player.inventory = saved.inventory ?? {};
      this.player.stats = saved.stats;
    }

    this.maxSp = 50 + this.player.stats.int * 8;
    this.sp = this.maxSp;

    this.mapGraphics = this.add.graphics().setDepth(-1000);
    this.createMoveMarker();
    this.createPlayer();
    this.loadMap(this.currentMapId, 8, 8);
    this.createHud();

    EventBus.off(GameEvents.ALLOCATE_STAT);
    EventBus.on(GameEvents.ALLOCATE_STAT, (key: 'str' | 'agi' | 'vit' | 'int' | 'dex' | 'luk') => {
      if (this.player.statPoints > 0) {
        this.player.stats[key] += 1;
        this.player.statPoints -= 1;
        if (key === 'vit') {
          this.player.stats.softDef = Math.floor(this.player.stats.vit * 0.8);
        }
        if (key === 'int') {
          this.maxSp = 50 + this.player.stats.int * 8;
          this.sp = Math.min(this.maxSp, this.sp + 8);
        }
        this.refreshHud();
        this.emitState();
        this.autoSave();
      }
    });

    EventBus.off(GameEvents.CHANGE_JOB);
    EventBus.on(GameEvents.CHANGE_JOB, (jobId: string) => {
      const cfg = JOB_CONFIG[jobId];
      if (!cfg) return;
      this.player.jobId = jobId;
      this.player.name = cfg.name;
      this.player.stats.baseAspd = cfg.baseAspd;
      this.player.stats.weaponAtk = cfg.weaponAtk + this.player.refineLevel * 6;
      this.playerBody.setFillStyle(cfg.color);
      this.playerLabel.setText(cfg.name);
      this.floatingText(this.playerContainer.x, this.playerContainer.y - 30, `轉職：${cfg.name}!`, '#38bdf8', true);
      this.refreshHud();
      this.emitState();
      this.autoSave();
    });

    EventBus.off(GameEvents.CAST_SKILL);
    EventBus.on(GameEvents.CAST_SKILL, () => this.castActiveSkill());

    EventBus.off(GameEvents.REFINE_WEAPON);
    EventBus.on(GameEvents.REFINE_WEAPON, () => this.handleRefineWeapon());

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const { gx, gy } = isoToGrid(worldPoint.x, worldPoint.y);
      const clampedX = Phaser.Math.Clamp(gx, 0, this.mapSize - 1);
      const clampedY = Phaser.Math.Clamp(gy, 0, this.mapSize - 1);

      const clicked = this.monsters.find(
        (m) => m.alive && Phaser.Math.Distance.Between(m.gx, m.gy, clampedX, clampedY) < 1.2
      );

      if (clicked) {
        this.targetMonster = clicked;
        this.marker.setVisible(false);
      } else {
        this.targetMonster = null;
        this.targetGx = clampedX;
        this.targetGy = clampedY;
        const iso = gridToIso(this.targetGx, this.targetGy);
        this.marker.setPosition(iso.x, iso.y);
        this.marker.setVisible(true);
      }
    });

    this.cameras.main.startFollow(this.playerContainer, true, 0.1, 0.1);
    this.emitState();
  }

  private loadMap(mapId: string, spawnGx: number, spawnGy: number) {
    const cfg = MAPS[mapId] ?? MAPS.prontera_field;
    this.currentMapId = cfg.id;
    this.targetMonster = null;
    this.playerGx = spawnGx;
    this.playerGy = spawnGy;
    this.targetGx = spawnGx;
    this.targetGy = spawnGy;
    this.marker.setVisible(false);
    this.portalCooldown = this.time.now + 1200;

    // 清除舊怪物
    this.monsters.forEach((m) => m.container.destroy());
    this.monsters = [];

    // 重繪等角地圖
    this.mapGraphics.clear();
    for (let x = 0; x < this.mapSize; x++) {
      for (let y = 0; y < this.mapSize; y++) {
        const pos = gridToIso(x, y);
        const isPath = x === 8 || y === 8;
        const fillColor = isPath ? cfg.pathColor : (x + y) % 2 === 0 ? cfg.tileA : cfg.tileB;

        this.mapGraphics.fillStyle(fillColor, 1);
        this.mapGraphics.lineStyle(1, cfg.lineColor, 0.4);
        this.mapGraphics.beginPath();
        this.mapGraphics.moveTo(pos.x, pos.y - TILE_H / 2);
        this.mapGraphics.lineTo(pos.x + TILE_W / 2, pos.y);
        this.mapGraphics.lineTo(pos.x, pos.y + TILE_H / 2);
        this.mapGraphics.lineTo(pos.x - TILE_W / 2, pos.y);
        this.mapGraphics.closePath();
        this.mapGraphics.fillPath();
        this.mapGraphics.strokePath();
      }
    }

    // 重繪傳送陣
    if (this.portalContainer) this.portalContainer.destroy();
    const pIso = gridToIso(cfg.portalGx, cfg.portalGy);
    const outer = this.add.ellipse(0, 0, 52, 26, 0x38bdf8, 0.35).setStrokeStyle(2, 0x7dd3fc);
    const inner = this.add.ellipse(0, 0, 28, 14, 0xffffff, 0.6);
    const txt = this.add.text(0, -34, `傳送：${cfg.portalLabel}`, {
      fontSize: '12px',
      color: '#7dd3fc',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);
    this.portalContainer = this.add.container(pIso.x, pIso.y, [outer, inner, txt]).setDepth(-200);

    // 生成新地圖怪物
    cfg.spawns.forEach((s) => {
      const iso = gridToIso(s.gx, s.gy);
      const shadow = this.add.ellipse(0, 0, 24, 10, 0x000000, 0.3);
      const body = this.add.circle(0, -12, 12, s.color).setStrokeStyle(2, 0x0f172a);
      const hpBar = this.add.graphics();
      const label = this.add.text(0, -34, s.name, {
        fontSize: '11px',
        color: '#fef08a',
        stroke: '#000000',
        strokeThickness: 2,
      }).setOrigin(0.5);

      const container = this.add.container(iso.x, iso.y, [shadow, body, hpBar, label]);
      const mob: Monster = {
        name: s.name,
        gx: s.gx,
        gy: s.gy,
        hp: s.hp,
        maxHp: s.hp,
        baseExp: s.bExp,
        jobExp: s.jExp,
        zenyMin: s.zMin,
        zenyMax: s.zMax,
        stats: {
          baseLevel: 2, str: 3, agi: 3, vit: 2, int: 1, dex: 3, luk: 1,
          weaponAtk: 8, baseAspd: 140, def: s.def, softDef: 2,
        },
        container,
        hpBar,
        alive: true,
      };
      this.drawHpBar(mob);
      this.monsters.push(mob);
    });

    const playerIso = gridToIso(this.playerGx, this.playerGy);
    this.playerContainer.setPosition(playerIso.x, playerIso.y);
    this.floatingText(playerIso.x, playerIso.y - 40, cfg.name, '#7dd3fc', true);
    if (this.hudText) this.refreshHud();
  }

  private handleRefineWeapon() {
    if (this.player.refineLevel >= 10) {
      this.floatingText(this.playerContainer.x, this.playerContainer.y - 30, '已達最高 +10!', '#fde047', true);
      return;
    }

    const cost = 50 + this.player.refineLevel * 40;
    if (this.player.zeny < cost) {
      this.floatingText(this.playerContainer.x, this.playerContainer.y - 30, `需要 ${cost} Zeny`, '#f87171');
      return;
    }

    this.player.zeny -= cost;
    const rate = this.player.refineLevel < 4 ? 1.0 : this.player.refineLevel < 7 ? 0.7 : 0.4;

    if (Math.random() < rate) {
      this.player.refineLevel += 1;
      const cfg = JOB_CONFIG[this.player.jobId] ?? JOB_CONFIG.novice;
      this.player.stats.weaponAtk = cfg.weaponAtk + this.player.refineLevel * 6;
      this.floatingText(
        this.playerContainer.x,
        this.playerContainer.y - 35,
        `精煉成功！+${this.player.refineLevel}`,
        '#fde047',
        true
      );
    } else {
      this.floatingText(this.playerContainer.x, this.playerContainer.y - 35, '精煉失敗...', '#f87171', true);
    }

    this.refreshHud();
    this.emitState();
    this.autoSave();
  }

  private rollDrops(m: Monster) {
    const zenyGain = Phaser.Math.Between(m.zenyMin, m.zenyMax);
    this.player.zeny += zenyGain;

    const drops = MONSTER_DROPS[m.name] ?? [];
    const gotNames: string[] = [];
    let gotCard = false;

    drops.forEach((d) => {
      if (Math.random() <= d.chance) {
        this.player.inventory[d.itemId] = (this.player.inventory[d.itemId] ?? 0) + 1;
        const def = ITEM_DB[d.itemId];
        if (def) {
          gotNames.push(def.name);
          if (def.type === 'card') gotCard = true;
        }
      }
    });

    const msg = gotNames.length > 0 ? `+${zenyGain}z | ${gotNames.join(', ')}` : `+${zenyGain}z`;
    this.floatingText(m.container.x, m.container.y - 32, msg, gotCard ? '#fde047' : '#a7f3d0', gotCard);
  }

  private handleMonsterDeath(dead: Monster) {
    dead.alive = false;
    dead.container.setVisible(false);
    if (this.targetMonster === dead) this.targetMonster = null;
    this.rollDrops(dead);
    this.gainExp(dead.baseExp, dead.jobExp);

    const mapAtDeath = this.currentMapId;
    this.time.delayedCall(4000, () => {
      if (this.currentMapId !== mapAtDeath) return;
      dead.hp = dead.maxHp;
      dead.alive = true;
      dead.container.setVisible(true);
      this.drawHpBar(dead);
    });
  }

  private castActiveSkill() {
    const skill = JOB_SKILLS[this.player.jobId] ?? JOB_SKILLS.novice;
    const now = this.time.now;

    if (now < this.skillCooldownEnd) return;
    if (this.sp < skill.spCost) {
      this.floatingText(this.playerContainer.x, this.playerContainer.y - 30, 'SP 不足', '#94a3b8');
      return;
    }

    let target = this.targetMonster && this.targetMonster.alive ? this.targetMonster : null;
    if (!target) {
      let minDist = 4.5;
      for (const m of this.monsters) {
        if (!m.alive) continue;
        const d = Phaser.Math.Distance.Between(this.playerGx, this.playerGy, m.gx, m.gy);
        if (d < minDist) {
          minDist = d;
          target = m;
        }
      }
    }

    if (!target) {
      this.floatingText(this.playerContainer.x, this.playerContainer.y - 30, '範圍內無目標', '#94a3b8');
      return;
    }

    this.sp -= skill.spCost;
    this.skillCooldownEnd = now + skill.cooldownMs;

    const fx = this.add.circle(target.container.x, target.container.y - 12, 10, skill.color, 0.75).setDepth(5000);
    this.tweens.add({
      targets: fx,
      scale: 3.5,
      alpha: 0,
      duration: 380,
      onComplete: () => fx.destroy(),
    });

    const baseDmg = skill.isMagic
      ? (this.player.stats.int * 4 + this.player.stats.baseLevel * 3 + 20)
      : CombatEngine.resolvePhysicalAttack(this.player.stats, target.stats).damage || 15;

    const finalDmg = Math.max(1, Math.floor(baseDmg * skill.multiplier));
    target.hp -= finalDmg;
    this.drawHpBar(target);
    this.floatingText(target.container.x, target.container.y - 10, `${skill.name} ${finalDmg}!`, '#facc15', true);

    if (target.hp <= 0) this.handleMonsterDeath(target);
    this.refreshHud();
    this.emitState();
  }

  private autoSave() {
    SaveManager.save({
      id: 'main_char',
      ...this.player,
      updatedAt: Date.now(),
    });
  }

  private emitState() {
    const s = this.player.stats;
    const { aspd } = CombatEngine.calcAspd(s);
    const skill = JOB_SKILLS[this.player.jobId] ?? JOB_SKILLS.novice;
    EventBus.emit(GameEvents.PLAYER_STATE_UPDATED, {
      ...this.player,
      sp: this.sp,
      maxSp: this.maxSp,
      skill,
      derived: {
        atk: Math.floor(s.baseLevel / 4 + s.str + s.dex / 5 + s.luk / 3) + s.weaponAtk,
        hit: CombatEngine.calcHit(s),
        flee: CombatEngine.calcFlee(s),
        crit: CombatEngine.calcCrit(s),
        aspd,
      },
    });
  }

  private createHud() {
    this.hudText = this.add.text(12, 12, '', {
      fontSize: '12px',
      color: '#f8fafc',
      backgroundColor: 'rgba(15, 23, 42, 0.8)',
      padding: { x: 10, y: 6 },
    }).setScrollFactor(0).setDepth(10000);
    this.refreshHud();
  }

  private refreshHud() {
    const cfg = MAPS[this.currentMapId] ?? MAPS.prontera_field;
    const { aspd } = CombatEngine.calcAspd(this.player.stats);
    this.hudText.setText(
      `[${cfg.name}] ${this.player.name} (+${this.player.refineLevel})\n` +
      `Base Lv.${this.player.baseLevel} | Job Lv.${this.player.jobLevel} | SP: ${this.sp}/${this.maxSp}\n` +
      `Zeny: ${this.player.zeny} | ASPD: ${aspd}`
    );
  }

  private createMoveMarker() {
    this.marker = this.add.graphics();
    this.marker.lineStyle(2, 0xfef08a, 0.9);
    this.marker.strokeEllipse(0, 0, 24, 12);
    this.marker.setVisible(false);
    this.marker.setDepth(-500);
  }

  private createPlayer() {
    const cfg = JOB_CONFIG[this.player.jobId] ?? JOB_CONFIG.novice;
    const iso = gridToIso(this.playerGx, this.playerGy);
    const shadow = this.add.ellipse(0, 0, 28, 12, 0x000000, 0.35);
    this.playerBody = this.add.circle(0, -18, 14, cfg.color).setStrokeStyle(2, 0xffffff);
    this.playerLabel = this.add.text(0, -44, cfg.name, {
      fontSize: '12px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);

    this.playerContainer = this.add.container(iso.x, iso.y, [shadow, this.playerBody, this.playerLabel]);
  }

  private drawHpBar(m: Monster) {
    m.hpBar.clear();
    if (!m.alive) return;
    const ratio = Math.max(0, m.hp / m.maxHp);
    m.hpBar.fillStyle(0x000000, 0.7);
    m.hpBar.fillRect(-16, -26, 32, 4);
    m.hpBar.fillStyle(0xef4444, 1);
    m.hpBar.fillRect(-15, -25, 30 * ratio, 2);
  }

  private floatingText(x: number, y: number, text: string, color: string, isCrit = false) {
    const t = this.add.text(x, y - 35, text, {
      fontSize: isCrit ? '18px' : '14px',
      fontStyle: isCrit ? 'bold' : 'normal',
      color,
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(9999);

    this.tweens.add({
      targets: t,
      y: y - 75,
      alpha: 0,
      duration: 900,
      ease: 'Cubic.easeOut',
      onComplete: () => t.destroy(),
    });
  }

  private gainExp(base: number, job: number) {
    this.player.baseExp += base;
    this.player.jobExp += job;

    if (this.player.baseExp >= this.player.baseExpMax) {
      this.player.baseExp -= this.player.baseExpMax;
      this.player.baseLevel += 1;
      this.player.stats.baseLevel = this.player.baseLevel;
      this.player.baseExpMax = Math.floor(this.player.baseExpMax * 1.35);
      this.player.statPoints += 4;
      this.floatingText(this.playerContainer.x, this.playerContainer.y - 20, 'BASE LEVEL UP!', '#fde047', true);
    }

    if (this.player.jobExp >= this.player.jobExpMax) {
      this.player.jobExp -= this.player.jobExpMax;
      this.player.jobLevel += 1;
      this.player.jobExpMax = Math.floor(this.player.jobExpMax * 1.3);
      this.player.skillPoints += 1;
      this.floatingText(this.playerContainer.x, this.playerContainer.y - 40, 'JOB LEVEL UP!', '#38bdf8', true);
    }

    this.refreshHud();
    this.emitState();
    this.autoSave();
  }

  update(time: number, delta: number) {
    if (!this.playerContainer) return;

    // 檢查是否踩到傳送陣
    if (time > this.portalCooldown) {
      const cfg = MAPS[this.currentMapId];
      if (cfg) {
        const portalDist = Phaser.Math.Distance.Between(this.playerGx, this.playerGy, cfg.portalGx, cfg.portalGy);
        if (portalDist < 0.85) {
          this.loadMap(cfg.portalTargetMap, cfg.portalTargetSpawn.gx, cfg.portalTargetSpawn.gy);
          return;
        }
      }
    }

    this.spRegenTimer += delta;
    if (this.spRegenTimer >= 2000) {
      this.spRegenTimer = 0;
      if (this.sp < this.maxSp) {
        this.sp = Math.min(this.maxSp, this.sp + Math.max(2, Math.floor(this.player.stats.int / 2)));
        this.refreshHud();
        this.emitState();
      }
    }

    const dt = delta / 1000;
    const speed = 3.8;

    if (this.targetMonster && this.targetMonster.alive) {
      const dist = Phaser.Math.Distance.Between(this.playerGx, this.playerGy, this.targetMonster.gx, this.targetMonster.gy);
      if (dist > 1.3) {
        this.targetGx = this.targetMonster.gx;
        this.targetGy = this.targetMonster.gy;
      } else {
        this.targetGx = this.playerGx;
        this.targetGy = this.playerGy;

        if (time >= this.nextAttackTime) {
          const { intervalMs } = CombatEngine.calcAspd(this.player.stats);
          this.nextAttackTime = time + intervalMs;

          const res = CombatEngine.resolvePhysicalAttack(this.player.stats, this.targetMonster.stats);
          if (!res.isHit) {
            this.floatingText(this.targetMonster.container.x, this.targetMonster.container.y, 'Miss', '#94a3b8');
          } else {
            this.targetMonster.hp -= res.damage;
            this.drawHpBar(this.targetMonster);
            this.floatingText(
              this.targetMonster.container.x,
              this.targetMonster.container.y,
              res.isCrit ? `${res.damage}!` : `${res.damage}`,
              res.isCrit ? '#facc15' : '#ffffff',
              res.isCrit
            );

            if (this.targetMonster.hp <= 0) this.handleMonsterDeath(this.targetMonster);
          }
        }
      }
    }

    const distToDest = Phaser.Math.Distance.Between(this.playerGx, this.playerGy, this.targetGx, this.targetGy);
    if (distToDest > 0.05) {
      const angle = Math.atan2(this.targetGy - this.playerGy, this.targetGx - this.playerGx);
      this.playerGx += Math.cos(angle) * speed * dt;
      this.playerGy += Math.sin(angle) * speed * dt;
    } else if (!this.targetMonster) {
      this.marker.setVisible(false);
    }

    const pIso = gridToIso(this.playerGx, this.playerGy);
    this.playerContainer.setPosition(pIso.x, pIso.y);
    this.playerContainer.setDepth(pIso.y);

    this.monsters.forEach((m) => {
      if (m.alive) {
        const mIso = gridToIso(m.gx, m.gy);
        m.container.setPosition(mIso.x, mIso.y);
        m.container.setDepth(mIso.y);
      }
    });
  }
}
