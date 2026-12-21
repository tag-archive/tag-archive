import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "利用規約 | アーカイブ照会＆相場・真贋チェッカー",
  description:
    "デザイナーズ古着の購入判断ツール「アーカイブ照会＆相場・真贋チェッカー」の利用規約。非公式ツールであり、真贋の保証・鑑定ではありません。",
};

const sections: { heading: string; body: string[] }[] = [
  {
    heading: "1. 本サービスについて",
    body: [
      "本サービスは、デザイナーズ古着の品番・タグ表記から年代・シーズン・ラインを推定し、タグ表記の整合性と相場の目安を表示する、個人運営の非公式ツールです。",
      "本サービスは、各ブランドおよびその運営会社とは一切関係がありません。ブランド名・ライン名は、対象を特定するための表示としてのみ使用しています。",
    ],
  },
  {
    heading: "2. 判定結果の位置づけ",
    body: [
      "表示される年代・シーズン・ラインの推定は、公式に公開された情報ではなく、実物の確認に基づく二次情報によるものです。例外的な品番や表記では、判定が外れることがあります。",
      "「整合性チェック」は、品番とタグ表記の組み合わせに矛盾がないかを確認する一次チェックであり、真贋の保証や鑑定ではありません。整合性に問題がないと表示されても、本物であることを意味しません。",
      "相場レンジと価格判定（割安・適正・高値）はカテゴリ別の目安です。実際の取引価格はサイズ・状態・色・シーズン需要などで大きく変わります。",
      "購入・販売の最終判断は、実物の素材・縫製・タグの印刷等も含め、利用者ご自身の責任で行ってください。",
    ],
  },
  {
    heading: "3. 外部リンクについて",
    body: [
      "結果画面の横断検索リンクは、各二次流通・ECサイトの検索結果ページへのリンクです。リンク先の商品・価格・取引条件について、本サービスは関与せず、保証もしません。",
      "リンク先サイトの利用にあたっては、各サイトの規約に従ってください。",
    ],
  },
  {
    heading: "4. 禁止事項",
    body: [
      "本サービスへの過度な負荷をかける行為、自動化ツール等による大量アクセス、解析結果を真贋鑑定であるかのように表示・販売する行為、その他法令や公序良俗に反する行為を禁止します。",
    ],
  },
  {
    heading: "5. サービスの変更・停止",
    body: [
      "本サービスは、予告なく内容の変更、一時停止、終了を行うことがあります。判定ロジックやマスタデータも、精度改善のため随時更新されます。",
    ],
  },
  {
    heading: "6. 免責",
    body: [
      "本サービスの利用により生じた損害について、法令で認められる範囲で、運営者は責任を負いません。ただし、運営者に故意または重過失がある場合を除きます。",
    ],
  },
  {
    heading: "7. 規約の変更",
    body: [
      "本規約は、必要に応じて変更することがあります。変更後の規約は、本ページに掲載した時点から効力を持ちます。",
    ],
  },
];

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-[560px] px-4 pb-12 pt-5">
      <p className="mb-4 mt-2 text-[13px]">
        <Link href="/" className="text-sub underline">
          ← トップへ戻る
        </Link>
      </p>
      <h1 className="mb-1 text-xl font-bold tracking-wide">利用規約</h1>
      <p className="mb-6 mt-0 text-[13px] text-sub">2026年12月15日 制定</p>
      {sections.map((s) => (
        <section key={s.heading} className="mb-5">
          <h2 className="mb-2 text-[15px] font-bold">{s.heading}</h2>
          {s.body.map((p) => (
            <p key={p} className="mb-2 text-sm leading-relaxed">
              {p}
            </p>
          ))}
        </section>
      ))}
      <p className="mt-8 text-xs text-sub">
        <Link href="/privacy" className="underline">
          プライバシーポリシー
        </Link>
      </p>
    </main>
  );
}
