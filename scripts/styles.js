const CSS = `
.dc20rpg .actor_v2 .npc-header .custom-resource-wrapper:has(.ti-panel) { height:64px !important; overflow-x:hidden; overflow-y:auto; scrollbar-width:thin; }
.atr-name:has(.ti-stp-name) { padding-left:1px !important; padding-right:1px !important; }
.atr-name:has(.ti-stp-name) label { font-size:11px !important; }
.ti-stp-name { display:flex; align-items:center; gap:1px; margin-left:2px; flex:0 0 auto; }
.ti-stp-name .ti-stp-btn { display:flex; align-items:center; justify-content:center; width:12px; height:12px; font-size:7px; border-radius:3px; cursor:pointer; background:rgba(255,255,255,.75); color:var(--primary-color, #4b2a7b) !important; border:1px solid var(--primary-color, #4b2a7b); text-shadow:none; }
.ti-stp-name .ti-stp-btn:hover { background:#fff; box-shadow:0 0 3px 1px rgba(200,0,0,.7); }
.ti-stp-name .ti-stp-btn.ti-off { opacity:.35; pointer-events:none; }
.ti-stp-name .ti-stp-num { min-width:11px; text-align:center; font-size:11px; font-weight:700; color:#ff8a8a; text-shadow:0 0 2px #000, 0 0 2px #000; }
.ti-stp-name .ti-stp-num.ti-zero { opacity:.55; }
.attribute:not(.prime-attribute) .ti-stp-name .ti-stp-num { color:var(--dark-red, #8b0000); text-shadow:none; }
.ti-stp-section .spender .value input { text-align:center; }
.ti-panel { width:100%; font-size:13px; line-height:1.2; }
.ti-panel * { box-sizing:border-box; }
.ti-res { display:flex; align-items:center; margin-bottom:2px; border-radius:3px; }
.ti-res-icon { width:22px; height:22px; flex:0 0 22px; object-fit:contain; background-color:var(--secondary-lighter, #e9e5f5); border:2px solid var(--primary-color, #3b2f6b); border-radius:3px; padding:2px; }
.ti-res-icon.stamina { background-color:var(--stamina, #df7a00); }
.ti-custom-icon { cursor:pointer; }
.ti-cmax { font-size:13px; padding:0 4px; }
.ti-res-icon.mana { background-color:var(--mana, #00a8ff); }
.ti-res-wrap { display:flex; align-items:center; flex:1; min-width:0; height:22px; padding-right:2px; background:var(--secondary-lighter, #e9e5f5); border:2px solid var(--primary-color, #3b2f6b); border-left:0; border-radius:0 6px 6px 0; }
.ti-res-bar { position:relative; flex:1; min-width:40px; height:18px; border-right:1px solid var(--primary-color, #3b2f6b); }
.ti-res-fill { position:absolute; inset:0 auto 0 0; transition:width .2s; }
.ti-res-fill.stamina { background:var(--stamina-bar, #f4b25e); }
.ti-res-fill.mana { background:var(--mana-bar, #6cc7ff); }
.ti-res-vals { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-weight:700; color:#000; }
.ti-res-vals input { width:26px; height:16px; padding:0; margin:0; text-align:center; font-size:13px; font-weight:700; color:#000; background:transparent; border:0; box-shadow:none; }
.ti-res-vals input:focus { background:rgba(255,255,255,.7); outline:0; }
.ti-mini { flex:0 0 14px; width:14px; font-size:10px; height:18px; margin:0; padding:0; line-height:0; font-size:11px; cursor:pointer; background:transparent; border:0; }
.ti-mini.stamina { color:var(--stamina, #df7a00); }
.ti-mini.mana { color:var(--mana, #00a8ff); }
.ti-del, .ti-browse { color:inherit; opacity:.75; }
.ti-mini:hover { filter:brightness(.7); }
.ti-add-row { display:flex; align-items:center; position:sticky; bottom:0; padding-top:1px; z-index:1; }
.ti-add { flex:1; height:16px; padding:0 8px; line-height:14px; cursor:pointer; border-radius:3px; border:1px solid #fff; background:var(--primary-color, #2b2370); color:#fff !important; font-size:10px; font-weight:700; }
.ti-add:hover { filter:brightness(1.3); }
.ti-abilities { width:100%; height:24px; padding:0 6px; cursor:pointer; border-radius:4px; border:1px solid var(--primary-color, #3b2f6b); background:var(--primary-color, #4b3f7a); color:#fff; font-size:12px; font-weight:700; white-space:nowrap; }
.ti-abilities:hover { filter:brightness(1.2); }
.ti-btn.wide { font-size:11px; white-space:nowrap; }
.ti-btn { min-width:22px; height:22px; padding:0 6px; cursor:pointer; border-radius:6px; border:1px solid rgba(128,128,128,.6); background:rgba(128,128,128,.2); font-weight:800; }

.ti-abilities-app .window-content { padding:0; display:flex; flex-direction:column; overflow:hidden; }
.ti-ab { display:flex; flex-direction:column; height:100%; min-height:0; font-size:13px; }
.ti-ab-top { padding:8px 10px; display:flex; flex-direction:column; gap:6px; border-bottom:1px solid rgba(128,128,128,.35); }
.ti-ab-pools { display:flex; flex-wrap:wrap; gap:6px; }
.ti-pill { display:flex; align-items:center; gap:6px; padding:3px 8px; border-radius:14px; border:1px solid rgba(128,128,128,.5); font-weight:700; }
.ti-pill .ti-btn { width:18px; height:18px; line-height:16px; }
.ti-ab-search { display:flex; gap:6px; align-items:center; }
.ti-ab-search input { flex:1; }
.ti-ab-list { flex:1; min-height:0; overflow-y:auto; padding:6px 10px 10px; }
.ti-ab-group { margin:8px 0 3px; font-weight:700; text-transform:uppercase; font-size:11px; letter-spacing:.06em; opacity:.75; }
.ti-item { display:flex; align-items:center; gap:8px; padding:4px 6px; margin:3px 0; border-radius:6px; border:1px solid rgba(128,128,128,.35); }
.ti-item.ti-locked { opacity:.55; }
.ti-item img { width:32px; height:32px; border-radius:4px; object-fit:cover; flex:0 0 auto; cursor:pointer; }
.ti-item .ti-name { flex:1; min-width:0; font-weight:700; cursor:pointer; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.ti-item .ti-sub { display:block; font-weight:400; font-size:11px; opacity:.7; }
.ti-costs { display:flex; gap:3px; flex-wrap:wrap; justify-content:flex-end; }
.ti-chip { padding:1px 6px; border-radius:9px; font-size:11px; font-weight:700; color:#fff; white-space:nowrap; }
.ti-chip.ti-bad { outline:2px solid #ff4d4d; }
.ti-use { flex:0 0 auto; padding:2px 10px; cursor:pointer; }
.ti-ab-foot { padding:6px 10px; border-top:1px solid rgba(128,128,128,.35); display:flex; gap:6px; flex-wrap:wrap; }
.ti-empty { padding:14px; text-align:center; opacity:.7; }
`;

export function injectStyles() {
  if (document.getElementById("dc20-token-improvements-styles")) return;
  const el = document.createElement("style");
  el.id = "dc20-token-improvements-styles";
  el.textContent = CSS;
  document.head.appendChild(el);
}
