import { MOD, registerSettings, t } from "./settings.js";
import { injectStyles } from "./styles.js";
import { setupDamageScaling } from "./damage.js";
import { setupRegeneration } from "./regen.js";
import { setupSavePoints } from "./saves.js";
import { registerMonsterCreator } from "./monster.js";
import { registerSheetHooks } from "./sheet.js";
import { registerAbilityRefresh } from "./abilities.js";

Hooks.once("init", () => {
  if (game.system.id !== "dc20rpg") return;
  registerSettings();
  injectStyles();
  setupRegeneration();
  setupDamageScaling();
  setupSavePoints();
  registerSheetHooks();
  registerMonsterCreator();
  registerAbilityRefresh();
  console.log(`${MOD} | ready`);
});

Hooks.once("ready", () => {
  if (game.system.id !== "dc20rpg") return;
  const old = game.modules.get("dc20-npc-resources");
  if (old?.active && game.user.isGM) {
    ui.notifications.warn(t("Notes.OldModule"), { permanent: true });
  }
});
