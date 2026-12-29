import type { ComponentProps } from 'react';

const mountain =
  'M120 4C128 54 214 98 222 186C196 192 180 208 176 236H132V200C132 184 176 182 176 146A20 20 0 1 0 152 160C150 168 138 170 132 176V122A20 20 0 1 0 108 122V176C102 170 90 168 88 160A20 20 0 1 0 64 146C64 182 108 184 108 200V236H64C60 208 44 192 18 186C26 98 112 54 120 4Z';

/** The logo for small sizes, as in `design/logo/mark-small.svg`. Its colour is the CSS `fill`. */
export function Logo(props: ComponentProps<'svg'>) {
  return (
    <svg aria-hidden="true" viewBox="0 0 240 280" {...props}>
      <path d={mountain} fillRule="evenodd" />
      <path d="M64 248H176V274H64Z" />
    </svg>
  );
}
