"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Second header row: therapy areas, with the current area highlighted. */
type Area = { slug: string; name: string };

/** Reads the current path; must sit inside a Suspense boundary (the fallback is the same nav with no highlight). */
export function TherapyNav({ areas }: { areas: Area[] }) {
  return <TherapyNavView areas={areas} pathname={usePathname()} />;
}

export function TherapyNavView({ areas, pathname }: { areas: Area[]; pathname: string | null }) {
  return (
    <nav
      aria-label="Therapy areas"
      className="border-t border-white/20 bg-linear-to-r from-brand-800 to-brand-600 text-white"
    >
      <ul className="mx-auto flex max-w-7xl items-center gap-5 overflow-x-auto px-4 py-2 text-sm whitespace-nowrap sm:gap-7 sm:px-6 lg:justify-center lg:gap-8 lg:px-8">
        {areas.map((t) => {
          const href = `/therapy/${t.slug}`;
          const current = pathname === href;
          return (
            <li key={t.slug} className="shrink-0">
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={`inline-block rounded-sm border-b-2 py-2 hover:border-mint ${
                  current ? "border-mint font-bold" : "border-transparent font-medium"
                }`}
              >
                {t.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
