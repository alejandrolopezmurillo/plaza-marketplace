import Link from "next/link";
import { formatCOP } from "@/lib/money";

type Props = { product: { id: string; title: string; price: number; compareAtPrice: number | null; condition: string; images: { url: string }[] } };

export const discount = (price: number, before: number | null) => (before && before > price ? Math.round((1 - price / before) * 100) : 0);

export function ProductImage({ url, alt, className = "" }: { url?: string; alt: string; className?: string }) {
  if (!url) return <div role="img" aria-label={alt} className={`grid aspect-square place-items-center bg-ink/5 text-3xl ${className}`}>📦</div>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} loading="lazy" className={`aspect-square object-cover ${className}`} />;
}

export function ProductCard({ product }: Props) {
  const off = discount(product.price, product.compareAtPrice);
  return (
    <Link href={`/producto/${product.id}`} className="group overflow-hidden rounded-3xl border border-ink/8 bg-white transition hover:-translate-y-1 hover:shadow-xl hover:shadow-brand/10">
      <ProductImage url={product.images[0]?.url} alt="" className="w-full transition duration-500 group-hover:scale-105" />
      <div className="relative bg-white p-3 sm:p-4">
        <h3 className="line-clamp-2 min-h-11 text-sm font-semibold leading-snug">{product.title}</h3>
        <p className="mt-2 h-4 text-xs text-muted line-through tabular-nums">{off ? formatCOP(product.compareAtPrice!) : ""}</p>
        <p className="flex flex-wrap items-baseline gap-x-2 text-lg font-extrabold tabular-nums">
          {formatCOP(product.price)}
          {off > 0 && <span className="text-xs font-bold text-deal">{off}% OFF</span>}
        </p>
        {product.condition === "USED" && <span className="badge mt-1">Usado</span>}
      </div>
    </Link>
  );
}
