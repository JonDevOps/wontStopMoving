# Formation dates in Mover outreach prospects

In **Admin → Site Audit → Mover outreach prospects**, choose a state. The initial order is when FMCSA added the carrier. To find newer businesses, select **Newest state formations first** and **Only movers with matched formation dates**. Add **No website in mover registry** to focus on missing federal website listings. Saved audits can still contain a website. Verify the company and website before contacting anyone. The list sends no messages.

Use **Only state filings after FMCSA registration** to check unusual timelines. The count covers automatic matches across all pages for the current state and website filter. Individual lookups can show the same warning without changing the count. A business may have reorganized or share a name with an older carrier. Compare its legal name, location and USDOT number with the official records before treating it as newly formed. Missing dates and same-day filings do not trigger a warning.

## Recommended prospects

Choose **Recommended** in the View menu to get an unaudited list in any state, D.C. or Puerto Rico. The reason for each recommendation appears in the last column. A known website can come from an email domain or an earlier saved website check. Verify ownership and check for a website before reaching out.

1. Show automatic formation matches from the last 365 calendar days including today (UTC) with no known website first.
2. Show other recent matches next. **Only movers with no known website** hides this group.
3. Show the remaining movers without known websites in newest FMCSA order. This also works without a fresh state file.

The shortlist excludes automatic dates flagged for identity review and carriers with saved audits identified by USDOT. An unattributed audit also excludes the same website host. A shared host with a different reported USDOT does not count as a match. Individual lookups do not change the ranking. **All prospects** retains the original registry filter, including records where later research found a website.

The admin-only request uses two field projections, each limited to 501 results. If more than 500 audits or 500 saved website matches are present, the server rejects the incomplete list and displays a notice. Use **All prospects** while reviewing a state-specific index. No external searches, messages, credentials, writes, or import changes are required. If the view misidentifies saved websites or breaks the original list, revert this change and verify All prospects and anonymous access.

## Coverage

| Locations | What staff can do |
| --- | --- |
| [Alaska](https://www.commerce.alaska.gov/cbp/main/) and [Iowa](https://data.iowa.gov/catalog/dataset/554) | Filter and sort automatic matches from state downloads. Alaska includes eligible companies in good standing. Iowa publishes its active business list monthly under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). |
| [Colorado](https://data.colorado.gov/d/4ykn-tg5h), [Connecticut](https://data.ct.gov/d/n7gp-d28j), [New York](https://data.ny.gov/d/n9v6-gdp6), [Oregon](https://data.oregon.gov/d/tckn-sxa6) and [Pennsylvania](https://data.pa.gov/d/xvd7-5r2c) | Filter and sort automatic matches for moving-related legal names. Use **Check state filing** for other names. |
| [Texas](https://data.texas.gov/d/9cir-efmm) | Filter and sort matches for moving-related names, or check an individual company. The Comptroller’s [Franchise Layout](https://data.texas.gov/api/views/9cir-efmm/files/297f2282-33fe-4e7b-86de-10f6ae5f07e3?download=true) identifies domestic LLCs, profit corporations and limited partnerships (CL, CT, PL). Require an SOS file (U), active charter and active right to transact (both A). Use the SOS charter date. |
| D.C. | Use **Check state filing** for individual movers. |
| Virginia | Check historical [LLC](https://data.virginia.gov/dataset/cdb25eb3-b177-42c6-97e9-be2b170fd778) and [corporation](https://data.virginia.gov/dataset/3c73d9b4-a544-4cd5-a25f-f522d32815f1) tables on demand. Verify current details in [Virginia CIS](https://cis.scc.virginia.gov/EntitySearch/Index). |
| All 50 states, D.C. and Puerto Rico | Use the registry or agency link to verify current details or research a missing date. |

The filters and count use the automatic matches across the entire list before pagination. Individual checks are stored separately and only displayed for the current page. They do not change automatic rankings. Ties and unknown dates retain FMCSA order.

Automatic matching requires one domestic filing and one carrier with the same normalized legal name, including its entity suffix. The importer rejects ambiguous names, foreign registrations, known placeholder dates and invalid or future dates. Alaska excludes name reservations and trade names. The six open-data queries use general moving terms, so a DBA or an unrelated legal name can be missed. The state receives no prospect list. A name match alone cannot establish identity or current status.

## Refresh and recovery

The existing **Registry import** workflow refreshes filings after a census import. For a standalone run on main, check **Refresh only state formation dates using the existing census** and leave **Import now** unchecked. This skips the national census. No changes to access rules or credentials are needed.

- The job downloads Alaska and Iowa CSVs into temporary storage and discards them after processing. The other portals return only the legal name, company identifier, date and classification fields. Oregon and Pennsylvania group rows to collapse duplicate entries for different officers.
- Each private `registry/v1/import/filings/{ST}.json.gz` file contains the import timestamp and only the DOT number, normalized legal name and formation date for each match. Compare the per-state counts in the job log with the previous run. Check the source, date, filters and individual lookup in Site Audit.
- A failed state import leaves its previous file in place. The job attempts other states and reports failure. Check download size, column names, the minimum row count and the 50,000-row limit before retrying. A missing, unreadable or 45-day-old file falls back to FMCSA order. Other states keep their own files.
- If dates are attributed to the wrong business, stop using affected matches and revert the release through a pull request. The previous release still reads the seven existing states and ignores the Texas file. Verify the dashboard and anonymous access checks after rollback.
