
import type { ItemLike } from '@vttforge/core';
import type { SpeciesData } from './species-data.js';
import type {
  CharacterEffect,
  EffectKind,
  EffectOperation,
} from './effects/effect-types.js';

export interface SpeciesConfiguration {
  uuid: string;
  name: string;
  selections: Record<string, string[]>;
  effects: CharacterEffect[];
  passiveTraits: SpeciesPassiveTrait[];
}

export interface SpeciesPassiveTrait {
  id: string;
  name: string;
  description: string;
}

interface SpeciesEffectData {
  id: string;
  kind: string;
  target: string;
  operation: string;
  valueType: string;
  numberValue: number | null;
  stringValue: string | null;
  booleanValue: boolean | null;
  priority: number;
}

function escapeHTML(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return entities[character];
  });
}

function convertEffect(effect: SpeciesEffectData): CharacterEffect {
  let value: CharacterEffect['value'];

  switch (effect.valueType) {
    case 'number':
      value = effect.numberValue;
      break;
    case 'string':
      value = effect.stringValue;
      break;
    case 'boolean':
      value = effect.booleanValue;
      break;
    case 'json':
      value = effect.stringValue === null
        ? null
        : JSON.parse(effect.stringValue);
      break;
    default:
      throw new Error(
        `Tipo de valor desconocido en el efecto ${effect.id}: ${effect.valueType}`,
      );
  }

  if (value === null) {
    throw new Error(`El efecto ${effect.id} no tiene un valor válido.`);
  }

  return {
    id: effect.id,
    kind: effect.kind as EffectKind,
    target: effect.target,
    operation: effect.operation as EffectOperation,
    value,
    priority: effect.priority,
  };
}

export async function configureSpecies(
  item: ItemLike<SpeciesData>,
): Promise<SpeciesConfiguration | null> {
  const system = item.system;

  const groups = system.choiceGroups;

  const content = `
    <section class="glorioso-species-config">
      <p><strong>${escapeHTML(item.name)}</strong></p>

      ${
        system.traits.length > 0
          ? `
            <h3>Rasgos automáticos</h3>
            ${system.traits
              .map(
                (trait) => `
                  <article class="glorioso-species-trait">
                    <strong>${escapeHTML(trait.name)}</strong>
                    <p>${escapeHTML(trait.description ?? '')}</p>
                  </article>
                `,
              )
              .join('')}
          `
          : ''
      }

      ${
        groups.length > 0
          ? `
            <h3>Elecciones</h3>
            ${groups
              .map(
                (group) => `
                  <fieldset>
                    <legend>${escapeHTML(group.name)}</legend>
                    <p>${escapeHTML(group.description ?? '')}</p>
                    <small>
                      Seleccioná entre ${group.minSelections} y
                      ${group.maxSelections} opción(es).
                    </small>

                    ${group.options
                      .map(
                        (option) => `
                          <label style="display:block; margin:0.5rem 0;">
                            <input
                              type="checkbox"
                              data-choice-group="${escapeHTML(group.id)}"
                              data-option-id="${escapeHTML(option.id)}"
                            >
                            <strong>${escapeHTML(option.name)}</strong>
                            <br>
                            <span>${escapeHTML(option.description ?? '')}</span>
                          </label>
                        `,
                      )
                      .join('')}
                  </fieldset>
                `,
              )
              .join('')}
          `
          : ''
      }
    </section>
  `;

  while (true) {
    const dialogPromise = foundry.applications.api.DialogV2.input({
      window: {
        title: `Configurar especie: ${item.name}`,
      },
      content,
      modal: true,
      rejectClose: false,
      ok: {
        label: 'Confirmar',
        callback: (_event: Event, button: HTMLButtonElement) => {
          const result: Record<string, string[]> = {};

          const checked = button.form?.querySelectorAll(
            'input[data-choice-group]:checked',
          ) as NodeListOf<HTMLInputElement> | undefined;

          checked?.forEach((input) => {
            const groupId = input.dataset.choiceGroup;
            const optionId = input.dataset.optionId;

            if (!groupId || !optionId) return;

            result[groupId] ??= [];
            result[groupId].push(optionId);
          });

          return result;
        },
      },
    });
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const content = document.querySelector<HTMLElement>(
          'dialog.application.dialog:has(.glorioso-species-config) .window-content',
        );

        if (content) {
          content.scrollTop = 0;
        }
      });
    });

    const selections = (await dialogPromise) as
      | Record<string, string[]>
      | null
      | undefined;

    if (selections == null) return null;

    const invalidGroup = groups.find((group) => {
      const count = selections[group.id]?.length ?? 0;

      return (
        count < group.minSelections ||
        count > group.maxSelections
      );
    });

    if (invalidGroup) {
      ui.notifications?.warn(
        `Revisá la elección "${invalidGroup.name}". Debés seleccionar entre ${invalidGroup.minSelections} y ${invalidGroup.maxSelections} opciones.`,
      );
      continue;
    }

    const selectedEffects: CharacterEffect[] = [];

        const passiveTraits: SpeciesPassiveTrait[] = [];

    // Los rasgos automáticos siempre aportan sus efectos.
    for (const trait of system.traits) {
      const traitEffects = trait.effects.map((effect) =>
        convertEffect(effect as SpeciesEffectData),
      );

      selectedEffects.push(...traitEffects);

      if (
        traitEffects.some(
          (effect) =>
            effect.kind === 'capability' &&
            effect.operation === 'grant',
        )
      ) {
        passiveTraits.push({
          id: trait.id,
          name: trait.name,
          description: trait.description ?? '',
        });
      }
    }

    // Solo se incorporan los efectos de las opciones elegidas.
    for (const group of groups) {
      const selectedIds = selections[group.id] ?? [];

      for (const option of group.options) {
        if (!selectedIds.includes(option.id)) continue;

        const optionEffects = option.effects.map((effect) =>
          convertEffect(effect as SpeciesEffectData),
        );

        selectedEffects.push(...optionEffects);

        if (
          optionEffects.some(
            (effect) =>
              effect.kind === 'capability' &&
              effect.operation === 'grant',
          )
        ) {
          passiveTraits.push({
            id: option.id,
            name: option.name,
            description: option.description ?? '',
          });
        }
      }
    }

    return {
      uuid: item.uuid,
      name: item.name,
      selections,
      effects: selectedEffects,
      passiveTraits,
    };
  }
}
