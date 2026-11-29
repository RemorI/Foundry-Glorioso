import type { CharacterEffect } from './effect-types.js';

export function calculateNumericValue(
  baseValue: number,
  effects: readonly CharacterEffect[],
  target: string,
): number {
  const applicableEffects = effects
    .filter(
      (effect) =>
        effect.kind === 'numeric' &&
        effect.target === target &&
        typeof effect.value === 'number' &&
        Number.isFinite(effect.value),
    )
    .sort(
      (a, b) =>
        (a.priority ?? 0) - (b.priority ?? 0),
    );

  let result = baseValue;

  for (const effect of applicableEffects) {
    const value = effect.value as number;

    switch (effect.operation) {
      case 'set':
        result = value;
        break;

      case 'add':
        result += value;
        break;

      case 'multiply':
        result *= value;
        break;
    }
  }

  return result;
}