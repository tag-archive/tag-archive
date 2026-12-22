/**
 * TAG ARCHIVE ショールック・リンクカード用データ（Phase 1）
 * 既存143件は静的版 ~/workspace/archive-checker/show-look-data.js から生成。
 * 2026-12-22追加分は末尾のVOGUE_SEASON_TABLE（圧縮表）から展開する。
 * 方針: 画像なし。AI生成イメージ絶対禁止。ショー写真の転載・ホットリンク禁止。
 * リンクは実在確認済みURLのみ（verifiedAt必須）。詳細は SHOW_LOOK.md。
 */
import type { AnalyzeResponse, BrandId } from "@/types/archive";

export interface ShowLookLink {
  label: string;
  url: string;
  verifiedAt: string;
  verifyNote?: string;
}

export interface ShowLookEntry {
  brandId: BrandId;
  season: string; // YYYYSS / YYYYAW
  category: "ready-to-wear" | "menswear";
  lineLabel: string;
  description: string | null;
  links: ShowLookLink[];
}

const CURATED_SHOW_LOOK_ENTRIES: ShowLookEntry[] = [
  {
    "brandId": "cdg",
    "season": "1992SS",
    "category": "ready-to-wear",
    "lineLabel": "COMME des GARÇONS",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-1992-ready-to-wear/comme-des-garcons",
        "verifiedAt": "2026-12-17",
        "verifyNote": "学術論文の引用文献に実URLとして記載（2019年アクセス記録）"
      }
    ]
  },
  {
    "brandId": "cdg",
    "season": "1992AW",
    "category": "ready-to-wear",
    "lineLabel": "COMME des GARÇONS",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-1992-ready-to-wear/comme-des-garcons",
        "verifiedAt": "2026-12-17",
        "verifyNote": "学術論文の引用文献に実URLとして記載（2019年アクセス記録）"
      }
    ]
  },
  {
    "brandId": "cdg",
    "season": "1995SS",
    "category": "ready-to-wear",
    "lineLabel": "COMME des GARÇONS",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-1995-ready-to-wear/comme-des-garcons",
        "verifiedAt": "2026-12-17",
        "verifyNote": "学術論文の引用文献に実URLとして記載（2019年アクセス記録）"
      }
    ]
  },
  {
    "brandId": "cdg",
    "season": "1995AW",
    "category": "ready-to-wear",
    "lineLabel": "COMME des GARÇONS",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-1995-ready-to-wear/comme-des-garcons",
        "verifiedAt": "2026-12-17",
        "verifyNote": "学術論文の引用文献に実URLとして記載（2019年アクセス記録）"
      }
    ]
  },
  {
    "brandId": "cdg",
    "season": "1997SS",
    "category": "ready-to-wear",
    "lineLabel": "COMME des GARÇONS",
    "description": "「Body Meets Dress, Dress Meets Body」と呼ばれる、身体に沿わない膨らみのあるシルエットで知られるシーズン。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-1997-ready-to-wear/comme-des-garcons",
        "verifiedAt": "2026-12-17",
        "verifyNote": "学術論文・ブログの引用に実URLとして記載"
      }
    ]
  },
  {
    "brandId": "cdg",
    "season": "2013AW",
    "category": "ready-to-wear",
    "lineLabel": "COMME des GARÇONS",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2013-ready-to-wear/comme-des-garcons",
        "verifiedAt": "2026-12-17",
        "verifyNote": "学術論文の画像出典として実URL記載"
      }
    ]
  },
  {
    "brandId": "cdg",
    "season": "2019AW",
    "category": "ready-to-wear",
    "lineLabel": "COMME des GARÇONS",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2019-ready-to-wear/comme-des-garcons",
        "verifiedAt": "2026-12-17",
        "verifyNote": "Vogue記事PDF内に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "margiela",
    "season": "1995SS",
    "category": "ready-to-wear",
    "lineLabel": "Maison Martin Margiela",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-1995-ready-to-wear/maison-martin-margiela",
        "verifiedAt": "2026-12-17",
        "verifyNote": "学術論文の引用文献に実URLとして記載（2019年アクセス記録）"
      }
    ]
  },
  {
    "brandId": "cdg",
    "season": "2007AW",
    "category": "ready-to-wear",
    "lineLabel": "COMME des GARÇONS",
    "description": "コレクション名は「Curiosity」。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2007-ready-to-wear/comme-des-garcons",
        "verifiedAt": "2026-12-17",
        "verifyNote": "Powerhouse Collection収蔵品ページの参考文献に実URL"
      }
    ]
  },
  {
    "brandId": "cdg",
    "season": "2011SS",
    "category": "ready-to-wear",
    "lineLabel": "COMME des GARÇONS",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2011-ready-to-wear/comme-des-garcons",
        "verifiedAt": "2026-12-17",
        "verifyNote": "学位論文の図版出典にslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "cdg",
    "season": "2012SS",
    "category": "ready-to-wear",
    "lineLabel": "COMME des GARÇONS",
    "description": "コレクション名は「White Drama」。白を基調としたシーズン。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2012-ready-to-wear/comme-des-garcons",
        "verifiedAt": "2026-12-17",
        "verifyNote": "Boston University visual essay引用にslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "cdg",
    "season": "2012AW",
    "category": "ready-to-wear",
    "lineLabel": "COMME des GARÇONS",
    "description": "コレクション名は「Two Dimensions」。紙人形のように平らにカットされた服で知られる。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2012-ready-to-wear/comme-des-garcons",
        "verifiedAt": "2026-12-17",
        "verifyNote": "Parodi Costume Collection記事の参考文献に実URL"
      }
    ]
  },
  {
    "brandId": "cdg",
    "season": "2018SS",
    "category": "ready-to-wear",
    "lineLabel": "COMME des GARÇONS",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2018-ready-to-wear/comme-des-garcons",
        "verifiedAt": "2026-12-17",
        "verifyNote": "ポートフォリオの参考文献に実URL"
      }
    ]
  },
  {
    "brandId": "cdg",
    "season": "2018AW",
    "category": "ready-to-wear",
    "lineLabel": "COMME des GARÇONS",
    "description": "Susan Sontag「Notes on Camp」（1964）に着想した、キャンプの探求がテーマ。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2018-ready-to-wear/comme-des-garcons",
        "verifiedAt": "2026-12-17",
        "verifyNote": "学位論文の図版出典にslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "cdg",
    "season": "2021AW",
    "category": "ready-to-wear",
    "lineLabel": "COMME des GARÇONS",
    "description": "黒と白のモノクロームで構成されたシーズン。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2021-ready-to-wear/comme-des-garcons",
        "verifiedAt": "2026-12-17",
        "verifyNote": "ブログがVogue評引用の出典として実URL掲載"
      }
    ]
  },
  {
    "brandId": "cdg",
    "season": "2025AW",
    "category": "ready-to-wear",
    "lineLabel": "COMME des GARÇONS",
    "description": "コレクション名は「Smaller is Stronger」。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2025-ready-to-wear/comme-des-garcons",
        "verifiedAt": "2026-12-17",
        "verifyNote": "Substack論考の参考文献にslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "margiela",
    "season": "1993SS",
    "category": "ready-to-wear",
    "lineLabel": "Maison Martin Margiela",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-1993-ready-to-wear/maison-martin-margiela",
        "verifiedAt": "2026-12-17",
        "verifyNote": "CUNY学生ポートフォリオPDF Image Sourcesにslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "margiela",
    "season": "1996AW",
    "category": "ready-to-wear",
    "lineLabel": "Maison Martin Margiela",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-1996-ready-to-wear/maison-martin-margiela",
        "verifiedAt": "2026-12-17",
        "verifyNote": "CUNY学生ポートフォリオPDF Image Sourcesにslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "margiela",
    "season": "1997AW",
    "category": "ready-to-wear",
    "lineLabel": "Maison Martin Margiela",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-1997-ready-to-wear/maison-martin-margiela",
        "verifiedAt": "2026-12-17",
        "verifyNote": "CUNY学生ポートフォリオPDF Image Sourcesにslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "margiela",
    "season": "1999SS",
    "category": "ready-to-wear",
    "lineLabel": "Maison Martin Margiela",
    "description": "ブランド10周年の回顧的なコレクションと評されたシーズン。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-1999-ready-to-wear/maison-martin-margiela",
        "verifiedAt": "2026-12-17",
        "verifyNote": "CUNY学生ポートフォリオPDF Image Sourcesにslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "margiela",
    "season": "2000SS",
    "category": "ready-to-wear",
    "lineLabel": "Maison Martin Margiela",
    "description": "「Oversize」コレクション。トレンチやシャツ等の定番を過大な比率に拡大したシーズン。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2000-ready-to-wear/maison-martin-margiela",
        "verifiedAt": "2026-12-17",
        "verifyNote": "CUNY学生ポートフォリオPDF Image Sourcesにslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "margiela",
    "season": "2001SS",
    "category": "ready-to-wear",
    "lineLabel": "Maison Martin Margiela",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2001-ready-to-wear/maison-martin-margiela",
        "verifiedAt": "2026-12-17",
        "verifyNote": "CUNY学生ポートフォリオPDF Image Sourcesにslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "margiela",
    "season": "2006SS",
    "category": "ready-to-wear",
    "lineLabel": "Maison Martin Margiela",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2006-ready-to-wear/maison-martin-margiela",
        "verifiedAt": "2026-12-17",
        "verifyNote": "CUNY学生ポートフォリオPDF Image Sourcesにslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "margiela",
    "season": "2006AW",
    "category": "ready-to-wear",
    "lineLabel": "Maison Martin Margiela",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2006-ready-to-wear/maison-martin-margiela",
        "verifiedAt": "2026-12-17",
        "verifyNote": "CUNY学生ポートフォリオPDF Image Sourcesにslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "margiela",
    "season": "2008AW",
    "category": "ready-to-wear",
    "lineLabel": "Maison Martin Margiela",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2008-ready-to-wear/maison-martin-margiela",
        "verifiedAt": "2026-12-17",
        "verifyNote": "CUNY学生ポートフォリオPDF Image Sourcesにslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "margiela",
    "season": "2009SS",
    "category": "ready-to-wear",
    "lineLabel": "Maison Martin Margiela",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2009-ready-to-wear/maison-martin-margiela",
        "verifiedAt": "2026-12-17",
        "verifyNote": "CUNY学生ポートフォリオPDF Image Sourcesにslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "margiela",
    "season": "2011SS",
    "category": "ready-to-wear",
    "lineLabel": "Maison Martin Margiela",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2011-ready-to-wear/maison-martin-margiela",
        "verifiedAt": "2026-12-17",
        "verifyNote": "CUNY学生ポートフォリオPDF Image Sourcesにslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "margiela",
    "season": "2017AW",
    "category": "ready-to-wear",
    "lineLabel": "Maison Margiela",
    "description": "John Galliano期。切り抜きや重ね着の手法を用いたシーズン。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2017-ready-to-wear/maison-martin-margiela",
        "verifiedAt": "2026-12-17",
        "verifyNote": "Magazine Contemporary Culture再掲記事末尾に実URL"
      }
    ]
  },
  {
    "brandId": "margiela",
    "season": "2020AW",
    "category": "ready-to-wear",
    "lineLabel": "Maison Margiela",
    "description": "Galliano期。ヴィンテージ品をアップサイクルした一点物ライン「Recicla」が導入されたシーズン。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2020-ready-to-wear/maison-martin-margiela",
        "verifiedAt": "2026-12-17",
        "verifyNote": "CUNY学生ポートフォリオPDF Image Sourcesにslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "undercover",
    "season": "2004SS",
    "category": "ready-to-wear",
    "lineLabel": "UNDERCOVER",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2004-ready-to-wear/undercover",
        "verifiedAt": "2026-12-17",
        "verifyNote": "引用資料の写真出典URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "undercover",
    "season": "2024SS",
    "category": "ready-to-wear",
    "lineLabel": "UNDERCOVER",
    "description": "コレクション名は「Deep Mist」。フィナーレの、蝶や花を閉じ込めたテラリウムドレスで知られるシーズン。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2024-ready-to-wear/undercover",
        "verifiedAt": "2026-12-17",
        "verifyNote": "参考文献リストにVogue Runway実URLとして記載"
      }
    ]
  },
  {
    "brandId": "kolor",
    "season": "2016AW",
    "category": "menswear",
    "lineLabel": "kolor",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/kolor-menswear-fall-winter-2016-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "kolor",
    "season": "2023SS",
    "category": "menswear",
    "lineLabel": "kolor",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/kolor-menswear-spring-summer-2023-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "kolor",
    "season": "2024AW",
    "category": "menswear",
    "lineLabel": "kolor",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/kolor-menswear-fall-winter-2024-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "rick",
    "season": "2018AW",
    "category": "menswear",
    "lineLabel": "Rick Owens",
    "description": "コレクション名は「Sisyphus」。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2018-menswear/rick-owens",
        "verifiedAt": "2026-12-17",
        "verifyNote": "学術発表PDF参考文献に実URL"
      }
    ]
  },
  {
    "brandId": "rick",
    "season": "2025SS",
    "category": "ready-to-wear",
    "lineLabel": "Rick Owens",
    "description": "コレクション名は「Hollywood」。パリのファッションスクール学生ら約200人がランウェイを歩いたシーズン。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2025-ready-to-wear/rick-owens",
        "verifiedAt": "2026-12-17",
        "verifyNote": "Substack記事本文に実URLとして掲載"
      }
    ]
  },
  {
    "brandId": "rick",
    "season": "2026AW",
    "category": "menswear",
    "lineLabel": "Rick Owens",
    "description": "コレクション名は「TOWER」。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/rick-owens-menswear-fall-winter-2026-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "rick",
    "season": "2026AW",
    "category": "ready-to-wear",
    "lineLabel": "Rick Owens",
    "description": "コレクション名は「TOWER」。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/rick-owens-ready-to-wear-fall-winter-2026-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "rick",
    "season": "2025AW",
    "category": "menswear",
    "lineLabel": "Rick Owens",
    "description": "コレクション名は「Concordians」。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/rick-owens-menswear-fall-winter-2025-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "rick",
    "season": "2024AW",
    "category": "menswear",
    "lineLabel": "Rick Owens",
    "description": "コレクション名は「Porterville」（故郷名）。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/rick-owens-menswear-fall-winter-2024-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "rick",
    "season": "2024AW",
    "category": "ready-to-wear",
    "lineLabel": "Rick Owens",
    "description": "コレクション名は「Porterville」。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/rick-owens-ready-to-wear-fall-winter-2024-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "rick",
    "season": "2024SS",
    "category": "ready-to-wear",
    "lineLabel": "Rick Owens",
    "description": "コレクション名は「Lido」。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/rick-owens-ready-to-wear-spring-summer-2024-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "rick",
    "season": "2023AW",
    "category": "ready-to-wear",
    "lineLabel": "Rick Owens",
    "description": "コレクション名は「Luxor」。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/rick-owens-ready-to-wear-fall-winter-2023-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "rick",
    "season": "2022AW",
    "category": "ready-to-wear",
    "lineLabel": "Rick Owens",
    "description": "コレクション名は「Strobe」。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/rick-owens-ready-to-wear-fall-winter-2022-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "rick",
    "season": "2022SS",
    "category": "menswear",
    "lineLabel": "Rick Owens",
    "description": "コレクション名は「Fogachine」。ヴェネツィアLidoでのビーチショー。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/rick-owens-menswear-spring-summer-2022-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "rick",
    "season": "2022SS",
    "category": "ready-to-wear",
    "lineLabel": "Rick Owens",
    "description": "コレクション名は「Fogachine」。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/rick-owens-ready-to-wear-spring-summer-2022-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "rick",
    "season": "2020AW",
    "category": "menswear",
    "lineLabel": "Rick Owens",
    "description": "コレクション名は「Performa」。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/rick-owens-menswear-fall-winter-2020-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "rick",
    "season": "2020AW",
    "category": "ready-to-wear",
    "lineLabel": "Rick Owens",
    "description": "コレクション名は「Performa」。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/rick-owens-ready-to-wear-fall-winter-2020-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "rick",
    "season": "2014SS",
    "category": "ready-to-wear",
    "lineLabel": "Rick Owens",
    "description": "コレクション名は「Vicious」。モデルの代わりに米国のステップダンスチームが登場したシーズン。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/rick-owens-ready-to-wear-spring-summer-2014-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "kolor",
    "season": "2026AW",
    "category": "menswear",
    "lineLabel": "kolor",
    "description": "コレクション名は「The Waves」。堀内太郎の2シーズン目。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/kolor-menswear-fall-winter-2026-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "kolor",
    "season": "2026SS",
    "category": "menswear",
    "lineLabel": "kolor",
    "description": "堀内太郎のデビューシーズン。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/kolor-menswear-spring-summer-2026-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "kolor",
    "season": "2025AW",
    "category": "menswear",
    "lineLabel": "kolor",
    "description": "阿部淳一のラストショー。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/kolor-menswear-fall-winter-2025-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "kolor",
    "season": "2025SS",
    "category": "menswear",
    "lineLabel": "kolor",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/kolor-menswear-spring-summer-2025-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "kolor",
    "season": "2024SS",
    "category": "menswear",
    "lineLabel": "kolor",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/kolor-menswear-spring-summer-2024-paris/",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "kolor",
    "season": "2023AW",
    "category": "menswear",
    "lineLabel": "kolor",
    "description": "テーマは「peace in chaos」。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/kolor-menswear-fall-winter-2023-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "kolor",
    "season": "2017AW",
    "category": "menswear",
    "lineLabel": "kolor",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/kolor-menswear-fall-winter-2017-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "kolor",
    "season": "2017SS",
    "category": "menswear",
    "lineLabel": "kolor",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/kolor-menswear-spring-summer-2017-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "kolor",
    "season": "2013AW",
    "category": "menswear",
    "lineLabel": "kolor",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/kolor-menswear-fall-winter-2013-paris",
        "verifiedAt": "2026-12-17",
        "verifyNote": "検索結果に実URLとして出現を確認"
      }
    ]
  },
  {
    "brandId": "yohji",
    "season": "2024AW",
    "category": "menswear",
    "lineLabel": "Yohji Yamamoto POUR HOMME",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2024-menswear/yohji-yamamoto",
        "verifiedAt": "2026-12-17",
        "verifyNote": "Vogue Runwayレビューを扱う記事内に実URLとして記載"
      }
    ]
  },
  {
    "brandId": "undercover",
    "season": "2026AW",
    "category": "menswear",
    "lineLabel": "UNDERCOVER",
    "description": "Cindy Shermanのセルフポートレートをプリント／ジャカードパッチ化したコレクション。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2026-menswear/undercover",
        "verifiedAt": "2026-12-17",
        "verifyNote": "japonista.com参考文献の実リンク先"
      }
    ]
  },
  {
    "brandId": "undercover",
    "season": "2025SS",
    "category": "menswear",
    "lineLabel": "UNDERCOVER",
    "description": "コレクション名は「Lost Cloud」。「架空の部族」を概念としたシーズン。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2025-menswear/undercover",
        "verifiedAt": "2026-12-17",
        "verifyNote": "japonista.com参考文献の実リンク先"
      }
    ]
  },
  {
    "brandId": "undercover",
    "season": "2024AW",
    "category": "menswear",
    "lineLabel": "UNDERCOVER",
    "description": "コレクション名は「WONDERFUL AND STRANGE」。ドラマ「Twin Peaks」との公式ライセンスでビジュアルを使用。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2024-menswear/undercover",
        "verifiedAt": "2026-12-17",
        "verifyNote": "japonista.com参考文献の実リンク先"
      }
    ]
  },
  {
    "brandId": "undercover",
    "season": "2019AW",
    "category": "menswear",
    "lineLabel": "UNDERCOVER",
    "description": "コレクション名は「The Droogs」。映画「時計じかけのオレンジ」を軸としたシーズン。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2019-menswear/undercover",
        "verifiedAt": "2026-12-17",
        "verifyNote": "japonista.com参考文献の実リンク先"
      }
    ]
  },
  {
    "brandId": "undercover",
    "season": "2019SS",
    "category": "menswear",
    "lineLabel": "UNDERCOVER",
    "description": "映画「The Warriors」を再解釈し、新たなギャング／部族のユニフォームを作ったシーズン。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2019-menswear/undercover",
        "verifiedAt": "2026-12-17",
        "verifyNote": "スレッド本文に実URL"
      }
    ]
  },
  {
    "brandId": "undercover",
    "season": "2018SS",
    "category": "ready-to-wear",
    "lineLabel": "UNDERCOVER",
    "description": "Cindy Shermanとのコラボレーション。フィナーレの「シャイニング」双子再現で知られる。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2018-ready-to-wear/undercover",
        "verifiedAt": "2026-12-17",
        "verifyNote": "grailed.com記事中のリンク"
      }
    ]
  },
  {
    "brandId": "undercover",
    "season": "2017SS",
    "category": "menswear",
    "lineLabel": "UNDERCOVER",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2017-menswear/undercover",
        "verifiedAt": "2026-12-17",
        "verifyNote": "スレッド本文にslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "undercover",
    "season": "2013AW",
    "category": "ready-to-wear",
    "lineLabel": "UNDERCOVER",
    "description": "コレクション名は「Anatomicouture」。約2年ぶりのパリ・ランウェイ復帰作。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2013-ready-to-wear/undercover",
        "verifiedAt": "2026-12-17",
        "verifyNote": "japonista.com参考文献の実リンク先"
      }
    ]
  },
  {
    "brandId": "yohji",
    "season": "2026SS",
    "category": "ready-to-wear",
    "lineLabel": "Yohji Yamamoto",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2026-ready-to-wear/yohji-yamamoto",
        "verifiedAt": "2026-12-17",
        "verifyNote": "nexth.city記事の参考文献リストに実URL"
      }
    ]
  },
  {
    "brandId": "yohji",
    "season": "2024AW",
    "category": "ready-to-wear",
    "lineLabel": "Yohji Yamamoto",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2024-ready-to-wear/yohji-yamamoto",
        "verifiedAt": "2026-12-17",
        "verifyNote": "github voguescraperのREADMEに実URL"
      }
    ]
  },
  {
    "brandId": "yohji",
    "season": "2023SS",
    "category": "menswear",
    "lineLabel": "Yohji Yamamoto POUR HOMME",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2023-menswear/yohji-yamamoto",
        "verifiedAt": "2026-12-17",
        "verifyNote": "yddandy.com実リンク先（slideshow形式）"
      }
    ]
  },
  {
    "brandId": "yohji",
    "season": "2022AW",
    "category": "menswear",
    "lineLabel": "Yohji Yamamoto POUR HOMME",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2022-menswear/yohji-yamamoto",
        "verifiedAt": "2026-12-17",
        "verifyNote": "yddandy.com実リンク先（slideshow形式）"
      }
    ]
  },
  {
    "brandId": "yohji",
    "season": "2022SS",
    "category": "ready-to-wear",
    "lineLabel": "Yohji Yamamoto",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2022-ready-to-wear/yohji-yamamoto",
        "verifiedAt": "2026-12-17",
        "verifyNote": "CUNY PDF図版引用にslideshow形式で実URL"
      }
    ]
  },
  {
    "brandId": "yohji",
    "season": "2021SS",
    "category": "menswear",
    "lineLabel": "Yohji Yamamoto POUR HOMME",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2021-menswear/yohji-yamamoto",
        "verifiedAt": "2026-12-17",
        "verifyNote": "yddandy.com実リンク先（slideshow形式）"
      }
    ]
  },
  {
    "brandId": "yohji",
    "season": "2019SS",
    "category": "menswear",
    "lineLabel": "Yohji Yamamoto POUR HOMME",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2019-menswear/yohji-yamamoto",
        "verifiedAt": "2026-12-17",
        "verifyNote": "yddandy.com実リンク先"
      }
    ]
  },
  {
    "brandId": "yohji",
    "season": "2015SS",
    "category": "menswear",
    "lineLabel": "Yohji Yamamoto POUR HOMME",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-2015-menswear/yohji-yamamoto",
        "verifiedAt": "2026-12-17",
        "verifyNote": "yddandy.com実リンク先（slideshow形式）"
      }
    ]
  },
  {
    "brandId": "yohji",
    "season": "2014AW",
    "category": "ready-to-wear",
    "lineLabel": "Yohji Yamamoto",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2014-ready-to-wear/yohji-yamamoto",
        "verifiedAt": "2026-12-17",
        "verifyNote": "jstage.jst.go.jp参考文献に実URL"
      }
    ]
  },
  {
    "brandId": "yohji",
    "season": "2014AW",
    "category": "menswear",
    "lineLabel": "Yohji Yamamoto POUR HOMME",
    "description": "骸骨・蛇・赤迷彩のモチーフがレイヤードテーラリングに現れるシーズン。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-2014-menswear/yohji-yamamoto",
        "verifiedAt": "2026-12-17",
        "verifyNote": "yddandy.com実リンク先"
      }
    ]
  },
  {
    "brandId": "yohji",
    "season": "1999SS",
    "category": "ready-to-wear",
    "lineLabel": "Yohji Yamamoto",
    "description": "「Bride」ショーとして知られるシーズン。",
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/spring-1999-ready-to-wear/yohji-yamamoto",
        "verifiedAt": "2026-12-17",
        "verifyNote": "fashionstudiesjournal.org脚注に実URL"
      }
    ]
  },
  {
    "brandId": "yohji",
    "season": "1998AW",
    "category": "ready-to-wear",
    "lineLabel": "Yohji Yamamoto",
    "description": null,
    "links": [
      {
        "label": "Vogue Runway",
        "url": "https://www.vogue.com/fashion-shows/fall-1998-ready-to-wear/yohji-yamamoto",
        "verifiedAt": "2026-12-17",
        "verifyNote": "researchcatalogue.net引用にslideshow/details形式で実URL"
      }
    ]
  },
  {
    "brandId": "wackomaria",
    "season": "2024AW",
    "category": "menswear",
    "lineLabel": "WACKO MARIA",
    "description": "リンク先記事では、2024秋冬コレクションのルックブック。",
    "links": [
      {
        "label": "Hypebeast",
        "url": "https://hypebeast.com/jp/2024/9/wacko-maria-2024-fall-winter-collection-lookbooks",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認。ページ下部メタデータのシーズン表記は本文と矛盾する可能性あり"
      }
    ]
  },
  {
    "brandId": "ladmusician",
    "season": "2025SS",
    "category": "menswear",
    "lineLabel": "LAD MUSICIAN",
    "description": "リンク先記事では、10年ぶりのショー開催（2024-09-11、恵比寿ザ・ガーデンホール、syrup16g生演奏）。",
    "links": [
      {
        "label": "FASHION PRESS",
        "url": "https://www.fashion-press.net/collections/20860/",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "ladmusician",
    "season": "2025AW",
    "category": "menswear",
    "lineLabel": "LAD MUSICIAN",
    "description": "リンク先記事では、マーラー「亡き子をしのぶ歌」からインスピレーション。",
    "links": [
      {
        "label": "FASHION PRESS",
        "url": "https://www.fashion-press.net/collections/22331/",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "thesoloist",
    "season": "2020AW",
    "category": "menswear",
    "lineLabel": "TAKAHIROMIYASHITATheSoloist.",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/takahiromiyashita-thesoloist-menswear-fall-winter-2020-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "thesoloist",
    "season": "2022AW",
    "category": "ready-to-wear",
    "lineLabel": "TAKAHIROMIYASHITATheSoloist.",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/takahiromiyashita-thesoloist-ready-to-wear-fall-winter-2022-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "thesoloist",
    "season": "2023SS",
    "category": "menswear",
    "lineLabel": "TAKAHIROMIYASHITATheSoloist.",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/takahiromiyashitathesoloist-menswear-spring-summer-2023-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "ambush",
    "season": "2023SS",
    "category": "ready-to-wear",
    "lineLabel": "AMBUSH",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/ambush-ready-to-wear-spring-summer-2023-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "ambush",
    "season": "2025SS",
    "category": "menswear",
    "lineLabel": "AMBUSH",
    "description": "リンク先記事では、美大生／“misfits”からのインスピレーション。",
    "links": [
      {
        "label": "NSS Magazine",
        "url": "https://www.nssmag.com/en/fashion/37221/ambush-ss25-collection",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "ambush",
    "season": "2025AW",
    "category": "menswear",
    "lineLabel": "AMBUSH",
    "description": "リンク先記事では、タイトル「Homecoming」、渋谷サブカルチャーがモチーフ。",
    "links": [
      {
        "label": "Male Model Scene",
        "url": "https://www.malemodelscene.net/menswear/ambush-fw25/",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "miharayasuhiro",
    "season": "2016AW",
    "category": "menswear",
    "lineLabel": "MIHARA YASUHIRO",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/miharayasuhiro-menswear-fall-winter-2016-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "miharayasuhiro",
    "season": "2023SS",
    "category": "menswear",
    "lineLabel": "Maison MIHARA YASUHIRO",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/maison-mihara-yasuhiro-menswear-spring-summer-2023-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "miharayasuhiro",
    "season": "2024SS",
    "category": "menswear",
    "lineLabel": "Maison MIHARA YASUHIRO",
    "description": "リンク先ページの解説では、アシッドウォッシュデニムとドロップショルダーのテーラリング。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/maison-mihara-yasuhiro-menswear-spring-summer-2024-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "miharayasuhiro",
    "season": "2025AW",
    "category": "menswear",
    "lineLabel": "Maison MIHARA YASUHIRO",
    "description": "リンク先ページの解説では、1990年代アンチファッション／グランジ的レイヤリング。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/maison-mihara-yasuhiro-menswear-fall-winter-2025-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "miharayasuhiro",
    "season": "2026SS",
    "category": "menswear",
    "lineLabel": "Maison MIHARA YASUHIRO",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/maison-mihara-yasuhiro-menswear-spring-summer-2026-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "miharayasuhiro",
    "season": "2026AW",
    "category": "menswear",
    "lineLabel": "Maison MIHARA YASUHIRO",
    "description": "リンク先ページの解説では、コーデュロイ、歪めたスーツ、シアリング使いアウター。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/maison-mihara-yasuhiro-menswear-fall-winter-2026-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "y3",
    "season": "2014AW",
    "category": "menswear",
    "lineLabel": "Y-3",
    "description": "リンク先ページの解説では、Y-3のパリデビュー、コミック的ダイナミズム。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/y-3-menswear-fall-winter-2014-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "y3",
    "season": "2016AW",
    "category": "menswear",
    "lineLabel": "Y-3",
    "description": "リンク先ページの解説では、工業的プロテクションとテクニカルユニフォーム。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/y-3-menswear-fall-winter-2016-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "y3",
    "season": "2017AW",
    "category": "menswear",
    "lineLabel": "Y-3",
    "description": "リンク先ページの解説では、メンズ／ウィメンズを統合したコレクション。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/y-3-menswear-fall-winter-2017-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "y3",
    "season": "2018AW",
    "category": "menswear",
    "lineLabel": "Y-3",
    "description": "リンク先ページの解説では、タイトル「Nice to Meet You」。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/y-3-menswear-fall-winter-2018-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "y3",
    "season": "2025AW",
    "category": "menswear",
    "lineLabel": "Y-3",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/y-3-menswear-fall-winter-2025-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "sacai",
    "season": "2025SS",
    "category": "ready-to-wear",
    "lineLabel": "sacai",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/sacai-ready-to-wear-spring-summer-2025-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "sacai",
    "season": "2026AW",
    "category": "ready-to-wear",
    "lineLabel": "sacai",
    "description": "リンク先ページの解説では、ハイブリッドアウター、ヘビーウールとレザー。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/sacai-ready-to-wear-fall-winter-2026-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "sacai",
    "season": "2026AW",
    "category": "menswear",
    "lineLabel": "sacai",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/sacai-menswear-fall-winter-2026-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "issey",
    "season": "2017SS",
    "category": "menswear",
    "lineLabel": "ISSEY MIYAKE MEN",
    "description": "リンク先ページの解説では、ISSEY MIYAKE MEN、高橋悠介期。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/issey-miyake-men-menswear-spring-summer-2017-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "issey",
    "season": "2017AW",
    "category": "ready-to-wear",
    "lineLabel": "ISSEY MIYAKE",
    "description": "リンク先ページの解説では、ヒートセットプリーツとキネティックな幾何学。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/issey-miyake-ready-to-wear-fall-winter-2017-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "issey",
    "season": "2023AW",
    "category": "menswear",
    "lineLabel": "ISSEY MIYAKE MEN",
    "description": "リンク先ページの解説では、プリーツを立体的な面として扱う。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/issey-miyake-menswear-fall-winter-2023-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "issey",
    "season": "2024AW",
    "category": "ready-to-wear",
    "lineLabel": "ISSEY MIYAKE",
    "description": "リンク先ページの解説では、シームレスニットとヒートセットプリーツ。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/issey-miyake-ready-to-wear-fall-winter-2024-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "issey",
    "season": "2024AW",
    "category": "menswear",
    "lineLabel": "ISSEY MIYAKE MEN",
    "description": "リンク先ページの解説では、彫刻的なフード付きラップコートとプリーツ。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/issey-miyake-menswear-fall-winter-2024-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "issey",
    "season": "2026AW",
    "category": "menswear",
    "lineLabel": "ISSEY MIYAKE MEN",
    "description": "リンク先ページの解説では、飽和したオンブレウールとコクーンパファー。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/issey-miyake-menswear-fall-winter-2026-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "dries",
    "season": "2024SS",
    "category": "ready-to-wear",
    "lineLabel": "Dries Van Noten",
    "description": "リンク先ページの解説では、カレッジスポーツとユーティリティギャバジン。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/dries-van-noten-ready-to-wear-spring-summer-2024-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "dries",
    "season": "2024AW",
    "category": "ready-to-wear",
    "lineLabel": "Dries Van Noten",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/dries-van-noten-ready-to-wear-fall-winter-2024-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "dries",
    "season": "2025AW",
    "category": "ready-to-wear",
    "lineLabel": "Dries Van Noten",
    "description": "リンク先ページの解説では、修道院的なウールテーラリングとタッセル／ドット。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/dries-van-noten-ready-to-wear-fall-winter-2025-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "dries",
    "season": "2026AW",
    "category": "ready-to-wear",
    "lineLabel": "Dries Van Noten",
    "description": "リンク先ページの解説では、ブロケードとワークウェア、ピクセル植物プリント。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/dries-van-noten-ready-to-wear-fall-winter-2026-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "numbernine",
    "season": "2009AW",
    "category": "menswear",
    "lineLabel": "NUMBER NINE",
    "description": "リンク先ページの解説では、宮下貴裕期、ヘビーツイードと顔を覆うヴェール。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/number-nine-menswear-fall-winter-2009-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "helmut",
    "season": "2012AW",
    "category": "ready-to-wear",
    "lineLabel": "Helmut Lang",
    "description": "リンク先ページの解説では、レザーアウターとモノクロームテーラリング。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/helmut-lang-ready-to-wear-fall-winter-2012-new-york",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "helmut",
    "season": "2013AW",
    "category": "ready-to-wear",
    "lineLabel": "Helmut Lang",
    "description": "リンク先ページの解説では、キュビズム的グラフィックパネル。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/helmut-lang-ready-to-wear-fall-winter-2013-new-york",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "helmut",
    "season": "2019AW",
    "category": "ready-to-wear",
    "lineLabel": "Helmut Lang",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/helmut-lang-ready-to-wear-fall-winter-2019-new-york",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "helmut",
    "season": "2024SS",
    "category": "ready-to-wear",
    "lineLabel": "Helmut Lang",
    "description": "リンク先ページの解説では、インダストリアルなリギング／ハーネス的要素とグラフィックテキスト。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/helmut-lang-ready-to-wear-spring-summer-2024-new-york",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "helmut",
    "season": "2024AW",
    "category": "ready-to-wear",
    "lineLabel": "Helmut Lang",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/helmut-lang-ready-to-wear-fall-winter-2024-new-york",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "rafsimons",
    "season": "2019SS",
    "category": "menswear",
    "lineLabel": "Raf Simons",
    "description": "リンク先ページの解説では、サテンのテーラードアウターとグラフィックニット。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/raf-simons-menswear-spring-summer-2019-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "rafsimons",
    "season": "2021AW",
    "category": "menswear",
    "lineLabel": "Raf Simons",
    "description": "リンク先記事では、タイトル「Ataraxia」、男女共用（co-ed）フィルムショー。",
    "links": [
      {
        "label": "The Impression",
        "url": "https://theimpression.com/raf-simons-fall-2021-fashion-show-review/",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "balenciaga",
    "season": "2011AW",
    "category": "ready-to-wear",
    "lineLabel": "Balenciaga",
    "description": "リンク先ページの解説では、Hôtel de Crillon開催。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/balenciaga-ready-to-wear-fall-winter-2011-paris-2",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "balenciaga",
    "season": "2016AW",
    "category": "ready-to-wear",
    "lineLabel": "Balenciaga",
    "description": "リンク先ページの解説では、Demna GvasaliaのBalenciagaデビュー。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/balenciaga-ready-to-wear-fall-winter-2016-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "balenciaga",
    "season": "2020AW",
    "category": "ready-to-wear",
    "lineLabel": "Balenciaga",
    "description": "リンク先ページの解説では、宗教的なボリュームとラテックス。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/balenciaga-ready-to-wear-fall-winter-2020-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "balenciaga",
    "season": "2022AW",
    "category": "ready-to-wear",
    "lineLabel": "Balenciaga",
    "description": "リンク先ページの解説では、吹雪を再現したセットのショー。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/balenciaga-ready-to-wear-fall-winter-2022-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "balenciaga",
    "season": "2024AW",
    "category": "ready-to-wear",
    "lineLabel": "Balenciaga",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/balenciaga-ready-to-wear-fall-winter-2024-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "balenciaga",
    "season": "2025AW",
    "category": "ready-to-wear",
    "lineLabel": "Balenciaga",
    "description": "リンク先ページの解説では、スーツブラックとプーリングデニム。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/balenciaga-ready-to-wear-fall-winter-2025-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "celine",
    "season": "2016SS",
    "category": "ready-to-wear",
    "lineLabel": "Celine",
    "description": "リンク先ページの解説では、レーススリップとバッファロープレイド。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/celine-ready-to-wear-spring-summer-2016-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "celine",
    "season": "2017AW",
    "category": "ready-to-wear",
    "lineLabel": "Celine",
    "description": "リンク先ページの解説では、Phoebe Philo期。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/celine-ready-to-wear-fall-winter-2017-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "celine",
    "season": "2020AW",
    "category": "ready-to-wear",
    "lineLabel": "Celine",
    "description": "リンク先ページの解説では、ウールケープ、ベルベットテイルコート、ブルジョワ的テーラリング。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/celine-ready-to-wear-fall-winter-2020-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "celine",
    "season": "2026SS",
    "category": "ready-to-wear",
    "lineLabel": "Celine",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/celine-ready-to-wear-spring-summer-2026-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "prada",
    "season": "2024AW",
    "category": "menswear",
    "lineLabel": "Prada",
    "description": "リンク先ページの解説では、ヘリンボーンウールのテーラリングと高彩度ビーニー。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/prada-menswear-fall-winter-2024-milan",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "prada",
    "season": "2025SS",
    "category": "menswear",
    "lineLabel": "Prada",
    "description": "リンク先ページの解説では、短いニット丈とジップハードウェア。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/prada-menswear-spring-summer-2025-milan",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "jilsander",
    "season": "2009SS",
    "category": "ready-to-wear",
    "lineLabel": "Jil Sander",
    "description": "リンク先ページの解説では、厳格なテーラリングとフリンジ。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/jil-sander-ready-to-wear-spring-summer-2009-milan",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "jilsander",
    "season": "2013AW",
    "category": "ready-to-wear",
    "lineLabel": "Jil Sander",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/jil-sander-ready-to-wear-fall-winter-2013-milan",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "jilsander",
    "season": "2026AW",
    "category": "ready-to-wear",
    "lineLabel": "Jil Sander",
    "description": "リンク先ページの解説では、Men & Women（男女合同）コレクション。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/jil-sander-men-women-fall-winter-2026-milan",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "auralee",
    "season": "2025AW",
    "category": "menswear",
    "lineLabel": "AURALEE",
    "description": "リンク先ページの解説では、テキスタイルの密度、ダブルブレストコートとシアリング。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/auralee-menswear-fall-winter-2025-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "doublet",
    "season": "2025SS",
    "category": "menswear",
    "lineLabel": "doublet",
    "description": "リンク先ページの解説では、遊びのあるサブバージョンと堅牢なアウター。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/doublet-menswear-spring-summer-2025-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "doublet",
    "season": "2026SS",
    "category": "menswear",
    "lineLabel": "doublet",
    "description": "リンク先ページの解説では、野菜刺繍や3Dフィッシュのニット等。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/doublet-menswear-spring-summer-2026-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "doublet",
    "season": "2026AW",
    "category": "menswear",
    "lineLabel": "doublet",
    "description": "リンク先ページの解説では、厳格なウールテーラリングと反射フォイル。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/doublet-menswear-fall-winter-2026-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "facetasm",
    "season": "2017SS",
    "category": "menswear",
    "lineLabel": "FACETASM",
    "description": "リンク先ページの解説では、落合宏理のパリファッションウィーク・ランウェイデビュー。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/facetasm-menswear-spring-summer-2017-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "facetasm",
    "season": "2018AW",
    "category": "menswear",
    "lineLabel": "FACETASM",
    "description": "リンク先ページの解説では、触覚をテーマに、ウールデニムとテクニカルナイロン。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/facetasm-menswear-fall-winter-2018-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "facetasm",
    "season": "2020SS",
    "category": "menswear",
    "lineLabel": "FACETASM",
    "description": "リンク先ページの解説では、ワークウェアデニムとブライダルレースの対比。",
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/facetasm-menswear-spring-summer-2020-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  },
  {
    "brandId": "facetasm",
    "season": "2024SS",
    "category": "menswear",
    "lineLabel": "FACETASM",
    "description": null,
    "links": [
      {
        "label": "NOWFASHION",
        "url": "https://nowfashion.com/facetasm-menswear-spring-summer-2024-paris",
        "verifiedAt": "2026-12-21",
        "verifyNote": "2026-12-21にページを開き、ブランド／シーズン／カテゴリ一致を確認"
      }
    ]
  }
];


/**
 * 2026-12-22 大幅追加: Vogue Runway コレクションページ 3,253件 / 64ブランド。
 * 各URLは2026-12-22にHTTPステータス（206）で実在確認済み。
 * バンドル肥大を避けるため、シーズン一覧の圧縮表からエントリを展開する。
 * 既存エントリと重複する brandId:season:category は既存を優先する。
 */
interface VogueSeasonRow {
  brandId: BrandId;
  slug: string;
  lineLabel: string;
  readyToWear: string; // "YYYYSS YYYYAW ..." 空白区切り
  menswear: string;
}

const VOGUE_SEASON_TABLE: VogueSeasonRow[] = [
  { brandId: "acnestudios", slug: "acne-studios", lineLabel: "Acne Studios", readyToWear: "2009AW 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW" },
  { brandId: "ambush", slug: "ambush", lineLabel: "AMBUSH", readyToWear: "2018AW 2019SS 2020SS 2021AW 2021SS 2022AW 2023AW 2024AW 2024SS 2025AW 2025SS", menswear: "2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022SS" },
  { brandId: "amiparis", slug: "ami", lineLabel: "AMI Paris", readyToWear: "2020AW 2020SS 2021AW 2021SS 2022SS", menswear: "2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW" },
  { brandId: "anndemeulemeester", slug: "ann-demeulemeester", lineLabel: "Ann Demeulemeester", readyToWear: "1997SS 1998SS 2000AW 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW" },
  { brandId: "auralee", slug: "auralee", lineLabel: "AURALEE", readyToWear: "", menswear: "2024AW 2025SS 2026AW" },
  { brandId: "balenciaga", slug: "balenciaga", lineLabel: "Balenciaga", readyToWear: "1998SS 2000AW 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020SS 2021AW 2021SS 2022SS 2023AW 2023SS 2024SS 2025SS 2026AW", menswear: "2007AW 2007SS 2008SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016SS 2017AW 2017SS 2018SS 2019AW 2020AW 2020SS 2021AW 2021SS" },
  { brandId: "bottega", slug: "bottega-veneta", lineLabel: "Bottega Veneta", readyToWear: "2000AW 2000SS 2001AW 2001SS 2004AW 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025SS 2026AW", menswear: "2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS" },
  { brandId: "burberry", slug: "burberry-prorsum", lineLabel: "Burberry Prorsum", readyToWear: "2000AW 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS" },
  { brandId: "cdg", slug: "comme-des-garcons", lineLabel: "COMME des GARÇONS", readyToWear: "1991SS 1993AW 1993SS 1994AW 1994SS 1996AW 1996SS 1997AW 1998AW 1998SS 1999AW 1999SS 2000AW 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2019SS 2020AW 2020SS 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025SS 2026AW", menswear: "2009AW" },
  { brandId: "cdg", slug: "comme-des-garcons-homme-plus", lineLabel: "COMME des GARÇONS HOMME PLUS", readyToWear: "", menswear: "2007AW 2010SS 2013SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW" },
  { brandId: "cdg", slug: "comme-des-garcons-shirt", lineLabel: "COMME des GARÇONS SHIRT", readyToWear: "", menswear: "2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW 2026SS" },
  { brandId: "celine", slug: "celine", lineLabel: "CELINE", readyToWear: "2000AW 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020SS 2021AW 2021SS 2026AW", menswear: "2019AW 2019SS 2020SS 2021AW 2021SS 2022SS 2023SS" },
  { brandId: "chalayan", slug: "chalayan", lineLabel: "Chalayan", readyToWear: "1995AW 1998SS 2000AW 2000SS 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS", menswear: "2006AW 2006SS 2007SS 2015AW 2015SS 2016AW 2016SS 2017AW 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS" },
  { brandId: "chanel", slug: "chanel", lineLabel: "CHANEL", readyToWear: "1991AW 1992SS 1993SS 1994AW 1994SS 1995SS 1996SS 1999AW 2000AW 2002SS 2003AW 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "" },
  { brandId: "cpcompany", slug: "c-p-company", lineLabel: "C.P. Company", readyToWear: "", menswear: "2010AW 2010SS" },
  { brandId: "diesel", slug: "diesel", lineLabel: "DIESEL", readyToWear: "2014AW 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2022SS" },
  { brandId: "diorhomme", slug: "dior-homme", lineLabel: "Dior Homme", readyToWear: "", menswear: "2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW" },
  { brandId: "doublet", slug: "doublet", lineLabel: "doublet", readyToWear: "", menswear: "2020AW 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW" },
  { brandId: "dries", slug: "dries-van-noten", lineLabel: "Dries Van Noten", readyToWear: "2000AW 2000SS 2001AW 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2025SS", menswear: "2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW" },
  { brandId: "dsquared2", slug: "dsquared", lineLabel: "Dsquared2", readyToWear: "2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW" },
  { brandId: "engineeredgarments", slug: "engineered-garments", lineLabel: "Engineered Garments", readyToWear: "", menswear: "2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW" },
  { brandId: "facetasm", slug: "facetasm", lineLabel: "FACETASM", readyToWear: "2013AW 2013SS", menswear: "2016SS 2017AW 2018SS 2019SS" },
  { brandId: "fearofgod", slug: "fear-of-god", lineLabel: "Fear of God / ESSENTIALS", readyToWear: "2019SS 2021AW 2021SS 2022AW 2023AW 2026AW", menswear: "2017AW 2023AW 2024AW 2025AW 2025SS" },
  { brandId: "fendi", slug: "fendi", lineLabel: "FENDI", readyToWear: "1999AW 1999SS 2000AW 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2007AW 2008AW 2008SS 2009SS 2012AW 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025SS" },
  { brandId: "gaultier", slug: "jean-paul-gaultier", lineLabel: "Jean Paul Gaultier", readyToWear: "1991AW 1993SS 1994SS 1995AW 1995SS 1997SS 1998SS 2000AW 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015SS 2026AW", menswear: "2005AW 2005SS 2006AW 2007AW 2007SS 2008AW 2008SS 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014SS" },
  { brandId: "givenchy", slug: "givenchy", lineLabel: "GIVENCHY", readyToWear: "1999AW 2000AW 2000SS 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2026AW", menswear: "2005AW 2005SS 2006AW 2006SS 2007SS 2008AW 2008SS 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2019AW 2020AW 2020SS 2023AW 2023SS 2024AW 2024SS" },
  { brandId: "gucci", slug: "gucci", lineLabel: "GUCCI", readyToWear: "1995AW 1996AW 1999SS 2000AW 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2020AW 2020SS 2021AW 2021SS 2023AW 2024AW 2024SS 2025AW 2025SS" },
  { brandId: "helmut", slug: "helmut-lang", lineLabel: "HELMUT LANG", readyToWear: "1992SS 1994AW 1995AW 1997AW 1998AW 1998SS 1999AW 1999SS 2000AW 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005SS 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012SS 2013SS 2014AW 2014SS 2018SS 2020SS 2022AW 2022SS", menswear: "1998SS 2005SS 2008SS 2020SS" },
  { brandId: "hermes", slug: "hermes", lineLabel: "Hermès", readyToWear: "1998AW 1999AW 1999SS 2000AW 2000SS 2001AW 2001SS 2002SS 2004AW 2005AW 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2005AW 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW" },
  { brandId: "isabelmarant", slug: "isabel-marant", lineLabel: "Isabel Marant", readyToWear: "2009AW 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW" },
  { brandId: "issey", slug: "issey-miyake", lineLabel: "ISSEY MIYAKE", readyToWear: "1995SS 1998SS 2009AW 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024SS 2025AW 2025SS 2026AW", menswear: "2005AW 2006AW 2006SS 2007SS 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2018AW 2018SS 2019AW 2019SS" },
  { brandId: "jilsander", slug: "jil-sander", lineLabel: "Jil Sander", readyToWear: "2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS", menswear: "2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS" },
  { brandId: "kenzo", slug: "kenzo", lineLabel: "KENZO", readyToWear: "2000AW 2001AW 2001SS 2005AW 2006AW 2006SS 2009AW 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2023SS 2024SS 2025AW", menswear: "2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020SS 2021SS 2022AW 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW" },
  { brandId: "kolor", slug: "kolor", lineLabel: "kolor", readyToWear: "2015AW 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021SS 2023AW", menswear: "2013SS 2014AW 2014SS 2015AW 2015SS 2016SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS" },
  { brandId: "lemaire", slug: "christophe-lemaire", lineLabel: "Lemaire", readyToWear: "2011AW 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023SS 2025AW 2025SS 2026AW", menswear: "2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW" },
  { brandId: "limifeu", slug: "limi-feu", lineLabel: "LIMI feu", readyToWear: "2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013SS", menswear: "" },
  { brandId: "loewe", slug: "loewe", lineLabel: "LOEWE", readyToWear: "2000AW 2000SS 2001AW 2001SS 2002AW 2007AW 2007SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2015AW 2015SS 2016AW 2016SS 2017AW 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025SS" },
  { brandId: "louisvuitton", slug: "louis-vuitton", lineLabel: "Louis Vuitton", readyToWear: "1998AW 2000AW 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW" },
  { brandId: "maisonkitsune", slug: "maison-kitsune", lineLabel: "Maison Kitsuné", readyToWear: "2014AW 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020SS", menswear: "2014AW 2015AW 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS" },
  { brandId: "margiela", slug: "maison-martin-margiela", lineLabel: "Maison Martin Margiela", readyToWear: "1995AW 1996SS 1997SS 1998AW 1998SS 2000AW 2001AW 2007AW 2007SS 2008SS 2009AW 2010AW 2010SS 2011AW 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017SS 2018AW 2018SS 2019AW 2019SS 2020SS 2021SS 2022SS 2023AW 2024SS 2026AW", menswear: "2007AW 2007SS 2008AW 2008SS 2009SS 2010AW 2011AW 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2019SS" },
  { brandId: "marni", slug: "marni", lineLabel: "Marni", readyToWear: "1999SS 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2007AW 2007SS 2008AW 2008SS 2009SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS" },
  { brandId: "mcqueen", slug: "alexander-mcqueen", lineLabel: "Alexander McQueen", readyToWear: "1995SS 1996AW 1996SS 1997AW 1997SS 1998AW 1998SS 1999AW 1999SS 2000AW 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024SS" },
  { brandId: "mercibeaucoup", slug: "mercibeaucoup", lineLabel: "mercibeaucoup,", readyToWear: "2013AW", menswear: "" },
  { brandId: "miharayasuhiro", slug: "maison-mihara-yasuhiro", lineLabel: "Maison MIHARA YASUHIRO", readyToWear: "", menswear: "2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2024AW 2025SS" },
  { brandId: "miumiu", slug: "miu-miu", lineLabel: "Miu Miu", readyToWear: "1995AW 1996SS 1997AW 1998AW 1998SS 1999AW 1999SS 2000AW 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008SS" },
  { brandId: "moncler", slug: "moncler-grenoble", lineLabel: "Moncler Grenoble", readyToWear: "2011AW 2012AW 2013AW 2014AW 2015AW 2016AW 2017AW 2024AW 2025AW 2026AW", menswear: "2010AW 2011AW 2012AW 2014AW" },
  { brandId: "moncler", slug: "moncler-gamme-rouge", lineLabel: "Moncler Gamme Rouge", readyToWear: "2011SS 2012SS 2013SS 2014SS 2015SS 2016SS 2017SS 2018SS", menswear: "" },
  { brandId: "msgm", slug: "msgm", lineLabel: "MSGM", readyToWear: "2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2014AW 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW" },
  { brandId: "neilbarrett", slug: "neil-barrett", lineLabel: "Neil Barrett", readyToWear: "2006AW 2007AW 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2020AW 2020SS 2021SS", menswear: "2005AW 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009SS 2010AW 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS" },
  { brandId: "numbernine", slug: "number-n-ine", lineLabel: "NUMBER (N)INE", readyToWear: "", menswear: "2007AW 2007SS 2008AW 2008SS 2009SS" },
  { brandId: "offwhite", slug: "off-white", lineLabel: "Off-White", readyToWear: "2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2025AW 2025SS 2026AW", menswear: "2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2022AW 2022SS" },
  { brandId: "prada", slug: "prada", lineLabel: "Prada", readyToWear: "1992SS 1993SS 1994SS 1995SS 1996AW 1996SS 1997SS 1998SS 1999SS 2000AW 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024SS 2025AW 2026AW" },
  { brandId: "rafsimons", slug: "raf-simons", lineLabel: "RAF SIMONS", readyToWear: "1998SS 2021AW 2021SS 2022AW 2022SS 2023SS", menswear: "1999AW 1999SS 2000SS 2001AW 2002AW 2002SS 2003AW 2003SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009SS 2010AW 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2020AW 2020SS 2021SS" },
  { brandId: "rick", slug: "rick-owens", lineLabel: "Rick Owens", readyToWear: "2002AW 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020SS 2021AW 2021SS 2023SS 2025AW", menswear: "2006AW 2009AW 2010AW 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018SS 2019AW 2019SS 2020SS 2021AW 2021SS 2022AW 2023AW 2023SS 2024SS 2025SS" },
  { brandId: "sacai", slug: "sacai", lineLabel: "sacai", readyToWear: "2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW", menswear: "2013AW 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS" },
  { brandId: "saintlaurent", slug: "saint-laurent", lineLabel: "Saint Laurent", readyToWear: "2000AW 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009SS 2010AW 2011AW 2011SS 2012AW 2012SS 2013AW 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2019AW 2019SS 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW" },
  { brandId: "thombrowne", slug: "thom-browne", lineLabel: "THOM BROWNE", readyToWear: "2011AW 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2025AW 2026AW", menswear: "2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2010AW 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2023SS 2026AW" },
  { brandId: "tsumorichisato", slug: "tsumori-chisato", lineLabel: "tsumori chisato", readyToWear: "2005AW 2010AW 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS", menswear: "" },
  { brandId: "undercover", slug: "undercover", lineLabel: "UNDERCOVER", readyToWear: "2003AW 2004AW 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2025AW 2025SS 2026AW", menswear: "2015AW 2015SS 2016AW 2016SS 2017AW 2018AW 2018SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024SS 2025AW" },
  { brandId: "valentino", slug: "valentino", lineLabel: "Valentino Garavani", readyToWear: "2000AW 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW", menswear: "2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021SS 2024AW 2024SS" },
  { brandId: "vetements", slug: "vetements", lineLabel: "VETEMENTS", readyToWear: "2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2022AW 2022SS 2023SS 2024AW 2024SS 2025SS", menswear: "2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2022AW 2022SS 2023SS 2024SS" },
  { brandId: "visvim", slug: "visvim", lineLabel: "visvim", readyToWear: "2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS", menswear: "2017SS 2018AW" },
  { brandId: "westwood", slug: "vivienne-westwood", lineLabel: "Vivienne Westwood", readyToWear: "1993AW 1994AW 1994SS 1995AW 1996AW 2008AW 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2026AW", menswear: "2011AW 2012AW 2012SS 2013AW 2013SS 2014AW 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS" },
  { brandId: "whitemountaineering", slug: "white-mountaineering", lineLabel: "White Mountaineering", readyToWear: "", menswear: "2015AW 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2022SS 2023AW 2023SS 2024AW 2024SS 2025AW 2025SS 2026AW" },
  { brandId: "woolrich", slug: "woolrich", lineLabel: "Woolrich", readyToWear: "2019AW 2020AW 2020SS", menswear: "2019AW 2020AW 2020SS 2025AW 2025SS" },
  { brandId: "y3", slug: "y-3", lineLabel: "Y-3", readyToWear: "2003AW 2003SS 2004SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014SS 2019AW 2019SS 2020AW 2021SS", menswear: "2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2010AW 2011AW 2011SS 2012AW 2015AW 2015SS 2016SS 2017SS 2018SS 2019AW 2019SS 2021SS 2023AW 2024AW 2024SS 2025SS 2026AW" },
  { brandId: "yohji", slug: "yohji-yamamoto", lineLabel: "Yohji Yamamoto", readyToWear: "1995AW 1997SS 2000AW 2000SS 2001AW 2001SS 2002AW 2002SS 2003AW 2003SS 2004AW 2004SS 2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009AW 2009SS 2010AW 2010SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014SS 2015AW 2015SS 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2019SS 2020AW 2020SS 2021AW 2021SS 2022AW 2023AW 2023SS 2024SS 2025AW 2025SS 2026AW", menswear: "2005AW 2005SS 2006AW 2006SS 2007AW 2007SS 2008AW 2008SS 2009SS 2011AW 2011SS 2012AW 2012SS 2013AW 2013SS 2014SS 2015AW 2016AW 2016SS 2017AW 2017SS 2018AW 2018SS 2019AW 2020AW 2020SS 2021AW 2022SS 2023AW 2024SS 2025AW 2025SS 2026AW" },
];

function expandVogueSeasonTable(): ShowLookEntry[] {
  const seen = new Set(
    CURATED_SHOW_LOOK_ENTRIES.map((e) => `${e.brandId}:${e.season}:${e.category}:${e.lineLabel}`),
  );
  const out: ShowLookEntry[] = [];
  for (const row of VOGUE_SEASON_TABLE) {
    const categories = [
      ["ready-to-wear", row.readyToWear],
      ["menswear", row.menswear],
    ] as const;
    for (const [category, seasons] of categories) {
      for (const season of seasons.split(" ").filter(Boolean)) {
        const key = `${row.brandId}:${season}:${category}:${row.lineLabel}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const vogueSeason = season.endsWith("SS")
          ? `spring-${season.slice(0, 4)}`
          : `fall-${season.slice(0, 4)}`;
        out.push({
          brandId: row.brandId,
          season,
          category,
          lineLabel: row.lineLabel,
          description: null,
          links: [
            {
              label: "Vogue Runway",
              url: `https://www.vogue.com/fashion-shows/${vogueSeason}-${category}/${row.slug}`,
              verifiedAt: "2026-12-22",
              verifyNote: "2026-12-22にURLのHTTPステータスで実在確認",
            },
          ],
        });
      }
    }
  }
  return out;
}

export const SHOW_LOOK_ENTRIES: ShowLookEntry[] = [
  ...CURATED_SHOW_LOOK_ENTRIES,
  ...expandVogueSeasonTable(),
];

function seasonTokens(text: string | null | undefined): string[] {
  if (!text) return [];
  return String(text).match(/\b(19|20)\d{2}(SS|AW)\b/g) ?? [];
}

function preferredCategory(line: string | null): string | null {
  if (!line) return null;
  if (/HOMME|POUR HOMME|メンズ|MEN/i.test(line) && !/FEMME|レディース|WOMEN/i.test(line)) {
    return "menswear";
  }
  return null;
}


/**
 * ライン取り違え防止: 結果ラインとカードのライン名のどちらか一方だけに
 * サブライン名が含まれる場合は不一致として出さない。
 * 例: HOMME DEUXの結果にHOMME PLUSのコレクションを出さない
 * （HOMME DEUXのVogueページは実在確認できず未登録）。
 * MM6/Y's/DRKSHDW等のディフュージョン・サブラインも同様。
 */
const SUBLINE_PHRASES = [
  "HOMME PLUS", "HOMME DEUX", "SHIRT", "BLACK COMME", "PLAY COMME",
  "TRICOT", "JUNYA", "NOIR KEI", "ROBE DE CHAMBRE", "MM6", "ARTISANAL",
  "Y'S", "GROUND Y", "B YOHJI", "S'YTE", "DRKSHDW", "LILIES", "HUNROD",
  "FOREVER", "MCQ", "RAF BY RAF", "HELMUT LANG JEANS", "JIL SANDER+",
  "ESSENTIALS", "GRENOBLE", "GAMME ROUGE", "PRORSUM", "BLUE LABEL",
  "BLACK LABEL", "BURBERRY BRIT", "REDVALENTINO", "KENZO JEANS",
  "KENZO JUNGLE", "KENZO GOLF", "THE SHEPHERD", "MADSTORE",
  "UNDERCOVER PRE", "UNDERCOVER BASIC", "PLEATS PLEASE", "HOMME PLISSE",
  "BAO BAO", "HAAT", "IM MEN", "DIOR HOMME", "SAINT LAURENT RIVE",
];

function normalizeLine(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/\s+/g, " ");
}

function lineMatches(resultLine: string | null, entry: ShowLookEntry): boolean {
  if (!resultLine) return true;
  const r = normalizeLine(resultLine);
  const e = normalizeLine(entry.lineLabel);
  for (const phrase of SUBLINE_PHRASES) {
    if (r.includes(phrase) !== e.includes(phrase)) return false;
  }
  return true;
}

export function lookupShowLook(result: AnalyzeResponse): {
  cards: ShowLookEntry[];
  isCandidate: boolean;
} {
  if (!result || !result.ok || !result.brand) return { cards: [], isCandidate: false };
  const pref = preferredCategory(result.line);
  const find = (season: string): ShowLookEntry | null => {
    const hits = SHOW_LOOK_ENTRIES.filter(
      (e) =>
        e.brandId === result.brand &&
        e.season === season &&
        e.links.length > 0 &&
        lineMatches(result.line, e),
    );
    if (hits.length === 0) return null;
    if (pref) {
      const p = hits.filter((e) => e.category === pref);
      if (p.length > 0) return p[0];
    }
    return hits[0];
  };
  for (const token of seasonTokens(result.season)) {
    const hit = find(token);
    if (hit) return { cards: [hit], isCandidate: false };
  }
  const cards: ShowLookEntry[] = [];
  for (const cand of result.seasonCandidates ?? []) {
    if (cards.length >= 3) break;
    for (const token of seasonTokens(cand)) {
      const c = find(token);
      if (c && !cards.includes(c)) cards.push(c);
    }
  }
  return { cards: cards.slice(0, 3), isCandidate: cards.length > 0 };
}
