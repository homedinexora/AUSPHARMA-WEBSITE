import { SignIn } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import { site } from "@/lib/site";

/** Staff sign-in. Access is limited to AUSPHARMA staff on the ADMIN_USERS allow-list (lib/admin/auth.ts). */
export default function AdminSignIn() {
  return (
    <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-line bg-surface p-2 shadow-xl sm:p-3 lg:grid-cols-12">
      {/* Brand panel */}
      <div className="relative hidden min-h-[30rem] flex-col justify-between overflow-hidden rounded-2xl bg-linear-to-br from-hero-from via-brand-800 to-brand-600 p-7 text-white lg:col-span-5 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 size-56 rounded-full bg-hero-orb opacity-25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-16 size-64 rounded-full bg-mint opacity-20 blur-3xl"
        />
        <div className="relative z-10 flex items-center justify-between gap-3">
          <Link href="/" aria-label={`${site.brandName} home`} className="rounded-sm hover:opacity-90">
            <Logo className="h-5 w-auto" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3.5 py-1.5 text-xs font-medium whitespace-nowrap text-white hover:bg-white/25"
          >
            Back to website <span aria-hidden="true">→</span>
          </Link>
        </div>
        <p className="relative z-10 text-2xl leading-snug font-semibold tracking-tight">{site.strapline}</p>
      </div>

      {/* Form */}
      <div className="flex flex-col justify-center px-3 py-6 sm:px-8 lg:col-span-7 lg:px-10">
        <div className="mx-auto w-full max-w-sm space-y-5">
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <Link href="/" aria-label={`${site.brandName} home`} className="rounded-sm">
              <Logo tone="dark" className="h-4 w-auto" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-3 py-1 text-xs font-medium whitespace-nowrap text-brand-800 hover:bg-brand-100"
            >
              Back to website <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Staff sign-in</h1>
            <p className="text-sm text-ink-soft">
              Sign in to manage pack data and Certificates of Analysis. Access is limited to {site.brandName} staff.
            </p>
          </div>
          <Suspense fallback={<p className="text-sm text-ink-soft">Loading sign-in…</p>}>
            <SignIn
              path="/admin/sign-in"
              fallbackRedirectUrl="/admin"
              appearance={{
                variables: {
                  colorPrimary: "var(--color-brand-600)",
                  colorForeground: "var(--color-ink)",
                  colorMutedForeground: "var(--color-ink-soft)",
                  fontFamily: "var(--font-sans)",
                  borderRadius: "0.5rem",
                },
                elements: {
                  rootBox: "w-full",
                  cardBox: "w-full shadow-none border-0",
                  card: "w-full bg-transparent p-0 shadow-none border-0",
                  header: "hidden",
                },
              }}
            />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
