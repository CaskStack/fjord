# Report assistant

After `npm run studio`, open `dist/index.html#assistant` or choose **Ask report assistant** in a Blocks report. Choose **What changed between weeks?** and press **Ask**. Expand the report lookup and generated table to inspect the evidence. In Campaigns this week, **Approve** narrows 11,360 messages to 9,520 Email messages. Check the chart, grid and CSV, then **Undo filter**. Deny, stop, or simulate a failure and retry. Escape stops pending work, then closes the panel.

The offline [React](react.jsx) and [Vue](vue.js) examples build to `dist/assistant/react/index.html` and `dist/assistant/vue/index.html`. Both use the same smaller [fixture](sample.mjs) and [session](session.mjs). The React 19 Workspace dashboard uses `@caskstack/fjord-workspace`, `@caskstack/fjord-react` and `@caskstack/fjord-charts`. The Vue 3.5 host uses `FjordAgentRun` and a native table. Both load Fjord CSS and [the panel styles](assistant.css).

## Connect a host

The examples run locally. The three questions select deterministic computations on the report rows. The context meter estimates tokens from character counts. No model, account credentials or network service are included.

Pass an async generator as `transport` to [AssistedReport](assistant.jsx), or as the second argument to `createSession(publish, transport)` in Vue. It receives `({report, other, period, group, question, fail}, signal)`. The comparison rows in `other` use the same group. See [simulate](session.mjs) for the event order.

1. Yield `{state:'searching'}`, then `{state:'calling',input}` with display-safe tool arguments.
2. Stream `{state:'writing',chunk,result}` events. Include spaces in chunks and a display-safe result.
3. Yield `{state:'report',groups,suggestion}` with rows shaped like `{name,count,total}` and a different, available group or `All`. Finish the stream before approval. Throw on failure and pass the signal to fetch.

The example applies only a local filter. Keep credentials on the server. Authorize report reads and actions there, validate input and returned data, redact sensitive tool details, and enforce idempotency for retries. A local approval ID only protects the current session. The host owns execution, audit history and reversal of external actions. Changing report scope discards the pending decision.
