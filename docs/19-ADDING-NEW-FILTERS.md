# Adding a new filter
1. Make sure the field is real: add it to the Item type and to collectors/score.ts output. No field, no filter.
2. Add the state to FilterState and EMPTY in src/lib/filters.ts (keep deserialize defaults in sync so old saved filters still load).
3. Add one predicate in applyFilters (AND with the other groups) and count it in activeCount.
4. Add UI in src/Discover.tsx: a section in Panel, a chip entry in the chips list, labels in both ar and en tables.
5. Add 1-2 tests in tests/filters.test.ts including an "unavailable data returns nothing, not everything" case. Run `npx tsx tests/filters.test.ts` and `npm run build`.
6. Update IMPLEMENTED-FILTERS.md. If data is missing, add it to NEEDS in Discover.tsx and FILTERS-NEEDING-MORE-DATA.md instead.
