import { createCn } from 'cn/config';

/**
 * clsx + tailwind-merge, taught the design system's named scales (DESIGN_SYSTEM.md §2, §4) so a
 * type style such as `text-callout` is merged as a font size, not mistaken for a text colour
 * (which would silently drop `text-tint` and friends).
 */
export const cn = createCn({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: ['large-title', 'title-1', 'title-2', 'title-3', 'headline', 'body', 'callout', 'subhead', 'footnote', 'caption-1', 'caption-2'],
        },
      ],
      shadow: [{ shadow: ['raised', 'float', 'overlay', 'modal'] }],
    },
  },
});
