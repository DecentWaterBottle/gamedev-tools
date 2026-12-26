# @gamedev-tools/format

The project file shared by the tools: Zod schemas, TypeScript types, loading and checks.

```ts
import { checkProject, parseProject } from '@gamedev-tools/format';

const result = parseProject(text);
if (result.ok) {
  const problems = checkProject(result.project); // repeated IDs, broken references, typos
} else {
  console.log(result.message, result.issues);
}
```

- [`examples/example-shooter.json`](examples/example-shooter.json) is a complete project.
- [`schema/project.schema.json`](schema/project.schema.json) is the JSON Schema, for editors and
  other languages.

Distances are in metres, times in seconds and fire rates in rounds per minute. `displayUnits` only
changes how they are shown.

## Changing the format

Version 0 is a draft. The first release will be version 1.

1. Change the schema in `src/schema.ts`.
2. Raise `FORMAT_VERSION` in `src/version.ts` and add a migration. For a new optional field the
   migration can return the file as it is.
3. Raise `MIN_READER_VERSION` only if older tools would fail or give wrong results with the new
   files. New options in an existing list, such as another curve type, need this. New optional
   fields usually don't.
4. Run `pnpm test -u` to update the JSON Schema file.

Tools must keep fields they don't know, and save a newer file with its own version numbers.
