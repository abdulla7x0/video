import type { ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(139,92,246,0.22),transparent_70%)]"
      />
      <BrandLogo className="mb-8" subtitle="Creator Account" />
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
