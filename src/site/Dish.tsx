// A dish's picture. The starter's own are cut-outs (transparent); a restaurant's photograph with a
// background (a JPEG) is shown round, like a plate, so it still sits on the colour.
import { itemImage, picture } from '../lib/images';

export function Cutout({ path, alt = '', sizes, className = '', eager = false, size = 1200 }: { path: string | null; alt?: string; sizes: string; className?: string; eager?: boolean; size?: number }) {
  const pic = path ? picture({ path }) : null;
  if (!pic || !path) return null;
  const round = /\.jpe?g$/i.test(path);
  return (
    <picture className={`cutout${round ? ' is-round' : ''} ${className}`.trim()}>
      {pic.avifSrcSet && <source type="image/avif" srcSet={pic.avifSrcSet} sizes={sizes} />}
      <img src={pic.src} srcSet={pic.srcSet} sizes={sizes} alt={alt} width={size} height={size} decoding={eager ? undefined : 'async'}
        {...(eager ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} />
    </picture>
  );
}
export const Dish = ({ item, sizes, className }: { item: object; sizes: string; className?: string }) => <Cutout path={itemImage(item)} sizes={sizes} className={className} />;
