
import fs from 'node:fs';
import path from 'node:path';

const filePath = path.resolve('content/species/species.json');
const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

function convertEffect(effect, location, index) {
  // Permite ejecutar el migrador más de una vez sin alterar
  // los efectos que ya estén normalizados.
  if (effect.valueType) return effect;

  const mappings = {
    ability: {
      kind: 'numeric',
      target: (target) => `abilities.${target}.value`,
    },
    skillcheck: {
      kind: 'numeric',
      target: (target) => `skillchecks.${target}`,
    },
    savingThrow: {
      kind: 'numeric',
      target: (target) => `savingThrows.${target}`,
    },
    speed: {
      kind: 'numeric',
      target: () => 'speed',
    },
    special: {
      kind: 'capability',
      target: (target) => target,
    },
    conditional: {
      kind: 'rule',
      target: (target) => target,
    },
  };

  const mapping = mappings[effect.type];

  if (!mapping) {
    throw new Error(
      `Tipo de efecto desconocido en ${location}[${index}]: ${effect.type}`,
    );
  }

  const value = effect.value;

  let valueType;
  let numberValue = null;
  let stringValue = null;
  let booleanValue = null;

  if (typeof value === 'number') {
    valueType = 'number';
    numberValue = value;
  } else if (typeof value === 'boolean') {
    valueType = 'boolean';
    booleanValue = value;
  } else if (typeof value === 'string') {
    valueType = 'string';
    stringValue = value;
  } else {
    valueType = 'json';
    stringValue = JSON.stringify(value);
  }

  const safeLocation = location.replace(/[^a-zA-Z0-9_-]/g, '-');

  return {
    id: `legacy-${safeLocation}-${index}`,
    kind: mapping.kind,
    target: mapping.target(effect.target),
    operation:
      mapping.kind === 'numeric' ? 'add' : 'grant',
    valueType,
    numberValue,
    stringValue,
    booleanValue,
    priority: 0,
  };
}

function walk(value, location = 'root') {
  if (Array.isArray(value)) {
    return value.map((entry, index) =>
      walk(entry, `${location}-${index}`),
    );
  }

  if (!value || typeof value !== 'object') {
    return value;
  }

  for (const [key, child] of Object.entries(value)) {
    if (key === 'effects' && Array.isArray(child)) {
      value[key] = child.map((effect, index) =>
        convertEffect(effect, location, index),
      );
    } else {
      value[key] = walk(child, `${location}-${key}`);
    }
  }

  return value;
}

walk(data);

fs.writeFileSync(
  filePath,
  `${JSON.stringify(data, null, 2)}\n`,
  'utf8',
);

console.log('Efectos de especies normalizados correctamente.');
