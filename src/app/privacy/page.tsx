import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "プライバシーポリシー | アーカイブ照会＆相場・真贋チェッカー",
  description:
    "デザイナーズ古着の購入判断ツール「アーカイブ照会＆相場・真贋チェッカー」のプライバシーポリシー。タグ画像はサーバーに保存しません。",
};

const sections: { heading: string; body: string[] }[] = [
  {
    heading: "1. 取得する情報",
    body: [
      "本サービスにアカウント登録はありません。氏名・メールアドレス等の個人情報の入力も求めません。",
      "解析のために送信されるのは、選択したブランド、品番、AD表記・代理店表記等の補足情報、任意で入力された現在の出品価格です。入力された出品価格は、価格判定の計算にのみ使い、保存しません。",
      "タグ画像OCRを利用する場合、アップロードされた画像が送信されます。画像に個人情報（氏名・住所・顔写真等）が写り込まないようご注意ください。",
    ],
  },
  {
    heading: "2. タグ画像とAIサービスの利用",
    body: [
      "タグ画像は、品番・AD表記等の文字を読み取るため、AIサービス（Google Gemini API）に送信されます。画像自体は本サービスのサーバーに保存しません。",
      "AI補足解説を利用する場合、解析結果（ブランド・品番・推定シーズン等）が同じくAIサービスに送信されることがあります。",
      "AIサービスの無料枠では、送信された内容がサービス改善のために利用されることがあります。詳しくはGoogleの利用規約・プライバシーポリシーをご確認ください。",
    ],
  },
  {
    heading: "3. キャッシュへの保存",
    body: [
      "同じ品番の解析を高速化しAIの利用を抑えるため、ブランド・品番・AD表記と、それに対応するAI補足解説・相場レンジの目安をキャッシュとして保存することがあります。ここに個人を特定する情報は含まれません。",
    ],
  },
  {
    heading: "4. Cookie・アクセス解析・広告",
    body: [
      "利用状況の把握のため、Cookieを使わない匿名のページビュー集計（日別・流入元の区分のみ）を行っています。1日の利用者数を推定するため、ブラウザ内に「本日訪問済み」の印だけを保存しますが、識別子を送信することはありません。個人を特定する情報や閲覧履歴は保存しません。",
      "広告配信は利用していません。画面内の広告枠はプレースホルダーです。将来、広告・アフィリエイトを導入する場合は、本ポリシーを更新して内容をお知らせします。",
    ],
  },
  {
    heading: "5. 外部サービス",
    body: [
      "本サービスは、ホスティング、データベース、AI処理のために外部サービスを利用します。各サービスでは、通信に伴う技術情報（IPアドレス等）が各事業者のポリシーに基づいて処理されることがあります。",
      "結果画面から移動する外部サイト（フリマ・リユース/ECサイト等）での情報の取り扱いは、各サイトのプライバシーポリシーに従います。",
    ],
  },
  {
    heading: "6. ポリシーの変更",
    body: [
      "本ポリシーは、必要に応じて変更することがあります。変更後の内容は、本ページに掲載した時点から効力を持ちます。",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-[560px] px-4 pb-12 pt-5">
      <p className="mb-4 mt-2 text-[13px]">
        <Link href="/" className="text-sub underline">
          ← トップへ戻る
        </Link>
      </p>
      <h1 className="mb-1 text-xl font-bold tracking-wide">
        プライバシーポリシー
      </h1>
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
        <Link href="/terms" className="underline">
          利用規約
        </Link>
      </p>
    </main>
  );
}
