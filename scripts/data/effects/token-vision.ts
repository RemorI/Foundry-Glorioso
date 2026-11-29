import type { AnyActorLike } from '@vttforge/core';
import type { CharacterSystem } from '../character-data.js';
import { calculateCharacterValues } from './character-values.js';
import { getCharacterEffects } from './effect-manager.js';

interface TokenSightData {
  range?: number;
  visionMode?: string;
  [key: string]: unknown;
}

interface TokenDocumentBase {
  actor?: AnyActorLike | null;
  sight: TokenSightData;
  _source?: { sight?: TokenSightData };
  parent?: { isView?: boolean };
  object?: { initializeVisionSource?: () => void };
  reset(): void;
  _prepareDetectionModes(): void;
  _onRelatedUpdate(
    update?: Record<string, unknown>,
    operation?: Record<string, unknown>,
  ): void;
}

type TokenDocumentConstructor = new (
  ...args: any[]
) => TokenDocumentBase;

function getDarkvisionRange(actor?: AnyActorLike | null): number {
  if (!actor || !('system' in actor)) return 0;

  const characterActor = actor as AnyActorLike & {
    system: CharacterSystem;
  };

  const effects = getCharacterEffects(actor);

  return calculateCharacterValues(
    characterActor.system,
    effects,
  ).senses.darkvision;
}

export function registerTokenVision(): void {
  const BaseTokenDocument = CONFIG.Token
    .documentClass as TokenDocumentConstructor;

  class GloriosoTokenDocument extends BaseTokenDocument {
    private _gloriosoDarkvisionRange: number | null = null;

    override _prepareDetectionModes(): void {
      // Restaurar la configuración original antes de aplicar los efectos.
      const originalSight = this._source?.sight;

      if (originalSight) {
        Object.assign(this.sight, originalSight);
      }

      const range = getDarkvisionRange(this.actor);

      if (range > 0) {
        const canvasConfig = CONFIG as unknown as {
          Canvas: {
            visionModes: Record<
              string,
              { vision?: { defaults?: Record<string, unknown> } }
            >;
          };
        };

        const defaults =
          canvasConfig.Canvas.visionModes.darkvision?.vision?.defaults ?? {};

        Object.assign(this.sight, defaults);
        this.sight.range = range;
        this.sight.visionMode = 'darkvision';
      }

      super._prepareDetectionModes();
    }

    override _onRelatedUpdate(
      update: Record<string, unknown> = {},
      operation: Record<string, unknown> = {},
    ): void {
      super._onRelatedUpdate(update, operation);

      const range = getDarkvisionRange(this.actor);

      if (range === this._gloriosoDarkvisionRange) return;

      this._gloriosoDarkvisionRange = range;

      // Solo hace falta refrescar si la escena está abierta.
      if (!this.parent?.isView) return;

      this.reset();
      this.object?.initializeVisionSource?.();
    }
  }

  CONFIG.Token.documentClass = GloriosoTokenDocument;
}