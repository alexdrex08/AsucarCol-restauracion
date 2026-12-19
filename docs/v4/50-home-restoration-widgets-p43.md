# Sprint 6.3 P4.3 — Aurora Commercial Widgets & Home continuity

Base 4fdfbb8 approved 14/14, including real iPhone/iPad. Follow-up: compact landscape launch overlapping Navbar, transient load/exit frames; user requested removing the icon beside Home. Each delivery expands the widget catalogue.

- Launch is text-only and positioned 8px below the measured Navbar bottom (resize, orientation, VisualViewport, ResizeObserver); fallback respects safe area.
- One staged entry after initial layout, photographs and authorized metrics settle. A 1.2s cap prevents indefinite hidden board; slow requests can still show loading placeholders. Close retains the final frame, suppresses late redraws and closes the modal before destroying private nodes. No persisted data cache across sessions.
- Four new read-only metrics, all in the reviewed JS/Java catalogue and shape contract:
  - Restoration pending: active restorations with non-final state (1x1, 2x1).
  - Unresolved restoration alerts: same unresolved-count contract as the alerts view (1x1, 2x1).
  - Active restoration registrations in the commercial week, Sunday through current date in Bogotá (2x1, 2x2).
  - Completion rate: final-state active restorations / all active restorations; two-decimal percentage and graphical progress bar (2x1, 2x2, 3x2). Empty denominator is not a fabricated 0%.
- The first two are in Restauraciones, latter two in Estadísticas. Scalar DB queries only: no SPV, customer, article, contacts or history. Counts of active records intentionally exclude inactive records, unlike legacy broad dashboard counts. Alerts match existing unresolved alert count. No migration, no new arbitrary filter params. The current read endpoint retains CSRF, verified account/scope, rate limit and no-store. Marking store misconfiguration does not suppress restoration counts in a mixed batch. Alert widget links to the existing authenticated alerts view; other restoration metrics open the authorized list.
- No individual restoration history widget or Azoe-generated personal widget in this patch. Next iterations expand the catalogue (e.g. reviewed bounded table summaries) and motion; Azoe 2 remains separately planned.
- Java unit tests for scalar aggregate requests, no data/store conditions and shape contracts added. Local fixture JS checks and Maven/LAB/device validation are distinct.
