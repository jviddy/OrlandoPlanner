# Park forecasts

The Cloudflare Pages worker runs the model as trips are viewed. No AI, API keys, scheduled write access or database migrations are needed. The park schedule endpoint refreshes month data on demand with a one-hour cache. Deployments also refresh the fallback covering the current month plus 14 months.

For an independent batch run use Actions → Park forecasts → Run workflow. Give space-separated park keys from shared/parkIds.json or clear the input for all parks. Alternatively run Node 22.13+ from the repository root:

    node --experimental-strip-types scripts/forecast.mjs mk ep hs ak usf ioa eu

The seven-day private artifact park-forecast.json contains the input date, published records and estimates for today plus 400 days. It does not deploy or change trips. Keep it internal. Requests are paced and retried. A failed batch stops before replacing the file. Curated official dates in app/utils/parkEvents.ts take display precedence in the app. Review the event windows in shared/parkForecast.ts each season against the historical markers in park-data/data/parkcrowds/events.csv. Calendar markers alone cannot confirm individual party dates.

The estimator votes on complete opening/closing pairs from the same weekday within 14 days of the equivalent date, aligning Easter and US Thanksgiving. Same weekdays year to date contribute a smaller baseline, weighted towards the last 60 days. At least three seasonal dates are required. Higher agreement is a heuristic, not a calibrated probability. Ticketed evening rows or Universal Studios Florida early closes must recur on at least 55% of four or more seasonal dates. Shows and maintenance can cause false positives. Missing records never imply closure. Use npm test for deterministic fixtures.
