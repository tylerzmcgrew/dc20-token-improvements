import { MOD, t } from "./settings.js";
import { SAVE_KEYS } from "./saves.js";

/**
 * Monster Creator: a "Saving Throw Bonus" section under the attribute values.
 * It only adds to the monster's saves and does not change the Trait Value. The maximum shown is a suggestion.
 */
const LABELS = { mig: "Attr.MIG", agi: "Attr.AGI", cha: "Attr.CHA", int: "Attr.INT" };

function maxPoints(app) {
  const level = Math.floor(Number(app.data?.level) || 0);
  return level === 0 ? 2 : 3 + Math.floor(level / 5);
}

function startingPoints(app) {
  const stored = app.actor?.flags?.[MOD]?.savePoints ?? {};
  const points = {};
  for (const key of SAVE_KEYS) points[key] = Math.trunc(Number(stored[key]) || 0);
  return points;
}

function decorate(app, element) {
  const root = element instanceof HTMLElement ? element : element?.[0];
  if (!root) return;
  root.querySelectorAll(".ti-mc-saves").forEach(n => n.remove());

  const last = root.querySelector('input[data-path="data.attributes.int"]')?.closest(".form-group");
  if (!last) return;

  app._tiSaves ??= startingPoints(app);
  const max = maxPoints(app);

  // Same layout as the attribute fields above. The maximum is only a suggestion.
  const cell = key => `<label>${t("Monster.Save", { attr: t(LABELS[key]), max })}</label>
    <input type="number" class="ti-mc-input" data-ti-key="${key}" value="${app._tiSaves[key]}"/>`;
  const block = document.createElement("div");
  block.className = "ti-mc-saves";
  block.innerHTML = `<hr>
    <div class="form-group symetric">${cell("mig")}${cell("agi")}</div>
    <div class="form-group symetric">${cell("cha")}${cell("int")}</div>`;
  last.after(block);

  block.addEventListener("change", ev => {
    const input = ev.target.closest(".ti-mc-input");
    if (!input) return;
    ev.stopPropagation();
    const value = Math.trunc(Number(input.value) || 0);
    app._tiSaves[input.dataset.tiKey] = value;
    input.value = value;
  });

  // Save the bonus together with the monster. The handler uses the dialog it is called on, so it is safe
  // even if the system shares its action table between dialogs.
  const actions = app.options?.actions;
  if (actions?.save && !actions.save._tokenImprovements) {
    const original = actions.save;
    const wrapped = async function (...args) {
      const points = { ...(this._tiSaves ?? startingPoints(this)) };
      const existing = this.actor;
      const changed = SAVE_KEYS.some(k => points[k] !== startingPoints(this)[k]);

      // A brand new monster gets the bonus as it is created.
      let hookId = null;
      if (!existing) {
        hookId = Hooks.on("preCreateActor", doc => {
          try { if (doc.type === "npc") doc.updateSource({ [`flags.${MOD}.savePoints`]: points }); }
          catch (err) { console.warn(`${MOD} | could not add the save bonus to the new monster`, err); }
        });
      }
      // An existing monster: add the bonus to the system's own update, so there is only one update and the
      // windows are not shuffled by a second one.
      let restore = null;
      if (existing && changed) {
        let added = false;
        const originalUpdate = existing.update;
        existing.update = function (data = {}, ...rest) {
          if (!added) {
            added = true;
            try { foundry.utils.setProperty(data, `flags.${MOD}.savePoints`, points); }
            catch (err) { console.warn(`${MOD} | could not add the save bonus to the update`, err); }
          }
          return originalUpdate.call(this, data, ...rest);
        };
        restore = () => { delete existing.update; };
      }

      let result;
      try { result = await original.apply(this, args); }
      finally {
        if (hookId !== null) Hooks.off("preCreateActor", hookId);
        restore?.();
      }
      return result;
    };
    wrapped._tokenImprovements = true;
    actions.save = wrapped;
  }
}

export function registerMonsterCreator() {
  Hooks.on("renderMonsterCreatorDialog", (app, element) => decorate(app, element));
  // The system flashes a "Creating Monster... Please wait" popup for a moment. Keep it out of sight.
  Hooks.on("renderSimplePopup", (app, element) => {
    const root = element instanceof HTMLElement ? element : element?.[0];
    if (root?.textContent?.includes("Creating Monster")) root.style.display = "none";
  });
}
