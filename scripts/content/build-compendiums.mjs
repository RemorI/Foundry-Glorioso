
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { compilePack } from '@foundryvtt/foundryvtt-cli';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const PACKS = [
  {
    name: 'species',
    sourceFile: path.join(ROOT, 'content', 'species', 'species.json'),
    packDir: path.join(ROOT, 'packs', 'species'),
    collection: 'species',
    documentType: 'species',
    label: 'especies',
  },
  {
    name: 'abilities',
    sourceFile: path.join(ROOT, 'content', 'abilities', 'abilities.json'),
    packDir: path.join(ROOT, 'packs', 'abilities'),
    collection: 'abilities',
    documentType: 'ability',
    label: 'habilidades',
  },
];

function createDocumentId(contentId) {
  return createHash('sha256')
    .update(contentId)
    .digest('hex')
    .slice(0, 16);
}

async function buildPack(config) {
  const source = JSON.parse(await readFile(config.sourceFile, 'utf8'));
  const entries = source[config.collection];

  if (!Array.isArray(entries)) {
    throw new Error(
      `El archivo ${path.basename(config.sourceFile)} no contiene un array "${config.collection}".`,
    );
  }

  const stagingDir = await mkdtemp(
    path.join(tmpdir(), `glorioso-${config.name}-`),
  );

  const contentIds = new Set();
  const documentIds = new Set();

  try {
    for (const [index, entry] of entries.entries()) {
      if (
        typeof entry.contentId !== 'string' ||
        !entry.contentId.trim() ||
        typeof entry.name !== 'string' ||
        !entry.name.trim() ||
        entry.type !== config.documentType ||
        !entry.system ||
        typeof entry.system !== 'object' ||
        Array.isArray(entry.system)
      ) {
        throw new Error(
          `Definicion de ${config.label} invalida en la posicion ${index}.`,
        );
      }

      if (contentIds.has(entry.contentId)) {
        throw new Error(`contentId duplicado: ${entry.contentId}`);
      }
      contentIds.add(entry.contentId);

      const documentId = createDocumentId(entry.contentId);

      if (documentIds.has(documentId)) {
        throw new Error(`Colision de identificadores: ${entry.contentId}`);
      }
      documentIds.add(documentId);

      const { contentId, ...document } = entry;

      document._id = documentId;
      document._key = `!items!${documentId}`;
      document.flags = {
        ...document.flags,
        glorioso: {
          ...document.flags?.glorioso,
          contentId,
        },
      };

      await writeFile(
        path.join(stagingDir, `${documentId}.json`),
        JSON.stringify(document, null, 2),
        'utf8',
      );
    }

    await compilePack(stagingDir, config.packDir, { log: true });

    console.info(
      `[glorioso] Compendio de ${config.label} generado: ${entries.length} documentos.`,
    );
  } finally {
    await rm(stagingDir, { recursive: true, force: true });
  }
}

for (const pack of PACKS) {
  await buildPack(pack);
}
