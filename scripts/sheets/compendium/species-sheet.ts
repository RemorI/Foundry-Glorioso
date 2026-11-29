
/**
 * SpeciesSheet — the `species` Item sheet.
 */
import {
  BaseItemSheet,
  type ApplicationRenderContext,
  type ApplicationRenderOptions,
  type ItemLike,
} from '@vttforge/core';

import type { SpeciesData } from '../../data/species-data.js';

const SYSTEM_ID = 'glorioso';

type SpeciesItem = ItemLike<SpeciesData>;

export class SpeciesSheet extends BaseItemSheet<SpeciesItem>() {
  static override DEFAULT_OPTIONS = foundry.utils.mergeObject(
    super.DEFAULT_OPTIONS,
    {
      id: 'glorioso-species',
      classes: ['glorioso', 'sheet', 'item', 'species'],
      window: {
        title: 'GLORIOSO.Sheet.Species.title',
        icon: 'fa-solid fa-users',
      },
      position: { width: 640, height: 680 },
    },
    { inplace: false },
  );

  static PARTS = {
    sheet: {
        template: `systems/${SYSTEM_ID}/templates/item/compendium/species-sheet.hbs`,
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
          id: 'traits',
          group: 'primary',
          label: 'GLORIOSO.Sheet.Species.traits',
          icon: 'fa-solid fa-star',
        },
        {
          id: 'choices',
          group: 'primary',
          label: 'GLORIOSO.Sheet.Species.choices',
          icon: 'fa-solid fa-list-check',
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

  get item(): SpeciesItem {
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
