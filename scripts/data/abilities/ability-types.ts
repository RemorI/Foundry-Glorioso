
import type { CharacterEffect, EffectValue } from '../effects/effect-types.js';

/**
 * Categoría general de una capacidad.
 * Los tags permiten clasificaciones adicionales sin multiplicar categorías.
 */
export type AbilityCategory =
  | 'combat'
  | 'defense'
  | 'mobility'
  | 'senses'
  | 'utility'
  | 'social'
  | 'spellcasting'
  | 'other';

export type AbilityActivationType =
  | 'passive'
  | 'action'
  | 'bonusAction'
  | 'reaction'
  | 'free'
  | 'special';

export interface AbilityActivation {
  type: AbilityActivationType;
  actions?: number;
  trigger?: string;
  duration?: string;
}

/**
 * Requisitos para adquirir o utilizar una capacidad.
 */
export type AbilityRequirementType =
  | 'level'
  | 'ability'
  | 'skillcheck'
  | 'capability'
  | 'other';

export type RequirementOperator =
  | 'equals'
  | 'notEquals'
  | 'greaterThan'
  | 'greaterOrEqual'
  | 'lessThan'
  | 'lessOrEqual';

export interface AbilityRequirement {
  type: AbilityRequirementType;
  key?: string;
  operator?: RequirementOperator;
  value?: EffectValue;
  description?: string;
}

/**
 * Fórmulas declarativas para cantidades que dependen del personaje.
 * Permiten representar, por ejemplo:
 * nivel + modificador de SAB
 * 5 × nivel
 * mitad del nivel + modificador de CON
 */

export type AbilityFormulaTerm =
  | {
      type: 'constant';
      value: number;
    }
  | {
      type: 'characterLevel';
      multiplier?: number;
      divisor?: number;
    }
  | {
      type: 'abilityModifier';
      ability: 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
      multiplier?: number;
    };

export type AbilityFormula =
  | AbilityFormulaTerm
  | {
      type: 'sum';
      terms: AbilityFormulaTerm[];
};

export type ResourceRecoveryTrigger =
  | 'shortRest'
  | 'longRest'
  | 'other';

export interface AbilityResourceRecovery {
  trigger: ResourceRecoveryTrigger;
  amount: number | 'all' | AbilityFormula;
  description?: string;
}

/**
 * Definición de un recurso concedido por una capacidad.
 * El estado actual del recurso se guardará en el personaje,
 * no en la definición del compendio.
 */
export interface AbilityResourceDefinition {
  id: string;
  name: string;
  description?: string;
  maximum: AbilityFormula;
  recovery: AbilityResourceRecovery[];
}

/**
 * Costes que puede consumir una capacidad al utilizarse.
 */
export type AbilityCost =
  | {
      type: 'resource';
      resourceId: string;
      amount: number | 'chosen';
      minimum?: number;
      maximum?: number;
    }
  | {
      type: 'uses';
      amount: number;
    }
  | {
      type: 'other';
      description: string;
    };

/**
 * Referencia a una capacidad del compendio.
 */
export interface AbilityReference {
  contentId?: string;
  uuid?: string;
}

/**
 * Elección basada en un grupo compartido.
 * El grupo contiene las opciones; la capacidad determina
 * cuántas se pueden elegir y cómo se realiza la selección.
 */
export interface AbilityChoice {
  id: string;
  name: string;
  groupId: string;
  count: number;
  description?: string;
}


export interface AbilityGroupOption {
  id: string;
  abilityContentId: string;
}

export interface AbilityGroupDefinition {
  id: string;
  name: string;
  description: string;
  options: AbilityGroupOption[];
}

/**
 * Capacidades o grupos que una capacidad concede.
 */
export type AbilityGrant =
  | {
      type: 'ability';
      ability: AbilityReference;
      quantity?: number;
    }
  | {
      type: 'group';
      groupId: string;
      quantity?: number;
    };

/**
 * Reglas de escalado propias de una capacidad.
 * La progresión de adquisición por nivel pertenece a la clase.
 */
export interface AbilityScaling {
  target: string;
  progression: {
    atLevel: number;
    value: number;
  }[];
  operation?: 'add' | 'set';
}

/**
 * Estructura auxiliar para agrupar los componentes
 * funcionales de una capacidad.
 */
export interface AbilityDefinition {
  category: AbilityCategory;
  tags: string[];
  requirements: AbilityRequirement[];
  activation: AbilityActivation;
  costs: AbilityCost[];
  effects: CharacterEffect[];
  scaling: AbilityScaling[];
  resourcesGranted: AbilityResourceDefinition[];
  choices: AbilityChoice[];
  grants: AbilityGrant[];
}
