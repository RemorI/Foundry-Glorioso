
import { BaseTypeDataModel, fields } from '@vttforge/core';

const defineAbilitySchema = () => {
  const f = fields();

  const textField = () =>
    new f.StringField({
      required: true,
      nullable: false,
      initial: '',
    });

  const nullableNumber = () =>
    new f.NumberField({
      required: true,
      nullable: true,
      initial: null,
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

  // Fórmulas: constantes, nivel, modificadores y sumas.
  const formulaTerm = () =>
    new f.SchemaField({
      type: textField(),
      value: nullableNumber(),
      ability: textField(),
      multiplier: nullableNumber(),
      divisor: nullableNumber(),
    });

  const formula = () =>
    new f.SchemaField({
      type: textField(),
      value: nullableNumber(),
      ability: textField(),
      multiplier: nullableNumber(),
      divisor: nullableNumber(),

      terms: new f.ArrayField(formulaTerm(), {
        required: true,
        nullable: false,
        initial: [],
      }),
    });

  // Efectos almacenados con el mismo formato que las especies.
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

      numberValue: nullableNumber(),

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

  // Requisitos de adquisición o utilización.
  const requirement = () =>
    new f.SchemaField({
      type: textField(),
      key: textField(),
      operator: textField(),

      valueType: textField(),
      numberValue: nullableNumber(),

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

      description: new f.HTMLField(),
    });

  // Cómo se activa una capacidad.
  const activation = () =>
    new f.SchemaField({
      type: new f.StringField({
        required: true,
        nullable: false,
        initial: 'passive',
      }),

      actions: nullableNumber(),
      trigger: textField(),
      duration: textField(),
    });

  // Costes necesarios para utilizar una capacidad.
  const cost = () =>
    new f.SchemaField({
      type: textField(),
      resourceId: textField(),

      amountType: new f.StringField({
        required: true,
        nullable: false,
        initial: 'number',
      }),

      amount: nullableNumber(),
      minimum: nullableNumber(),
      maximum: nullableNumber(),

      description: textField(),
    });

  // Recuperación de recursos.
  const resourceRecovery = () =>
    new f.SchemaField({
      trigger: textField(),

      amountType: new f.StringField({
        required: true,
        nullable: false,
        initial: 'all',
      }),

      amount: nullableNumber(),
      formula: formula(),

      description: textField(),
    });

  // Definición de un recurso concedido por una capacidad.
  const resource = () =>
    new f.SchemaField({
      id: textField(),
      name: textField(),
      description: new f.HTMLField(),

      maximum: formula(),

      recovery: new f.ArrayField(resourceRecovery(), {
        required: true,
        nullable: false,
        initial: [],
      }),
    });

  // Opciones seleccionables de grupos compartidos.
  const choice = () =>
    new f.SchemaField({
      id: textField(),
      name: textField(),
      groupId: textField(),

      count: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        min: 1,
        initial: 1,
      }),

      description: new f.HTMLField(),
    });

  // Capacidades o grupos concedidos.
  const grant = () =>
    new f.SchemaField({
      type: textField(),

      abilityContentId: textField(),
      abilityUuid: textField(),

      groupId: textField(),

      quantity: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        min: 1,
        initial: 1,
      }),
    });

  // Escalado de efectos o valores de una capacidad.
  const scalingProgression = () =>
    new f.SchemaField({
      atLevel: new f.NumberField({
        required: true,
        nullable: false,
        integer: true,
        min: 1,
        initial: 1,
      }),

      value: new f.NumberField({
        required: true,
        nullable: false,
        initial: 0,
      }),
    });

  const scaling = () =>
    new f.SchemaField({
      target: textField(),

      operation: new f.StringField({
        required: true,
        nullable: false,
        initial: 'add',
      }),

      progression: new f.ArrayField(scalingProgression(), {
        required: true,
        nullable: false,
        initial: [],
      }),
    });

  return {
    category: new f.StringField({
      required: true,
      nullable: false,
      initial: 'other',
    }),

    tags: stringList(),

    description: new f.HTMLField(),

    requirements: new f.ArrayField(requirement(), {
      required: true,
      nullable: false,
      initial: [],
    }),

    activation: activation(),

    costs: new f.ArrayField(cost(), {
      required: true,
      nullable: false,
      initial: [],
    }),

    effects: effects(),

    scaling: new f.ArrayField(scaling(), {
      required: true,
      nullable: false,
      initial: [],
    }),

    resourcesGranted: new f.ArrayField(resource(), {
      required: true,
      nullable: false,
      initial: [],
    }),

    choices: new f.ArrayField(choice(), {
      required: true,
      nullable: false,
      initial: [],
    }),

    grants: new f.ArrayField(grant(), {
      required: true,
      nullable: false,
      initial: [],
    }),
  };
};

export class AbilityData extends BaseTypeDataModel(
  defineAbilitySchema,
) {}

export type AbilitySystem = AbilityData['$inferData'];
