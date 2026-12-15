import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Staff sign-in",
  robots: { index: false, follow: false },
};

/** Sign-in screen: full-page card, no site or admin chrome. Clerk runs only here and under /admin. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider signInUrl="/admin/sign-in" signInFallbackRedirectUrl="/admin">
      <main className="flex min-h-dvh flex-1 items-center justify-center bg-canvas px-3 py-6 sm:px-6">{children}</main>
    </ClerkProvider>
  );
}
