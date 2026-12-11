# BeeHive prototype conventions

Use Rating Scales as the reference for new and revised screens. Keep existing English labels, colours, spacing, permission checks, confirmations and audit behaviour unless the requested change specifies otherwise.

## Row actions

- Apply the same pattern to list tables, detail tabs, nested tables and tables inside dialogs. Put row management commands (View, Edit, Delete, Remove) behind one ⋯ trigger in the Actions column. Give the trigger an accessible name identifying the row.
- Reuse the existing menu implementation within each module. In Portfolio layouts use rowActions for both templates and class assignments. Templates offer View and permitted Delete. Classes offer permitted Edit and Remove. Removing an assignment must leave the class intact.
- Show only permitted actions. If none apply, omit the trigger. Keep page-level Add, Edit and Save controls outside the menu. Use read-only detail views and edit dialogs following Rating Scales.
- When changing a repeated pattern, inspect the whole affected flow, including child tabs and dialogs. Preserve domain-specific controls and unrelated screens.

## Before delivery

Exercise both parent and child tables with editable and read-only roles. Check that actions are hidden initially, only one menu opens, the last row is reachable, outside click and Escape dismiss it, and each command targets the correct row. Test confirmation, cancel, saved changes and history where applicable. Verify deployment when publishing.

## Deployment

The site is deployed by Vercel from `main` (https://prototypeweb-six.vercel.app/). After a change is tested, push it to `main` without asking, wait until the live site serves the new files, and check the changed screen there. Create a `backup/...` branch before removing or reverting work.
