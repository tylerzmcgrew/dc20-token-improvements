import { MOD } from "./settings.js";

/**
 * Saving Throw Points replace Grit for characters.
 *  - The pool is the same size as the character's Grit maximum.
 *  - Each point spent on a save gives +1 to that save (Might, Agility, Charisma, Intelligence).
 *  - A single save can hold at most the Prime Modifier maximum for the character's level (3 + level/5).
 */
export const SAVE_KEYS = ["mig", "agi", "cha", "int"];

export const isCharacter = actor => actor?.type === "character";

export const hasSavePoints = actor => actor?.type === "character" || actor?.type === "npc";

export function perSaveLimit(actor) {
  // The Prime Modifier maximum for their level (3, +1 every 5 levels). Level 0 monsters top out at 2.
  const level = Math.floor(Number(actor?.system?.details?.level) || 0);
  if (actor?.type === "npc" && level === 0) return 2;
  return 3 + Math.floor(level / 5);
}

export function getSavePoints(actor) {
  const stored = actor?.flags?.[MOD]?.savePoints ?? {};
  const limit = perSaveLimit(actor);
  const points = {};
  let spent = 0;
  for (const key of SAVE_KEYS) {
    // Never more than the per-save limit, even if more was stored.
    points[key] = actor?.type === "npc"
      ? Math.trunc(Number(stored[key]) || 0)   // monsters: any value, the maximum is only a suggestion
      : Math.min(limit, Math.max(0, Math.floor(Number(stored[key]) || 0)));
    spent += points[key];
  }
  const total = Math.max(0, Math.floor(Number(actor?.system?.resources?.grit?.max) || 0));
  return { points, spent, total, left: total - spent, limit };
}

export async function changeSavePoint(actor, key, delta, { ignorePool = false } = {}) {
  if (!SAVE_KEYS.includes(key)) return;
  const info = getSavePoints(actor);
  const current = info.points[key];
  let next = current + delta;
  if (next < 0) return;
  // Over the limit (or no points left): quietly do nothing, like adding attribute points.
  if (delta > 0 && (current >= info.limit || (!ignorePool && info.left <= 0))) return;
  await actor.update({ [`flags.${MOD}.savePoints.${key}`]: next });
}

/** Adds the points to each save right after the system has prepared the actor's attributes. */
export function setupSavePoints() {
  const ActorClass = CONFIG.Actor.documentClass;
  const original = ActorClass.prototype.prepareEmbeddedDocuments;
  if (original._tokenImprovements) return;
  ActorClass.prototype.prepareEmbeddedDocuments = function (...args) {
    const result = original.apply(this, args);
    try {
      if (hasSavePoints(this)) {
        const { points } = getSavePoints(this);
        for (const key of SAVE_KEYS) {
          const attribute = this.system.attributes?.[key];
          if (attribute && points[key]) attribute.save += points[key];
        }
      }
    } catch (e) {
      console.warn(`${MOD} | could not apply saving throw points`, e);
    }
    return result;
  };
  ActorClass.prototype.prepareEmbeddedDocuments._tokenImprovements = true;
}
