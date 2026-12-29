# BeeHive prototype conventions

Use Rating Scales as the reference for new and revised screens. Keep existing English labels, colours, spacing, permission checks, confirmations and audit behaviour unless the requested change specifies otherwise.

## Shared context for Codex and Claude

- Start with [the task index](docs/PROJECT_CONTEXT.md) and open only the relevant task note, source functions and tests. Avoid reading entire embedded HTML, FRS payloads or feedback history.
- Follow the latest user scope. For review work, filter open pins by module and inspect their anchors, replies and roles. Only mark verified fixes resolved. Preserve unrelated changes.
- Check [business rules](docs/BUSINESS_RULES.md) and [data mapping](docs/DATA_MAPPING.md) for cross-screen changes. Keep EN and VN aligned. Update the corresponding task note when behaviour changes. Separate confirmed rules from proposals.
- Keep replies short in Vietnamese unless requested otherwise. Report what changed, verification and any unresolved limits.

## Row actions

- Apply the same pattern to list tables, detail tabs, nested tables and tables inside dialogs. Put row management commands (View, Edit, Delete, Remove) behind one ⋯ trigger in the Actions column. Give the trigger an accessible name identifying the row.
- Reuse the existing menu implementation within each module. In Portfolio layouts use rowActions for both templates and class assignments. Templates offer View and permitted Delete. Classes offer permitted Edit and Remove. Removing an assignment must leave the class intact.
- Show only permitted actions. If none apply, omit the trigger. Keep page-level Add, Edit and Save controls outside the menu. Use read-only detail views and edit dialogs following Rating Scales.
- When changing a repeated pattern, inspect the whole affected flow, including child tabs and dialogs. Preserve domain-specific controls and unrelated screens.

## Before delivery

Exercise both parent and child tables with editable and read-only roles. Check that actions are hidden initially, only one menu opens, the last row is reachable, outside click and Escape dismiss it, and each command targets the correct row. Test confirmation, cancel, saved changes and history where applicable. Verify deployment when publishing.

## Deployment

The site is deployed by Vercel from `main` (https://prototypeweb-six.vercel.app/). Follow [deployment guidance](docs/DEPLOYMENT.md). Explicit no-deploy and batching requests take precedence. For a requested application release, after the change is tested, push it to `main` without asking, wait until the live site serves the new files, and check the changed screen there. Create a `backup/...` branch before removing or reverting work.
