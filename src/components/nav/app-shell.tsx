"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/copy";

const ITEMS = [
  { href: "/", label: NAV.home },
  { href: "/cards", label: NAV.cards },
  { href: "/transactions", label: NAV.transactions },
  { href: "/settings", label: NAV.settings },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname.startsWith(href);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <>
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            KartaHisob
          </Link>
          <nav className="hidden items-center gap-4 text-sm md:flex">
            {ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={
                  isActive(pathname, item.href)
                    ? "font-medium text-teal-800"
                    : "text-stone-700 hover:text-teal-800"
                }
              >
                {item.label}
              </Link>
            ))}
            <p className="text-stone-500">UZS</p>
          </nav>
          <p className="text-sm text-stone-500 md:hidden">UZS</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-36 md:pb-10">
        {children}
      </main>

      <Link
        href="/transactions?yangi=1"
        aria-label="Yangi amal"
        className="fixed right-4 bottom-20 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 text-3xl leading-none text-white shadow-lg hover:bg-teal-800 md:bottom-6"
      >
        +
      </Link>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <ul className="mx-auto grid max-w-6xl grid-cols-4">
          {ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex min-h-14 flex-col items-center justify-center text-xs ${
                    active ? "font-semibold text-teal-800" : "text-stone-600"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
