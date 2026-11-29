/**
 * Guía Gloriosa — entry point.
 *
 * One `registerSystem` call replaces the `Hooks.once("init", ...)` block most
 * systems copy from each other: data models, initiative, sheets, settings,
 * and the `ready`-time migration gate.
 */
import { registerSystem, PackageConfig, VttfError } from '@vttforge/core';
import { CharacterData } from './data/character-data.js';
import { GearData } from './data/gear-data.js';
import { AbilityData } from './data/ability-data.js';
import { WeaponData } from './data/weapon-data.js';
import { ArmorData } from './data/armor-data.js';
import { SpeciesData } from './data/species-data.js'
import { registerTokenVision } from './data/effects/token-vision.js';

import { migrations } from './migrations.js';

import { importSpeciesContent } from './content/species-importer.js';

import { CharacterSheet } from './sheets/character-sheet.js';
import { GearSheet } from './sheets/gear-sheet.js';
import { AbilitySheet } from './sheets/ability-sheet.js';
import { WeaponSheet } from './sheets/weapon-sheet.js';
import { ArmorSheet } from './sheets/armor-sheet.js';
import { SpeciesSheet } from './sheets/compendium/species-sheet.js';

const SYSTEM_ID = 'glorioso';

const settings = new PackageConfig(SYSTEM_ID);

try {
  registerSystem({
    id: SYSTEM_ID,
    actorDataModels: { character: CharacterData },
    itemDataModels: {
      gear: GearData,
      ability: AbilityData,
      weapon: WeaponData,
      armor: ArmorData,
      species: SpeciesData,
    },
    combat: {
      initiative: { formula: '1d20 + @abilities.dex.mod', decimals: 2 },
    },

    // Declared here rather than with `Actors.registerSheet`. Foundry keys a
    // sheet by `${scope}.${class name}` and saves that key on every document
    // using it; a bundler renames classes between builds, and the saved key
    // then names a sheet that no longer exists. The `id` is written down, so
    // the key does not move. Pick it once and keep it.
    sheets: [
      {
        id: 'character',
        document: 'Actor',
        sheet: CharacterSheet,
        types: ['character'],
        makeDefault: true,
        label: 'GLORIOSO.Sheet.Character.title',
      },
      {
        id: 'gear',
        document: 'Item',
        sheet: GearSheet,
        types: ['gear'],
        makeDefault: true,
        label: 'GLORIOSO.Sheet.Gear.title',
      },
      {
        id: 'ability',
        document: 'Item',
        sheet: AbilitySheet,
        types: ['ability'],
        makeDefault: true,
        label: 'GLORIOSO.Sheet.Ability.title',
      },
      {
        id: 'weapon',
        document: 'Item',
        sheet: WeaponSheet,
        types: ['weapon'],
        makeDefault: true,
        label: 'GLORIOSO.Sheet.Weapon.title',
      },
      {
        id: 'armor',
        document: 'Item',
        sheet: ArmorSheet,
        types: ['armor'],
        makeDefault: true,
        label: 'GLORIOSO.Sheet.Armor.title',
      },
      {
        id: 'species',
        document: 'Item',
        sheet: SpeciesSheet,
        types: ['species'],
        makeDefault: true,
        label: 'GLORIOSO.Sheet.Species.title',
      },
    ],

    onAfterInit: () => {
      settings.register('showTutorial', {
        name: 'GLORIOSO.Settings.showTutorial.name',
        hint: 'GLORIOSO.Settings.showTutorial.hint',
        scope: 'client',
        config: true,
        type: Boolean,
        default: true,
      });

      // The schemaVersion setting `migrations.run()` reads and writes.
      migrations.register();
      registerTokenVision();
    },

    onReady: async () => {
      if (!game.user?.isGM) return;
      (window as Window & {
        glorioso?: {
          importSpecies: typeof importSpeciesContent;
        };
      }).glorioso = {
        importSpecies: importSpeciesContent,
      };
      try {
        const ran = await migrations.run();
        if (ran.length > 0) {
          // biome-ignore lint/suspicious/noConsole: console.info is the only Foundry-portable info logger
          console.info(`[${SYSTEM_ID}] applied migrations:`, ran.join(', '));
        }
      } catch (err) {
        if (err instanceof VttfError) {
          ui.notifications?.error(`[${err.code}] ${err.message} — see ${err.docsUrl}`, {
            permanent: true,
          });
        }
        throw err;
      }
    },
  });
} catch (err) {
  if (err instanceof VttfError) {
    // biome-ignore lint/suspicious/noConsole: bootstrap-time failures must surface
    console.error(`[${err.code}] ${err.message} — see ${err.docsUrl}`);
  }
  throw err;
}
