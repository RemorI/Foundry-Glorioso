import type { AbilityGroupDefinition } from '../data/abilities/ability-types.js';

interface AbilityGroupsSource {
  groups: AbilityGroupDefinition[];
}

const groupFiles = import.meta.glob<AbilityGroupsSource>(
  '../../content/ability-groups/*.json',
  {
    eager: true,
    import: 'default',
  },
);

const groups = new Map<string, AbilityGroupDefinition>();

for (const [path, source] of Object.entries(groupFiles)) {
  if (!Array.isArray(source.groups)) {
    throw new Error(
      `El archivo ${path} no contiene un array "groups".`,
    );
  }

  for (const group of source.groups) {
    if (
      typeof group.id !== 'string' ||
      !group.id.trim() ||
      typeof group.name !== 'string' ||
      !group.name.trim() ||
      !Array.isArray(group.options)
    ) {
      throw new Error(
        `Definición de grupo inválida en ${path}.`,
      );
    }

    if (groups.has(group.id)) {
      throw new Error(
        `ID de grupo duplicado: ${group.id}`,
      );
    }

    const optionIds = new Set<string>();

    for (const option of group.options) {
      if (
        typeof option.id !== 'string' ||
        !option.id.trim() ||
        typeof option.abilityContentId !== 'string' ||
        !option.abilityContentId.trim()
      ) {
        throw new Error(
          `Opción inválida en el grupo ${group.id}.`,
        );
      }

      if (optionIds.has(option.id)) {
        throw new Error(
          `Opción duplicada ${option.id} en el grupo ${group.id}.`,
        );
      }

      optionIds.add(option.id);
    }

    groups.set(group.id, group);
  }
}

export function getAbilityGroup(
  groupId: string,
): AbilityGroupDefinition | undefined {
  return groups.get(groupId);
}

export function getAllAbilityGroups(): AbilityGroupDefinition[] {
  return [...groups.values()];
}
