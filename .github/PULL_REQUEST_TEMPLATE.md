## Summary

<!-- Describe what this pull request changes and why. -->

## Type of Change

- [ ] Bug fix
- [ ] New feature
- [ ] Accessibility / responsive improvement
- [ ] Documentation / repository maintenance
- [ ] Tests / refactoring

## Architectural & Content Checks

- [ ] Pure simulation modules (`src/simulation/`) remain free of React, Phaser, Zustand, DOM, `localStorage`, and `Date.now()`.
- [ ] Classic Whispering Woods MVP behavior and persistence (`canopy_keepers_save_v1`) remain intact.
- [ ] Any new educational facts or visual assets are offline-bundled, schema-validated, and credited in `CREDITS.md`.
- [ ] No secrets, `.env` files, or personal information are included.

## Verification Checklist

- [ ] `npm run format`
- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm run test`
- [ ] `npm run build`
- [ ] Manual browser check (if UI or Phaser rendering changed)
