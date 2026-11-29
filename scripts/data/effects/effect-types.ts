export const EFFECT_SOURCE_TYPES = [
  'species',
  'subspecies',
  'class',
  'background',
  'level',
  'theme',
  'item',
  'ability',
  'manual',
  'other',
] as const;

export type EffectSourceType = (typeof EFFECT_SOURCE_TYPES)[number];

export type EffectKind =
  | 'numeric'
  | 'trait'
  | 'capability'
  | 'rule';

export type EffectOperation =
  | 'add'
  | 'set'
  | 'multiply'
  | 'grant'
  | 'remove';

export type EffectValue =
  | string
  | number
  | boolean
  | null
  | EffectValue[]
  | { [key: string]: EffectValue };

export interface CharacterEffect {
  id: string;
  kind: EffectKind;
  target: string;
  operation: EffectOperation;
  value: EffectValue;
  priority?: number;
}

export interface EffectSourceRecord {
  key: string;
  sourceType: EffectSourceType;
  sourceId: string | null;
  instanceId: string;
  sourceName: string;
  effects: CharacterEffect[];
}