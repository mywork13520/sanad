"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Icon, Logo } from "./icons";
import { ThemeToggle } from "./theme-toggle";
import { Avatar } from "./ui";
import { signOutAction } from "@/lib/actions/auth";

type Labels = Record<string, string>;

export function AppShell({
  locale,
  labels,
  user,
  children,
}: {
  locale: string;
  labels: Labels;
  user: { name: string; role: string; color: string };
  children: ReactNode;
}) {
  const pathname = usePathname() || `/${locale}`;
  const search = useSearchParams();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const base = `/${locale}`;
  const groups: { title: string; items: { key: string; href: string; icon: string; label: string }[] }[] = [
    {
      title: labels.navOverview,
      items: [{ key: "dashboard", href: base, icon: "dashboard", label: labels.navDashboard }],
    },
    {
      title: labels.navOperations,
      items: [
        { key: "work-orders", href: `${base}/work-orders`, icon: "workOrders", label: labels.navWorkOrders },
        { key: "maintenance", href: `${base}/maintenance`, icon: "maintenance", label: labels.navMaintenance },
        { key: "assets", href: `${base}/assets`, icon: "assets", label: labels.navAssets },
      ],
    },
    {
      title: labels.navDirectory,
      items: [
        { key: "customers", href: `${base}/customers`, icon: "customers", label: labels.navCustomers },
        { key: "team", href: `${base}/team`, icon: "team", label: labels.navTeam },
        { key: "inventory", href: `${base}/inventory`, icon: "inventory", label: labels.navInventory },
      ],
    },
    {
      title: labels.navInsight,
      items: [
        { key: "reports", href: `${base}/reports`, icon: "reports", label: labels.navReports },
        { key: "settings", href: `${base}/settings`, icon: "settings", label: labels.navSettings },
      ],
    },
  ];

  const isActive = (href: string) =>
    href === base ? pathname === base || pathname === `${base}/` : pathname.startsWith(href);

  const activeItem = groups.flatMap((g) => g.items).find((i) => isActive(i.href));
  const otherLocale = locale === "ar" ? "en" : "ar";
  const switched = pathname.replace(/^\/(en|ar)/, `/${otherLocale}`) + (search?.toString() ? `?${search.toString()}` : "");

  const nav = (
    <div className="flex h-full flex-col">
      <Link href={base} className="flex items-center gap-2.5 px-5 pb-5 pt-5">
        <Logo />
        <span className="min-w-0">
          <span className="block text-[15px] font-semibold leading-tight tracking-tight">{labels.appName}</span>
          <span className="block truncate text-[11px] text-muted-foreground">{labels.appTagline}</span>
        </span>
      </Link>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="px-2 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground/80">
              {group.title}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(item.href);
                return (
                  <li key={item.key}>
                    <Link
                      href={item.href}
                      className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] transition-colors ${
                        active
                          ? "bg-accent font-medium text-accent-foreground"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <Icon name={item.icon} size={17} className={active ? "opacity-100" : "opacity-70"} />
                      <span className="truncate">{item.label}</span>
                      {active ? <span className="ms-auto size-1.5 rounded-full bg-current opacity-60" /> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t p-3">
        <div className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5">
          <Avatar name={user.name} color={user.color} size={32} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium leading-tight">{user.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">{user.role}</p>
          </div>
          <form action={signOutAction}>
            <input type="hidden" name="locale" value={locale} />
            <button
              type="submit"
              className="btn-ghost btn-sm text-muted-foreground hover:text-foreground"
              title={labels.navLogout}
              aria-label={labels.navLogout}
            >
              <Icon name="logout" size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-60 border-e bg-sidebar lg:block">{nav}</aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="close"
            className="absolute inset-0 animate-fade-in bg-black/40"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 start-0 w-[17rem] animate-fade-in border-e bg-sidebar shadow-xl">
            {nav}
          </aside>
        </div>
      ) : null}

      <div className="lg:ps-60">
        <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
          <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-2 px-4 sm:px-6">
            <button
              type="button"
              className="btn-ghost btn-sm lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="menu"
            >
              <Icon name="menu" size={18} />
            </button>

            <p className="hidden truncate text-sm font-medium text-muted-foreground sm:block">
              {activeItem?.label ?? labels.appName}
            </p>

            <form action={`${base}/work-orders`} className="relative ms-auto w-full max-w-xs">
              <Icon
                name="search"
                size={15}
                className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                name="q"
                placeholder={labels.searchPlaceholder}
                className="field h-8 ps-8 text-[13px]"
                aria-label={labels.search}
              />
            </form>

            <div className="ms-1 flex items-center gap-0.5">
              <Link
                href={switched}
                className="btn-ghost btn-sm gap-1.5 border border-transparent text-[12.5px] font-medium hover:border-border"
                title={labels.language}
              >
                <Icon name="globe" size={16} />
                {otherLocale === "ar" ? "ع" : "EN"}
              </Link>
              <ThemeToggle labelLight={labels.themeLight} labelDark={labels.themeDark} />
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
