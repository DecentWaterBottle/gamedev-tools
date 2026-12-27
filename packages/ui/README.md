# @gamedev-tools/ui

The look and the React components shared by the tools.

```sh
pnpm --filter @gamedev-tools/ui dev  # see every component on one page
```

```tsx
import '@gamedev-tools/ui/styles.css';
import { AppBar, Pane, useTheme } from '@gamedev-tools/ui';
```

Put `className="ui"` on the root element of the tool.

- `src/tokens.css` has the colours, spacing and fonts, for light and dark.
- `src/brand.ts` has the name of the set of tools. Never write it anywhere else.

## Rules

- Controls are black and white. The series colours are only for the user's data, given out in order,
  and always shown beside a name.
- Results update as people type. There is no Calculate button.
- Use plain words, British spelling and sentence case. Put units in the label: "Reload (s)".
- Every chart has a table with the exact figures.
- Everything clickable is at least 44px tall, and nothing is smaller than 14px.
- Add a component here once a second tool needs it.

The font is [Archivo](https://github.com/Omnibus-Type/Archivo), under the SIL Open Font License.
