import type { ActorLike, ItemLike } from '@vttforge/core';
import type { AbilityData } from './ability-data.js';

export const ABILITY_ACQUISITION_TYPES = [
  'free',
  'bonus',
  'pointBuy',
] as const;

export type AbilityAcquisitionType =
  (typeof ABILITY_ACQUISITION_TYPES)[number];

export const ABILITY_PROVENANCE_TYPES = [
  'species',
  'subspecies',
  'class',
  'background',
  'theme',
  'item',
  'manual',
  'other',
] as const;

export type AbilityProvenanceType =
  (typeof ABILITY_PROVENANCE_TYPES)[number];

export interface AbilityProvenance {
  type: AbilityProvenanceType;
  uuid: string | null;
  name: string;
  acquisition: AbilityAcquisitionType;
  grantedAtLevel: number | null;
}

export interface AbilityInstanceMetadata {
  provenance: AbilityProvenance[];
}

export const ABILITY_FLAG_SCOPE = 'glorioso';
export const ABILITY_FLAG_KEY = 'abilityInstance';

/**
 * Lee los metadatos propios de una instancia de habilidad.
 * Si todavía no tiene procedencias, devuelve una lista vacía.
 */
export function getAbilityInstanceMetadata<T>(
  item: ItemLike<T>,
): AbilityInstanceMetadata {
  const metadata = item.getFlag<AbilityInstanceMetadata>(
    ABILITY_FLAG_SCOPE,
    ABILITY_FLAG_KEY,
  );

  return {
    provenance: Array.isArray(metadata?.provenance)
      ? metadata.provenance
      : [],
  };
}

/**
 * Guarda los metadatos propios de una instancia de habilidad.
 */
export async function setAbilityInstanceMetadata<T>(
  item: ItemLike<T>,
  metadata: AbilityInstanceMetadata,
): Promise<void> {
  await item.setFlag(
    ABILITY_FLAG_SCOPE,
    ABILITY_FLAG_KEY,
    metadata,
  );
}


/**
 * Añade una procedencia a una instancia de habilidad.
 *
 * Una misma fuente no puede registrarse dos veces.
 * Las fuentes con UUID se identifican mediante tipo y UUID.
 * Las fuentes manuales sin UUID se identifican mediante tipo y nombre.
 */
export async function addAbilityProvenance<T>(
  item: ItemLike<T>,
  provenance: AbilityProvenance,
): Promise<boolean> {
  const metadata = getAbilityInstanceMetadata(item);

  const alreadyExists = metadata.provenance.some((existing) => {
    if (existing.type !== provenance.type) {
      return false;
    }

    if (provenance.uuid !== null) {
      return existing.uuid === provenance.uuid;
    }

    return (
      existing.uuid === null &&
      existing.name === provenance.name
    );
  });

  if (alreadyExists) {
    return false;
  }

  await setAbilityInstanceMetadata(item, {
    provenance: [...metadata.provenance, provenance],
  });

  return true;
}


/**
 * Obtiene el UUID del documento de compendio del que procede un Item.
 */
export function getAbilityCompendiumSource<T>(
  item: ItemLike<T>,
): string | null {
  const data = item.toObject() as {
    _stats?: {
      compendiumSource?: string;
    };
  };

  return data._stats?.compendiumSource ?? null;
}


/**
 * Busca una instancia de habilidad del personaje a partir
 * del UUID de su definición original.
 */
export function findAbilityInstance(
  actor: import('@vttforge/core').ActorLike,
  abilityUuid: string,
): ItemLike | undefined {
  return actor.items.contents.find(
    (item) =>
      item.type === 'ability' &&
      getAbilityCompendiumSource(item) === abilityUuid,
  );
}


export interface GrantAbilityResult {
  item: ItemLike;
  created: boolean;
  provenanceAdded: boolean;
}

/**
 * Concede una habilidad a un personaje.
 *
 * Si ya existe una instancia de la misma definición,
 * reutiliza esa instancia y añade la nueva procedencia.
 *
 * Si no existe, crea una instancia independiente
 * a partir del documento de origen.
 */
export async function grantAbility(
  actor: ActorLike,
  sourceAbility: ItemLike<AbilityData>,
  provenance: AbilityProvenance,
): Promise<GrantAbilityResult> {
  const abilityUuid =
    getAbilityCompendiumSource(sourceAbility) ?? sourceAbility.uuid;

  // Comprobar si el personaje ya posee esta definición.
  const existing = findAbilityInstance(actor, abilityUuid);

  if (existing) {
    const provenanceAdded = await addAbilityProvenance(
      existing,
      provenance,
    );

    return {
      item: existing,
      created: false,
      provenanceAdded,
    };
  }

  // Obtener una copia independiente de la definición.
  const itemData = sourceAbility.toObject() as Record<string, unknown>;

  // Conservar la referencia al documento original.
  const stats = itemData._stats as
    | Record<string, unknown>
    | undefined;

  itemData._stats = {
    ...stats,
    compendiumSource: abilityUuid,
  };

  // Inicializar los usos de la nueva instancia.
  const system = itemData.system as Record<string, unknown>;

  system.usesRemaining = system.usesMax;

  // Crear el Item incrustado en el personaje.
  const createdItems = await actor.createEmbeddedDocuments(
    'Item',
    [itemData],
  );

  const createdItem = createdItems[0] as ItemLike | undefined;

  if (!createdItem) {
    throw new Error(
      `No se pudo conceder la habilidad ${sourceAbility.name}.`,
    );
  }

  await addAbilityProvenance(createdItem, provenance);

  return {
    item: createdItem,
    created: true,
    provenanceAdded: true,
  };
}
