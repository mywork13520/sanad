import { redirect } from "next/navigation";
import Link from "next/link";
import { Icon, Logo } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import { signInAction } from "@/lib/actions/auth";
import { getSession } from "@/lib/auth";
import { isLocale, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

const DEMO = [
  { email: "admin@sanad.app", roleKey: "auth.roleAdmin", name: "Omar Salah" },
  { email: "mona@sanad.app", roleKey: "auth.roleDispatcher", name: "Mona Adel" },
  { email: "karim@sanad.app", roleKey: "auth.roleTech", name: "Karim Fathy" },
];

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { locale: raw } = await params;
  const { error } = await searchParams;
  if (!isLocale(raw)) redirect("/en");
  const locale = raw;
  const session = await getSession();
  if (session) redirect(`/${locale}`);
  const d = t(locale);
  const other = locale === "ar" ? "en" : "ar";

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden border-e bg-card p-10 lg:flex">
        <div className="flex items-center gap-2.5">
          <Logo size={38} />
          <span>
            <span className="block text-[17px] font-semibold leading-tight">{d("app.name")}</span>
            <span className="block text-xs text-muted-foreground">{d("app.tagline")}</span>
          </span>
        </div>

        <div className="max-w-md">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">
            {locale === "ar" ? "كل أمر شغل، من البلاغ حتى التوقيع." : "Every job, from call to sign-off."}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {locale === "ar"
              ? "جدولة، إسناد، قطع غيار، اتفاقيات خدمة وتقارير — في مساحة عمل واحدة للفريق والميدان."
              : "Dispatch, assignments, spare parts, service levels and reports — one workspace for the office and the field."}
          </p>
          <ul className="mt-7 space-y-3 text-sm">
            {[
              locale === "ar" ? "أوامر شغل بخطوات وقائمة فحص" : "Work orders with checklists and parts",
              locale === "ar" ? "صيانة وقائية تولّد الأوامر تلقائيًا" : "Preventive maintenance that generates jobs",
              locale === "ar" ? "اتفاقيات خدمة ومؤقتات تأخير" : "Service levels with live timers",
            ].map((line) => (
              <li key={line} className="flex items-center gap-2.5 text-muted-foreground">
                <span className="grid size-5 place-items-center rounded-full bg-primary/10 text-primary">
                  <Icon name="check" size={12} />
                </span>
                {line}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-muted-foreground">{d("auth.footer")}</p>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm animate-fade-up">
          <div className="mb-7 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2">
              <Logo />
              <span className="text-[15px] font-semibold">{d("app.name")}</span>
            </div>
            <Link href={`/${other}/login`} className="btn-ghost btn-sm text-xs">
              {other === "ar" ? "العربية" : "English"}
            </Link>
          </div>

          <h1 className="text-xl font-semibold tracking-tight">{d("auth.title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{d("auth.subtitle")}</p>

          <form action={signInAction} className="mt-6 space-y-3">
            <input type="hidden" name="locale" value={locale} />
            <div>
              <label className="label mb-1.5 block" htmlFor="email">
                {d("auth.email")}
              </label>
              <input id="email" name="email" type="email" required defaultValue="admin@sanad.app" className="field" />
            </div>
            <div>
              <label className="label mb-1.5 block" htmlFor="password">
                {d("auth.password")}
              </label>
              <input id="password" name="password" type="password" required defaultValue="Sanad1234" className="field" />
            </div>
            {error ? (
              <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[13px] text-rose-700 dark:text-rose-300">
                {d("auth.invalid")}
              </p>
            ) : null}
            <SubmitButton label={d("auth.signIn")} pendingLabel={d("auth.signingIn")} />
          </form>

          <div className="mt-7 rounded-xl border bg-card p-4">
            <p className="text-[13px] font-medium">{d("auth.demoTitle")}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{d("auth.demoHint")}</p>
            <ul className="mt-3 space-y-1.5 text-[12.5px]">
              {DEMO.map((acc) => (
                <li key={acc.email} className="flex items-center justify-between gap-2 text-muted-foreground">
                  <span className="font-medium text-foreground">{d(acc.roleKey)}</span>
                  <code className="rounded bg-muted px-1.5 py-0.5 text-[11.5px]">{acc.email}</code>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11.5px] text-muted-foreground">
              {d("st.password")}: <code className="rounded bg-muted px-1.5 py-0.5">Sanad1234</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
