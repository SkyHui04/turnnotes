# Turnnotes

Turnnotes is a browser-based workspace for creating, editing, and annotating transcripts alongside audio or video. It supports plain and Jeffersonian transcription for discourse and conversation analysis.

## Transcript and project behavior

- Keep machine-generated drafts and caches separate from the working transcript. Generating or rerunning a draft must not overwrite edits or notes. Applying a draft that replaces edits requires confirmation.
- Treat generated speaker labels, timestamps, and Jeffersonian marks as provisional and editable. Missing overlap marks do not mean that no one spoke at the same time.
- Timestamps are positions in the original recording. Keep anchors seekable and explicitly editable in the Timeline view. Editing, moving, or splitting transcript text must not silently shift existing anchors.
- Keep observations separate from spoken text. Notes may describe speech, gestures, on-screen graphics, or editing cuts.
- Preserve editable data when saving and reopening projects, including speakers, anchors, notes, and settings. Keep existing project files readable when changing the format. Document any information a presentation export omits.

## Development workflow

- If a requirement is ambiguous and the choice would change user-visible behavior or saved data, ask for clarification before implementing it. For design discussions, explain the tradeoffs before making changes.
- Use test-driven development for backend features and bug fixes. Add a failing test that captures the intended behavior, then make the smallest change that passes it. Keep automated tests independent of model downloads and private credentials.
- Keep documentation in sync with changes to workflows, data handling, or export behavior. See [the development guide](docs/development.md) for checks and shared schema generation.

## Code structure

- Keep functions focused. Aim for 30 lines of logic or fewer in non-component functions, including hooks. Split functions approaching 50 lines unless keeping one cohesive operation together makes it easier to verify. Ignore signatures, docstrings, and formatting-only lines when judging size. Use these budgets in review.
- Keep entry points at one level of abstraction. A route, event handler, or workflow entry point should read as a sequence of domain steps, such as validate the request, receive the recording, and start the stream. Extract a helper when it names a distinct step, owns an invariant, or removes meaningful duplication. Keep trivial operations inline.
- Make state ownership explicit. Prefer pure functions for independent steps, with descriptive names, narrow inputs, and explicit types at boundaries. Use a class or hook when related operations share mutable state with a clear lifetime. Avoid nested functions that mutate captured state or hide substantial workflow logic; short callbacks are fine.
- Keep the normal path easy to follow. Use guard clauses to reduce nesting. Keep resource acquisition, ownership transfers, and cleanup visible; keep a `with` or `try/finally` block together when it clarifies the lifecycle.
- Aim for 150 lines per React component and 50 lines of returned JSX. As a component approaches 200 lines, look for a distinct UI section to extract or a cohesive interaction whose state and effects belong in a custom hook.
- Preserve API contracts, saved data, and user interactions during refactors. When moving lifecycle or state-management logic, add focused tests for important behavior the existing suite misses. Keep refactors scoped so reviewers can verify behavior independently of structural changes.

## UI conventions

- For horizontal groups of more than three buttons, prefer Lucide icons with tooltips and accessible names.
- Make disabled controls visibly muted. Use cursors that distinguish enabled and disabled actions and indicate when an item can be grabbed or is being dragged.
- Keep UI components focused on one purpose. Extract distinct pieces, such as a table row, even when only one parent uses them. Keep them in the relevant feature folder, near the components that use them.
