import type { Flavor } from '../lib/flavors';
import { picture } from '../lib/images';

/** One jar of the caddy. Decoration: the words beside it name the flavor. */
export function Jar({ flavor, sizes = '64px', className = '' }: { flavor: Flavor; sizes?: string; className?: string }) {
  const pic = picture({ path: `photos/jar-${flavor}.png` })!;
  return (
    <picture className={`jar ${className}`.trim()}>
      <source type="image/avif" srcSet={pic.avifSrcSet} sizes={sizes} />
      <img src={pic.src} srcSet={pic.srcSet} sizes={sizes} alt="" width={480} height={640} />
    </picture>
  );
}
