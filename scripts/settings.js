export const MOD = "dc20-token-improvements";

export const setting = key => game.settings.get(MOD, key);

/** Text from the language file (lang/en.json and others), with {name} filled in from data. */
export const t = (k, data) => (data ? game.i18n.format(`DC20TI.${k}`, data) : game.i18n.localize(`DC20TI.${k}`));

export function registerSettings() {
  const reg = (key, data) => game.settings.register(MOD, key, { scope: "world", config: true, ...data });

  reg("damageScaling", {
    name: "DC20TI.Settings.Scaling.Name",
    hint: "DC20TI.Settings.Scaling.Hint",
    type: Boolean, default: true
  });
  reg("npcDamageScaling", {
    name: "DC20TI.Settings.NpcScaling.Name",
    hint: "DC20TI.Settings.NpcScaling.Hint",
    type: Boolean, default: true
  });
  reg("staminaTurnRegen", {
    name: "DC20TI.Settings.Regen.Name",
    hint: "DC20TI.Settings.Regen.Hint",
    type: Boolean, default: true
  });
  reg("skipCombatEndStamina", {
    name: "DC20TI.Settings.SkipRefill.Name",
    hint: "DC20TI.Settings.SkipRefill.Hint",
    type: Boolean, default: true
  });
  reg("manaLongRestOnly", {
    name: "DC20TI.Settings.ManaRest.Name",
    hint: "DC20TI.Settings.ManaRest.Hint",
    type: Boolean, default: true
  });
  reg("npcManaCombatEnd", {
    name: "DC20TI.Settings.NpcMana.Name",
    hint: "DC20TI.Settings.NpcMana.Hint",
    type: Boolean, default: false
  });
  reg("defaultPool", {
    name: "DC20TI.Settings.PoolSize.Name",
    hint: "DC20TI.Settings.PoolSize.Hint",
    type: Number, default: 3,
    range: { min: 1, max: 30, step: 1 }
  });
}
