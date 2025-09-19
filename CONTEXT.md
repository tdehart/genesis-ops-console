# Genesis Ops Console – Working Notes

## Current Focus
- Enriching lineage across missions, datasets, and pipeline views.
- Keeping mock domain data and TypeScript models aligned with the new lineage graph.

## Latest Changes (this session)
1. **Lineage foundations**
   - Expanded shared types to model mission scopes, dataset lineage, and graph edges.
   - Rebuilt mock data generation so missions, datasets, and pipeline nodes reference one another consistently.
2. **Mission experience**
   - Added a mission detail panel with tabs for overview, lineage visualization (React Flow), and logs.
   - Introduced a lineage store that caches mission/dataset lineage responses plus the global graph.
3. **Dataset experience**
   - Split the data catalog into a table + lineage-aware detail drawer with freshness, latest mission, upstream/downstream navigation, and version history.
4. **Pipeline view**
   - Overlay running missions on pipeline nodes, add a live mission activity sidebar, and cross-link nodes back into mission detail.

## Follow-ups / Ideas
- Tighten redundant lint warnings (unused setters in legacy stores/components).
- Consider debouncing dataset/mission fetches when switching selections rapidly.
- Expand lineage graph tooling (e.g., filter by mission or dataset) if needed for future features.

_Last updated: commit `679bfd4` (overlay active missions on pipeline view)._ 
