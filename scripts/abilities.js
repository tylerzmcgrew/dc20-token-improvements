import { MOD, t } from "./settings.js";
import { POOLS, getPool, enablePool, changePool, regainPool, itemCosts, checkAffordable, isNpcLike } from "./pools.js";

const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const open = new Map();

const GROUPS = [
  { type: "maneuver", title: "Abilities.Maneuvers" },
  { type: "spell", title: "Abilities.Spells" },
  { type: "other", title: "Abilities.Other" }
];

/** A window listing an NPC's maneuvers and spells with their costs and a Use button. */
export class AbilitiesApp extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    classes: ["ti-abilities-app"],
    position: { width: 560, height: 620 },
    window: { title: "DC20TI.Abilities.Title", resizable: true, icon: "fa-solid fa-wand-sparkles" },
    actions: {
      use: AbilitiesApp.onUse,
      info: AbilitiesApp.onInfo,
      change: AbilitiesApp.onChange,
      regain: AbilitiesApp.onRegain,
      enable: AbilitiesApp.onEnable,
      pack: AbilitiesApp.onPack
    }
  };

  static show(actor) {
    const key = actor.uuid;
    let app = open.get(key);
    if (!app) {
      app = new AbilitiesApp(actor);
      open.set(key, app);
    }
    app.render({ force: true });
    return app;
  }

  constructor(actor, options = {}) {
    super({ id: `ti-abilities-${actor.uuid.replace(/[^a-zA-Z0-9]/g, "-")}`, ...options });
    this.actor = actor;
    this._filter = "";
  }

  get title() { return t("Abilities.WindowTitle", { name: this.actor.name }); }

  async close(options) {
    open.delete(this.actor.uuid);
    return super.close(options);
  }

  /* ---------- data ---------- */
  #collect() {
    const groups = [];
    const items = this.actor.items.contents.filter(i => i.system?.usable !== false);
    for (const group of GROUPS) {
      const rows = [];
      for (const item of items) {
        const costs = itemCosts(item);
        const isManeuver = item.type === "maneuver";
        const isSpell = item.type === "spell";
        if (group.type === "maneuver" && !isManeuver) continue;
        if (group.type === "spell" && !isSpell) continue;
        if (group.type === "other") {
          if (isManeuver || isSpell) continue;
          if (!costs.some(c => ["stamina", "mana"].includes(c.key))) continue;
        }
        const { ok, missing } = checkAffordable(this.actor, costs);
        rows.push({ item, costs, ok, missing });
      }
      rows.sort((a, b) => a.item.name.localeCompare(b.item.name));
      if (rows.length) groups.push({ ...group, rows });
    }
    return groups;
  }

  /* ---------- rendering ---------- */
  async _renderHTML() {
    const actor = this.actor;
    const el = document.createElement("div");
    el.className = "ti-ab";

    const pills = Object.keys(POOLS).map(key => {
      const pool = getPool(actor, key);
      const def = POOLS[key];
      if (!pool) {
        return `<button type="button" class="ti-enable" data-action="enable" data-key="${key}" style="border-color:${def.color}"><i class="fa-solid ${def.icon}" style="color:${def.color}"></i> ${t("Abilities.Add", { label: esc(def.label) })}</button>`;
      }
      return `<div class="ti-pill" style="border-color:${def.color}" title="${esc(def.label)}">
        <i class="fa-solid ${def.icon}" style="color:${def.color}"></i>
        <button type="button" class="ti-btn" data-action="change" data-key="${key}" data-delta="-1" title="${t("Res.Spend1")}">-</button>
        <span>${pool.value} / ${pool.max} ${def.short}</span>
        <button type="button" class="ti-btn" data-action="change" data-key="${key}" data-delta="1" title="${t("Res.Regain1")}">+</button>
        <button type="button" class="ti-btn wide" data-action="regain" data-key="${key}" title="${t(key === "stamina" ? "Res.RegainHalf" : "Res.RefillAll")}">${t(key === "stamina" ? "Res.Half" : "Res.Refill")}</button>
      </div>`;
    }).join("");

    const groups = this.#collect();
    const body = groups.length ? groups.map(g => `
      <div class="ti-ab-group">${t(g.title)}</div>
      ${g.rows.map(r => this.#row(r)).join("")}`).join("")
      : `<div class="ti-empty">${t("Abilities.Empty")}</div>`;

    el.innerHTML = `
      <div class="ti-ab-top">
        <div class="ti-ab-pools">${pills}</div>
        <div class="ti-ab-search"><i class="fa-solid fa-magnifying-glass"></i><input type="search" class="ti-filter" placeholder="${t("Abilities.Filter")}" value="${esc(this._filter)}"></div>
      </div>
      <div class="ti-ab-list">${body}</div>
      <div class="ti-ab-foot">
        <button type="button" data-action="pack" data-pack="dc20rpg.maneuvers"><i class="fa-solid fa-book-atlas"></i> ${t("Abilities.ManeuverPack")}</button>
        <button type="button" data-action="pack" data-pack="dc20rpg.spells"><i class="fa-solid fa-book-atlas"></i> ${t("Abilities.SpellPack")}</button>
      </div>`;
    return el;
  }

  #row({ item, costs, ok, missing }) {
    const chips = costs.length ? costs.map(c => {
      const bad = missing.some(m => m.key === c.key);
      const tip = bad ? (missing.find(m => m.key === c.key).reason === "none" ? t("Abilities.HasNo", { name: this.actor.name, label: c.label }) : t("Abilities.NotEnough", { label: c.label })) : c.label;
      return `<span class="ti-chip${bad ? " ti-bad" : ""}" style="background:${c.color}" title="${esc(tip)}">${c.amount} ${esc(c.short)}</span>`;
    }).join("") : `<span class="ti-chip" style="background:#555">${t("Abilities.Free")}</span>`;
    const sub = [item.type === "spell" ? (item.system?.spellType ?? "") : "", item.system?.actionType ?? ""].filter(Boolean).join(" · ");
    return `<div class="ti-item${ok ? "" : " ti-locked"}" data-name="${esc(item.name.toLowerCase())}">
      <img src="${esc(item.img)}" data-action="info" data-item="${item.id}" title="${t("Abilities.OpenItem")}">
      <div class="ti-name" data-action="info" data-item="${item.id}">${esc(item.name)}${sub ? `<span class="ti-sub">${esc(sub)}</span>` : ""}</div>
      <div class="ti-costs">${chips}</div>
      <button type="button" class="ti-use" data-action="use" data-item="${item.id}" ${ok ? "" : `title="${t("Abilities.Missing")}"`}><i class="fa-solid fa-dice-d20"></i> ${t("Abilities.Use")}</button>
    </div>`;
  }

  _replaceHTML(result, content) {
    const scroll = content.querySelector(".ti-ab-list")?.scrollTop ?? 0;
    content.replaceChildren(result);
    const list = content.querySelector(".ti-ab-list");
    if (list) list.scrollTop = scroll;
    this.#applyFilter();
  }

  _onRender() {
    const input = this.element.querySelector(".ti-filter");
    if (input) {
      input.addEventListener("input", () => { this._filter = input.value; this.#applyFilter(); });
    }
  }

  #applyFilter() {
    const q = (this._filter || "").trim().toLowerCase();
    this.element?.querySelectorAll(".ti-item").forEach(row => {
      row.style.display = !q || row.dataset.name.includes(q) ? "" : "none";
    });
  }

  /* ---------- actions ---------- */
  static async onUse(event, target) {
    const item = this.actor.items.get(target.dataset.item);
    if (!item) return;
    await item.roll();
  }

  static onInfo(event, target) {
    this.actor.items.get(target.dataset.item)?.sheet?.render(true);
  }

  static async onChange(event, target) {
    await changePool(this.actor, target.dataset.key, Number(target.dataset.delta));
  }

  static async onRegain(event, target) {
    await regainPool(this.actor, target.dataset.key);
  }

  static async onEnable(event, target) {
    await enablePool(this.actor, target.dataset.key);
  }

  static onPack(event, target) {
    const pack = game.packs.get(target.dataset.pack);
    if (pack) pack.render(true);
    else ui.notifications.warn(t("Abilities.NoPack"));
  }
}

/** Re-render open windows when the actor or its items change. */
export function registerAbilityRefresh() {
  const refresh = actor => {
    const app = actor && open.get(actor.uuid);
    if (app?.rendered) app.render();
  };
  Hooks.on("updateActor", actor => refresh(actor));
  for (const hook of ["createItem", "updateItem", "deleteItem"]) {
    Hooks.on(hook, item => refresh(item.parent));
  }
}
