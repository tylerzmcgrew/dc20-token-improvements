export const MOD = "dc20-token-improvements";

export const setting = key => game.settings.get(MOD, key);

export function registerSettings() {
  const reg = (key, data) => game.settings.register(MOD, key, { scope: "world", config: true, ...data });

  reg("damageScaling", {
    name: "Level-Based Damage Scaling",
    hint: "Hit, Heavy, Brutal and Critical hits deal bonus damage by the attacker's level (like DC20 V0.11): levels 1-4 use 1/2/3/4, levels 5-9 use 2/4/6/8, 10-14 use 3/6/9/12, 15-19 use 4/8/12/16 and level 20 uses 5/10/15/20.",
    type: Boolean, default: true
  });
  reg("npcDamageScaling", {
    name: "Scale NPC Damage Too",
    hint: "Also apply level scaling to attacks made by NPCs and companions (using the NPC's Level). Turn off if your NPCs already have damage that is scaled for their level.",
    type: Boolean, default: true
  });
  reg("staminaTurnRegen", {
    name: "Stamina Regenerates At End Of Turn",
    hint: "At the end of a combatant's turn they regain half of their maximum Stamina, rounded up (V0.11 martial rule). Applies to characters and NPCs that have Stamina.",
    type: Boolean, default: true
  });
  reg("skipCombatEndStamina", {
    name: "No Full Stamina Refill At Combat End",
    hint: "While end-of-turn Stamina regeneration is on, skip the system's full Stamina refill when combat ends.",
    type: Boolean, default: true
  });
  reg("manaLongRestOnly", {
    name: "Mana Returns On Long Rest Only",
    hint: "Mana is only restored by a Long Rest or Full Rest (V0.11 caster rule), not by short rests or other refresh events.",
    type: Boolean, default: true
  });
  reg("npcManaCombatEnd", {
    name: "NPC Mana Refills When Combat Ends",
    hint: "NPCs do not take long rests, so optionally refill their Mana when combat ends. Off by default. You can always refill Mana from the NPC sheet.",
    type: Boolean, default: false
  });
  reg("defaultPool", {
    name: "Default NPC Pool Size",
    hint: "Starting maximum when you enable Stamina or Mana on an NPC. You can change it on the NPC sheet afterwards.",
    type: Number, default: 3,
    range: { min: 1, max: 30, step: 1 }
  });
}
