
import {
  BaseItemSheet,
  type ApplicationRenderContext,
  type ApplicationRenderOptions,
  type ItemLike,
} from '@vttforge/core';
import type { ArmorData } from '../data/armor-data.js';

const SYSTEM_ID = 'glorioso';

type ArmorItem = ItemLike<ArmorData>;

export class ArmorSheet extends BaseItemSheet<ArmorItem>() {
  static override DEFAULT_OPTIONS = foundry.utils.mergeObject(
    super.DEFAULT_OPTIONS,
    {
      id: 'glorioso-armor',
      classes: ['glorioso', 'sheet', 'item', 'armor'],
      window: {
        title: 'GLORIOSO.Sheet.Armor.title',
        icon: 'fa-solid fa-shield',
      },
      position: { width: 480, height: 520 },
    },
    { inplace: false },
  );

  static PARTS = {
    sheet: { template: `systems/${SYSTEM_ID}/templates/item/armor-sheet.hbs` },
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

  get item(): ArmorItem {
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
