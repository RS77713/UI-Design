# StockStart live Lighthouse audits

31 December 2026. Deployed source commit `5f5a365` on Render. Lighthouse 13.9.1 used a fresh guest session for each single, unthrottled measurement. Phone and tablet use the mobile form factor and desktop uses the desktop form factor.

| Page | Viewport | Performance | Accessibility | Best practices | SEO | LCP | CLS |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 390 x 844 | 100 | 100 | 100 | 100 | 684 ms | 0.000 |
| Home | 768 x 1024 | 100 | 100 | 100 | 100 | 531 ms | 0.000 |
| Home | 1440 x 900 | 100 | 100 | 100 | 100 | 260 ms | 0.004 |
| Strategies | 390 x 844 | 100 | 100 | 100 | 100 | 634 ms | 0.000 |
| Strategies | 768 x 1024 | 100 | 100 | 100 | 100 | 336 ms | 0.000 |
| Strategies | 1440 x 900 | 100 | 100 | 100 | 100 | 403 ms | 0.000 |

The initial Strategies audit reported Best Practices 92 at each viewport. The chart library attribution stylesheet was blocked by the security policy, and two accessibility checks identified the selected strategy control's accessible name and the chart library's layout table. The corrected release permits the specific stylesheet hash, matches the selected button label and marks the chart table as presentational. The repeat audits no longer reported those three issues. The back-forward cache and network dependency-tree diagnostics remain in the final HTML reports. Lighthouse scores alone do not establish full WCAG conformance.

## Evidence

- [Home measurements](home/measurements.json) and HTML reports for [phone](home/lighthouse-390.html), [tablet](home/lighthouse-768.html), [desktop](home/lighthouse-1440.html).
- [Strategies measurements](strategies/measurements.json) and HTML reports for [phone](strategies/lighthouse-390.html), [tablet](strategies/lighthouse-768.html), [desktop](strategies/lighthouse-1440.html).
- [Strategies baseline measurements](strategies/measurements-before.json).
- [Final live submission verification](final-submission-verification.json) (database, SEO, cookies, external APIs, registration, simulated trading, mobile strategy calculator and session persistence).

Repeat the audits with:

```powershell
npm run audit:web -- --live --output=docs/calculator/live/home
npm run audit:web -- --live --path=/strategies --output=docs/calculator/live/strategies
```
