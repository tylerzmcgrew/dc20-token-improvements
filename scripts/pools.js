import { MOD, setting, t } from "./settings.js";

/** Stamina and Mana pools for NPCs. They are stored as DC20 "custom resources" with the keys
 *  "stamina" and "mana", so maneuvers and spells that cost SP / MP spend from them. */

export const POOLS = {
  stamina: {
    key: "stamina", get label() { return t("Pools.Stamina"); }, get short() { return t("Pools.StaminaShort"); }, icon: "fa-hand-fist", color: "#df7a00",
    img: "systems/dc20rpg/images/sheet/header/stamina.svg"
  },
  mana: {
    key: "mana", get label() { return t("Pools.Mana"); }, get short() { return t("Pools.ManaShort"); }, icon: "fa-star", color: "#00a8ff",
    img: "systems/dc20rpg/images/sheet/header/mana.svg"
  }
};

export const isNpcLike = actor => actor && actor.type === "npc";

export function getPool(actor, key) {
  const data = actor?.system?.resources?.custom?.[key];
  if (!data) return null;
  const value = Number(data.value) || 0;
  const max = Number(data.max) || 0;
  return { ...POOLS[key], value, max, percent: max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0 };
}

export async function enablePool(actor, key, max) {
  const def = POOLS[key];
  const size = Math.max(0, Math.floor(Number(max ?? setting("defaultPool")) || 0));
  await actor.update({
    [`system.resources.custom.${key}`]: {
      label: def.label, img: def.img, value: size, max: size, maxFormula: String(size), bonus: 0, refresh: {}
    }
  });
}

export async function disablePool(actor, key) {
  await actor.update({ [`system.resources.custom.${key}`]: new foundry.data.operators.ForcedDeletion() });
}

export async function setPoolMax(actor, key, max) {
  const size = Math.max(0, Math.floor(Number(max) || 0));
  const current = Number(actor.system.resources.custom?.[key]?.value) || 0;
  await actor.update({
    [`system.resources.custom.${key}.maxFormula`]: String(size),
    [`system.resources.custom.${key}.value`]: Math.min(current, size)
  });
}

export async function setPoolValue(actor, key, value) {
  const pool = getPool(actor, key);
  if (!pool) return;
  const next = Math.min(pool.max, Math.max(0, Math.floor(Number(value) || 0)));
  await actor.update({ [`system.resources.custom.${key}.value`]: next });
}

export async function changePool(actor, key, delta) {
  const pool = getPool(actor, key);
  if (pool) await setPoolValue(actor, key, pool.value + delta);
}

/** Stamina: regain half the pool (rounded up). Mana: refill completely. */
export async function regainPool(actor, key) {
  const pool = getPool(actor, key);
  if (!pool) return;
  const amount = key === "stamina" ? Math.ceil(pool.max / 2) : pool.max;
  await setPoolValue(actor, key, pool.value + amount);
}

/* ---------------- Costs of items ---------------- */

const costNumber = raw => {
  if (raw == null) return 0;
  const first = String(raw).split("/")[0];
  const n = parseInt(first);
  return Number.isNaN(n) ? 0 : n;
};

/** Resource costs of an item: [{key, amount, label, short, color}] */
export function itemCosts(item) {
  const res = item.system?.costs?.resources ?? {};
  const out = [];
  const add = (key, short, color, label) => {
    const amount = costNumber(res[key]);
    if (amount > 0) out.push({ key, amount, short, color, label });
  };
  add("ap", "AP", "#b20000", "Action Points");
  add("stamina", "SP", POOLS.stamina.color, "Stamina Points");
  add("mana", "MP", POOLS.mana.color, "Mana Points");
  add("grit", "GP", "#2f9e44", "Grit Points");
  add("health", "HP", "#c92a2a", "Health");
  for (const [key, value] of Object.entries(res.custom ?? {})) {
    const amount = costNumber(value?.value ?? value);
    if (amount > 0) out.push({ key, amount, short: value?.label ?? key, color: "#888", label: value?.label ?? key, custom: true });
  }
  return out;
}

/** Is the actor able to pay the item's costs? Returns {ok, missing:[...]} */
export function checkAffordable(actor, costs) {
  const missing = [];
  for (const cost of costs) {
    const resource = actor.resources?.[cost.key];
    if (!resource) { missing.push({ ...cost, reason: "none" }); continue; }
    if (cost.key === "health") continue;
    if ((Number(resource.value) || 0) < cost.amount) missing.push({ ...cost, reason: "low" });
  }
  return { ok: missing.length === 0, missing };
}
