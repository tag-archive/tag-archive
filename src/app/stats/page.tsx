import { cookies } from "next/headers";
import { getStats } from "@/lib/analytics";
import { STATS_COOKIE, statsCookieValue, statsPassword } from "@/lib/statsAuth";

export const dynamic = "force-dynamic";
export const metadata = { title: "アクセス数 | TAG ARCHIVE", robots: { index: false } };

export default async function StatsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const pw = statsPassword();
  const cookie = (await cookies()).get(STATS_COOKIE)?.value;
  const authorized = Boolean(pw && cookie && cookie === (await statsCookieValue(pw)));
  if (!authorized) {
    const { error } = await searchParams;
    return (
      <main className="mx-auto max-w-[560px] px-4 pb-12 pt-5">
        <h1 className="mb-6 text-xl font-bold tracking-wide">アクセス数</h1>
        {!pw ? (
          <p className="text-sm">パスワードが未設定です。CloudflareのRuntime secretsに STATS_PASSWORD を設定してください。</p>
        ) : (
          <form method="post" action="/api/stats-login">
            {error ? <p className="mb-3 text-sm">パスワードが違います。</p> : null}
            <label className="mb-2 block text-sm" htmlFor="password">パスワード</label>
            <input id="password" name="password" type="password" autoComplete="current-password"
              className="mb-4 w-full border border-neutral-300 px-3 py-2 text-sm" />
            <button type="submit" className="border border-neutral-900 px-4 py-2 text-sm font-bold">開く</button>
          </form>
        )}
      </main>
    );
  }
  const s = await getStats(14);
  return (
    <main className="mx-auto max-w-[560px] px-4 pb-12 pt-5">
      <h1 className="mb-1 text-xl font-bold tracking-wide">アクセス数</h1>
      <p className="mb-6 mt-0 text-[13px] text-sub">
        ページビュー（同一セッション内の再読み込みは除く・日本時間）。ユーザー数は同一ブラウザを1日1回と数える推定値です。
      </p>
      <p className="mb-1 text-sm">累計</p>
      <p className="mb-6 text-4xl font-bold">{s.total.toLocaleString()}</p>
      <p className="mb-1 text-sm">今日（{s.today.date}）ページビュー</p>
      <p className="mb-6 text-4xl font-bold">{s.today.pageviews.toLocaleString()}</p>
      <p className="mb-1 text-sm">今日のユーザー（推定）</p>
      <p className="mb-6 text-4xl font-bold">{s.today.uniques.toLocaleString()}</p>
      <h2 className="mb-2 text-[15px] font-bold">今日の流入元</h2>
      <ul className="mb-6 text-sm">
        {Object.entries(s.todayChannels).map(([c, n]) => (
          <li key={c} className="flex justify-between border-b border-neutral-200 py-1">
            <span>{c}</span><span>{n}</span>
          </li>
        ))}
      </ul>
      <h2 className="mb-2 text-[15px] font-bold">今日のファネル（解析→シェア／外部リンク）</h2>
      <ul className="mb-6 text-sm">
        {Object.entries(s.todayEvents).map(([e, n]) => (
          <li key={e} className="flex justify-between border-b border-neutral-200 py-1">
            <span>{e}</span><span>{n}</span>
          </li>
        ))}
      </ul>
      <h2 className="mb-2 text-[15px] font-bold">日別（直近14日）</h2>
      <ul className="text-sm">
        {s.daily.map((d) => (
          <li key={d.date} className="flex justify-between border-b border-neutral-200 py-1">
            <span>{d.date}</span><span>{d.pageviews} PV / {d.uniques} ユーザー</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
