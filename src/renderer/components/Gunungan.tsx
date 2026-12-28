import type { ComponentProps } from 'react';

const outline =
  'M100 0C112 40 178 92 178 168C178 206 156 226 130 236L136 280L64 280L70 236C44 226 22 206 22 168C22 92 88 40 100 0Z';
const ornament =
  'M100 58V188M100 20C108 56 165 100 165 168C165 200 147 216 126 225M100 20C92 56 35 100 35 168C35 200 53 216 74 225M100 84C90 80 82 86 79 96M100 84C110 80 118 86 121 96M100 108C84 103 70 111 65 126M100 108C116 103 130 111 135 126M100 136C80 130 62 140 54 158M100 136C120 130 138 140 146 158M100 164C82 159 66 168 58 186M100 164C118 159 134 168 142 186M82 236V206H118V236M76 206L100 190L124 206';

interface GununganProps extends ComponentProps<'svg'> {
  hasOrnament?: boolean;
}

/** The wayang mountain. Its colour is the CSS `fill` of the element. */
export function Gunungan({ hasOrnament = false, ...rest }: GununganProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 280" {...rest}>
      <path d={outline} />
      {hasOrnament && (
        <path
          d={ornament}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeOpacity="0.2"
        />
      )}
    </svg>
  );
}
