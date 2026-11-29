
import { BaseTypeDataModel, fields } from '@vttforge/core';

const defineSpeciesSchema = () => {
  const f = fields();

  const textField = () =>
    new f.StringField({
      required: true,
      nullable: false,
      initial: '',
    });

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

  const effect = () =>
    new f.SchemaField({
      id: textField(),
      kind: new f.StringField({
        required: true,
        nullable: false,
        initial: 'numeric',
      }),
      target: textField(),
      operation: new f.StringField({
        required: true,
        nullable: false,
        initial: 'add',
      }),
      valueType: new f.StringField({
        required: true,
        nullable: false,
        initial: 'number',
      }),
      numberValue: new f.NumberField({
        required: true,
        nullable: true,
        initial: null,
      }),
      stringValue: new f.StringField({
        required: true,
        nullable: true,
        initial: null,
      }),
      booleanValue: new f.BooleanField({
        required: true,
        nullable: true,
        initial: null,
      }),
      priority: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        initial: 0,
      }),
    });

  const effects = () =>
    new f.ArrayField(effect(), {
      required: true,
      nullable: false,
      initial: [],
    });

  const trait = () =>
    new f.SchemaField({
      id: textField(),
      name: textField(),
      description: new f.HTMLField(),
      effects: effects(),
    });

  const option = () =>
    new f.SchemaField({
      id: textField(),
      name: textField(),
      description: new f.HTMLField(),
      isLineage: new f.BooleanField({
        required: true,
        nullable: false,
        initial: false,
      }),
      effects: effects(),
    });

  const choiceGroup = () =>
    new f.SchemaField({
      id: textField(),
      name: textField(),
      description: new f.HTMLField(),
      minSelections: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        min: 0,
        initial: 1,
      }),
      maxSelections: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        min: 0,
        initial: 1,
      }),
      options: new f.ArrayField(option(), {
        required: true,
        nullable: false,
        initial: [],
      }),
    });

  return {
    hitPoints: new f.NumberField({
      required: true,
      nullable: false,
      integer: true,
      min: 0,
      initial: 4,
    }),

    size: textField(),

    speed: new f.NumberField({
      required: true,
      nullable: false,
      integer: true,
      min: 0,
      initial: 30,
    }),

    languages: stringList(),

    description: new f.HTMLField(),

    traits: new f.ArrayField(trait(), {
      required: true,
      nullable: false,
      initial: [],
    }),

    choiceGroups: new f.ArrayField(choiceGroup(), {
      required: true,
      nullable: false,
      initial: [],
    }),
  };
};

export class SpeciesData extends BaseTypeDataModel(
  defineSpeciesSchema,
) {}

export type SpeciesSystem = SpeciesData['$inferData'];
