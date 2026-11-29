
import { BaseTypeDataModel, fields } from '@vttforge/core';

export const WEAPON_TYPES = [
  'melee',
  'ranged',
] as const;

export type WeaponType = (typeof WEAPON_TYPES)[number];

const defineWeaponSchema = () => {
  const f = fields();

  return {
    category: new f.StringField({
      required: true,
      nullable: false,
      choices: WEAPON_TYPES,
      initial: 'melee',
    }),

    damage: new f.StringField({
      required: true,
      nullable: false,
      initial: '',
    }),

    damageType: new f.StringField({
      required: true,
      nullable: false,
      initial: '',
    }),

    range: new f.NumberField({
      required: true,
      nullable: true,
      min: 0,
      initial: null,
    }),

    weight: new f.NumberField({
      required: true,
      nullable: false,
      min: 0,
      initial: 0,
    }),

    quantity: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        min: 0,
        initial: 1,
    }),

    equipped: new f.BooleanField({
        required: true,
        initial: false,
    }),

    description: new f.HTMLField(),
  };
};

export class WeaponData extends BaseTypeDataModel(defineWeaponSchema) {}

export type WeaponSystem = WeaponData['$inferData'];
