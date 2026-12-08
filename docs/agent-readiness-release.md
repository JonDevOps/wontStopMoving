# Agent Readiness release check

CI runs `tests/smoke/agent-readiness.spec.ts` against a local production build with Firebase emulators. Those tests cover Markdown negotiation, discovery documents, the public coverage API, crawler restrictions, and the read-only WebMCP tool.

After Firebase App Hosting serves the approved commit, run `node scripts/check-agent-readiness.mjs`. It makes read-only requests to wontstopmoving.com. It checks both HTML and Markdown request orders, the public API catalog and its specification, ARD, the agent disclosure, robots directives, and unauthenticated access to the Site Audit API.

A maintainer with access to the private Agent Readiness operations repository should dispatch the existing manual preview with `target=wontstopmoving.com`. Compare each completed check with the baseline in [#226](https://github.com/wontStopMoving/wontStopMoving/issues/226). Record the deployed commit and sanitized results in [#231](https://github.com/wontStopMoving/wontStopMoving/issues/231). Keep scan URLs, IDs and raw reports in the private workflow.
