# Issues found / limitations
1. Facet counts are global, not conditional on other active filters.
2. Cross-source shared items are 0, so "shared" is always empty today.
3. Same trend appears as separate items in different languages (for example "sevilla vs málaga" and its Arabic form); no cross-language merge is attempted, on purpose.
4. Google Trends traffic bucket has no documented period; used only as "bucket minimum".
5. Wikipedia items have no country, so any country filter hides them.
6. Fonts not bundled. Timezone "browser" depends on the viewer.
7. Mobile test was a 390px headless emulation, not a real device. Screen-reader and keyboard use were not tested.
8. Light mode and English UI not re-screenshotted this round.
9. Chip layout: in the compare view, the third country select is optional.
