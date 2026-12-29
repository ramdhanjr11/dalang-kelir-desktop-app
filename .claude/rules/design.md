---
paths:
  - "src/renderer/**/*.{ts,tsx,css}"
---

# UI rules

Read `docs/en/design.md` before changing how anything looks. Most often missed:

- Use the components in `src/renderer/components/`. Do not create new variants inside a screen.
- Use tokens. Never write colours, radii, blur, font sizes or control heights directly in a component.
- Amber is only for things waiting for the user's decision.
- Status always has text, not only colour.
- Everything works from the keyboard, and click areas are at least 32 px.
- Check the result in English and Indonesian.
- Movement uses the `--motion*` tokens and respects reduced motion. See "Movement" in `docs/en/design.md`.
