import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BatchSelector } from "@/components/scan/BatchSelector";
import { PilSections } from "@/components/scan/PilSections";
import { listCatalog, getScanProduct, type ScanProduct } from "@/lib/data/catalog";
import { parseScanPath } from "@/lib/gtin";
import { formatInr, formatPackDate, resolveScanView, scheduleLabel, type ScanView } from "@/lib/scan-view";
import { pvpi, site } from "@/lib/site";
import { getTherapy } from "@/lib/therapies";
import { PatientGuideView } from "@/components/scan/PatientGuideView";
import { AqurisLogo } from "@/components/brand/AqurisLogo";
import { ProductGrid } from "@/components/site/ProductCard";

/** Resolves the scan URL and renders the product page. Awaited inside <Suspense> by the route. */
export async function ProductScanView({ params }: { params: Promise<{ gtin: string; batch?: string }> }) {
  const { gtin: rawGtin, batch: rawBatch } = await params;
  const parsed = parseScanPath(rawGtin, rawBatch);
  if (!parsed.ok) {
    if (parsed.reason === "bad-batch") return <UnknownBatch gtin={rawGtin} />;
    notFound();
  }
  const product = await getScanProduct(parsed.gtin);
  if (!product) notFound();

  const view = resolveScanView(product, parsed.batch);
  const related = product.therapy
    ? (await listCatalog()).filter((c) => c.therapy === product.therapy && c.gtin !== product.gtin).slice(0, 3)
    : [];
  return <ScanPage product={product} view={view} related={related} />;
}

function UnknownBatch({ gtin }: { gtin: string }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-semibold text-ink">That batch number doesn&rsquo;t look right</h1>
      <p className="mt-3 text-ink-soft">
        Batch numbers contain only letters, digits and hyphens. Please check the number printed on your pack.
      </p>
      <Link href={`/${gtin}`} className="mt-6 inline-block font-semibold text-brand-700 underline">
        Choose your batch
      </Link>
    </div>
  );
}

const coaChecks = ["Identity", "Assay", "Dissolution", "Uniformity", "Purity", "Microbial limits"];

function ScanPage({
  product: p,
  view,
  related,
}: {
  product: ScanProduct;
  view: ScanView;
  related: Awaited<ReturnType<typeof listCatalog>>;
}) {
  const label = scheduleLabel(p.schedule);
  const m = p.manufacturer;
  const expiry = formatPackDate(view.batch?.expiryDate ?? null);
  const mfg = formatPackDate(view.batch?.mfgDate ?? null);
  const therapy = p.therapy ? getTherapy(p.therapy) : undefined;
  const accent = therapy?.web ?? "#087f75";
  const mrp =
    view.mrpPaise != null ? `${formatInr(view.mrpPaise)}${p.mrpPer ? ` per ${p.mrpPer.toLowerCase()}` : ""}` : null;
  // Until a batch report is published there is nothing to verify, so the scan lands on the package insert.
  const insertFirst = Boolean(view.pil) && view.batchState === "none" && view.selectableBatches.length === 0;
  // No insert on file means no block and no link: packs carry no printed insert, so there is nothing to point to.
  const insertBlock = view.pil ? (
    <div id="pil" className="scroll-mt-6">
      <PilSections pil={view.pil} gtin={p.gtin} isOlderVersion={view.pilIsOlderVersion} />
    </div>
  ) : null;
  const batchRows: [string, string | null][] =
    view.batchState === "published" && view.batch
      ? [
          ["Batch no.", view.batch.batchNo],
          ["Mfg.", mfg],
          ["Expiry", expiry],
        ]
      : [];
  const rows: [string, string | null][] = [
    ["Mfg. licence no.", p.manufacturingLicenceNo],
    ["Storage", p.storage],
    ...batchRows,
  ];

  return (
    <div className="bg-canvas">
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:space-y-10 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="-mb-2 flex flex-wrap items-center gap-2 text-xs text-brand-700">
          <Link href="/" className="rounded-sm hover:underline">
            Home
          </Link>
          <span aria-hidden="true">›</span>
          <span>AUSPHARMA</span>
          {therapy ? (
            <>
              <span aria-hidden="true">›</span>
              <Link href={`/therapy/${therapy.slug}`} className="rounded-sm hover:underline">
                {therapy.name}
              </Link>
            </>
          ) : null}
          <span aria-hidden="true">›</span>
          <span aria-current="page" className="max-w-[12.5rem] truncate font-medium text-ink sm:max-w-none">
            {p.brandName}
          </span>
        </nav>

        {/* Identity */}
        <section
          aria-labelledby="product-title"
          className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6 lg:p-8"
        >
          <div className="grid items-center gap-6 sm:gap-8 md:grid-cols-12">
            <div className="flex min-h-60 items-center justify-center overflow-hidden rounded-2xl border border-line bg-brand-50 p-4 sm:min-h-72 sm:p-6 md:col-span-5 lg:min-h-80">
              {p.packImage ? (
                <Image
                  src={p.packImage}
                  alt={`${p.brandName} pack`}
                  width={1200}
                  height={900}
                  priority
                  sizes="(min-width: 768px) 40vw, 100vw"
                  className="h-auto max-h-72 w-full object-contain"
                />
              ) : (
                <span className="text-sm text-ink-soft">Pack image coming soon</span>
              )}
            </div>
            <div className="min-w-0 space-y-4 md:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-brand-600 px-3.5 py-1.5 text-[0.6875rem] leading-none font-bold tracking-wider text-white uppercase">
                  AUSPHARMA generic
                </span>
                <span
                  className="rounded-full border bg-white px-3.5 py-1.5 text-[0.6875rem] leading-none font-bold tracking-wider uppercase"
                  style={{ borderColor: accent, color: accent }}
                >
                  {label.badge === "OTC"
                    ? "Over the counter"
                    : label.symbol
                      ? `${label.symbol} · prescription only`
                      : label.badge}
                </span>
                {therapy ? (
                  <span
                    className="rounded-full px-3.5 py-1.5 text-[0.6875rem] leading-none font-bold tracking-wider uppercase"
                    style={{ color: accent, backgroundColor: `color-mix(in srgb, ${accent} 10%, white)` }}
                  >
                    {therapy.name}
                  </span>
                ) : null}
                {p.division === "aquris" ? (
                  <span className="flex items-center gap-2 text-ink">
                    <AqurisLogo className="h-4 w-auto" />
                    <span className="text-xs font-semibold">A division of AUSPHARMA</span>
                  </span>
                ) : null}
              </div>
              <div>
                <h1 id="product-title" className="text-2xl font-black tracking-tight text-ink sm:text-3xl">
                  {p.brandName}
                </h1>
                <p className="mt-1 text-sm font-semibold text-ink-soft">{p.composition}</p>
                <p className="mt-0.5 text-xs text-ink-soft">
                  {m ? `Manufactured by ${m.legalName} · ` : ""}Marketed by {p.marketedBy}
                </p>
              </div>
              {/* Cautionary wording per Rule 97(1), Drugs and Cosmetics Rules 1945 (see scheduleLabel) */}
              {label.cautions.length > 0 ? (
                <div
                  className="rounded-lg border p-3 text-xs text-ink"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${accent} 6%, white)`,
                    borderColor: `color-mix(in srgb, ${accent} 30%, white)`,
                  }}
                >
                  <p className="font-bold">
                    {label.symbol ? `${label.symbol} · ` : ""}
                    {label.heading}
                  </p>
                  {label.cautions.map((c) => (
                    <p key={c} className="mt-1 leading-snug">
                      {c}
                    </p>
                  ))}
                </div>
              ) : null}
              <dl className="grid grid-cols-2 gap-2.5 rounded-xl border border-line bg-brand-50 p-3 text-xs sm:grid-cols-3">
                <Fact label="Pack size" value={[p.packSize, p.packType].filter(Boolean).join(", ") || null} />
                <Fact label="Dosage form" value={p.dosageForm} />
                <Fact label="MRP (incl. of all taxes)" value={mrp} />
              </dl>
              {rows.some(([, v]) => v) ? (
                <dl className="grid gap-x-6 gap-y-2 border-t border-line pt-2 text-xs sm:grid-cols-2">
                  {rows.map(([k, v]) =>
                    v ? (
                      <div key={k} className="flex justify-between gap-2 border-b border-line py-1">
                        <dt className="shrink-0 text-ink-soft">{k}</dt>
                        <dd className="text-right font-semibold text-ink">{v}</dd>
                      </div>
                    ) : null,
                  )}
                </dl>
              ) : null}
            </div>
          </div>
        </section>

        {insertFirst ? insertBlock : null}

        {/* Verify: CoA for the batch */}
        <section
          id="verify"
          aria-labelledby="verify-title"
          className="relative scroll-mt-6 overflow-hidden rounded-2xl border border-verify-600/20 bg-verify-50 p-5 shadow-sm sm:p-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-6 hidden -translate-y-1/2 md:block lg:right-12"
          >
            <div className="flex size-32 items-center justify-center rounded-full border-8 border-verify-600/20 bg-white shadow-inner">
              <div className="flex size-20 items-center justify-center rounded-full bg-verify-600 text-white shadow-md">
                <svg
                  width="40"
                  height="40"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="m16 9-5.5 5.5L8 12" />
                </svg>
              </div>
            </div>
          </div>
          <div className="relative z-10 max-w-xl">
            <p className="text-[0.6875rem] font-bold tracking-wider text-verify-600 uppercase">Batch test report</p>
            <h2 id="verify-title" className="mt-1 text-2xl font-black tracking-tight text-ink">
              Verify the quality
            </h2>

            {view.batchState === "published" && view.batch ? (
              <div className="mt-4 space-y-4">
                <dl className="grid grid-cols-3 gap-3 text-sm">
                  <Fact label="Batch no." value={view.batch.batchNo} />
                  <Fact label="Mfg." value={mfg} />
                  <Fact label="Expiry" value={expiry} />
                </dl>
                {view.coaAvailable ? (
                  <>
                    <p className="text-sm text-ink-soft">
                      The Certificate of Analysis records the laboratory tests this batch passed before release.
                    </p>
                    <a
                      href={`/documents/coa/${p.gtin}/${encodeURIComponent(view.batch.batchNo)}`}
                      target="_blank"
                      rel="noopener"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-verify-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 sm:w-auto"
                    >
                      View Certificate of Analysis (PDF)
                    </a>
                  </>
                ) : (
                  <p className="text-sm text-ink-soft">
                    The test report for this batch is being prepared. Please check again later.
                  </p>
                )}
                <Link href={`/${p.gtin}`} className="block text-sm font-semibold text-verify-600 underline">
                  Check a different batch
                </Link>
              </div>
            ) : null}

            {view.batchState === "withdrawn" && view.batch ? (
              <div role="alert" className="mt-4 rounded-sm border border-danger bg-white p-4 text-sm text-ink">
                <p className="font-semibold text-danger">Batch {view.batch.batchNo} has been withdrawn.</p>
                <p className="mt-1">
                  Please do not use this pack. Return it to your pharmacist or contact us.
                  {view.batch.withdrawnReason ? ` Reason: ${view.batch.withdrawnReason}` : ""}
                </p>
              </div>
            ) : null}

            {view.batchState === "unknown" ? (
              <div className="mt-4 space-y-4">
                <p className="text-sm text-ink">
                  We couldn&rsquo;t find a published test report for batch <strong>{view.requestedBatch}</strong>.
                  Please check the batch number on your pack, or choose it below.
                </p>
                <BatchSelector
                  gtin={p.gtin}
                  batches={view.selectableBatches.map((b) => ({
                    batchNo: b.batchNo,
                    expiryLabel: formatPackDate(b.expiryDate),
                  }))}
                />
              </div>
            ) : null}

            {view.batchState === "none" ? (
              <div className="mt-4 space-y-4">
                <p className="text-sm text-ink-soft">
                  Choose the batch number printed on your pack to open its Certificate of Analysis.
                </p>
                <BatchSelector
                  gtin={p.gtin}
                  batches={view.selectableBatches.map((b) => ({
                    batchNo: b.batchNo,
                    expiryLabel: formatPackDate(b.expiryDate),
                  }))}
                />
              </div>
            ) : null}
          </div>
        </section>

        {/* Section links */}
        <nav aria-label="On this page" className="overflow-x-auto border-b border-line">
          <ul className="flex min-w-max gap-6 text-sm font-semibold whitespace-nowrap sm:gap-8">
            <TabLink href="#verify" label="Batch test report" />
            {p.guide ? <TabLink href="#guide" label="Easy guide" /> : null}
            {view.pil ? <TabLink href="#pil" label="Package insert" /> : null}
            <TabLink href="#quality" label="Quality" />
            <TabLink href="#manufacturer" label="Manufacturer & WHO-GMP" />
            <TabLink href="/report-side-effect" label="Report a side effect" />
          </ul>
        </nav>

        <div className="grid items-start gap-6 sm:gap-8 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 lg:col-span-8">
            {/* Leaflet */}
            {p.guide ? (
              <div id="guide" className="scroll-mt-6">
                <PatientGuideView
                  guide={p.guide.content}
                  accent={accent}
                  pdfHref={p.guide.hasPdf ? `/documents/guide/${p.guide.id}` : null}
                />
              </div>
            ) : null}

            {insertFirst ? null : insertBlock}

            {/* Quality */}
            <section
              id="quality"
              aria-labelledby="quality-title"
              className="scroll-mt-6 space-y-4 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6 lg:p-8"
            >
              <h2 id="quality-title" className="text-xl font-bold tracking-tight text-brand-700">
                Quality assurance
              </h2>
              <p className="text-sm leading-relaxed text-ink-soft">
                {m?.whoGmpCurrent
                  ? "Made at a WHO-GMP certified site. "
                  : "Made by a WHO-GMP certified manufacturing partner. "}
                Each batch is tested against Indian or international pharmacopoeia references before release. Its
                Certificate of Analysis records:
              </p>
              <ul className="flex flex-wrap gap-2.5">
                {coaChecks.map((c) => (
                  <li key={c} className="rounded-full bg-brand-100 px-4 py-1.5 text-sm font-medium text-brand-800">
                    {c}
                  </li>
                ))}
              </ul>
            </section>

            {/* Safety reporting */}
            <section aria-labelledby="safety-title" className="rounded-2xl border border-line bg-white p-5 text-sm">
              <h2 id="safety-title" className="font-semibold text-ink">
                Noticed a side effect?
              </h2>
              <p className="mt-1 text-ink-soft">
                Tell your doctor or pharmacist, and{" "}
                <Link href="/report-side-effect" className="font-semibold text-brand-700 underline">
                  report it to {site.brandName}
                </Link>{" "}
                or the national helpline (PvPI){" "}
                <a href={`tel:${pvpi.helpline.replaceAll("-", "")}`} className="font-semibold text-brand-700 underline">
                  {pvpi.helpline}
                </a>
                .
              </p>
            </section>
          </div>

          <aside className="space-y-5 lg:col-span-4">
            {/* Manufacturer */}
            <section
              id="manufacturer"
              aria-labelledby="mfr-title"
              className="scroll-mt-6 space-y-5 rounded-2xl bg-brand-800 p-6 text-white shadow-md sm:p-7"
            >
              <h2 id="mfr-title" className="text-xl font-bold tracking-tight">
                Quality you can verify
              </h2>
              {m ? (
                <div className="space-y-3 text-sm text-white/90">
                  <p>
                    <span className="block text-xs font-semibold tracking-wider text-white/70 uppercase">
                      Manufactured by
                    </span>
                    <span className="font-semibold text-white">{m.legalName}</span>
                    {m.address || m.city ? (
                      <span className="block">
                        {[m.address, m.city, m.state, m.pinCode].filter(Boolean).join(", ")}
                      </span>
                    ) : null}
                  </p>
                  {m.whoGmpCurrent ? (
                    <>
                      <p>
                        WHO-GMP certified site
                        {m.whoGmpIssuer ? `, certificate issued by ${m.whoGmpIssuer}` : ""}
                        {m.whoGmpValidUntil ? `, valid until ${formatPackDate(m.whoGmpValidUntil)}` : ""}.
                      </p>
                      <a
                        href={`/documents/gmp/${encodeURIComponent(m.id)}`}
                        target="_blank"
                        rel="noopener"
                        className="inline-flex w-full items-center justify-center rounded-xl bg-cta px-4 py-3 text-sm font-bold text-brand-800 shadow-sm hover:brightness-95"
                      >
                        View WHO-GMP certificate
                      </a>
                    </>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-white/90">Marketed by {p.marketedBy}.</p>
              )}
              <a
                href="#verify"
                className="inline-flex w-full items-center justify-center rounded-xl bg-cta px-4 py-3 text-sm font-bold text-brand-800 shadow-sm hover:brightness-95"
              >
                Verify your medicine
              </a>
            </section>

            <section className="space-y-2 rounded-2xl border border-line bg-white p-6 text-xs shadow-sm">
              <h2 className="text-[0.625rem] font-bold tracking-wider text-ink-soft uppercase">Marketed by</h2>
              <p className="text-sm font-bold text-ink">{p.marketedBy}</p>
              {site.registeredOffice ? <p className="leading-relaxed text-ink-soft">{site.registeredOffice}</p> : null}
            </section>

            {label.cautions.length > 0 ? (
              <section className="space-y-2 rounded-2xl border border-line bg-white p-6 text-xs shadow-sm">
                <h2 className="text-[0.625rem] font-bold tracking-wider text-ink-soft uppercase">
                  Prescription notice
                </h2>
                {label.cautions.map((c) => (
                  <p key={c} className="leading-relaxed text-ink">
                    {c}
                  </p>
                ))}
              </section>
            ) : null}
          </aside>
        </div>

        {related.length > 0 ? (
          <section aria-labelledby="more-title" className="border-t border-line pt-8">
            <h2 id="more-title" className="text-xl font-bold tracking-tight text-ink">
              More AUSPHARMA products
            </h2>
            <p className="mt-0.5 mb-6 text-xs text-ink-soft">
              Other medicines in {therapy ? therapy.name : "this range"}.
            </p>
            <ProductGrid items={related} accent={accent} compact />
          </section>
        ) : null}
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div>
      <dt className="block text-[0.625rem] font-bold tracking-wider text-ink-soft uppercase">{label}</dt>
      <dd className="mt-0.5 text-sm font-bold text-ink">{value}</dd>
    </div>
  );
}

function TabLink({ href, label }: { href: string; label: string }) {
  return (
    <li>
      <Link
        href={href}
        className="block rounded-sm border-b-2 border-transparent py-3 text-ink-soft hover:border-brand-600 hover:text-ink"
      >
        {label}
      </Link>
    </li>
  );
}

/** Static shell shown while the product streams in. */
export function ProductScanSkeleton() {
  return (
    <div className="bg-canvas" aria-busy="true" aria-live="polite">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 md:py-10 lg:px-8">
        <div className="h-72 animate-pulse rounded-2xl bg-white" />
        <div className="h-56 animate-pulse rounded-2xl bg-verify-50" />
        <span className="sr-only">Loading product details…</span>
      </div>
    </div>
  );
}
