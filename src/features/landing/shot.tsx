import { getImageProps, type StaticImageData } from 'next/image';
import { cn } from '@/components/ui/cn';

/** The same screen of the app in each theme. */
export type Themed = Record<'dark' | 'light' | 'grey', StaticImageData>;

type ShotProps = {
  screen: Themed;
  /** What shows instead in windows too narrow to read the wide one in. */
  phone?: Themed;
  alt: string;
  /** How wide it is on the page, as for any image. */
  sizes: string;
  /** For the first picture on the page. */
  urgent?: boolean;
  className?: string;
};

const narrow = '(max-width: 39.99rem)';

/** A picture of the app in the theme that the page has. See `landing.css` for how one is chosen. */
export function Shot({
  screen,
  phone,
  alt,
  sizes,
  urgent = false,
  className,
}: Readonly<ShotProps>) {
  return (['dark', 'light', 'grey'] as const).map((theme) => {
    const { props } = getImageProps({
      src: screen[theme],
      alt,
      sizes,
      quality: 90,
      // Even the first one: only a lazy picture that is hidden is left alone.
      loading: 'lazy',
      fetchPriority: urgent ? 'high' : 'auto',
    });
    const small =
      phone && getImageProps({ src: phone[theme], alt, sizes: '100vw', quality: 90 }).props;
    return (
      <picture key={theme} className={`shot-${theme}`}>
        {small && (
          <source
            media={narrow}
            srcSet={small.srcSet}
            sizes={small.sizes}
            width={small.width}
            height={small.height}
          />
        )}
        {/* eslint-disable-next-line jsx-a11y/alt-text -- made by `getImageProps`, with its alt */}
        <img {...props} className={cn('block h-auto w-full', className)} />
      </picture>
    );
  });
}
