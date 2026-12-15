"use client";

import Link from "next/link";
import { type ReactNode, useId, useState } from "react";
import { TherapyIcon } from "@/components/site/TherapyIcon";
import type { TherapySlug } from "@/lib/therapies";

export interface CategoryPanel {
  slug: TherapySlug;
  name: string;
  /** Therapy colour (text-safe on white). */
  accent: string;
  count: number;
  /** Server-rendered product cards for this area. */
  content: ReactNode;
}

/** Home "Browse by therapy area": category list on the left, the chosen area's products on the right. */
export function CategoryBrowser({ panels }: { panels: CategoryPanel[] }) {
  const uid = useId();
  const [current, setCurrent] = useState(panels[0]?.slug);
  return (
    <div className="flex flex-col items-start gap-5 md:flex-row md:gap-7">
      <div
        role="group"
        aria-label="Therapy areas"
        className="flex w-full shrink-0 gap-2 overflow-x-auto pb-2 md:w-60 md:flex-col md:overflow-visible md:pb-0 lg:w-70"
      >
        {panels.map((p) => {
          const on = p.slug === current;
          return (
            <button
              key={p.slug}
              type="button"
              aria-pressed={on}
              aria-controls={`${uid}-${p.slug}`}
              onClick={() => setCurrent(p.slug)}
              className={`flex h-11 shrink-0 items-center justify-between gap-3 rounded-lg px-3.5 text-left text-sm font-semibold whitespace-nowrap md:h-12 md:w-full md:shrink md:px-4 ${
                on ? "bg-brand-600 text-white shadow-sm" : "border border-line bg-white text-ink hover:bg-brand-50"
              }`}
            >
              <span className="flex items-center gap-3">
                <TherapyIcon slug={p.slug} className="size-5" />
                {p.name}
              </span>
              <span aria-hidden="true">›</span>
            </button>
          );
        })}
      </div>
      <div className="min-w-0 w-full flex-1 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6 lg:p-8">
        {panels.map((p) => (
          <div key={p.slug} id={`${uid}-${p.slug}`} hidden={p.slug !== current}>
            <h3 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">{p.name}</h3>
            <p className="mt-1 text-sm text-ink-soft">Browse the AUSPHARMA {p.name} range.</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line text-sm">
              <span className="-mb-px border-b-2 pb-2 font-bold" style={{ color: p.accent, borderColor: p.accent }}>
                Products in this category
              </span>
              <span className="pb-2 text-ink-soft">
                {p.count} {p.count === 1 ? "product" : "products"}
              </span>
            </div>
            <div className="mt-5 max-w-3xl">{p.content}</div>
            <Link
              href={`/therapy/${p.slug}`}
              className="mt-6 inline-flex items-center gap-1 rounded-sm text-sm font-semibold hover:opacity-85"
              style={{ color: p.accent }}
            >
              View all {p.name} products ›
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
