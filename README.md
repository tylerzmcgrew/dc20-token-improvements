# DC20 V0.10.5 Token Improvements

**Version 1.0.0** · Foundry VTT V13 / V14 · DC20 system **0.10.7.1** (rulebook 0.10.5)

A Foundry VTT module for the **DC20 RPG** system (`dc20rpg`) that brings a few DC20 V0.11 ideas to the current rules and gives NPC tokens real resource pools.

The "0.10.5" in the name is the DC20 rulebook version this module is built for. It brings V0.11 ideas to the current rules, so once DC20 V0.11 and its Foundry system update are released, this module will become outdated and is not needed anymore. Until then, anyone who wants these changes can use it.

## Installation

In Foundry, go to **Add-on Modules → Install Module** and paste this into **Manifest URL**:

```
https://github.com/tylerzmcgrew/dc20-token-improvements/releases/latest/download/module.json
```

Or download `dc20-token-improvements.zip` from the [latest release](https://github.com/tylerzmcgrew/dc20-token-improvements/releases/latest) and unzip it into a folder named `dc20-token-improvements` inside your Foundry `Data/modules/` folder (the folder name must match, or Foundry will not update it).

Enable **DC20 V0.10.5 Token Improvements** in your world.

If you used the older **DC20 NPC Mana & Stamina Points** module, disable it. This module replaces it. NPCs that already have its Stamina and Mana keep their values.

## Features

### 1. Stamina and Mana for NPCs
- Every NPC sheet gets compact **SP / MP** rows directly under the HP bar (same look as the player sheet). Stamina has a Maneuvers browser button, Mana has a Spells browser button, and **Add Resource** lets the GM add Stamina, Mana or a custom resource independently.
- Click **+ SP** or **+ MP** to give an NPC a pool. The maximum, current value, and spend/regain buttons are all on the card. Shift-click `+` / `-` to change by 5.
- Maneuvers and spells with Stamina or Mana costs spend from these pools exactly like they do for characters.
- Pools work on linked actors and on unlinked tokens (each token keeps its own pool).
- The **Abilities** button opens a window listing the NPC's maneuvers and spells with cost chips, a filter box, a **Use** button (opens DC20's normal Roll window), and buttons for the pools. Abilities that the NPC cannot pay for are dimmed, and a chip shows which resource is missing.
- Shortcuts to the Maneuver and Spell compendiums are included. You can also drag maneuvers and spells onto the sheet as usual.

### 2. Level-based damage scaling (like DC20 V0.11)
Bonus damage from Hit, Heavy Hit, Brutal Hit and Critical Hit now scales with the **attacker's level**, for both characters and NPCs:

| Level | Hit | Heavy | Brutal | Critical |
| --- | --- | --- | --- | --- |
| 1-4 | 1 | 2 | 3 | 4 |
| 5-9 | 2 | 4 | 6 | 8 |
| 10-14 | 3 | 6 | 9 | 12 |
| 15-19 | 4 | 8 | 12 | 16 |
| 20 | 5 | 10 | 15 | 20 |

The weapon or monster base value is the "1" in the first row. Other bonuses (effects, flat damage, damage reduction) work as before. The calculation shows a `Level X scaling` note in the damage tooltip.

Companions with no level of their own use their owner's level. If your NPCs already have damage scaled for their level, turn off **Scale NPC Damage Too** in the settings.

### 3. V0.11 style regeneration
- **Stamina:** at the end of a combatant's turn they regain **half of their maximum Stamina, rounded up**. This works for characters and NPCs. By default the system's full Stamina refill at combat end is skipped while this is on.
- **Mana:** only returns on a **Long Rest** or Full Rest, not on short rests or other events.
- Optional: NPC Mana refills when combat ends (off by default, because NPCs do not rest).

## Saving Throw Points (replaces Grit for characters)

- The Grit row is removed from the character sheet.
- Characters get **Saving Throw Points**, the same number as their Grit maximum.
- Spend them with the small `-` / `+` buttons on each Might, Agility, Charisma and Intelligence card. Each point is **+1** to that saving throw (Physical and Mental Save follow automatically).
- One save can hold at most the Prime Modifier maximum for your level (3, +1 every 5 levels). Going over the limit is simply not allowed.
- A red badge in the top right of the attributes shows unspent points, like unspent attribute points. Edit mode only lifts the total pool limit.
- The level up window gets a **Spend Saving Throw Points** section under the attribute points (same look as the attribute spender).
- The Monster Creator gets a **Saving Throw Bonus** section under the attribute values (type the number, +1 to that save per point; the maximum shown is only a suggestion). It does not change the Trait Value.

## Settings

| Setting | Default |
| --- | --- |
| Level-Based Damage Scaling | On |
| Scale NPC Damage Too | On |
| Stamina Regenerates At End Of Turn | On |
| No Full Stamina Refill At Combat End | On |
| Mana Returns On Long Rest Only | On |
| NPC Mana Refills When Combat Ends | Off |
| Default NPC Pool Size | 3 |

## Notes

- The module works by wrapping a few DC20 system methods (damage calculation, end of turn and refresh events). It is built for DC20 system 0.10.7.1 and may need an update for other system versions.
- Damage scaling only affects the damage that DC20 calculates for attack rolls against targets. Manual damage entries are not changed.

## Translations

All the module's text is in [`lang/en.json`](lang/en.json). To translate it, copy that file (for example to `lang/de.json`), translate the text on the right of each line (keep the words in `{braces}` as they are), and open a pull request or an issue with the file.

## Support

Open an issue at <https://github.com/tylerzmcgrew/dc20-token-improvements/issues> with your Foundry and DC20 system versions and any console errors (F12).

## Changelog

What changed in each version: [CHANGELOG.md](CHANGELOG.md).

## AI assistance

This module was written with AI assistance (Claude, by Anthropic). The author describes what it should do, tests it in Foundry and maintains it.

## License

MIT. See [LICENSE](LICENSE).
