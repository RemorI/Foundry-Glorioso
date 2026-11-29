/**
 * CharacterData — the `character` Actor type.
 *
 * Quick stats are HP / AC / SPD / INIT; abilities are the six classic scores.
 * Derived state (modifiers, max HP, armour class, initiative) is computed in
 * memory in `prepareDerivedData`. Never write to the database from there.
 */
import { BaseTypeDataModel, fields } from '@vttforge/core';

/**
 * The schema, as a function handed to the factory.
 *
 * Both this and a `static defineSchema()` on the class work at runtime. Only
 * this form is typed: pass it in and `this.level` is a `number` inside
 * `prepareDerivedData`, while the no-argument form leaves every field unknown.
 *
 * It has to be a function rather than an object because `fields()` reads a
 * Foundry global that does not exist when this module is first evaluated.
 */
const defineCharacterSchema = () => {
  const f = fields();


    // Editable text field.
  const textField = () =>
    new f.StringField({
      required: true,
      nullable: false,
      initial: '',
    });

  // Content reference, prepared for future compendium integration.
  const contentReference = () =>
    new f.SchemaField({
      name: textField(),
      uuid: textField(),
    });

  // Simple editable list of strings.
  const stringList = () =>
    new f.ArrayField(
      new f.StringField({
        required: true,
        nullable: false,
      }),
      {
        required: true,
        nullable: false,
        initial: [],
      },
    );
  // One ability. `value` is stored and is what the sheet's input writes to
  // (`name="system.abilities.str.value"`). `mod` is derived on every data
  // preparation and lives in the schema only so it has a typed home — see
  // the note on `armorClass` below for the alternative.
  const score = () =>
    new f.SchemaField({
      value: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        min: 1,
        max: 30,
        initial: 10,
      }),
      mod: new f.NumberField({ required: true, nullable: false, integer: true, initial: 0 }),
    });

  return {
    level: new f.NumberField({
      required: true,
      nullable: false,
      integer: true,
      min: 1,
      max: 20,
      initial: 1,
    }),
    speed: new f.NumberField({
      required: true,
      nullable: false,
      integer: true,
      min: 0,
      initial: 30,
    }),
    identity: new f.SchemaField({
      species: contentReference(),
      subspecies: contentReference(),
      class: contentReference(),
      background: contentReference(),
      deity: contentReference(),

      alignment: textField(),
      gender: textField(),
      origin: textField(),
      size: textField(),
    }),
    tags: stringList(),
    traits: new f.SchemaField({
      languages: stringList(),
      weaknesses: stringList(),
      resistances: stringList(),
      immunities: stringList(),
    }),
    hitDieSides: new f.NumberField({
      required: true,
      nullable: false,
      integer: true,
      min: 4,
      max: 12,
      initial: 8,
    }),
    abilities: new f.SchemaField({
      str: score(),
      dex: score(),
      con: score(),
      int: score(),
      wis: score(),
      cha: score(),
    }),
    health: new f.SchemaField({
      value: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        min: 0,
        initial: 10,
      }),
      max: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        min: 0,
        initial: 10,
      }),
    }),
    power: new f.SchemaField({
      value: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        min: 0,
        initial: 5,
      }),
      max: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        min: 0,
        initial: 5,
      }),
    }),
    armor: new f.SchemaField({
      armorRF: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        initial: 0,
      }),
      armorEvasion: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        initial: 0,
      }),
      armorRE: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        initial: 0,
      }),
      baseEvasion: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        initial: 10,
      }),
    }),
    defenseBonuses: new f.SchemaField({
      RFBonus: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        initial: 0,
      }),
      evasionBonus: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        initial: 0,
      }),
      REbonus: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        initial: 0,
      }),
    }),
    savingThrowBonuses: new f.SchemaField({
      bonusSF: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        initial: 0,
      }),
      bonusSR: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        initial: 0,
      }),
      bonusSW: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        initial: 0,
      }),
    }),
    biography: new f.HTMLField(),
  };
};

export class CharacterData extends BaseTypeDataModel(defineCharacterSchema) {
  /**
   * Derived, so declared rather than put in the schema. `declare` tells
   * TypeScript the property exists after `prepareDerivedData` without
   * emitting a class field that would shadow what Foundry prepares.
   */
  declare armorClass: number;
  declare initiative: number;
  declare evasion: number;
  declare RF: number;
  declare RE: number;

  override prepareDerivedData(): void {
    for (const ability of Object.values(this.abilities)) {
      ability.mod = Math.floor((ability.value - 10) / 2);
    }

    this.health.max = 10 + this.level + this.abilities.con.mod;
    this.armorClass = 10 + this.abilities.dex.mod;
    this.initiative = this.abilities.dex.mod;
    this.evasion =
      this.armor.baseEvasion +
      this.armor.armorEvasion +
      this.abilities.dex.mod +
      this.defenseBonuses.evasionBonus;
    this.RF = this.armor.armorRF + this.defenseBonuses.RFBonus;
    this.RE = this.armor.armorRE + this.defenseBonuses.REbonus;
  }
}

/** The shape of `actor.system` for a character, derived from the schema. */
export type CharacterSystem = CharacterData['$inferData'];
