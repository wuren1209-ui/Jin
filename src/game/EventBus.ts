import Phaser from 'phaser';

export const EventBus = new Phaser.Events.EventEmitter();

export const GameEvents = {
  PLAYER_STATE_UPDATED: 'player-state-updated',
  ALLOCATE_STAT: 'allocate-stat',
  CHANGE_JOB: 'change-job',
  CAST_SKILL: 'cast-skill',
  REFINE_WEAPON: 'refine-weapon',
} as const;
