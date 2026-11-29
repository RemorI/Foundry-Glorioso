
import { BaseTypeDataModel, fields } from '@vttforge/core';

const defineArmorSchema = () => {
  const f = fields();

  return {
    defense: new f.NumberField({
      required: true,
      nullable: false,
      min: 0,
      initial: 0,
    }),

    armorType: new f.StringField({
      required: true,
      nullable: false,
      initial: '',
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

export class ArmorData extends BaseTypeDataModel(defineArmorSchema) {}

export type ArmorSystem = ArmorData['$inferData'];
