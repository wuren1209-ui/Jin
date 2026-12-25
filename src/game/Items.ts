export interface ItemDef {
  id: string;
  name: string;
  type: 'potion' | 'material' | 'card';
  desc: string;
}

export const ITEM_DB: Record<string, ItemDef> = {
  red_potion: { id: 'red_potion', name: '紅色藥水', type: 'potion', desc: '回復少量 HP' },
  jellopy: { id: 'jellopy', name: '傑勒比結晶', type: 'material', desc: '波利掉落的基礎材料' },
  green_gel: { id: 'green_gel', name: '綠色果凍', type: 'material', desc: '綠波利掉落的材料' },
  blue_gel: { id: 'blue_gel', name: '藍色果凍', type: 'material', desc: '藍波利掉落的材料' },
  red_gel: { id: 'red_gel', name: '紅色果凍', type: 'material', desc: '紅波利掉落的材料' },
  card_poring_green: { id: 'card_poring_green', name: '綠波利卡片', type: 'card', desc: 'LUK +2 / 迴避 +1' },
  card_poring_blue: { id: 'card_poring_blue', name: '藍波利卡片', type: 'card', desc: 'INT +2 / MaxSP +20' },
  card_poring_red: { id: 'card_poring_red', name: '紅波利卡片', type: 'card', desc: 'STR +2 / ATK +5' },
};

export interface DropEntry {
  itemId: string;
  chance: number; // 0 ~ 1
}

export const MONSTER_DROPS: Record<string, DropEntry[]> = {
  '綠波利': [
    { itemId: 'jellopy', chance: 0.7 },
    { itemId: 'green_gel', chance: 0.45 },
    { itemId: 'red_potion', chance: 0.25 },
    { itemId: 'card_poring_green', chance: 0.08 },
  ],
  '藍波利': [
    { itemId: 'jellopy', chance: 0.75 },
    { itemId: 'blue_gel', chance: 0.45 },
    { itemId: 'red_potion', chance: 0.3 },
    { itemId: 'card_poring_blue', chance: 0.08 },
  ],
  '紅波利': [
    { itemId: 'jellopy', chance: 0.8 },
    { itemId: 'red_gel', chance: 0.5 },
    { itemId: 'red_potion', chance: 0.35 },
    { itemId: 'card_poring_red', chance: 0.1 },
  ],
};
