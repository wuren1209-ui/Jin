export interface CombatStats {
  baseLevel: number;
  str: number;
  agi: number;
  vit: number;
  int: number;
  dex: number;
  luk: number;
  weaponAtk: number;
  baseAspd: number;
  def: number;
  softDef: number;
}

export class CombatEngine {
  static calcHit(s: CombatStats): number {
    return 175 + s.baseLevel + s.dex + Math.floor(s.luk / 3);
  }

  static calcFlee(s: CombatStats): number {
    return 100 + s.baseLevel + s.agi + Math.floor(s.luk / 5);
  }

  static calcCrit(s: CombatStats): number {
    return 1 + Math.floor(s.luk * 0.3);
  }

  static calcAspd(s: CombatStats): { aspd: number; intervalMs: number } {
    const raw = s.baseAspd + Math.sqrt(s.agi * 10 + s.dex * 2.5) * 0.85;
    const aspd = Math.min(193, Math.floor(raw));
    const intervalMs = Math.max(150, (200 - aspd) * 20);
    return { aspd, intervalMs };
  }

  static resolvePhysicalAttack(
    attacker: CombatStats,
    defender: CombatStats
  ): { isHit: boolean; isCrit: boolean; damage: number } {
    const hitChance = Math.max(5, Math.min(100, 80 + this.calcHit(attacker) - this.calcFlee(defender)));
    const isCrit = Math.random() * 100 < this.calcCrit(attacker);

    if (!isCrit && Math.random() * 100 >= hitChance) {
      return { isHit: false, isCrit: false, damage: 0 };
    }

    const statusAtk = Math.floor(attacker.baseLevel / 4 + attacker.str + attacker.dex / 5 + attacker.luk / 3);
    const weaponRoll = attacker.weaponAtk * (0.85 + Math.random() * 0.3);
    let dmg = statusAtk * 2 + weaponRoll;

    if (isCrit) {
      dmg *= 1.4;
    } else {
      dmg = dmg * (1 - defender.def / 100) - defender.softDef;
    }

    return {
      isHit: true,
      isCrit,
      damage: Math.max(1, Math.floor(dmg)),
    };
  }
}
