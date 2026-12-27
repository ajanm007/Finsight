# FinSight design direction
FinSight is an evidence-first equity research workspace, not a trading game or a marketing dashboard.

- Preserve true evidence and separate the bullish-evidence score from algorithmic confidence. Neither is a calibrated price probability. Unknown, cached and unavailable data have explicit states; never invent prices, counts, system telemetry or live-status claims.
- On the redesigned analysis and landing surfaces only, use graphite and warm-white typography with restrained amber for interaction, green/red for opposing evidence, and explicit text labels. No sci-fi boot effects, ornamental grids, faux terminal status, typewriter synthesis, or hover scanlines in this pass. System sans for reading; tabular numerals for quantitative measures.
- Prioritize chart, evidence balance, conflicts and source provenance before interpretation. Reveal raw evidence in a keyboard-operable disclosure. Keep the headline and chart ranges stable; render actual source events as they arrive.
- Motion: the reel supplied by Anmol shows 13 micro-interactions. Apply quick press feedback, a sliding active range indicator, a reversible disclosure and an understated result arrival. Do not animate prices into fake interim values, introduce magnetic effects on high-frequency controls, or bounce every card. Reduced motion disables transitions and reveals the same result.
- The browser smoke script uses only deterministic synthetic stock data and mocked auth and API responses. It does not contact a live market or invoke a paid analysis. The original secondary-view and settings/help palette is retained. Explicit Refresh bypasses cache; Retry does not request a forced refresh. CI runs the fake-stream controller tests, including a late AAPL brief after switching to MSFT. Live end-to-end integration, a comprehensive WCAG audit, authentication screen and secondary-page redesigns are separate passes.

Reference material reviewed (no remote plugin or hook installed):
- [Impeccable](https://github.com/pbakaus/impeccable): critique, audit, clarify, distill and polish.
- [Platform design skills: Web](https://github.com/ehmo/platform-design-skills/blob/main/skills/web/SKILL.md): semantic controls, focus, responsive layout and contrast.
- [Emil: Design Engineering](https://github.com/emilkowalski/skills/blob/main/skills/emil-design-eng/SKILL.md) and [Apple design](https://github.com/emilkowalski/skills/blob/main/skills/apple-design/SKILL.md): motion serves a purpose, transitions are short and interruptible, reduce motion.
