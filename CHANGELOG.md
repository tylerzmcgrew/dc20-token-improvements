# Changelog

## Unreleased

- All the text is now in a language file (`lang/en.json`), so the module can be translated. Nothing looks different in English.

## 1.0.0

First release.

- NPC Stamina and Mana pools shown under the HP bar like the player sheet, with spend / regain buttons, a maneuver browser (Stamina), a spell browser (Mana), and an Add Resource button for Stamina, Mana or custom resources.
- Level-based hit damage scaling for characters and NPCs (V0.11 tiers; level 0 counts as levels 1-4).
- Stamina regenerates half of the maximum (rounded up) at the end of a turn. Mana returns on long rests only.
- Saving Throw Points replace Grit on characters, spent on Might, Agility, Charisma and Intelligence saves, with a section in the level up window.
- Saving Throw Bonus field in the Monster Creator (does not change the Trait Value).
