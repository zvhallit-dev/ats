# Xperts⁴ Recruit ATS — Project Instructions

## Architecture principle: additive, non-destructive evolution
The system must be able to receive new instructions to **modify existing screens** or **create new modules** WITHOUT requiring the deletion of existing components or data once the system is running.

When implementing changes:
- **Add** new screens/modules/sections alongside existing ones — do not remove or rewrite working components to make room.
- **Extend** rather than replace: prefer adding new states, props, routes, or data fields over restructuring existing ones.
- **Preserve data**: never drop or reset existing data structures; migrate additively (new optional fields, backward-compatible shapes).
- Keep existing components reusable so new modules can compose them.
- When asked for a new version, add it as an additional screen or behind an in-design switcher rather than forking/deleting.
