export interface SkillDef {
  id: string;
  name: string;
  jobId: string;
  spCost: number;
  cooldownMs: number;
  multiplier: number; // 傷害倍率
  color: number;      // 特效顏色
  isMagic?: boolean;
}

export const JOB_SKILLS: Record<string, SkillDef> = {
  novice: {
    id: 'novice_bash', name: '重擊', jobId: 'novice',
    spCost: 6, cooldownMs: 2500, multiplier: 1.6, color: 0x38bdf8,
  },
  swordsman: {
    id: 'sword_bash', name: '狂擊', jobId: 'swordsman',
    spCost: 8, cooldownMs: 2200, multiplier: 2.3, color: 0xef4444,
  },
  mage: {
    id: 'mage_firebolt', name: '火箭術', jobId: 'mage',
    spCost: 12, cooldownMs: 2600, multiplier: 2.8, color: 0xf97316, isMagic: true,
  },
  archer: {
    id: 'archer_double', name: '二連矢', jobId: 'archer',
    spCost: 10, cooldownMs: 2000, multiplier: 2.2, color: 0x22c55e,
  },
  acolyte: {
    id: 'acolyte_holylight', name: '神聖之光', jobId: 'acolyte',
    spCost: 10, cooldownMs: 2400, multiplier: 2.1, color: 0xfacc15, isMagic: true,
  },
  thief: {
    id: 'thief_backstab', name: '偷襲', jobId: 'thief',
    spCost: 9, cooldownMs: 1800, multiplier: 2.4, color: 0xa855f7,
  },
  merchant: {
    id: 'merchant_mammonite', name: '金錢攻擊', jobId: 'merchant',
    spCost: 8, cooldownMs: 2200, multiplier: 2.5, color: 0xeab308,
  },
};
