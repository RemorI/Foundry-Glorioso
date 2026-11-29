/**
 * CharacterSheet — tabbed character sheet on `BaseActorSheet()`.
 *
 * - `static TABS` — `context.tabs.<group>` is filled in for you.
 * - `static DRAG_DROP` — drag-drop wired on render, gated on `isEditable`.
 * - `onDropItem(item, event)` — the item arrives resolved, not as a UUID.
 *   Return `false` to refuse, `undefined` to hand the drop back to Foundry.
 */
import {
  type ActorLike,
  type ApplicationRenderContext,
  type ApplicationRenderOptions,
  BaseActorSheet,
  type ItemLike,
} from '@vttforge/core';
import type { CharacterData } from '../data/character-data.js';
import type { GearData } from '../data/gear-data.js';
import type { AbilityData } from '../data/ability-data.js';
import { getAbilityInstanceMetadata } from '../data/ability-provenance.js';
import type { WeaponData } from '../data/weapon-data.js';
import type { ArmorData } from '../data/armor-data.js';

import { getCharacterEffects } from '../data/effects/effect-manager.js';
import {
  calculateCharacterValues,
  calculateSkillcheckModifier,
} from '../data/effects/character-values.js';

import type { SpeciesData } from '../data/species-data.js';
import {
  configureSpecies,
  type SpeciesPassiveTrait,
} from '../data/species-configurator.js';
import {
  buildEffectSourceKey,
  removeEffectSourcesByType,
  setEffectSource,
} from '../data/effects/effect-manager.js';

const SYSTEM_ID = 'glorioso';

/**
 * The actor this sheet is for, and the items on it.
 *
 * `ActorLike` is the document surface `@vttforge/core` ships; the type
 * argument is your own schema, so `actor.system.abilities` is typed.
 */
type GearItem = ItemLike<GearData>;
type AbilityItem = ItemLike<AbilityData>;
type WeaponItem = ItemLike<WeaponData>;
type ArmorItem = ItemLike<ArmorData>;
type CharacterItem =
  | GearItem
  | AbilityItem
  | WeaponItem
  | ArmorItem;

type CharacterActor = ActorLike<CharacterData, CharacterItem>;

function getEffectiveValues(actor: CharacterActor) {
  const effects = getCharacterEffects(actor);

  return calculateCharacterValues(actor.system, effects);
}

interface InventoryViewItem {
  id: string;
  name: string;
  img: string | null;
  categoryLabel: string;
  description: string;
  quantity: number;
  weight: number;
  isEquipment: boolean;
  status: string;
}
interface AbilityViewModel {
  key: string;
  label: string;
  value: number;
  mod: number;
}

const ABILITY_LABELS: Record<string, string> = {
  str: 'GLORIOSO.Ability.str',
  dex: 'GLORIOSO.Ability.dex',
  con: 'GLORIOSO.Ability.con',
  int: 'GLORIOSO.Ability.int',
  wis: 'GLORIOSO.Ability.wis',
  cha: 'GLORIOSO.Ability.cha',
};

interface SkillcheckDefinition {
  key: string;
  name: string;
  ability: keyof CharacterData['abilities'];
}

const SKILLCHECKS: SkillcheckDefinition[] = [
  { key: 'acrobatics', name: 'Acrobatics', ability: 'dex' },
  { key: 'athletics', name: 'Athletics', ability: 'str' },
  { key: 'bluff', name: 'Bluff', ability: 'cha' },
  { key: 'culture', name: 'Culture', ability: 'int' },
  { key: 'disguise', name: 'Disguise', ability: 'cha' },
  { key: 'diplomacy', name: 'Diplomacy', ability: 'cha' },
  { key: 'engineering', name: 'Engineering', ability: 'int' },
  { key: 'informatics', name: 'Informatics', ability: 'int' },
  { key: 'intimidate', name: 'Intimidate', ability: 'cha' },
  { key: 'lifeScience', name: 'Life Science', ability: 'int' },
  { key: 'medicine', name: 'Medicine', ability: 'int' },
  { key: 'mysticism', name: 'Mysticism', ability: 'wis' },
  { key: 'perception', name: 'Perception', ability: 'wis' },
  { key: 'physicalScience', name: 'Physical Science', ability: 'int' },
  { key: 'piloting', name: 'Piloting', ability: 'dex' },
  { key: 'profession-str', name: 'Profession', ability: 'str' },
  { key: 'profession-dex', name: 'Profession', ability: 'dex' },
  { key: 'profession-con', name: 'Profession', ability: 'con' },
  { key: 'profession-int', name: 'Profession', ability: 'int' },
  { key: 'profession-wis', name: 'Profession', ability: 'wis' },
  { key: 'profession-cha', name: 'Profession', ability: 'cha' },
  { key: 'sleightOfHand', name: 'Sleight of Hand', ability: 'dex' },
  { key: 'stealth', name: 'Stealth', ability: 'dex' },
  { key: 'survival', name: 'Survival', ability: 'wis' },
];



export class CharacterSheet extends BaseActorSheet<CharacterActor>() {
  static override DEFAULT_OPTIONS = foundry.utils.mergeObject(
    super.DEFAULT_OPTIONS,
    {
      id: 'glorioso-character',
      classes: ['glorioso', 'sheet', 'actor', 'character'],
      window: {
        title: 'GLORIOSO.Sheet.Character.title',
        icon: 'fa-solid fa-user',
      },
      position: { width: 1200, height: 850 },
      actions: {
        rollAbility: CharacterSheet._onRollAbility,
        rollInitiative: CharacterSheet._onRollInitiative,
        createGear: CharacterSheet._onCreateGear,
        deleteItem: CharacterSheet._onDeleteItem,
        shortRest: CharacterSheet._onShortRest,
        longRest: CharacterSheet._onLongRest,
        rollSkillcheck: CharacterSheet._onRollSkillcheck,
        rollFortitude: CharacterSheet._onRollFortitude,
        rollReflex: CharacterSheet._onRollReflex,
        rollWill: CharacterSheet._onRollWill,
        openItem: CharacterSheet._onOpenItem,
        toggleEquipment: CharacterSheet._onToggleEquipment,
        updateItemDetails: CharacterSheet._onUpdateItemDetails,
      },
    },
    { inplace: false },
  );

  static PARTS = {
    sheet: { template: `systems/${SYSTEM_ID}/templates/actor/character-sheet.hbs` },
  };

  
  static TABS = {
    primary: {
      tabs: [
        {
          id: 'character',
          group: 'primary',
          label: 'Character',
          icon: 'fa-solid fa-user',
        },
        {
          id: 'skillchecks',
          group: 'primary',
          label: 'Skillchecks',
          icon: 'fa-solid fa-dice-d20',
        },
        {
          id: 'abilities',
          group: 'primary',
          label: 'Habilidades',
          icon: 'fa-solid fa-bolt',
        },
        {
          id: 'inventory',
          group: 'primary',
          label: 'Inventario',
          icon: 'fa-solid fa-sack',
        },
      ],
      initial: 'character',
    },
    inventoryCategory: {
      tabs: [
        { id: 'weapons', group: 'inventoryCategory', label: 'Armas' },
        { id: 'ammunition', group: 'inventoryCategory', label: 'Munición' },
        { id: 'armor', group: 'inventoryCategory', label: 'Armaduras' },
        { id: 'consumables', group: 'inventoryCategory', label: 'Consumibles' },
        { id: 'objects', group: 'inventoryCategory', label: 'Objetos' },
      ],
      initial: 'weapons',
    },
  };


  static override DRAG_DROP = [
    { dragSelector: '.sh-item[draggable=true]', dropSelector: '.sh-body' },
  ];

  private readonly handledDropEvents = new WeakSet<DragEvent>();
  /** The actor this sheet is for. Typed by the argument to `BaseActorSheet`. */
  get actor(): CharacterActor {
    return this.document;
  }

  override async _prepareContext(
    options: ApplicationRenderOptions,
  ): Promise<ApplicationRenderContext> {
    const context = await super._prepareContext(options);
    const { actor } = this;
    const { system } = actor;
    const effective = getEffectiveValues(actor);

    context.actor = actor;
    context.system = system;
    context.effective = effective;

    const speciesConfiguration = actor.getFlag<{
      name: string;
      passiveTraits?: SpeciesPassiveTrait[];
    }>('glorioso', 'speciesConfiguration');

    const passiveTraits = Array.isArray(
      speciesConfiguration?.passiveTraits,
    )
      ? speciesConfiguration.passiveTraits
      : [];

    context.passiveTags = [
      ...new Set(passiveTraits.map((trait) => trait.name)),
    ];

    context.passiveAbilities = await Promise.all(
      passiveTraits.map(async (trait) => {
        const enrichedDescription =
          await foundry.applications.ux.TextEditor.implementation.enrichHTML(
            trait.description,
            { relativeTo: actor, secrets: actor.isOwner },
          );

        return {
          id: trait.id,
          name: trait.name,
          enrichedDescription,
        };
      }),
    );

    context.isEditable = this.isEditable;
    context.abilities = Object.entries(effective.abilities).map(
      ([key, ability]): AbilityViewModel => ({
        key,
        label: game.i18n.localize(ABILITY_LABELS[key] ?? key),
        value: ability.value,
        mod: ability.mod,
      }),
    );
    context.skillchecks = SKILLCHECKS.map((skillcheck) => {
      const abilityModifier = effective.abilities[skillcheck.ability].mod;

      const totalModifier = calculateSkillcheckModifier(
        abilityModifier,
        getCharacterEffects(actor),
        skillcheck.key,
      );

      return {
        ...skillcheck,
        abilityLabel: skillcheck.ability.toUpperCase(),
        modifier: abilityModifier,
        extra: totalModifier - abilityModifier,
        totalModifier,
      };
    });
    const inventoryCategories = [
      {
        key: 'weapons',
        label: 'Armas',
        note: 'Las mejoras y modificaciones de las armas se gestionarán desde sus propios documentos.',
        items: [] as InventoryViewItem[],
      },
      {
        key: 'ammunition',
        label: 'Munición',
        note: '',
        items: [] as InventoryViewItem[],
      },
      {
        key: 'armor',
        label: 'Armaduras',
        note: 'Las mejoras y modificaciones de las armaduras se gestionarán desde sus propios documentos.',
        items: [] as InventoryViewItem[],
      },
      {
        key: 'consumables',
        label: 'Consumibles',
        note: '',
        items: [] as InventoryViewItem[],
      },
      {
        key: 'objects',
        label: 'Objetos',
        note: '',
        items: [] as InventoryViewItem[],
      },
    ];

    for (const item of actor.items.contents) {
      let categoryKey: string | undefined;
      let categoryLabel = '';
      let description = '';
      let quantity = 1;
      let weight = 0;
      let isEquipment = false;
      let status = '';

      if (item.type === 'gear') {
        const gear = item as GearItem;

        categoryKey = 'objects';
        categoryLabel = 'Objeto';
        description = gear.system.description ?? '';
        quantity = gear.system.quantity;
        weight = gear.system.weight;
        status = gear.system.kind;
      } else if (item.type === 'weapon') {
        const weapon = item as WeaponItem;

        categoryKey = 'weapons';
        categoryLabel =
          weapon.system.category === 'ranged'
            ? 'A distancia'
            : 'Cuerpo a cuerpo';
        description = weapon.system.description ?? '';
        quantity = weapon.system.quantity;
        weight = weapon.system.weight;
        isEquipment = true;
        status = weapon.system.equipped ? 'Equipada' : 'Guardada';
      } else if (item.type === 'armor') {
        const armor = item as ArmorItem;

        categoryKey = 'armor';
        categoryLabel = armor.system.armorType;
        description = armor.system.description ?? '';
        quantity = armor.system.quantity;
        weight = armor.system.weight;
        isEquipment = true;
        status = armor.system.equipped ? 'Equipada' : 'Guardada';
      }

      if (!categoryKey) continue;

      const enrichedDescription =
        await foundry.applications.ux.TextEditor.implementation.enrichHTML(
          description,
          { relativeTo: actor, secrets: actor.isOwner },
        );

      const category = inventoryCategories.find(
        (entry) => entry.key === categoryKey,
      );

      if (!item.id) continue;

      category?.items.push({
        id: item.id,
        name: item.name,
        img: item.img,
        categoryLabel,
        description: enrichedDescription,
        quantity,
        weight,
        isEquipment,
        status,
      });
    }

    context.inventoryCategories = inventoryCategories;

    context.enrichedBiography = await foundry.applications.ux.TextEditor.implementation.enrichHTML(
      system.biography,
      { relativeTo: actor, secrets: actor.isOwner },
    );

    const provenanceLabels: Record<string, string> = {
      species: 'Especie',
      subspecies: 'Subespecie',
      class: 'Clase',
      background: 'Trasfondo',
      theme: 'Tema',
      item: 'Objeto',
      manual: 'Manual',
      other: 'Otra',
    };

    const acquisitionLabels: Record<string, string> = {
      free: 'Gratis',
      bonus: 'Bonificación',
      pointBuy: 'Canje de puntos',
    };

    // Orden de prioridad para decidir en qué grupo aparece
    // una habilidad que tiene varias procedencias.
    const provenancePriority = [
      'species',
      'subspecies',
      'class',
      'theme',
      'background',
      'item',
      'manual',
      'other',
    ];

    const getGroupKey = (type?: string): string => {
      switch (type) {
        case 'species':
        case 'subspecies':
          return 'species';
        case 'class':
          return 'class';
        case 'theme':
          return 'theme';
        default:
          return 'other';
      }
    };

    const characterAbilities = await Promise.all(
      actor.items.contents
        .filter((item): item is AbilityItem => item.type === 'ability')
        .map(async (item) => {
          const metadata = getAbilityInstanceMetadata(item);

          const provenance = metadata.provenance
            .map((source) => ({
              ...source,
              typeLabel: provenanceLabels[source.type] ?? source.type,
              acquisitionLabel:
                acquisitionLabels[source.acquisition] ?? source.acquisition,
            }))
            .sort(
              (a, b) =>
                provenancePriority.indexOf(a.type) -
                provenancePriority.indexOf(b.type),
            );

          const primarySource = provenance[0];

          const otherSourcesLabel = provenance
            .slice(1)
            .map((source) => `${source.name} (${source.typeLabel})`)
            .join(', ');

          const enrichedDescription =
            await foundry.applications.ux.TextEditor.implementation.enrichHTML(
              item.system.description,
              { relativeTo: actor, secrets: actor.isOwner },
            );

          const categoryLabels: Record<string, string> = {
            combat: 'Combate',
            defense: 'Defensa',
            mobility: 'Movilidad',
            senses: 'Sentidos',
            utility: 'Utilidad',
            social: 'Social',
            spellcasting: 'Conjuros',
            other: 'Otra',
          };

          const activationLabels: Record<string, string> = {
            passive: 'Pasiva',
            action: 'Acción',
            bonusAction: 'Acción adicional',
            reaction: 'Reacción',
            free: 'Libre',
            special: 'Especial',
          };

          const costsLabel = item.system.costs
            .map((cost) => {
              switch (cost.type) {
                case 'resource':
                  return cost.amountType === 'chosen'
                    ? `Coste variable: ${cost.resourceId}`
                    : `${cost.amount} ${cost.resourceId}`;

                case 'uses':
                  return `${cost.amount} usos`;

                case 'other':
                  return cost.description;

                default:
                  return '';
              }
            })
            .filter(Boolean)
            .join(', ');

          return {
            id: item.id,
            name: item.name,
            img: item.img,
            groupKey: getGroupKey(primarySource?.type),
            categoryLabel:
              categoryLabels[item.system.category] ?? item.system.category,
            activationLabel:
              activationLabels[item.system.activation.type] ??
              item.system.activation.type,
            acquisitionLabel: primarySource?.acquisitionLabel ?? '—',
            sourceName: primarySource?.name ?? '',
            otherSourcesLabel,
            costsLabel,
            enrichedDescription,
          };
        }),
    );

    context.abilityResources = [
      { key: 'standardRest', label: 'Standard Rest', value: '—' },
      { key: 'reactionRest', label: 'Reaction Rest', value: '—' },
      { key: 'bonusRest', label: 'Bonus Rest', value: '—' },
      { key: 'speed', label: 'Speed', value: `${effective.speed} ft` },
    ];

    context.abilityGroups = [
      {
        key: 'species',
        label: 'Habilidades por especie',
        abilities: characterAbilities.filter(
          (ability) => ability.groupKey === 'species',
        ),
      },
      {
        key: 'class',
        label: 'Habilidades por clase',
        abilities: characterAbilities.filter(
          (ability) => ability.groupKey === 'class',
        ),
      },
      {
        key: 'theme',
        label: 'Habilidades por tema',
        abilities: characterAbilities.filter(
          (ability) => ability.groupKey === 'theme',
        ),
      },
      {
        key: 'other',
        label: 'Otras habilidades',
        abilities: characterAbilities.filter(
          (ability) => ability.groupKey === 'other',
        ),
      },
    ];
    return context;    
  }


  
  
  /** Accepts gear, weapons and armor in the character inventory. */
  override async onDropItem(
    item: ItemLike,
    event: DragEvent,
  ): Promise<boolean> {
    // Evita procesar dos veces el mismo evento de arrastre.
    if (this.handledDropEvents.has(event)) {
      return true;
    }

    this.handledDropEvents.add(event);

    if (item.type === 'species') {
      const configuration = await configureSpecies(
        item as unknown as ItemLike<SpeciesData>,
      );

      // Cancelar el diálogo no modifica el personaje.
      if (!configuration) return true;

      interface SpeciesConfigurationFlag {
        uuid: string;
        name: string;
        selections: Record<string, string[]>;
        passiveTraits: SpeciesPassiveTrait[];
        base: {
          speed: number;
          size: string;
          languages: string[];
        };
      }

      const previousConfiguration = this.actor.getFlag<SpeciesConfigurationFlag>(
        'glorioso',
        'speciesConfiguration',
      );

      const base = previousConfiguration?.base ?? {
        speed: this.actor.system.speed,
        size: this.actor.system.identity.size,
        languages: [...this.actor.system.traits.languages],
      };

      // Sustituir únicamente los efectos procedentes de la especie anterior.
      await removeEffectSourcesByType(this.actor, 'species');

      await setEffectSource(this.actor, {
        key: buildEffectSourceKey('species', configuration.uuid),
        sourceType: 'species',
        sourceId: configuration.uuid,
        instanceId: configuration.uuid,
        sourceName: configuration.name,
        effects: configuration.effects,
      });

      await this.actor.setFlag('glorioso', 'speciesConfiguration', {
        uuid: configuration.uuid,
        name: configuration.name,
        selections: configuration.selections,
        passiveTraits: configuration.passiveTraits,
        base,
      });

      const baseLanguages = Array.isArray(base.languages)
        ? base.languages.filter(
            (language): language is string => typeof language === 'string',
          )
        : [];

      const speciesLanguages = Array.isArray(item.system.languages)
        ? item.system.languages.filter(
            (language): language is string => typeof language === 'string',
          )
        : [];

      const languages = [...new Set([
        ...baseLanguages,
        ...speciesLanguages,
      ])];

      await this.actor.update({
        'system.identity.species': {
          name: configuration.name,
          uuid: configuration.uuid,
        },
        'system.speed': item.system.speed,
        'system.identity.size': item.system.size,
        'system.traits.languages': languages,
      });

      this.render({ force: true });

      ui.notifications?.info(
        `Especie configurada: ${configuration.name}.`,
      );

      return true;
    }

    const acceptedTypes = ['gear', 'weapon', 'armor'];

    if (!acceptedTypes.includes(item.type)) {
      ui.notifications?.warn(
        game.i18n.format('GLORIOSO.Sheet.Drop.rejected', {
          type: item.type,
        }),
      );
      return false;
    }

    if (item.actor?.id === this.actor.id) {
      return true;
    }

    const itemData = item.toObject();
    delete itemData._id;

    await this.actor.createEmbeddedDocuments('Item', [itemData]);

    setTimeout(() => {
      this.render({ force: true });
    }, 0);

    ui.notifications?.info(`Añadido al inventario: ${item.name}`);
    return true;
  }



  // ApplicationV2 declares action handlers static and calls them with `this`
  // bound to the sheet instance. `this: CharacterSheet` says so to TypeScript.

  static async _onRollAbility(
    this: CharacterSheet,
    _event: Event,
    target: HTMLElement,
  ): Promise<void> {
    const key = target.dataset.ability;
    if (!key) return;

    const { actor } = this;

    const mod = getEffectiveValues(actor).abilities[
      key as keyof CharacterData['abilities']
    ]?.mod;

    if (mod === undefined) return;

    const roll = new Roll(
      `1d20 + ${mod}`,
      actor.getRollData(),
    );

    await roll.evaluate();

    await roll.toMessage({
      speaker: ChatMessage.getSpeaker({ actor }),
      flavor: game.i18n.format('GLORIOSO.Sheet.Roll.flavor', {
        ability: game.i18n.localize(`GLORIOSO.Ability.${key}`),
      }),
    });
  }

  static async _onCreateGear(this: CharacterSheet): Promise<void> {
    await CONFIG.Item.documentClass.create(
      { name: game.i18n.localize('GLORIOSO.Sheet.NewGearName'), type: 'gear' },
      { parent: this.actor, renderSheet: true },
    );
  }

  static async _onDeleteItem(
    this: CharacterSheet,
    _event: Event,
    target: HTMLElement,
  ): Promise<void> {
    const id = target.closest<HTMLElement>('[data-item-id]')?.dataset.itemId;
    if (!id) return;
    await this.actor.items.get(id)?.delete();
  }

  static async _onOpenItem(
    this: CharacterSheet,
    _event: Event,
    target: HTMLElement,
  ): Promise<void> {
    const id = target.closest<HTMLElement>('[data-item-id]')?.dataset.itemId;
    if (!id) return;

    const item = this.actor.items.get(id);
    if (!item) return;

    const foundryItem = item as unknown as {
      sheet: {
        render(options?: { force?: boolean }): Promise<unknown>;
      };
    };

    await foundryItem.sheet.render({ force: true });
  }

  
  static async _onRollInitiative(this: CharacterSheet): Promise<void> {
    const actor = this.actor as CharacterActor & {
      rollInitiative(options: {
        createCombatants: boolean;
        rerollInitiative: boolean;
      }): Promise<unknown>;
    };

    if (game.combat) {
      await actor.rollInitiative({
        createCombatants: true,
        rerollInitiative: true,
      });
      return;
    }

    const roll = new Roll(
      '1d20 + @abilities.dex.mod',
      actor.getRollData(),
    );

    await roll.evaluate();

    await roll.toMessage({
      speaker: ChatMessage.getSpeaker({ actor }),
      flavor: 'Tirada de iniciativa',
    });
  }

  static async _onShortRest(this: CharacterSheet): Promise<void> {
    const { actor } = this;
    const effectiveHealthMax = getEffectiveValues(actor).healthMax;
    const { health, hitDieSides } = actor.system;

    if (health.value >= effectiveHealthMax) {
      ui.notifications?.info('Ya tienes los puntos de vida al máximo.');
      return;
    }

    // Solo permitimos los dados habituales.
    const validSides = [4, 6, 8, 10, 12];
    const sides = validSides.includes(hitDieSides) ? hitDieSides : 8;

    const roll = new Roll(`1d${sides}`, actor.getRollData());
    await roll.evaluate();

    const rolled = Math.max(0, Math.floor(roll.total ?? 0));
    const recovered = Math.min(rolled, effectiveHealthMax - health.value);

    await actor.update({
      'system.health.value': health.value + recovered,
    });

    await roll.toMessage({
      speaker: ChatMessage.getSpeaker({ actor }),
      flavor: `Descanso corto: recuperas ${recovered} puntos de vida.`,
    });
  }

  static async _onLongRest(this: CharacterSheet): Promise<void> {
    const { actor } = this;
    const { health, power } = actor.system;

    const effectiveHealthMax = getEffectiveValues(actor).healthMax;

    const healthRecovered = Math.max(0, effectiveHealthMax - health.value);
    const powerRecovered = Math.max(0, power.max - power.value);

    await actor.update({
      'system.health.value': effectiveHealthMax,
      'system.power.value': power.max,
    });

    ui.notifications?.info(
      `Descanso largo: recuperas ${healthRecovered} puntos de vida y ${powerRecovered} puntos de clase.`,
    );
  }

  static async _onRollSkillcheck(
    this: CharacterSheet,
    _event: Event,
    target: HTMLElement,
  ): Promise<void> {
    const selected =
      target.dataset.skill ??
      target.closest('.sh-skillcheck')?.querySelector<HTMLSelectElement>(
        '.sh-skillcheck-select',
      )?.value;

    if (!selected) return;

    const skillcheck = SKILLCHECKS.find(
      (entry) => entry.key === selected,
    );

    if (!skillcheck) return;

    const { actor } = this;
    const effects = getCharacterEffects(actor);

    const abilityMod = getEffectiveValues(actor).abilities[
      skillcheck.ability
    ].mod;

    const totalModifier = calculateSkillcheckModifier(
      abilityMod,
      effects,
      skillcheck.key,
    );

    const roll = new Roll(
      `1d20 + ${totalModifier}`,
      actor.getRollData(),
    );

    await roll.evaluate();

    await roll.toMessage({
      speaker: ChatMessage.getSpeaker({ actor }),
      flavor: `${skillcheck.name} (${skillcheck.ability.toUpperCase()})`,
    });
  }

  async _rollSavingThrow(
    this: CharacterSheet,
    save: 'fortitude' | 'reflex' | 'will',
    label: string,
  ): Promise<void> {
    const { actor } = this;
    const effective = getEffectiveValues(actor);
    const totalModifier = effective.savingThrows[save];

    const roll = new Roll(
      `1d20 + ${totalModifier}`,
      actor.getRollData(),
    );

    await roll.evaluate();

    await roll.toMessage({
      speaker: ChatMessage.getSpeaker({ actor }),
      flavor: `Saving Throw: ${label}`,
    });
  }

  static async _onRollFortitude(
    this: CharacterSheet,
    _event: Event,
    _target: HTMLElement,
  ): Promise<void> {
    await this._rollSavingThrow('fortitude', 'Fortitude');
  }

  static async _onRollReflex(
    this: CharacterSheet,
    _event: Event,
    _target: HTMLElement,
  ): Promise<void> {
    await this._rollSavingThrow('reflex', 'Reflex');
  }

  static async _onRollWill(
    this: CharacterSheet,
    _event: Event,
    _target: HTMLElement,
  ): Promise<void> {
    await this._rollSavingThrow('will', 'Will');
  }

  static async _onToggleEquipment(
    this: CharacterSheet,
    _event: Event,
    target: HTMLElement,
  ): Promise<void> {
    const id = target.closest<HTMLElement>('[data-item-id]')?.dataset.itemId;
    if (!id) return;

    const item = this.actor.items.get(id);
    if (!item) return;

    // Armas: pueden equiparse varias simultáneamente.
    if (item.type === 'weapon') {
      const weapon = item as WeaponItem;

      await weapon.update({
        'system.equipped': !weapon.system.equipped,
      });

      return;
    }

    // Armaduras: solo puede haber una equipada.
    if (item.type === 'armor') {
      const armor = item as ArmorItem;
      const shouldEquip = !armor.system.equipped;

      if (shouldEquip) {
        const otherEquipped = this.actor.items.contents.filter(
          (candidate): candidate is ArmorItem =>
            candidate.type === 'armor' &&
            candidate.id !== armor.id &&
            (candidate as ArmorItem).system.equipped,
        );

        // Primero desequipamos la anterior.
        for (const other of otherEquipped) {
          await other.update({
            'system.equipped': false,
          });
        }
      }

      await armor.update({
        'system.equipped': shouldEquip,
      });
    }
  }

  static async _onUpdateItemDetails(
    this: CharacterSheet,
    _event: Event,
    target: HTMLElement,
  ): Promise<void> {
    const row = target.closest<HTMLElement>('.sh-item');
    const id = row?.dataset.itemId;

    if (!row || !id) return;

    const item = this.actor.items.get(id);

    if (!item || !['gear', 'weapon', 'armor'].includes(item.type)) {
      return;
    }

    const quantityInput =
      row.querySelector<HTMLInputElement>('.sh-item-quantity');

    const weightInput =
      row.querySelector<HTMLInputElement>('.sh-item-weight');

    if (!quantityInput || !weightInput) return;

    const quantity = Number(quantityInput.value);
    const weight = Number(weightInput.value);

    if (
      !Number.isInteger(quantity) ||
      quantity < 0 ||
      !Number.isFinite(weight) ||
      weight < 0
    ) {
      ui.notifications?.warn(
        'La cantidad debe ser un entero no negativo y el peso no puede ser negativo.',
      );
      return;
    }

    await item.update({
      'system.quantity': quantity,
      'system.weight': weight,
    });

    ui.notifications?.info(
      `Se actualizaron los datos de ${item.name}.`,
    );
  }

}
