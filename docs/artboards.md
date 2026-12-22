# Artboards

Each `artboards/*.tsx` is one graphic. Use a stable, URL-friendly file stem for the ID. Export a named `config` and a default React component:

```tsx
import { defineArtboard } from 'siebdruck'
export const config = defineArtboard({
  title: 'Flyer', size: [148, 210], unit: 'mm', ppi: 300
})
export default function Flyer() {
  return <div>Sommerfest</div>
}
```

Size is width then height. Print uses `mm` or `in` and a positive integer `ppi`. Layout uses 96 CSS px per inch; output uses physical inches × ppi rounded to pixels (A5 above: 1748 × 2480). For screens use `size: [1080, 1350], unit: 'px'`, omit ppi and choose 1×, 2× or 3× at export.

## Props and variants

Use a base `props` object and named variants in the same file. Each variant inherits the base unit and ppi. It may replace the size or title and shallowly override props. Put reusable components in `shared/`.

```tsx
import { defineArtboard } from 'siebdruck'

type Props = { message: string; color: string }
export const config = defineArtboard<Props>({
  title: 'Invitation', size: [1080, 1350], unit: 'px',
  props: { message: 'Join us', color: 'tomato' },
  variants: {
    story: { title: 'Story', size: [1080, 1920], props: { message: 'Tonight!' } },
  },
})
export default function Invitation({ message, color }: Props) {
  return <div style={{ color }}>{message}</div>
}
```

For `invitation.tsx`, the two IDs are `invitation` and `invitation@story`. Use letters, digits, hyphens or underscores for variant names. Reserve `@` for the variant separator. Both entries appear in the studio and have separate export files.

For changes to a headline, image or palette, add a variant to the existing file. When asked to edit a specific variant, change only its overrides. Check the original and siblings with **Compare**. Variants inherit export presets and safe areas; replace `safeAreas` if the crop changes.

For a set of named designs with no separate original, set `defaultVariant` to one of the keys:

```tsx
export const config = defineArtboard<{ name: string }>({
  title: 'Speakers', size: [1080, 1080], unit: 'px',
  defaultVariant: 'nico',
  variants: {
    nico: { title: 'Nico', props: { name: 'Nico' } },
    alex: { title: 'Alex', props: { name: 'Alex' } },
  },
})
```

`speakers` now opens the Nico variant. Each named design keeps its own ID (`speakers@nico`, `speakers@alex`). Rendering the bare ID writes `speakers.png`; rendering a named ID includes the suffix. Make sure each variant supplies all required component props after inheritance.
