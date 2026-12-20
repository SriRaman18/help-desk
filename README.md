# Help-desk ticket list

A single React + TypeScript screen that lists fictional help-desk tickets by status (Open / Closed), using the mock API from the exercise. Styled with MUI.

## Run it

```bash
npm install
npm run dev      # open http://localhost:3000
npm test         # run the tests (Vitest + React Testing Library)
```

## Project structure

```
src/
  api/tickets.ts                  mock API, logic unchanged from the exercise
  types/ticket.ts                 Status and Ticket types
  components/
    TicketList.tsx                the screen: state, fetching, tabs, states, list
    TicketList.test.tsx           regression test + Retry test
  styles/
    App.css                       page layout, header and card styles
    TicketList.css                tabs, ticket rows, status chips, states
  theme.ts                        MUI theme: colours, font, rounded corners
  App.tsx                         page layout and heading
  main.tsx                        entry point (theme, CssBaseline, injectFirst)
  setupTests.ts                   test setup (jest-dom matchers)
```

## How each requirement is met

| Requirement | How |
|---|---|
| Default to Open | `status` state starts as `'open'` |
| Switch while a request is pending | The Tabs are never disabled; changing tab just changes `status` |
| Show title and status | Each ticket is a `ListItem` with its title and a status `Chip` |
| Loading state | MUI `CircularProgress` while `loading` is true |
| Empty state | "No open tickets." / "No closed tickets." |
| Error state + Retry | MUI `Alert` with a Retry button; Retry reloads the **selected** status |
| Older response must not overwrite | Per-request `ignore` flag in the effect cleanup (see below) |

## Design choices

**State.** Five separate `useState` hooks: `status`, `tickets`, `loading`, `error`, `retryCount`. Plain and easy to follow for a screen this size.

**Fetching.** One `useEffect` that depends on `[status, retryCount]`. It runs on first load, whenever the filter changes, and when Retry is clicked.

**Stopping stale responses.** This is the key part:

```ts
useEffect(() => {
  let ignore = false;
  listTickets(status).then(result => {
    if (ignore) return;        // a newer filter is selected: drop this result
    setTickets(result);
  });
  // ...catch / finally guarded the same way
  return () => { ignore = true; };
}, [status, retryCount]);
```

Every request gets its own `ignore` flag. When the user switches filter, React runs the cleanup for the previous effect and sets that request's flag to `true`. So if Open (1000 ms) finishes after Closed (200 ms), its result is thrown away and Closed stays on screen. This is the pattern recommended in the React docs. It also copes with StrictMode running effects twice in development.

Alternatives I considered:
- A request-id counter in a `useRef` works the same way but needs more code.
- `AbortController` would cancel the request itself, but the mock API doesn't accept a signal, so a flag is enough.
- Disabling the tabs while loading would hide the race, but the requirements say users must be able to switch while a request is pending.

**Retry.** Retry increments `retryCount`. `status` hasn't changed, so the effect re-runs for the currently selected status.

**Loading and error set in event handlers.** `loading = true` and `error = null` are set in the tab-change and Retry handlers, not inside the effect. That follows React's guidance (and the `react-hooks/set-state-in-effect` lint rule): state changes caused by a user action belong in the event handler, and the effect only syncs with the API. `loading` starts as `true` because the first fetch begins as soon as the screen loads.

**One component.** The screen is small, so the tabs, the states and the list live in `TicketList.tsx` and read top to bottom. If it grew, the tabs and the ticket row would be the first parts to split out.

## Regression test: older request finishes last

`src/components/TicketList.test.tsx` mocks `listTickets` with promises the test resolves by hand, so the finishing order is exact and doesn't depend on real timers:

1. Render. The Open request starts and stays pending.
2. Click **Closed**. The Closed request starts.
3. Resolve **Closed** first. "Replace desk lamp" is shown.
4. Resolve **Open** last, inside `act()` so React processes any update it causes.
5. Assert that "Replace desk lamp" is still shown, "Printer not responding" is not, and the Closed tab is selected.

A second test covers Retry: Closed fails, the error shows, and clicking Retry calls the API again with `'closed'` and shows the tickets.

## How I verified it

- **The test catches the bug.** I removed the `if (ignore) return` line on purpose. The regression test failed, because the Open tickets replaced the Closed ones. With the line restored, it passes.
- **Checking the checker.** My first version of the test passed even with the bug, because it asserted before React had re-rendered. Wrapping the "finish request" steps in `act()` fixed that, and the check above confirms it.
- `tsc`, `eslint` and `vite build` all pass.
- Manual checks in the browser (below).

## Manual testing in the browser

After changing a flag in `src/api/tickets.ts`, save and **refresh the browser**. Set the flags back to `false` afterwards.

| Check | Steps | Expected |
|---|---|---|
| Default + loading | Refresh the page | Spinner for about 1 s, then the 2 open tickets |
| Switching | Click Closed, then Open | Each tab shows its own tickets |
| Race | Refresh, then click **Closed** straight away (within 1 s); wait 2–3 s | "Replace desk lamp" stays; it does not change to the Open tickets |
| Error + Retry | Set `failClosedOnce = true`, refresh, click Closed, click Retry | Red "Could not load tickets", then the closed ticket |
| Empty | Set `showEmpty = true`, refresh | "No open tickets." (and "No closed tickets." on the Closed tab) |

## Use of AI tools

I used an AI coding assistant (Claude Code) to help plan and write the code and tests. I made the design decisions: separate `useState` hooks, MUI, the folder layout, one component. I checked the result by:

- reading through every file;
- running the tests, and removing the stale-response guard on purpose to confirm the regression test fails without it;
- running typecheck, lint and build;
- testing each state by hand in the browser as described above.
