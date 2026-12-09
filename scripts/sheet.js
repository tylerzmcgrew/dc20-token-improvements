import { MOD, t } from "./settings.js";
import { SAVE_KEYS, isCharacter, getSavePoints, changeSavePoint } from "./saves.js";
import { POOLS, getPool, enablePool, disablePool, setPoolMax, setPoolValue, changePool, regainPool, isNpcLike } from "./pools.js";

const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

const ICONS = {
  stamina: "systems/dc20rpg/images/sheet/header/stamina.svg",
  mana: "systems/dc20rpg/images/sheet/header/mana.svg"
};

// Same look as the stamina/mana rows in the player character header.
function poolRow(actor, key, editMode, withWand) {
  const pool = getPool(actor, key);
  const def = POOLS[key];
  if (!pool) return "";
  const regainTitle = t(key === "stamina" ? "Res.RegainHalf" : "Res.RefillAll");
  return `<div class="ti-res" data-key="${key}" title="${esc(def.label)}">
    <img class="ti-res-icon ${key}" src="${ICONS[key]}">
    <div class="ti-res-wrap ${key}">
      <div class="ti-res-bar">
        <div class="ti-res-fill ${key}" style="width:${pool.percent}%"></div>
        <div class="ti-res-vals">
          <input type="text" class="ti-value" value="${pool.value}" data-key="${key}" title="${t("Res.Current", { short: esc(def.short) })}">
          <span>/</span>
          <input type="text" class="ti-max" value="${pool.max}" data-key="${key}" title="${t("Res.Maximum", { short: esc(def.short) })}">
        </div>
      </div>
      <button type="button" class="ti-mini ${key}" data-ti="change" data-key="${key}" data-delta="-1" title="${t("Res.Spend1Shift")}"><i class="fa-solid fa-minus"></i></button>
      <button type="button" class="ti-mini ${key}" data-ti="change" data-key="${key}" data-delta="1" title="${t("Res.Regain1Shift")}"><i class="fa-solid fa-plus"></i></button>
      <button type="button" class="ti-mini ${key}" data-ti="regain" data-key="${key}" title="${regainTitle}"><i class="fa-solid fa-rotate"></i></button>
      <button type="button" class="ti-mini ti-del" data-ti="remove" data-key="${key}" title="${t("Res.RemoveFrom", { label: esc(def.label) })}"><i class="fa-solid fa-trash"></i></button>
      <button type="button" class="ti-mini ti-browse ${key}" data-ti="browse" data-type="${key === "stamina" ? "maneuver" : "spell"}" title="${t(key === "stamina" ? "Res.BrowseManeuvers" : "Res.BrowseSpells")}"><i class="fa-solid ${key === "stamina" ? "fa-book" : "fa-wand-sparkles"}"></i></button>
    </div>
  </div>`;
}


function customKeys(actor) {
  return Object.keys(actor.system?.resources?.custom ?? {}).filter(k => !POOLS[k]);
}

// Other custom resources, drawn here so they can always be edited, re-iconed and removed.
function customRow(actor, key) {
  const r = actor.system.resources.custom[key];
  const value = Number(r.value) || 0;
  const max = Number(r.max) || 0;
  const label = esc(r.label || t("Res.Resource"));
  return `<div class="ti-res" data-key="${esc(key)}" title="${label}">
    <img class="ti-res-icon ti-custom-icon" src="${esc(r.img || "icons/svg/item-bag.svg")}" data-ti="icon" data-key="${esc(key)}" title="${t("Res.ChangeIcon")}">
    <div class="ti-res-wrap custom">
      <div class="ti-res-bar"><div class="ti-res-vals">
        <input type="text" class="ti-cvalue" value="${value}" data-key="${esc(key)}" title="${label}">
        <span>/</span><span class="ti-cmax">${max}</span>
      </div></div>
      <button type="button" class="ti-mini" data-ti="cchange" data-key="${esc(key)}" data-delta="-1" title="${t("Res.Spend1")}"><i class="fa-solid fa-minus"></i></button>
      <button type="button" class="ti-mini" data-ti="cchange" data-key="${esc(key)}" data-delta="1" title="${t("Res.Regain1")}"><i class="fa-solid fa-plus"></i></button>
      <button type="button" class="ti-mini" data-ti="cedit" data-key="${esc(key)}" title="${t("Res.Configure", { label })}"><i class="fa-solid fa-gear"></i></button>
      <button type="button" class="ti-mini ti-del" data-ti="cremove" data-key="${esc(key)}" title="${t("Res.Remove", { label })}"><i class="fa-solid fa-trash"></i></button>
    </div>
  </div>`;
}

function buildPanel(actor, editMode) {
  const rows = Object.keys(POOLS).filter(k => getPool(actor, k)).map(k => poolRow(actor, k, editMode)).join("");
  const custom = customKeys(actor).map(k => customRow(actor, k)).join("");
  return `<div class="ti-panel">${rows}${custom}<div class="ti-add-row"><button type="button" class="ti-add" data-ti="add" title="${t("Res.AddTitle")}"><i class="fa-solid fa-plus"></i> ${t("Res.Add")}</button></div></div>`;
}

async function addResourceDialog(actor) {
  const buttons = [];
  for (const k of Object.keys(POOLS)) {
    if (!getPool(actor, k)) buttons.push({ action: k, label: POOLS[k].label, icon: `fa-solid ${POOLS[k].icon}` });
  }
  buttons.push({ action: "custom", label: t("Res.Custom"), icon: "fa-solid fa-square-plus" });
  buttons.push({ action: "cancel", label: t("Res.Cancel"), icon: "fa-solid fa-xmark" });
  const choice = await foundry.applications.api.DialogV2.wait({
    window: { title: t("Res.AddTo", { name: actor.name }) },
    content: `<p>${t("Res.Choose")}</p>`,
    buttons, rejectClose: false
  });
  if (!choice || choice === "cancel") return;
  try {
    if (choice === "custom") await actor.resources.createCustomResource();
    else await enablePool(actor, choice);
  } catch (err) {
    console.error(`${MOD} | could not add resource`, err);
    ui.notifications.error(t("Res.AddFailed", { error: err.message }));
  }
}

/** The system is a single bundled file, so its dialogs can't be imported. Instead this builds a throwaway link,
 *  lets the system's own sheet code attach its click handlers to it, and clicks it. */
async function clickSystemLink(actor, markup) {
  const wrap = document.createElement("div");
  wrap.innerHTML = markup;
  try { actor.sheet.activateListeners(jQuery(wrap)); } catch (err) { console.warn(`${MOD} | sheet listeners`, err); }
  wrap.firstElementChild.click();
}

async function openBrowser(actor, type) {
  try {
    await clickSystemLink(actor, `<a class="open-compendium" data-item-type="${type}" data-unlock="false"></a>`);
  } catch (err) {
    console.error(`${MOD} | could not open the item browser`, err);
    ui.notifications.error(t("Res.BrowseFailed", { error: err.message }));
  }
}

/** Characters: Grit is replaced by Saving Throw Points, shown like unspent attribute / skill points. */
function decorateCharacter(app, html) {
  const actor = app.actor;
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root) return;
  root.querySelectorAll(".ti-stp").forEach(n => n.remove());
  // Grit is gone.
  root.querySelectorAll(".resource-other-column .grit-background").forEach(n => n.remove());

  const wrapper = root.querySelector(".attributes-wrapper");
  if (!wrapper) return;
  const info = getSavePoints(actor);
  const editMode = !!actor.system?.sheetData?.editMode;
  const editable = actor.isOwner;
  const canChange = info.left !== 0 || editMode;

  if (info.left !== 0) {
    const badge = document.createElement("div");
    badge.className = "points-left save-masteries letter-circle-icon small ti-stp";
    badge.title = t("Saves.Left");
    badge.innerHTML = `<span>${info.left}</span>`;
    wrapper.prepend(badge);
  }

  for (const attr of wrapper.querySelectorAll(".attribute")) {
    const key = attr.querySelector(".roll-button.save")?.dataset.key;
    const name = attr.querySelector(".atr-name");
    if (!SAVE_KEYS.includes(key) || !name) continue;
    const n = info.points[key];
    if (!canChange && !n) continue;
    const full = n >= info.limit;
    const wrap = document.createElement("div");
    wrap.className = "ti-stp ti-stp-name";
    wrap.title = t("Saves.OnThis", { n, max: info.limit });
    wrap.innerHTML = `${canChange ? `<a class="ti-stp-btn ti-stp-sub ${n ? "" : "ti-off"}" data-key="${key}" title="${t("Saves.Remove")}"><i class="fa-solid fa-minus"></i></a>` : ""}
      <span class="ti-stp-num ${n ? "" : "ti-zero"}">${n}</span>
      ${canChange ? `<a class="ti-stp-btn ti-stp-add ${full || (info.left <= 0 && !editMode) ? "ti-off" : ""}" data-key="${key}" title="${t("Saves.Add")}"><i class="fa-solid fa-plus"></i></a>` : ""}`;
    name.append(wrap);
    if (!editable) continue;
    wrap.querySelector(".ti-stp-add")?.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); changeSavePoint(actor, key, 1, { ignorePool: editMode }); });
    wrap.querySelector(".ti-stp-sub")?.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); changeSavePoint(actor, key, -1); });
  }
}

/** Level up window: a "Spend Saving Throw Points" section under the attribute points. */
function decorateAdvancement(app, html) {
  const actor = app.actor;
  if (!isCharacter(actor)) return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  const spender = root?.querySelector(".points-spender-wrapper");
  if (!spender) return;
  spender.querySelectorAll(".ti-stp-section").forEach(n => n.remove());
  const attrGrid = spender.querySelector(".spender-box-wrapper");
  if (!attrGrid) return;

  const info = getSavePoints(actor);
  const box = document.createElement("div");
  box.className = "ti-stp-section";
  const labels = { mig: t("Attr.Might"), agi: t("Attr.Agility"), cha: t("Attr.Charisma"), int: t("Attr.Intelligence") };
  const cells = SAVE_KEYS.map(key => {
    const attr = actor.system.attributes?.[key];
    const label = esc(game.i18n.localize(attr?.label ?? "") || labels[key]);
    const n = info.points[key];
    const maxed = info.left <= 0 || n >= info.limit;
    return `<div class="spender ${maxed ? "maximum" : ""}">
      <div class="spender-name"><label>${label}</label></div>
      <div class="value"><input disabled class="input" type="text" value="${n}"></div>
      <div class="buttons">
        <a class="left-button ti-stp-sub" data-key="${key}" title="${t("Saves.Remove")}"><i class="fa-solid fa-minus"></i></a>
        <a class="right-button ti-stp-add" data-key="${key}" title="${t("Saves.Add")}"><i class="fa-solid fa-plus"></i></a>
      </div>
    </div>`;
  }).join("");
  box.innerHTML = `<div class="header margin-top-15"><span>${t("Saves.Spend")}</span></div>
    ${info.left > 0 ? `<div class="scaling-value-row margin-bottom-5 red-box"><label><b>${t("Saves.Left")}</b></label><div class="progress"><span><b>${info.left}</b></span></div></div>` : ""}
    <div class="spender-box-wrapper grid grid-4col">${cells}</div>`;
  attrGrid.after(box);

  box.addEventListener("click", async ev => {
    const el = ev.target.closest(".ti-stp-add, .ti-stp-sub");
    if (!el) return;
    ev.preventDefault();
    ev.stopPropagation();
    await changeSavePoint(actor, el.dataset.key, el.classList.contains("ti-stp-add") ? 1 : -1);
    app.render();
  });
}

function decorate(app, html) {
  const actor = app.actor;
  if (isCharacter(actor)) return decorateCharacter(app, html);
  if (!isNpcLike(actor)) return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root) return;
  const host = root.querySelector(".npc-header .custom-resource-wrapper") ?? root.querySelector(".npc-header .resource-column") ?? root.querySelector(".core-tab") ?? root;
  root.querySelectorAll(".ti-panel").forEach(n => n.remove());

  // The system lists these as plain custom resources in the narrow side column; the panel replaces them.
  root.querySelectorAll(".npc-header .custom-resource[data-key]").forEach(n => n.remove());

  const editMode = !!actor.system?.sheetData?.editMode;
  const wrap = document.createElement("div");
  wrap.innerHTML = buildPanel(actor, editMode);
  const node = wrap.firstElementChild;
  host.prepend(node);

  const editable = actor.isOwner;
  node.addEventListener("click", async ev => {
    const el = ev.target.closest("[data-ti]");
    if (!el || !editable) return;
    ev.preventDefault();
    ev.stopPropagation();
    const key = el.dataset.key;
    switch (el.dataset.ti) {
      case "change": return changePool(actor, key, Number(el.dataset.delta) * (ev.shiftKey ? 5 : 1));
      case "regain": return regainPool(actor, key);
      case "remove": {
        const ok = await foundry.applications.api.DialogV2.confirm({ window: { title: t("Res.RemoveTitle") }, content: `<p>${t("Res.RemoveAsk", { label: esc(POOLS[key].label), name: esc(actor.name) })}</p>` });
        return ok ? disablePool(actor, key) : null;
      }
      case "add": return addResourceDialog(actor);
      case "icon": return actor.resources[key]?.changeIcon?.();
      case "cedit": {
        return clickSystemLink(actor, `<a class="edit-resource" data-key="${esc(key)}"></a>`);
      }
      case "cremove": {
        const ok = await foundry.applications.api.DialogV2.confirm({ window: { title: t("Res.RemoveTitle") }, content: `<p>${t("Res.RemoveAsk", { label: esc(actor.system.resources.custom[key]?.label ?? key), name: esc(actor.name) })}</p>` });
        return ok ? actor.resources.removeCustomResource(key) : null;
      }
      case "cchange": {
        const r = actor.system.resources.custom[key];
        const max = Number(r.max) || 0;
        let v = (Number(r.value) || 0) + Number(el.dataset.delta) * (ev.shiftKey ? 5 : 1);
        v = Math.max(0, max > 0 ? Math.min(max, v) : v);
        return actor.update({ [`system.resources.custom.${key}.value`]: v });
      }
      case "browse": return openBrowser(actor, el.dataset.type);
    }
  });
  node.addEventListener("change", async ev => {
    const input = ev.target;
    if (!editable) return;
    ev.stopPropagation();
    if (input.classList.contains("ti-value")) await setPoolValue(actor, input.dataset.key, input.value);
    if (input.classList.contains("ti-cvalue")) {
      const v = Math.max(0, Math.floor(Number(input.value) || 0));
      await actor.update({ [`system.resources.custom.${input.dataset.key}.value`]: v });
    }
    if (input.classList.contains("ti-max")) await setPoolMax(actor, input.dataset.key, input.value);
  });
}

export function registerSheetHooks() {
  // The DC20 NPC sheet is a classic (v1) sheet, so the hook receives jQuery.
  Hooks.on("renderActorSheet", (app, html) => decorate(app, html));
  Hooks.on("renderDC20RpgActorSheet", (app, html) => decorate(app, html));
  // Level up window (a classic Dialog; the hook name follows the class name).
  Hooks.on("renderActorAdvancement", (app, html) => decorateAdvancement(app, html));
}
