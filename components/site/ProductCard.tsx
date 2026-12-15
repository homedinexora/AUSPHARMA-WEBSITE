import Image from "next/image";
import Link from "next/link";
import { AqurisLogo } from "@/components/brand/AqurisLogo";
import type { CatalogItem } from "@/lib/data/catalog";
import { scheduleLabel } from "@/lib/scan-view";

/** Catalogue card: identity only (no uses/claims), per pharma-content-compliance. */
export function ProductCard({ p, accent }: { p: CatalogItem; accent?: string }) {
  return (
    <Link
      href={`/${p.gtin}`}
      className="group flex flex-col rounded-2xl border border-line bg-white p-4 transition duration-200 hover:-translate-y-1 hover:border-ink-soft hover:shadow-card sm:p-5"
    >
      <div className="flex h-40 items-center justify-center overflow-hidden rounded-xl border border-line bg-brand-50 p-3">
        {p.packImage ? (
          <Image
            src={p.packImage}
            alt={`${p.brandName} pack`}
            width={400}
            height={300}
            sizes="(min-width: 1024px) 18rem, (min-width: 640px) 40vw, 90vw"
            className="h-full w-full object-contain p-2"
          />
        ) : (
          <span className="text-xs text-ink-soft">Pack image coming soon</span>
        )}
      </div>
      <div className="mt-4 flex items-center gap-2 text-xs font-semibold tracking-wide text-ink-soft uppercase">
        {p.packSize ? <span>{p.packSize}</span> : null}
        <span
          className="rounded-full border border-brand-600 px-2 py-0.5 text-[0.6875rem] leading-none font-bold tracking-wider text-brand-700"
          style={accent ? { borderColor: accent, color: accent } : undefined}
        >
          {scheduleLabel(p.schedule).badge}
        </span>
        {p.division === "aquris" ? <AqurisLogo className="ml-auto h-3.5 w-auto text-ink" /> : null}
      </div>
      <h3 className="mt-1 text-base font-semibold text-ink">{p.brandName}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{p.composition}</p>
      <span
        className="mt-auto pt-4 text-sm font-semibold text-brand-700 group-hover:underline"
        style={accent ? { color: accent } : undefined}
      >
        View details ›
      </span>
    </Link>
  );
}

export function ProductGrid({ items, accent, compact }: { items: CatalogItem[]; accent?: string; compact?: boolean }) {
  return (
    <div className={`grid gap-5 sm:grid-cols-2 sm:gap-6 ${compact ? "" : "lg:grid-cols-3 xl:grid-cols-4"}`}>
      {items.map((p) => (
        <ProductCard key={p.gtin} p={p} accent={accent} />
      ))}
    </div>
  );
}
