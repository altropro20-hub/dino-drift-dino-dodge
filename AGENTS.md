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

## Project rules
- Game logic lives in pure modules under `src/game/` (config, engine) with no DOM access; drawing (`render.ts`, `world.ts`) and React UI (`src/components/game/`) consume it. Why: keeps rules unit-testable in `src/test/game-rules.test.ts`.
- Canvas colors live in `src/game/palette.ts`; HTML UI uses tokens/classes in `src/styles.css`. Why: canvas cannot read Tailwind tokens.
- Shop/vehicle ownership rules are pure functions in `src/game/shop.ts`; the UI only persists their results to localStorage. Why: purchase rules stay testable in `src/test/shop-rules.test.ts`.
- Menu feedback uses the shared synthesized audio context in `src/game/sound.ts` and respects the gameplay mute setting. Why: sound controls remain consistent without separate audio assets.
- CrazyGames SDK v3 wrapper lives in `src/lib/crazygames.ts`; it no-ops outside CrazyGames. Why: same build runs on Lovable and the portal.
- Static CrazyGames build: SPA shell via tanstackStart.spa + vite base './'; CI (.github/workflows/build.yml) uploads dist/client as artifact. Why: portal needs a zip with index.html at top level.
