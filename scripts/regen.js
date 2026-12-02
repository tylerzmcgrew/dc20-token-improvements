import { MOD, setting } from "./settings.js";

/**
 * V0.11 style regeneration.
 *  - Stamina: at the end of a combatant's turn they regain half of their maximum, rounded up.
 *  - Mana: only comes back on a Long Rest or Full Rest.
 */

export function halfUp(max) {
  return Math.ceil((Number(max) || 0) / 2);
}

async function regainStamina(actor) {
  const sp = actor?.resources?.stamina;
  if (!sp || !(sp.max > 0) || sp.value >= sp.max) return;
  const before = sp.value;
  await sp.regain(halfUp(sp.max));
  const after = actor.resources?.stamina?.value ?? before;
  if (after > before && game.user.isGM) {
    ui.notifications.info(`${actor.name} regained ${after - before} Stamina at the end of their turn.`);
  }
}

/** Wrap actor.refresh.on so the system's own refresh events follow the V0.11 rules. */
function wrapRefresh(actor) {
  const original = actor.refresh?.on;
  if (!original || original._tokenImprovements) return;

  const wrapped = async (type, options) => {
    const restore = [];
    const hide = (resource, key) => {
      const refresh = resource?.refresh;
      if (!refresh || !(key in refresh)) return;
      const saved = refresh[key];
      delete refresh[key];
      restore.push(() => { refresh[key] = saved; });
    };

    if (setting("manaLongRestOnly") && type !== "long" && type !== "full") {
      hide(actor.resources?.mana, type);
    }
    if (type === "combatEnd" && setting("staminaTurnRegen") && setting("skipCombatEndStamina")) {
      hide(actor.resources?.stamina, "combatEnd");
    }

    try {
      await original(type, options);
    } finally {
      restore.forEach(fn => fn());
    }

    if (type === "combatEnd" && actor.type === "npc" && setting("npcManaCombatEnd")) {
      await actor.resources?.mana?.regain("max");
    }
  };
  wrapped._tokenImprovements = true;
  actor.refresh.on = wrapped;
}

export function setupRegeneration() {
  // 1. Wrap the refresh helper every time the actor data is prepared.
  const ActorClass = CONFIG.Actor.documentClass;
  const prepare = ActorClass.prototype.prepareDerivedData;
  if (!prepare._tokenImprovements) {
    ActorClass.prototype.prepareDerivedData = function (...args) {
      const result = prepare.apply(this, args);
      try { wrapRefresh(this); } catch (e) { console.warn(`${MOD} | could not wrap refresh`, e); }
      return result;
    };
    ActorClass.prototype.prepareDerivedData._tokenImprovements = true;
  }

  // 2. End of turn stamina regeneration.
  const CombatClass = CONFIG.Combat.documentClass;
  const endTurn = CombatClass.prototype._onEndTurn;
  if (typeof endTurn === "function" && !endTurn._tokenImprovements) {
    CombatClass.prototype._onEndTurn = async function (combatant, context, shared) {
      const result = await endTurn.apply(this, arguments);
      try {
        const actor = combatant?.actor;
        if (actor && game.user.isActiveGM && setting("staminaTurnRegen")) {
          // Companions that share initiative are handled with their owner's turn.
          const followsOwner = !shared && actor.system?.shareWithCompanionOwner?.initiative;
          if (!followsOwner) await regainStamina(actor);
        }
      } catch (e) {
        console.warn(`${MOD} | stamina regeneration failed`, e);
      }
      return result;
    };
    CombatClass.prototype._onEndTurn._tokenImprovements = true;
  }
}
