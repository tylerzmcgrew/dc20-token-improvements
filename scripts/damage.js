import { MOD, setting } from "./settings.js";

/**
 * Level based damage scaling (DC20 V0.11).
 * Tier damage = step x [Hit 1, Heavy 2, Brutal 3, Critical 4]
 *   levels 1-4 -> step 1, 5-9 -> 2, 10-14 -> 3, 15-19 -> 4, 20 -> 5
 *
 * The system adds Heavy (+1), Brutal (+2 / +3 when over 15) and Critical (+2) to the
 * formula's base value. We replace that bonus with (step x tier - 1), so the weapon or
 * monster base value and every other modifier are left alone.
 */
export function levelStep(level) {
  const lvl = Math.floor(Number(level) || 0);
  if (lvl >= 20) return 5;
  if (lvl >= 15) return 4;
  if (lvl >= 10) return 3;
  if (lvl >= 5) return 2;
  return 1;
}

function resolveAttacker(calcData) {
  const hash = calcData?.applierHash;
  if (!hash) return null;
  const [actorId, tokenId] = String(hash).split("#");
  if (tokenId && tokenId !== "null") {
    const token = canvas?.tokens?.documentCollection?.get(tokenId) ?? canvas?.scene?.tokens?.get(tokenId);
    if (token?.actor) return token.actor;
  }
  return game.actors.get(actorId) ?? null;
}

function attackerLevel(actor) {
  if (!actor) return null;
  if (actor.type === "character") return actor.system?.details?.level;
  if (!setting("npcDamageScaling")) return null;
  // Companions use their owner's level when they have none of their own.
  const own = Number(actor.system?.details?.level) || 0;
  if (own > 0) return own;
  return actor.companionOwner?.system?.details?.level ?? own;
}

/** Hit margin for one formula (mirrors the system: override defence or the main hit). */
function hitFor(target, formula) {
  const override = formula.modified?.overrideDefence;
  if (!override) return target.hit;
  const defence = target.actor?.system?.defences?.[override]?.value;
  if (!defence) return 0;
  return target.coreRoll - defence;
}

/** The bonus damage the system itself will add for this hit (Heavy / Brutal / Critical). */
function systemBonus(hit, calcData, critApplies) {
  const skipHeavy = !!calcData.skipFor?.heavy;
  const skipBrutal = !!calcData.skipFor?.brutal;
  let extra = 0;
  if (!skipHeavy) {
    extra = Math.max(0, Math.floor(hit / 5));
    if (extra > 1 && skipBrutal) extra = 1;
  }
  if (critApplies) extra += 2;
  return extra;
}

function damageTier(hit, calcData, critApplies) {
  if (critApplies) return 4;
  if (calcData.skipFor?.heavy) return 1;
  const steps = Math.max(0, Math.floor(hit / 5));
  let tier = steps >= 2 ? 3 : steps === 1 ? 2 : 1;
  if (calcData.skipFor?.brutal && tier > 2) tier = 2;
  return tier;
}

/** Run `fn` with scaled input formulas, then restore them (calculations can be repeated). */
function withScaledFormulas(target, calcData, fn) {
  const attacker = resolveAttacker(calcData);
  const level = attackerLevel(attacker);
  const step = levelStep(level);
  const critApplies = !!(calcData.canCrit && !calcData.skipFor?.crit && calcData.isCritSuccess
    && !target.actor?.system?.globalModifier?.prevent?.criticalHit);

  const seen = new Set();
  const backups = [];
  for (const formula of target.damage ?? []) {
    const modified = formula?.modified;
    if (!modified) continue;

    // Same grouping as the system: one bonus per damage type (and per differing defence).
    let key = modified.dontMerge ? `unique-${seen.size}-${Math.random()}` : modified.type;
    if (!modified.dontMerge && modified.overrideDefence && calcData.defenceKey && modified.overrideDefence !== calcData.defenceKey) key += "defDif";
    if (seen.has(key)) continue;
    seen.add(key);

    const hit = hitFor(target, formula);
    if (hit < 0 && !critApplies) continue; // a miss deals no damage anyway
    const tier = damageTier(hit, calcData, critApplies);
    const delta = (step * tier - 1) - systemBonus(hit, calcData, critApplies);

    backups.push({ modified, value: modified.value, source: modified.source });
    modified.value += delta;
    // Always leave a note so it is visible in the damage tooltip that scaling ran (level 0 counts as levels 1-4).
    modified.source = `${modified.source} [Level scaling: level ${Math.floor(Number(level) || 0)}, x${step}, tier ${tier}${delta ? `, ${delta > 0 ? "+" : "-"}${Math.abs(delta)}` : ""}]`;
  }

  const restore = () => backups.forEach(b => { b.modified.value = b.value; b.modified.source = b.source; });
  return { restore, run: fn };
}

export async function setupDamageScaling() {
  // The system ships as one bundled file, so the class is reached through the window.DC20 object it publishes.
  const find = () => window.DC20?.DC20Target ?? game.dc20rpg?.DC20Target;
  let DC20Target = find();
  if (!DC20Target) {
    await new Promise(resolve => Hooks.once("ready", resolve));
    DC20Target = find();
  }
  if (!DC20Target) {
    console.error(`${MOD} | Could not find the DC20 target class, level damage scaling is disabled.`);
    return;
  }

  const original = DC20Target.prototype.calculateDamage;
  if (original._tokenImprovements) return;

  DC20Target.prototype.calculateDamage = async function (calcData = {}, options = {}) {
    if (!options?.isAttack || !setting("damageScaling")) return original.call(this, calcData, options);
    let scaled;
    try {
      scaled = withScaledFormulas(this, calcData);
    } catch (e) {
      console.warn(`${MOD} | damage scaling skipped`, e);
      return original.call(this, calcData, options);
    }
    try {
      return await original.call(this, calcData, options);
    } finally {
      scaled.restore();
    }
  };
  DC20Target.prototype.calculateDamage._tokenImprovements = true;
  console.log(`${MOD} | level damage scaling active`);
}
