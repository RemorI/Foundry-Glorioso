import type { AnyActorLike } from '@vttforge/core';
import type {
  CharacterEffect,
  EffectSourceRecord,
  EffectSourceType,
} from './effect-types.js';

export const EFFECT_FLAG_SCOPE = 'glorioso';
export const EFFECT_FLAG_KEY = 'characterEffects';

export function buildEffectSourceKey(
  sourceType: EffectSourceType,
  instanceId: string,
): string {
  return `${sourceType}:${instanceId}`;
}

export function getEffectSources(
  actor: AnyActorLike,
): EffectSourceRecord[] {
  const sources = actor.getFlag<EffectSourceRecord[]>(
    EFFECT_FLAG_SCOPE,
    EFFECT_FLAG_KEY,
  );

  return Array.isArray(sources) ? sources : [];
}

export function getCharacterEffects(
  actor: AnyActorLike,
): CharacterEffect[] {
  return getEffectSources(actor).flatMap((source) => source.effects);
}

export async function setEffectSource(
  actor: AnyActorLike,
  source: EffectSourceRecord,
): Promise<void> {
  const sources = getEffectSources(actor);
  const existingIndex = sources.findIndex(
    (entry) => entry.key === source.key,
  );

  const updatedSources = [...sources];

  if (existingIndex >= 0) {
    updatedSources[existingIndex] = source;
  } else {
    updatedSources.push(source);
  }

  await actor.setFlag(
    EFFECT_FLAG_SCOPE,
    EFFECT_FLAG_KEY,
    updatedSources,
  );
}

export async function removeEffectSource(
  actor: AnyActorLike,
  sourceKey: string,
): Promise<boolean> {
  const sources = getEffectSources(actor);
  const updatedSources = sources.filter(
    (source) => source.key !== sourceKey,
  );

  if (updatedSources.length === sources.length) return false;

  await actor.setFlag(
    EFFECT_FLAG_SCOPE,
    EFFECT_FLAG_KEY,
    updatedSources,
  );

  return true;
}

export async function removeEffectSourcesByType(
  actor: AnyActorLike,
  sourceType: EffectSourceType,
): Promise<number> {
  const sources = getEffectSources(actor);
  const updatedSources = sources.filter(
    (source) => source.sourceType !== sourceType,
  );

  const removedCount = sources.length - updatedSources.length;

  if (removedCount === 0) return 0;

  await actor.setFlag(
    EFFECT_FLAG_SCOPE,
    EFFECT_FLAG_KEY,
    updatedSources,
  );

  return removedCount;
}