import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { WorldScene } from './game/WorldScene';
import { EventBus, GameEvents } from './game/EventBus';

interface PlayerUIState {
  jobId: string;
  name: string;
  baseLevel: number;
  jobLevel: number;
  statPoints: number;
  sp: number;
  maxSp: number;
  skill: { name: string; spCost: number };
  stats: { str: number; agi: number; vit: number; int: number; dex: number; luk: number };
  derived: { atk: number; hit: number; flee: number; crit: number; aspd: number };
}

const FIRST_JOBS = [
  { id: 'swordsman', label: '劍士' },
  { id: 'mage', label: '魔法師' },
  { id: 'archer', label: '弓箭手' },
  { id: 'acolyte', label: '服事' },
  { id: 'thief', label: '盜賊' },
  { id: 'merchant', label: '商人' },
];

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [player, setPlayer] = useState<PlayerUIState | null>(null);
  const [showStatus, setShowStatus] = useState(false);

  useEffect(() => {
    const onUpdate = (data: PlayerUIState) => setPlayer(data);
    EventBus.on(GameEvents.PLAYER_STATE_UPDATED, onUpdate);

    if (!containerRef.current) return;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#0f172a',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [WorldScene],
    });

    return () => {
      EventBus.off(GameEvents.PLAYER_STATE_UPDATED, onUpdate);
      game.destroy(true);
    };
  }, []);

  const statRows: Array<{ key: keyof PlayerUIState['stats']; label: string }> = [
    { key: 'str', label: 'STR 力量' },
    { key: 'agi', label: 'AGI 敏捷' },
    { key: 'vit', label: 'VIT 體質' },
    { key: 'int', label: 'INT 智力' },
    { key: 'dex', label: 'DEX 靈巧' },
    { key: 'luk', label: 'LUK 幸運' },
  ];

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%', touchAction: 'none' }} />

      {/* 右上角開關按鈕 */}
      <button
        onClick={() => setShowStatus((v) => !v)}
        style={{
          position: 'fixed',
          top: 12,
          right: 12,
          zIndex: 200,
          padding: '8px 14px',
          background: showStatus ? '#dc2626' : '#2563eb',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.4)',
          borderRadius: 8,
          fontSize: 13,
          fontWeight: 'bold',
          cursor: 'pointer',
        }}
      >
        {showStatus ? '關閉' : `狀態 / 配點${player && player.statPoints > 0 ? ` (${player.statPoints})` : ''}`}
      </button>

      {/* 下方職業技能快捷按鈕 */}
      {player && player.skill && (
        <button
          onClick={() => EventBus.emit(GameEvents.CAST_SKILL)}
          style={{
            position: 'fixed',
            bottom: 24,
            right: 20,
            zIndex: 200,
            padding: '12px 18px',
            background: 'linear-gradient(135deg, #f59e0b, #dc2626)',
            color: '#fff',
            border: '2px solid #fef08a',
            borderRadius: 999,
            fontSize: 14,
            fontWeight: 'bold',
            boxShadow: '0 4px 12px rgba(0,0,0,0.45)',
            cursor: 'pointer',
          }}
        >
          {player.skill.name} (SP {player.skill.spCost})
        </button>
      )}

      {/* 狀態與轉職視窗 */}
      {showStatus && player && (
        <div
          style={{
            position: 'fixed',
            top: 56,
            right: 12,
            width: 246,
            zIndex: 200,
            background: 'rgba(15, 23, 42, 0.94)',
            color: '#f8fafc',
            border: '1px solid #475569',
            borderRadius: 10,
            padding: 12,
            fontFamily: 'system-ui, sans-serif',
            fontSize: 13,
            maxHeight: '80vh',
            overflowY: 'auto',
          }}
        >
          <div style={{ fontWeight: 'bold', color: '#38bdf8', marginBottom: 4 }}>
            {player.name} · Lv.{player.baseLevel} / JLv.{player.jobLevel}
          </div>
          <div style={{ color: '#a7f3d0', marginBottom: 8, fontSize: 12 }}>
            剩餘能力點數：{player.statPoints}
          </div>

          {statRows.map((row) => (
            <div
              key={row.key}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}
            >
              <span>{row.label}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 'bold', minWidth: 20, textAlign: 'right' }}>{player.stats[row.key]}</span>
                <button
                  disabled={player.statPoints <= 0}
                  onClick={() => EventBus.emit(GameEvents.ALLOCATE_STAT, row.key)}
                  style={{
                    width: 26,
                    height: 24,
                    background: player.statPoints > 0 ? '#2563eb' : '#334155',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 4,
                    fontWeight: 'bold',
                    cursor: player.statPoints > 0 ? 'pointer' : 'not-allowed',
                  }}
                >
                  +
                </button>
              </div>
            </div>
          ))}

          <div
            style={{
              marginTop: 8,
              paddingTop: 8,
              borderTop: '1px solid #334155',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 4,
              fontSize: 12,
              color: '#e2e8f0',
            }}
          >
            <div>ATK: {player.derived.atk}</div>
            <div>ASPD: {player.derived.aspd}</div>
            <div>HIT: {player.derived.hit}</div>
            <div>FLEE: {player.derived.flee}</div>
            <div>CRIT: {player.derived.crit}%</div>
          </div>

          <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid #334155' }}>
            <div style={{ fontSize: 12, color: '#fde047', marginBottom: 6 }}>一轉職業轉職</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
              {FIRST_JOBS.map((j) => (
                <button 
                  key={j.id}
                  onClick={() => EventBus.emit(GameEvents.CHANGE_JOB, j.id)}
                  style={{
                    padding: '5px 4px',
                    fontSize: 12,
                    borderRadius: 4,
                    border: 'none',
                    background: player.jobId === j.id ? '#0ea5e9' : '#334155',
                    color: '#fff',
                    fontWeight: player.jobId === j.id ? 'bold' : 'normal',
                    cursor: 'pointer',
                  }}
                >
                  {j.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
