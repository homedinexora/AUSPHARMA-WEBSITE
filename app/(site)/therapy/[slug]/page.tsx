import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TherapyIcon } from "@/components/site/TherapyIcon";
import { ProductGrid } from "@/components/site/ProductCard";
import { listCatalog } from "@/lib/data/catalog";
import { getTherapy, therapies } from "@/lib/therapies";

export function generateStaticParams() {
  return therapies.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/therapy/[slug]">): Promise<Metadata> {
  const t = getTherapy((await params).slug);
  return t
    ? {
        title: `${t.name} medicines`,
        alternates: { canonical: `/therapy/${t.slug}` },
      }
    : { title: "Not found", robots: { index: false } };
}

export default async function TherapyPage({ params }: PageProps<"/therapy/[slug]">) {
  const t = getTherapy((await params).slug);
  if (!t) notFound();
  const items = (await listCatalog()).filter((p) => p.therapy === t.slug);
  if (!items.length) notFound(); // empty areas are hidden from the menu and not served
  return (
    <>
      <div className="bg-canvas">
        <nav
          aria-label="Breadcrumb"
          className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-brand-700 sm:px-6 lg:px-8"
        >
          <Link href="/" className="rounded-sm hover:underline">
            Home
          </Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page" className="font-medium text-ink">
            {t.name}
          </span>
        </nav>
      </div>
      <section
        className="text-white"
        style={{
          background: `linear-gradient(135deg, ${t.web} 0%, ${t.web} 55%, ${t.tint} 100%)`,
        }}
      >
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-5 px-4 py-10 sm:flex-row sm:items-center sm:gap-6 sm:px-6 md:py-14 lg:px-8 lg:py-16">
          <span
            className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white shadow-lg sm:size-20"
            style={{ color: t.web }}
            aria-hidden="true"
          >
            <TherapyIcon slug={t.slug} />
          </span>
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-white/90">AUSPHARMA medicines</p>
            <h1 className="text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">{t.name}</h1>
            <p className="max-w-2xl text-sm text-white/90">Browse the AUSPHARMA {t.name} range.</p>
          </div>
        </div>
      </section>
      <section className="bg-canvas">
        <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-line pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl" style={{ color: t.web }}>
                Products in this category
              </h2>
              <p className="mt-1 text-xs text-ink-soft sm:text-sm">
                Open a product to view its label details, approved package insert and batch quality information.
              </p>
            </div>
            <span
              className="inline-flex shrink-0 items-center self-start rounded-full px-3.5 py-1 text-xs font-bold sm:self-auto"
              style={{
                color: t.web,
                backgroundColor: `color-mix(in srgb, ${t.web} 10%, white)`,
              }}
            >
              {items.length} {items.length === 1 ? "product" : "products"}
            </span>
          </div>
          <ProductGrid items={items} accent={t.web} />
          <p
            className="rounded-xl border px-5 py-4 text-sm text-ink sm:px-6 sm:py-5"
            style={{
              backgroundColor: `color-mix(in srgb, ${t.web} 6%, white)`,
              borderColor: `color-mix(in srgb, ${t.web} 22%, white)`,
            }}
          >
            <strong>Use medicines responsibly.</strong> Products marked Rx are sold only on the prescription of a
            registered medical practitioner. Products marked Sch. G (Schedule G) should be taken only under medical
            supervision. Always follow the advice of your registered medical practitioner or pharmacist.
          </p>
        </div>
      </section>
    </>
  );
}
