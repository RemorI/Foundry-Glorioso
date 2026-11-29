import type { CharacterSystem } from '../character-data.js';
import type { CharacterEffect } from './effect-types.js';
import { calculateNumericValue } from './effect-calculator.js';

type AbilityKey = keyof CharacterSystem['abilities'];

const ABILITY_KEYS: AbilityKey[] = [
  'str',
  'dex',
  'con',
  'int',
  'wis',
  'cha',
];

export interface EffectiveCharacterValues {
  speed: number;

  senses: {
    darkvision: number;
  };

  abilities: Record<
    AbilityKey,
    {
      value: number;
      mod: number;
    }
  >;

  healthMax: number;
  armorClass: number;
  initiative: number;

  defenses: {
    evasion: number;
    RF: number;
    RE: number;
  };

  savingThrows: {
    fortitude: number;
    reflex: number;
    will: number;
  };
}

/**
 * Calcula los valores efectivos del personaje.
 *
 * Los valores originales de CharacterData nunca se modifican.
 */
export function calculateCharacterValues(
  system: CharacterSystem,
  effects: readonly CharacterEffect[],
): EffectiveCharacterValues {
  const abilities = Object.fromEntries(
    ABILITY_KEYS.map((key) => {
      const value = calculateNumericValue(
        system.abilities[key].value,
        effects,
        `abilities.${key}.value`,
      );

      return [
        key,
        {
          value,
          mod: Math.floor((value - 10) / 2),
        },
      ];
    }),
  ) as EffectiveCharacterValues['abilities'];

  const speed = calculateNumericValue(
    system.speed,
    effects,
    'speed',
  );

  const darkvision = effects.reduce((maximum, effect) => {
    if (
      effect.kind !== 'capability' ||
      (effect.target !== 'darkvision' &&
        effect.target !== 'senses.darkvision') ||
      effect.operation !== 'grant' ||
      typeof effect.value !== 'number'
    ) {
      return maximum;
    }

    return Math.max(maximum, effect.value);
  }, 0);

  const healthMax = calculateNumericValue(
    10 + system.level + abilities.con.mod,
    effects,
    'health.max',
  );

  const armorClass = calculateNumericValue(
    10 + abilities.dex.mod,
    effects,
    'armorClass',
  );

  const initiative = calculateNumericValue(
    abilities.dex.mod,
    effects,
    'initiative',
  );

  const evasion = calculateNumericValue(
    system.armor.baseEvasion +
      system.armor.armorEvasion +
      abilities.dex.mod +
      system.defenseBonuses.evasionBonus,
    effects,
    'defenses.evasion',
  );

  const RF = calculateNumericValue(
    system.armor.armorRF +
      system.defenseBonuses.RFBonus,
    effects,
    'defenses.RF',
  );

  const RE = calculateNumericValue(
    system.armor.armorRE +
      system.defenseBonuses.REbonus,
    effects,
    'defenses.RE',
  );

  const fortitude = calculateNumericValue(
    abilities.con.mod + system.savingThrowBonuses.bonusSF,
    effects,
    'savingThrows.fortitude',
  );

  const reflex = calculateNumericValue(
    abilities.dex.mod + system.savingThrowBonuses.bonusSR,
    effects,
    'savingThrows.reflex',
  );

  const will = calculateNumericValue(
    abilities.wis.mod + system.savingThrowBonuses.bonusSW,
    effects,
    'savingThrows.will',
  );

  return {
    speed,
    senses: {
      darkvision,
    },
    abilities,
    healthMax,
    armorClass,
    initiative,
    defenses: {
      evasion,
      RF,
      RE,
    },
    savingThrows: {
      fortitude,
      reflex,
      will,
    },
  };
}

/**
 * Calcula el modificador efectivo de un skillcheck.
 *
 * El modificador de característica y los efectos específicos
 * del skillcheck se combinan en un único resultado.
 */
export function calculateSkillcheckModifier(
  abilityModifier: number,
  effects: readonly CharacterEffect[],
  skillcheckKey: string,
): number {
  return calculateNumericValue(
    abilityModifier,
    effects,
    `skillchecks.${skillcheckKey}`,
  );
}
