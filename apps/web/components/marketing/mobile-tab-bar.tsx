"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Film, FolderKanban, LayoutGrid, User } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/skills", label: "Skills", icon: LayoutGrid },
  { href: "/dashboard/create", label: "Create", icon: Film },
  { href: "/dashboard/projects", label: "Projects", icon: FolderKanban },
  { href: "/dashboard", label: "Account", icon: User },
] as const;

export function MobileTabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background/90 backdrop-blur-xl md:hidden"
    >
      <div className="grid h-16 grid-cols-4">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
