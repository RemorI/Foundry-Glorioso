
import {
  BaseItemSheet,
  type ApplicationRenderContext,
  type ApplicationRenderOptions,
  type ItemLike,
} from '@vttforge/core';
import type { WeaponData } from '../data/weapon-data.js';

const SYSTEM_ID = 'glorioso';

type WeaponItem = ItemLike<WeaponData>;

export class WeaponSheet extends BaseItemSheet<WeaponItem>() {
  static override DEFAULT_OPTIONS = foundry.utils.mergeObject(
    super.DEFAULT_OPTIONS,
    {
      id: 'glorioso-weapon',
      classes: ['glorioso', 'sheet', 'item', 'weapon'],
      window: {
        title: 'Arma',
        icon: 'fa-solid fa-khanda',
      },
      position: { width: 480, height: 520 },
    },
    { inplace: false },
  );

  static PARTS = {
    sheet: { template: `systems/${SYSTEM_ID}/templates/item/weapon-sheet.hbs` },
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

  get item(): WeaponItem {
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
    context.weaponCategories = [
      { value: 'melee', label: 'Cuerpo a cuerpo' },
      { value: 'ranged', label: 'A distancia' },
    ];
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
}
