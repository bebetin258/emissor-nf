<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application rules
- Keep all company-only pages beneath the pathless `_authenticated` layout; this gives every page one shared access gate and preserves `/` as the dashboard.
- Verify sessions via Auth in the shared gate and validate bearer tokens in every protected server function; never simulate a session or show invented fiscal data.
- Keep dashboard aggregation and Brazilian formatting in browser-safe pure modules; this makes fiscal counts testable independently of the eventual existing-schema adapter.
- Use global semantic tokens and shared controls for the app; this keeps the supplied visual reference consistent across pages.
- Register the browser bearer attacher in Start and a single root auth listener; this keeps private queries authorized and clears protected cache on sign-out.
- Read dashboard data through the existing-schema authenticated server function with narrow projections and pagination; this preserves database structure and prevents capped queries from understating totals.
- Keep client validation and release prerequisites in browser-safe shared schemas; authenticated mutations revalidate database prerequisites and compare the current revision to prevent stale saves or bypassed production checks.
- Read certificate metadata only through the existing views; send A1 uploads directly to the configured HTTPS emission service with the session bearer using a request-scoped FormData payload.
- Resolve municipality names from the public IBGE directory with a bounded request and stored-code fallback; never alter the existing client schema for geographic labels.
- Parse sample spreadsheets only in browser event handlers with dynamically imported SheetJS; persist only column names, mappings and validated rules through authenticated upserts, never sample cell values.
- Share description marker substitution between client examples and invoice previews in a browser-safe pure module so both formats remain consistent.
- Validate batch rows with shared browser-safe rules and repeat validation against the current client/layout on authenticated mutations; derive the environment and production approval prerequisites server-side to prevent bypasses.
- Persist batches as `validando` until all note chunks are saved, then expose approval; compensate failed preparation without changing schema, and never queue a partially prepared batch.
- Subscribe to batch and note changes inside a cleaned-up effect with filtered unique channels, debounce query refreshes and poll active batches as a fallback so external emission remains observable.
- Preserve original spreadsheets across sample-to-production batches; result downloads resolve only stored batch paths through short-lived authenticated signed URLs.
- Format audit change lines server-side in a pure module and filter/paginate notes server-side; keeps jsonb out of serialized payloads and totals exact.
