
import type { SpeciesSystem } from '../data/species-data.js';

const SYSTEM_ID = 'glorioso';
const PACK_ID = `${SYSTEM_ID}.species`;

interface SpeciesContentSource {
  contentId: string;
  name: string;
  type: 'species';
  img?: string;
  system: SpeciesSystem;
}

const speciesFiles = import.meta.glob<SpeciesContentSource>(
  '../../content/species/*.json',
  {
    eager: true,
    import: 'default',
  },
);

export async function importSpeciesContent(): Promise<void> {
  if (!game.user?.isGM) {
    throw new Error('Solo un GM puede importar especies.');
  }

  const pack = game.packs.get(PACK_ID);

  if (!pack) {
    throw new Error(`No se encontró el compendio ${PACK_ID}.`);
  }

  if (pack.locked) {
    throw new Error(
      'El compendio está bloqueado. Desbloquealo desde la interfaz de Foundry antes de importar.',
    );
  }

  const sources = Object.entries(speciesFiles).map(([path, source]) => ({
    path,
    source,
  }));

  if (sources.length === 0) {
    throw new Error('No se encontraron archivos JSON de especies.');
  }

  const contentIds = new Set<string>();

  for (const { path, source } of sources) {
    if (!source.contentId || !source.name || source.type !== 'species') {
      throw new Error(`Definición de especie inválida: ${path}`);
    }

    if (contentIds.has(source.contentId)) {
      throw new Error(`contentId duplicado: ${source.contentId}`);
    }

    contentIds.add(source.contentId);
  }

  interface ExistingSpeciesDocument {
    id: string;
    getFlag(scope: string, key: string): unknown;
  }

  const existingDocuments =
    (await pack.getDocuments()) as ExistingSpeciesDocument[];
  const existingByContentId = new Map<
    string,
    (typeof existingDocuments)[number]
  >();

  for (const document of existingDocuments) {
    const contentId = document.getFlag(SYSTEM_ID, 'contentId');

    if (typeof contentId !== 'string') continue;

    if (existingByContentId.has(contentId)) {
      throw new Error(
        `Hay más de un documento con el contentId ${contentId}.`,
      );
    }

    existingByContentId.set(contentId, document);
  }

  const toCreate: Record<string, unknown>[] = [];
  const toUpdate: Record<string, unknown>[] = [];

  for (const { source } of sources) {
    const data = {
      name: source.name,
      type: source.type,
      img: source.img ?? 'icons/svg/item-bag.svg',
      system: source.system,
    };

    const existing = existingByContentId.get(source.contentId);

    if (existing) {
      toUpdate.push({
        _id: existing.id,
        ...data,
        'flags.glorioso.contentId': source.contentId,
      });
    } else {
      toCreate.push({
        ...data,
        flags: {
          glorioso: {
            contentId: source.contentId,
          },
        },
      });
    }
  }

  if (toUpdate.length > 0) {
    await Item.implementation.updateDocuments(toUpdate, {
      pack: PACK_ID,
    });
  }

  if (toCreate.length > 0) {
    await Item.implementation.createDocuments(toCreate, {
      pack: PACK_ID,
    });
  }

  console.info(
    `[${SYSTEM_ID}] Importación de especies completada.`,
    {
      creadas: toCreate.length,
      actualizadas: toUpdate.length,
      total: sources.length,
    },
  );

  ui.notifications?.info(
    `Especies importadas: ${toCreate.length} creadas y ${toUpdate.length} actualizadas.`,
  );
}
