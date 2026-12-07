"use client";

import { useState } from "react";
import { ProductImage } from "./ProductCard";

export function Gallery({ images, title }: { images: string[]; title: string }) {
  const [selected, setSelected] = useState(0);
  return (
    <div>
      <ProductImage url={images[selected]} alt={title} className="w-full rounded-[2rem]" />
      {images.length > 1 && (
        <div className="mt-3 flex gap-2">
          {images.map((url, i) => (
            <button key={url} type="button" aria-label={`Ver foto ${i + 1}`} aria-pressed={i === selected} onClick={() => setSelected(i)} className={`overflow-hidden rounded-xl border-2 ${i === selected ? "border-brand" : "border-transparent"}`}>
              <ProductImage url={url} alt="" className="w-16" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
