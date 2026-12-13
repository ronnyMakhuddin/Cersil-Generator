"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Feather, Settings2 } from "lucide-react";
import type { ReactNode } from "react";

const NAV = [
  { href: "/", label: "Pustaka", icon: BookOpen },
  { href: "/baru", label: "Novel Baru", icon: Feather },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings2 },
];

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <div className="min-h-dvh pb-20 md:pb-0">
      <header className="sticky top-0 z-30 border-b-[1.5px] border-ink bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
          <Link href="/" className="flex items-center gap-3">
            <span className="seal" aria-hidden title="ꦕ (ca) - aksara Jawa">ꦕ</span>
            <span className="leading-tight">
              <span className="block font-display text-2xl font-bold tracking-tight">Cersil Generator</span>
              <span className="block text-[11px] font-semibold uppercase tracking-[.18em] text-muted">Penempa Cerita Silat</span>
            </span>
          </Link>
          <nav className="ml-auto hidden gap-1 md:flex">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={`btn-ghost ${active(href) ? "bg-ink text-surface hover:bg-ink" : ""}`}
              >
                <Icon size={16} /> {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 md:py-10">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t-[1.5px] border-ink bg-surface md:hidden">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${active(href) ? "text-seal" : "text-muted"}`}>
            <Icon size={20} /> {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
