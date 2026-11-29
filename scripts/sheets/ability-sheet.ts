
/**
 * AbilitySheet — the `ability` Item sheet on `BaseItemSheet()`.
 *
 * Single part, one tab group, with details and description.
 */
import {
  BaseItemSheet,
  type ApplicationRenderContext,
  type ApplicationRenderOptions,
  type ItemLike,
} from '@vttforge/core';
import type { AbilityData } from '../data/ability-data.js';

const SYSTEM_ID = 'glorioso';

type AbilityItem = ItemLike<AbilityData>;

export class AbilitySheet extends BaseItemSheet<AbilityItem>() {
  static override DEFAULT_OPTIONS = foundry.utils.mergeObject(
    super.DEFAULT_OPTIONS,
    {
      id: 'glorioso-ability',
      classes: ['glorioso', 'sheet', 'item', 'ability'],
      window: {
        title: 'GLORIOSO.Sheet.Ability.title',
        icon: 'fa-solid fa-wand-magic-sparkles',
      },
      position: { width: 620, height: 720 },
      actions: {
        addRequirement: AbilitySheet._onAddRequirement,
        removeRequirement: AbilitySheet._onRemoveRequirement,
        addCost: AbilitySheet._onAddCost,
        removeCost: AbilitySheet._onRemoveCost,
      },
    },
    { inplace: false },
  );

  static PARTS = {
    sheet: {
      template: `systems/${SYSTEM_ID}/templates/item/ability-sheet.hbs`,
    },
  };

  static TABS = {
    primary: {
      tabs: [
        {
          id: 'details',
          group: 'primary',
          label: 'GLORIOSO.Sheet.Tabs.details',
          icon: 'fa-solid fa-list',
        },
        {
          id: 'description',
          group: 'primary',
          label: 'GLORIOSO.Sheet.Tabs.description',
          icon: 'fa-solid fa-feather',
        },
      ],
      initial: 'details',
    },
  };

  get item(): AbilityItem {
    return this.document;
  }

  override async _prepareContext(
    options: ApplicationRenderOptions,
  ): Promise<ApplicationRenderContext> {
    const context = await super._prepareContext(options);
    const { item } = this;

    context.item = item;
    context.system = item.system;
    context.isEditable = this.isEditable;

    context.categoryOptions = [
      { value: 'combat', label: 'Combate' },
      { value: 'defense', label: 'Defensa' },
      { value: 'mobility', label: 'Movilidad' },
      { value: 'senses', label: 'Sentidos' },
      { value: 'utility', label: 'Utilidad' },
      { value: 'social', label: 'Social' },
      { value: 'spellcasting', label: 'Conjuros' },
      { value: 'other', label: 'Otra' },
    ];

    context.requirementTypes = [
      { value: 'level', label: 'Nivel' },
      { value: 'ability', label: 'Característica' },
      { value: 'skillcheck', label: 'Prueba de habilidad' },
      { value: 'capability', label: 'Capacidad' },
      { value: 'other', label: 'Otro' },
    ];

    context.requirementOperators = [
      { value: 'equals', label: 'Igual a' },
      { value: 'notEquals', label: 'Distinto de' },
      { value: 'greaterThan', label: 'Mayor que' },
      { value: 'greaterOrEqual', label: 'Mayor o igual que' },
      { value: 'lessThan', label: 'Menor que' },
      { value: 'lessOrEqual', label: 'Menor o igual que' },
    ];

    context.requirementValueTypes = [
      { value: 'number', label: 'Número' },
      { value: 'string', label: 'Texto' },
      { value: 'boolean', label: 'Sí / No' },
    ];

    context.costTypes = [
      { value: 'resource', label: 'Recurso' },
      { value: 'uses', label: 'Usos' },
      { value: 'other', label: 'Otro coste' },
    ];

    context.costAmountTypes = [
      { value: 'number', label: 'Cantidad fija' },
      { value: 'chosen', label: 'Cantidad elegida' },
    ];

    context.requirementRows = item.system.requirements.map(
      (requirement, index) => ({
        ...requirement,
        index,
      }),
    );

    const grantedResources = item.system.resourcesGranted.map(
      (resource) => ({
        value: resource.id,
        label: resource.name,
      }),
    );

    context.costRows = item.system.costs.map((cost, index) => {
      const resourceOptions = [...grantedResources];

      // Conserva visible un recurso ya referenciado aunque no esté
      // definido entre los recursos concedidos por esta capacidad.
      if (
        cost.resourceId &&
        !resourceOptions.some(
          (resource) => resource.value === cost.resourceId,
        )
      ) {
        resourceOptions.push({
          value: cost.resourceId,
          label: cost.resourceId,
        });
      }

      return {
        ...cost,
        index,
        resourceOptions,
      };
    });

    context.enrichedDescription =
      await foundry.applications.ux.TextEditor.implementation.enrichHTML(
        item.system.description,
        {
          relativeTo: item,
          secrets: item.isOwner,
        },
      );

    return context;
  }

  static async _onAddRequirement(
    this: AbilitySheet,
    _event: PointerEvent,
    _target: HTMLElement,
  ): Promise<void> {
    const requirements = this.item.system.requirements.map(
      (requirement) => ({ ...requirement }),
    );

    requirements.push({
      type: 'level',
      key: '',
      operator: 'greaterOrEqual',
      valueType: 'number',
      numberValue: 1,
      stringValue: null,
      booleanValue: null,
      description: '',
    });

    await this.item.update({
      'system.requirements': requirements,
    });

    await this.render({ force: true });
  }

  static async _onRemoveRequirement(
    this: AbilitySheet,
    _event: PointerEvent,
    target: HTMLElement,
  ): Promise<void> {
    const row = target.closest<HTMLElement>('[data-index]');
    const index = Number(row?.dataset.index);

    const requirements = this.item.system.requirements.map(
      (requirement) => ({ ...requirement }),
    );

    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= requirements.length
    ) {
      return;
    }

    requirements.splice(index, 1);

    await this.item.update({
      'system.requirements': requirements,
    });

    await this.render({ force: true });
  }

  static async _onAddCost(
    this: AbilitySheet,
    _event: PointerEvent,
    _target: HTMLElement,
  ): Promise<void> {
    const costs = this.item.system.costs.map(
      (cost) => ({ ...cost }),
    );

    costs.push({
      type: 'resource',
      resourceId: '',
      amountType: 'number',
      amount: 1,
      minimum: null,
      maximum: null,
      description: '',
    });

    await this.item.update({
      'system.costs': costs,
    });

    await this.render({ force: true });
  }

  static async _onRemoveCost(
    this: AbilitySheet,
    _event: PointerEvent,
    target: HTMLElement,
  ): Promise<void> {
    const row = target.closest<HTMLElement>('[data-index]');
    const index = Number(row?.dataset.index);

    const costs = this.item.system.costs.map(
      (cost) => ({ ...cost }),
    );

    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= costs.length
    ) {
      return;
    }

    costs.splice(index, 1);

    await this.item.update({
      'system.costs': costs,
    });

    await this.render({ force: true });
  }
}
