import assert from "node:assert";
import { test } from "node:test";
import * as P from "../src/lib/parser";

// 1. CDG 正常系: DM-P062 / AD2013 → HOMME DEUX, 2014SS, パンツ
test('CDG valid DM-P062 AD2013', () => {
  const r = P.parseCDG('DM-P062', 'AD2013');
  assert.strictEqual(r.ok, true);
  assert.ok(r.line?.includes('HOMME DEUX'));
  assert.strictEqual(r.season, '2014SS');
  assert.strictEqual(r.confidence, 'high');
  assert.ok(r.item?.includes('パンツ'));
});

// 2. CDG AD不一致アラート: DM-P062 に AD2020
test('CDG AD mismatch alert', () => {
  const r = P.parseCDG('DM-P062', 'AD2020');
  assert.strictEqual(r.season, null);
  assert.ok(r.alerts.some(a => a.level === 'alert'));
});

// 3. CDG SHIRT 例外フラグ
test('CDG SHIRT exception flag', () => {
  const r = P.parseCDG('S23137', 'AD2020');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.season, null);
  assert.ok(r.alerts.some(a => a.text.includes('SHIRT')));
});

// 4. CDG ADなし → 10年周期候補
test('CDG no AD gives cycle candidates', () => {
  const r = P.parseCDG('PK-T068', '');
  assert.strictEqual(r.line?.includes('HOMME PLUS'), true);
  assert.ok(r.seasonCandidates.includes('2013SS')); // K = 2013SS / 2023SS
  assert.ok(r.seasonCandidates.includes('2023SS'));
  assert.strictEqual(r.confidence, 'low');
});

// 5. CDG 過渡期 2001AW = C/D
test('CDG early period 2001AW letter D', () => {
  const r = P.parseCDG('GD-J001', 'AD2001');
  assert.strictEqual(r.season, '2001AW');
});

// 6. Margiela 3桁 991 → 1999SS
test('Margiela 3-digit 991', () => {
  const s = P.parseMargielaSeasonCode('991');
  assert.deepStrictEqual([s?.year, s?.season], [1999, 'SS']);
});

// 7. Margiela 4桁 0052 → 2005AW
test('Margiela 4-digit 0052', () => {
  const s = P.parseMargielaSeasonCode('0052');
  assert.deepStrictEqual([s?.year, s?.season], [2005, 'AW']);
});

// 8. Margiela 6桁 2026 02 → 2026AW
test('Margiela 6-digit 2026 02', () => {
  const s = P.parseMargielaSeasonCode('2026 02');
  assert.deepStrictEqual([s?.year, s?.season], [2026, 'AW']);
});

// 9. Margiela 正常系: ライン10 + 0052 + ここのえ → 整合
test('Margiela valid line10 0052 kokonoe', () => {
  const r = P.parseMargiela('10 / 0052', 'ここのえ株式会社');
  assert.strictEqual(r.ok, true);
  assert.ok(r.line?.includes('Men'));
  assert.strictEqual(r.season, '2005AW');
  assert.strictEqual(r.confidence, 'high');
});

// 10. Margiela 代理店不一致: 2018 01 なのに ここのえ
test('Margiela distributor mismatch alert', () => {
  const r = P.parseMargiela('14 / 2018 01', 'ここのえ株式会社');
  assert.ok(r.alerts.some(a => a.level === 'alert'));
});

// 11. Margiela ライン開始年との矛盾: ライン4 + 991 (1999SS)
test('Margiela line4 before launch alert', () => {
  const r = P.parseMargiela('4 / 991', '');
  assert.ok(r.alerts.some(a => a.level === 'alert'));
});

// 12. 不正入力
test('Invalid input', () => {
  assert.strictEqual(P.parseCDG('', '').ok, false);
  assert.strictEqual(P.parseCDG('ZZZ-999', '').ok, false);
  assert.strictEqual(P.parseMargiela('', '').ok, false);
});

// 13. 横断検索リンク生成 v0.2.1（2026-12-15 実地検証反映・計6本）
// メルカリは status 絞り込みがURLで効かないため1本化（statusなし）、
// RAGTAGはキーワード検索 ?fr=（2026-12-21実地検証。?br=は数値ID専用）、
// Kindalは /search?q= 形式（旧 /products/list?name= は404）
test('Search links generated (v0.2.1 verified forms)', () => {
  const r = P.analyze('cdg', 'DM-P062', 'AD2013');
  assert.strictEqual(r.links?.length, 6);
  const mercari = r.links?.filter(l => l.url.includes('mercari.com'));
  assert.strictEqual(mercari?.length, 1);
  assert.ok(!mercari[0].url.includes('status='));
  assert.ok(mercari[0].label.includes('売り切れ含む'));
  assert.ok(r.links?.some(l => l.url.includes('auctions.yahoo.co.jp')));
  assert.ok(r.links?.some(l => l.url.includes('2ndstreet.jp')));
  const ragtag = r.links?.find(l => l.url.includes('ragtag.jp'));
  assert.ok(ragtag?.url.includes('/search?fr='));
  const kindal = r.links?.find(l => l.url.includes('kind.co.jp'));
  assert.ok(kindal?.url.startsWith('https://shop.kind.co.jp/search?q='));
  assert.ok(!kindal?.url.includes('products/list'));
  assert.ok(r.links?.some(l => l.url.includes('rakuten.co.jp')));
  assert.ok(r.links?.every(l => l.url.startsWith('https://')));
});

// 13b. 検索キーワードはブランド名＋品番のみ（シーズンを含めない）
test('Search keyword excludes season', () => {
  const r = P.analyze('cdg', 'DM-P062', 'AD2013');
  assert.strictEqual(r.season, '2014SS');
  assert.strictEqual(r.searchKeyword, 'COMME des GARCONS ギャルソン DM-P062');
  assert.ok(!r.searchKeyword?.includes('2014SS'));
  assert.ok(r.links?.every(l => !decodeURIComponent(l.url).includes('2014SS')));
});

// 14. 相場レンジ: PG-J001（ジャケット）→ 18000〜55000、価格判定 割安/適正/高値
test('CDG price range and verdicts', () => {
  const base = P.parseCDG('PG-J001', 'AD2018');
  assert.deepStrictEqual(base.priceRange, { min: 18000, max: 55000 });
  assert.strictEqual(base.priceVerdict, null);
  assert.strictEqual(P.parseCDG('PG-J001', 'AD2018', 10000).priceVerdict?.status, 'bargain');
  assert.strictEqual(P.parseCDG('PG-J001', 'AD2018', 24800).priceVerdict?.status, 'fair');
  assert.strictEqual(P.parseCDG('PG-J001', 'AD2018', 80000).priceVerdict?.status, 'high');
  // 境界値: 下限ちょうど・上限ちょうどは適正
  assert.strictEqual(P.priceVerdictFor(base.priceRange, 18000)?.status, 'fair');
  assert.strictEqual(P.priceVerdictFor(base.priceRange, 55000)?.status, 'fair');
});

// 15. カテゴリ別レンジ（パンツ/コート/不明カテゴリはDEFAULT）と analyze 経由の価格判定
test('CDG price ranges by category via analyze', () => {
  assert.deepStrictEqual(P.parseCDG('DM-P062', 'AD2013').priceRange, { min: 12000, max: 35000 });
  assert.deepStrictEqual(P.parseCDG('PG-C001', 'AD2018').priceRange, { min: 25000, max: 75000 });
  assert.deepStrictEqual(P.priceRangeFor('X'), { min: 8000, max: 35000 });
  const r = P.analyze('cdg', 'PG-J001', 'AD2018', 24800);
  assert.strictEqual(r.priceVerdict?.label, '適正');
  assert.strictEqual(r.cacheKey, 'cdg:PG-J001:2018');
});

// 16. マルジェラ ライン別相場レンジ（ライン10: 15000〜60000）と価格判定
test('Margiela price range by line', () => {
  const r = P.analyze('margiela', '10 / 0052', 'ここのえ株式会社', 30000);
  assert.deepStrictEqual(r.priceRange, { min: 15000, max: 60000 });
  assert.strictEqual(r.priceVerdict?.status, 'fair');
  assert.strictEqual(r.links?.length, 6);
  assert.ok(r.cacheKey.startsWith('margiela:'));
});


// ---- 追加ブランド（2026-12-15） ----

// 17. Yohji: HR-C80-002 + プリント/JIS1 ヒント → 2016AW に絞れる
test('Yohji candidates filtered by era hints', () => {
  const r = P.parseYohji('HR-C80-002', 'プリント JIS1');
  assert.strictEqual(r.ok, true);
  assert.ok(r.line?.includes('POUR HOMME'));
  assert.strictEqual(r.season, '2016AW');
});
test('Yohji no hint gives multiple candidates', () => {
  const r = P.parseYohji('HR-C80-002', '');
  assert.ok(r.seasonCandidates.length > 1);
  assert.strictEqual(r.confidence, 'low');
});

// 18. UNDERCOVER: 現行形式と旧形式
test('Undercover current format UC2E4310', () => {
  const r = P.parseUndercover('UC2E4310', '');
  assert.strictEqual(r.season, '2025AW');
  assert.strictEqual(r.confidence, 'high');
});
test('Undercover old formats E4518 / M318', () => {
  assert.strictEqual(P.parseUndercover('E4518', '').season, '2010SS');
  const old = P.parseUndercover('M318', '');
  assert.strictEqual(old.season, '2002AW');
  assert.strictEqual(old.confidence, 'low'); // 不規則表は確度低
  assert.strictEqual(P.parseUndercover('XYZ', '').ok, false);
});

// 19. Rick Owens: 新旧形式とDRKSHDW警告
test('Rick Owens new and old season codes', () => {
  assert.strictEqual(P.parseRick('RU02B2395-CF', '').season, '2022AW');
  assert.strictEqual(P.parseRick('DU15F5152-R', '').season, '2015AW');
});
test('Rick Owens DRKSHDW flag and pre-2013', () => {
  const d = P.parseRick('DU15F5152-R', '');
  assert.ok(d.line?.includes('DRKSHDW'));
  assert.ok(d.alerts.some(a => a.text.includes('DRKSHDW')));
  assert.ok(P.parseRick('RU5256/UC', '').season?.includes('2013年以前'));
});

// 20. ISSEY MIYAKE: ライン開始年で候補を絞る / 定番例外
test('Issey line prefix and decade candidates', () => {
  const r = P.parseIssey('HP63JD150', '');
  assert.ok(r.line?.includes('HOMME PLISSÉ'));
  assert.deepStrictEqual(r.seasonCandidates, ['2016AW', '2026AW']); // HPは2013開始
});
test('Issey staple digit 5', () => {
  const r = P.parseIssey('HP55JK101', '');
  assert.ok(r.season?.includes('定番'));
  assert.strictEqual(P.parseIssey('XX99ZZ999', '').ok, true); // 不明接頭辞でも警告付きで返す
});

// 21. Dries Van Noten Ref
test('Dries ref season code', () => {
  assert.strictEqual(P.parseDries('252-010224-4020', '').season, '2025AW');
  assert.strictEqual(P.parseDries('231-010224-4020', '').season, '2023SS');
});
test('Dries invalid ref', () => {
  const driesBad = P.parseDries('ABC-123', '');
  assert.strictEqual(driesBad.ok, true); // r4: 国内流通形式として受け付け、案内のみ
  assert.strictEqual(driesBad.season, null);
});

// 22. NUMBER (N)INE 品番とタグ判定
test('NumberNine F04 code and season name', () => {
  const r = P.parseNumberNine('F04-NJ003', '');
  assert.ok(r.season?.includes('2004AW'));
  assert.ok(r.season?.includes('GIVE'));
});
test('NumberNine tag era hint', () => {
  const r = P.parseNumberNine('', '黒タグ');
  assert.ok(r.alerts.some(a => a.text.includes('2009年以降')));
});

// 23. Helmut Lang 製造年と本人期境界
test('Helmut produced-in founder era', () => {
  const r = P.parseHelmut('PRODUCED IN 1998', '');
  assert.ok(r.season?.includes('1998'));
  assert.ok(r.alerts.some(a => a.text.includes('本人期')));
});
test('Helmut relaunch era warning', () => {
  const r = P.parseHelmut('PRODUCED IN 2015', '');
  assert.ok(r.alerts.some(a => a.level === 'warn'));
});

// 24. sacai STYLE番号
test('Sacai style number year', () => {
  const r = P.parseSacai('24-03339M', '');
  assert.ok(r.season?.includes('2024年'));
  assert.ok(r.line?.includes('メンズ'));
});
test('Sacai invalid style number', () => {
  assert.strictEqual(P.parseSacai('ABC', '').ok, false);
});

// 25. analyze 経由: 新ブランドのリンク・価格判定・対応レベル
test('Analyze dispatch for new brands', () => {
  const r = P.analyze('rick', 'RU02B2395-CF', '', 30000);
  assert.strictEqual(r.links?.length, 6);
  assert.strictEqual(r.priceVerdict?.status, 'fair');
  assert.strictEqual(r.supportLevel, 'full');
  assert.ok(r.searchKeyword?.includes('Rick Owens'));
  const y = P.analyze('yohji', 'HR-C80-002', 'プリント JIS1', 5000);
  assert.strictEqual(y.priceVerdict?.status, 'bargain');
  assert.strictEqual(y.supportLevel, 'partial');
});


// 26. WTAPS / NEIGHBORHOOD 先頭2桁=年・3桁目=シーズン
test('WTAPS and NEIGHBORHOOD season codes', () => {
  assert.strictEqual(P.parseWtaps('212TQDT-JKM01', '').season, '2021AW');
  assert.strictEqual(P.parseWtaps('161LTDT-JKM01', '').season, '2016SS');
  assert.strictEqual(P.parseNeighborhood('172SZNH-JKM06', '').season, '2017AW');
  assert.strictEqual(P.parseWtaps('GY4157', '').ok, false);
});

// 27. kolor 年+S/W+ライン
test('kolor season and line codes', () => {
  const r = P.parseKolor('25WCM-J04107', '');
  assert.strictEqual(r.season, '2025AW');
  assert.ok(r.line?.includes('メンズ'));
  assert.strictEqual(P.parseKolor('21SCL-T08202', '').season, '2021SS');
  assert.strictEqual(P.parseKolor('AQ3093', '').ok, false);
});

// 28. visvim 年確定・季節条件付き
test('visvim year and conditional season', () => {
  assert.strictEqual(P.parseVisvim('0121105005024', '').season, '2021SS');
  const ict = P.parseVisvim('0220905013010', '');
  assert.ok(ict.line?.includes('I.C.T.'));
  assert.ok(ict.season?.includes('特定不可'));
});

// 29. Stone Island ART番号
test('Stone Island ART number', () => {
  const r = P.parseStoneIsland('791563051', '');
  assert.strictEqual(r.season, '2023AW');
  assert.ok(r.line?.includes('メインライン'));
  assert.strictEqual(P.parseStoneIsland('601540223', '').season, '2014SS');
  assert.ok(P.parseStoneIsland('101540223', '').season?.includes('継続品'));
  assert.strictEqual(P.parseStoneIsland('991563051', '').ok, false);
});

// 30. RAF SIMONS 明記シーズンと候補
test('Raf Simons plain season and candidate', () => {
  const plain = P.parseRafSimons('181-220-15010-00030', 'SS18');
  assert.ok(plain.season?.includes('2018SS'));
  assert.strictEqual(plain.confidence, 'high');
  const cand = P.parseRafSimons('182.129C', '');
  assert.ok(cand.season?.includes('候補'));
  assert.strictEqual(cand.confidence, 'low');
});

// 31. Ann Demeulemeester 記事番号候補
test('Ann Demeulemeester article number candidate', () => {
  assert.ok(P.parseAnnDemeulemeester('1902', '').season?.includes('2019AW'));
  assert.ok(P.parseAnnDemeulemeester('2610-M-TR03-FA710-099', '').season?.includes('2026SS'));
});

// 32. McQueen 製造年平文
test('McQueen care label year', () => {
  const r = P.parseMcQueen('UP55 2015 00319', '');
  assert.ok(r.season?.includes('2015年製造'));
  assert.deepStrictEqual(r.seasonCandidates, ['2015AW', '2016SS']);
  assert.ok(P.parseMcQueen('UP59 2009 00001', '').line?.includes('McQ'));
  assert.strictEqual(P.parseMcQueen('553770', '').ok, true); // 製品品番形式として受付（シーズンなし）
  assert.strictEqual(P.parseMcQueen('553770', '').season, null);
});

// 33. Balenciaga シーズンレター（リセット2候補含む）
test('Balenciaga season letter', () => {
  assert.ok(P.parseBalenciaga('115748 J', '').season?.includes('2013SS'));
  const d = P.parseBalenciaga('115748 D', '');
  assert.deepStrictEqual(d.seasonCandidates, ['2003AW', '2016SS']);
  assert.strictEqual(d.confidence, 'low');
});

// 34. Saint Laurent 月年 / CELINE 週年
test('Saint Laurent month-year and Celine date code', () => {
  assert.ok(P.parseSaintLaurent('MAL657228 0721', '').season?.includes('2021年7月'));
  assert.ok(P.parseCeline('S-CU-3196', '').season?.includes('2016年 第39週'));
  assert.ok(P.parseCeline('F-RG-2252', '').season?.includes('2022年'));
});

// 35. Prada / Miu Miu 年平文とバッグ年代なし
test('Prada group label year and bag no-date', () => {
  assert.ok(P.parsePrada('ACU1 2019 3443', '').season?.includes('2019年'));
  const bag = P.parsePrada('1BA863', '');
  assert.strictEqual(bag.season, null);
  assert.ok(bag.item?.includes('ウィメンズバッグ'));
  assert.strictEqual(P.parseMiuMiu('5BB117', '').season, null);
});

// 36. Bottega 旧タグ年 / Jil Sander 候補 / A.P.C. 平文
test('Bottega old tag, Jil candidate, APC plain season', () => {
  assert.ok(P.parseBottega('EPEV 2007 1234', '').season?.includes('2007年'));
  assert.strictEqual(P.parseBottega('B07788733A', '').season, null);
  const j = P.parseJilSander('2019E', '');
  assert.ok(j.season?.includes('2019SS'));
  assert.strictEqual(j.confidence, 'low');
  const j47 = P.parseJilSander('J47GC0002 J45048', '01SP 23 55696/3 2023 01');
  assert.strictEqual(j47.line, 'JIL SANDER+（J47）');
  assert.strictEqual(j47.season, '2023SS');
  assert.strictEqual(j47.confidence, 'medium');
  const j47Image = P.analyze('jilsander', 'J47GC0002 J45048 01SP 23 55696/3 2023 01', 'J047 T-SHIRT LS 3 PACK');
  assert.strictEqual(j47Image.season, '2023SS');
  assert.strictEqual(j47Image.searchKeyword, 'JIL SANDER ジルサンダー J47GC0002 J45048');
  const j47CodeOnly = P.parseJilSander('J47GC0002 J45048', '');
  assert.strictEqual(j47CodeOnly.line, 'JIL SANDER+（J47）');
  assert.strictEqual(j47CodeOnly.season, null);
  assert.ok(P.parseApc('HIVER 2002', '').season?.includes('2002AW'));
  assert.ok(P.parseApc('ETE 1999', '').season?.includes('1999SS'));
});

// 37. チェックポイント型3ブランド
test('Checkpoint-only brands line eras', () => {
  assert.ok(P.parseGaultier('JUNIOR GAULTIER', '').season?.includes('1988SS'));
  assert.ok(P.parseGaultier('', 'オンワード樫山').alerts.some(a => a.text.includes('1988年9月以降')));
  assert.ok(P.parseWestwood('RED LABEL', '').season?.includes('ライセンス継続'));
  assert.ok(P.parseWestwood('Andreas Kronthaler for Vivienne Westwood', '').season?.includes('2016AW以降'));
  assert.ok(P.parseChalayan('hussein chalayan', '').season?.includes('1994年'));
});

// 38. analyze 経由: 新ブランドのリンク6本・キーワード・価格判定
test('Analyze dispatch for round-2 brands', () => {
  const r = P.analyze('stoneisland', '791563051', '', 30000);
  assert.strictEqual(r.links?.length, 6);
  assert.ok(r.searchKeyword?.includes('STONE ISLAND'));
  assert.ok(r.links?.some(l => l.url.includes('shop.kind.co.jp/search?q=')));
  assert.ok(r.links?.every(l => !l.url.includes('status=')));
  const w = P.analyze('wtaps', '212TQDT-JKM01', '', 5000);
  assert.strictEqual(w.priceVerdict?.status, 'bargain');
  assert.strictEqual(w.supportLevel, 'full');
});

// 39. 全102ブランド: analyze経由でリンク6本・キーワード・対応レベルが揃う
test('All 102 brands dispatch with 6 links', () => {
  const samples: Record<string, string> = {
    cdg: 'PG-J001', margiela: '10 / 0052', yohji: 'HR-C80-002', undercover: 'UC2E4310',
    rick: 'RU02B2395-CF', issey: 'PP51JG584', dries: '252-010224-4020',
    numbernine: 'F04-NJ003', helmut: 'PRODUCED IN 1998', sacai: '24-03339M',
    wtaps: '212TQDT-JKM01', neighborhood: '172SZNH-JKM06', kolor: '21SCM-C06108',
    visvim: '0121105005024', stoneisland: '791563051', rafsimons: '181-220-15010-00030',
    anndemeulemeester: '1902', mcqueen: 'UP55 2015 00319', balenciaga: '115748 J',
    saintlaurent: 'MAL657228 0721', celine: 'S-CU-3196', prada: 'ACU1 2019 3443',
    miumiu: 'AMM1 2020 26', bottega: 'EPEV 2007 1234', jilsander: '2019E',
    apc: 'HIVER 2002', gaultier: 'JUNIOR GAULTIER', westwood: 'RED LABEL',
    chalayan: 'hussein chalayan',
    louisvuitton: 'SP0065', hermes: 'H', auralee: 'A9SP01DM', chanel: '1234567',
    diorhomme: '4EH1046688', gucci: '449661 525040', needles: 'LQ224',
    engineeredgarments: '23F1A001-NQ007-CB012', comoli: 'A03-05001',
    kapital: 'K2411LJ130', supreme: 'FW26SW67', cpcompany: '13CMOW027A006369G861',
    stussy: '黒タグ',
    doublet: '25AW16PT320',
    sophnet: 'SOPH-242120',
    whitemountaineering: 'WM2473511',
    moncler: 'G20931A00109',
    burberry: 'BURBERRY PRORSUM',
    loewe: '262305',
    givenchy: 'BM71333Y6B',
    offwhite: '44MAA120F26J008001',
    nonnative: 'NN-JU4752',
    fearofgod: '192SP252052F',
    vetements: 'MSS18TR54',
    facetasm: '23SS-ABH-TEE-U08',
    fendi: 'ホログラム',
    valentino: 'BL-L122NAP0',
    thombrowne: 'MJC001A 00626 415',
    hyke: '17461',
    isabelmarant: 'MA0009FA-A1C18E', patagonia: 'STY23056FA19', snowpeak: 'JK-25AU001',
    graphpaper: 'GM241-50030B', hystericglamour: '01241QG019', lemaire: 'SH1130 LF839',
    kenzo: 'FA65SF307F20', thenorthface: 'ND92555', arcteryx: 'X000007319',
    nanamica: 'S24FA036', canadagoose: '4660M', goldwin: 'GL23349', unused: 'US2419',
    mastermind: 'MW25S14-TS055-021', zucca: 'ZU41FF414', mercibeaucoup: 'MB83FF805',
    tsumorichisato: 'TC91-JK158', levis: 'CW-4515', acnestudios: 'B00592-900',
    abathingape: '001PPJ201005M', maisonkitsune: 'MM00313KM0321', amiparis: 'UKC368.018',
    marni: 'JUMU0189S1UTP771', msgm: '3541MDL08', dsquared2: 'S71LB1165',
    neilbarrett: 'PBJT692S', woolrich: 'CFWOOU0483MBUT0001', ciota: 'PTLM-30STB',
    henderscheme: 'mip-28', porter: '622-76963', diesel: 'A0359409C51',
    limifeu: 'LR-P16-900', syte: 'US-T12-018', edwin: 'E403-86', nudiejeans: '112019',
    wackomaria: '24FW-WMO-BL15', humanmade: 'HM30CS005', ladmusician: '2221-031',
    thesoloist: 'sj.0013AW22', ambush: 'BMAB023S23JER001', miharayasuhiro: 'A13BL054',
    y3: 'EH2272', carharttwip: 'I032939-24S-D602', nike: 'DD1391-100'
  };
  const ids = Object.keys(samples);
  assert.strictEqual(ids.length, 102);
  ids.forEach(id => {
    const r = P.analyze(id as never, samples[id], '', 20000);
    assert.strictEqual(r.ok, true, id + ' should parse');
    assert.strictEqual(r.links?.length, 6, id + ' links');
    assert.ok((r.searchKeyword?.length ?? 0) > samples[id].length, id + ' keyword has brand');
    assert.ok(!r.searchKeyword?.includes('2018AW'), id + ' keyword has no season');
    assert.ok(r.links?.every(l => l.url.startsWith('https://')), id + ' https links');
    assert.ok(r.links?.some(l => l.url.includes('ragtag.jp/search?fr=')), id + ' ragtag fr');
    assert.ok(r.priceRange && r.priceRange.min < r.priceRange.max, id + ' price range');
    assert.ok(r.checkpoints.length >= 2, id + ' checkpoints');
  });
});

// 40. 空入力・誤入力で落ちない（全ブランド）
test('Empty and garbage input never throws', () => {
  const ids = ['cdg','margiela','yohji','undercover','rick','issey','dries','numbernine',
    'helmut','sacai','wtaps','neighborhood','kolor','visvim','stoneisland','rafsimons',
    'anndemeulemeester','mcqueen','balenciaga','saintlaurent','celine','prada','miumiu',
    'bottega','jilsander','apc','gaultier','westwood','chalayan',
    'louisvuitton','hermes','auralee','chanel','diorhomme','gucci','needles',
    'engineeredgarments','comoli','kapital','supreme','cpcompany','stussy',
    'doublet','sophnet','whitemountaineering','moncler','burberry','loewe','givenchy','offwhite','nonnative','fearofgod','vetements','facetasm','fendi','valentino','thombrowne','hyke','isabelmarant','patagonia','snowpeak','graphpaper','hystericglamour','lemaire','kenzo','thenorthface','arcteryx','nanamica','canadagoose','goldwin','unused','mastermind','zucca','mercibeaucoup','tsumorichisato','levis','acnestudios','abathingape','maisonkitsune','amiparis','marni','msgm','dsquared2','neilbarrett','woolrich','ciota','henderscheme','porter','diesel','limifeu','syte','edwin','nudiejeans','wackomaria','humanmade','ladmusician','thesoloist','ambush','miharayasuhiro','y3','carharttwip'];
  ids.forEach(id => {
    const empty = P.analyze(id as never, '', '', null);
    assert.strictEqual(typeof empty.ok, 'boolean', id + ' empty');
    const garbage = P.analyze(id as never, '!!!@@@###', '???', -5000);
    assert.strictEqual(typeof garbage.ok, 'boolean', id + ' garbage');
    const huge = P.analyze(id as never, 'A'.repeat(500), '', 999999999);
    assert.strictEqual(typeof huge.ok, 'boolean', id + ' huge');
  });
});

// 41. 境界値: Stone Island シーズンコード端、Balenciaga X欠番、CELINE週53超
test('Boundary values for round-2 brands', () => {
  assert.strictEqual(P.parseStoneIsland('201540223', '').season, '1994SS');
  assert.strictEqual(P.parseStoneIsland('811540223', '').season, '2024AW');
  assert.ok(P.parseStoneIsland('121540223', '').confidence === 'low'); // 1994以前は資料揺れ
  assert.ok(P.parseStoneIsland('K1S156100015', '').season?.includes('2025SS'));
  const x = P.parseBalenciaga('115748 X', '');
  assert.ok(x.season?.includes('2019SS')); // Xは第2サイクルで使用（2026-12-21調査B）
  assert.strictEqual(x.confidence, 'low');
  const badWeek = P.parseCeline('S-CU-9196', ''); // 第99週
  assert.strictEqual(badWeek.season, null);
  assert.ok(P.parseSaintLaurent('MAL657228 1321', '').season === null); // 13月
  assert.strictEqual(P.parseWtaps('262TQDT-JKM01', '').season, '2026AW');
  assert.strictEqual(P.parseWtaps('272TQDT-JKM01', '').season, '2027AW'); // 27AWまで通常範囲（2026-12-25ロールオーバー）
  assert.strictEqual(P.parseWtaps('282TQDT-JKM01', '').confidence, 'low'); // 範囲外
});


// 42. カテゴリ係数で相場レンジが寄る
test('Category price factor adjusts range', () => {
  const jacket = P.parseWtaps('212TQDT-JKM01', '');
  assert.deepStrictEqual(jacket.priceRange, { min: 11000, max: 49000 }); // 8000-35000 x1.4
  const tee = P.parseKolor('21SCM-T01201', '');
  assert.deepStrictEqual(tee.priceRange, { min: 5000, max: 20000 }); // 10000-40000 x0.5
  const stone = P.parseStoneIsland('791563051', ''); // スウェット x0.8
  assert.deepStrictEqual(stone.priceRange, { min: 10000, max: 40000 });
});


// 43. Louis Vuitton デートコード（月/週切替・1980年代・矛盾）
test('Louis Vuitton date code', () => {
  assert.ok(P.parseLouisVuitton('SP0065', '').season?.includes('2005年6月'));
  assert.ok(P.parseLouisVuitton('SD1132', '').season?.includes('2012年 第13週'));
  assert.ok(P.parseLouisVuitton('832', '').season?.includes('1983年2月'));
  const bad = P.parseLouisVuitton('SP1035', ''); // 13月
  assert.strictEqual(bad.season, null);
  assert.ok(bad.alerts.some(a => a.level === 'alert'));
});

// 44. Hermès ブラインドスタンプ（枠で一意化）
test('Hermes blind stamp frames', () => {
  assert.ok(P.parseHermes('H', '□').season?.includes('2004年'));
  assert.ok(P.parseHermes('H', '○').season?.includes('1978年'));
  const none = P.parseHermes('T', '枠なし');
  assert.strictEqual(none.seasonCandidates.length, 2);
  assert.ok(P.parseHermes('S', '□').alerts.some(a => a.level === 'alert'));
});

// 45. AURALEE / Needles / EG / COMOLI / KAPITAL
test('Auralee, Needles, EG, Comoli, Kapital codes', () => {
  assert.strictEqual(P.parseAuralee('A9SP01DM', '').season, '2019SS');
  assert.strictEqual(P.parseAuralee('A24AJ01MG', '').season, '2024AW');
  assert.ok(P.parseAuralee('A00P01DM', '').season?.includes('シーズン表記なし'));
  assert.ok(P.parseNeedles('LQ224', '').season?.includes('2022AW'));
  assert.strictEqual(P.parseNeedles('ZZ999', '').season, null);
  assert.strictEqual(P.parseEngineeredGarments('23F1A001-NQ007-CB012', '').season, '2023AW');
  assert.strictEqual(P.parseEngineeredGarments('NQ247', '').season, null); // 短縮は断定しない
  assert.ok(P.parseComoli('A03-05001', '').season?.includes('2024AW'));
  assert.ok(P.parseKapital('K2411LJ130', '').season?.includes('2024年'));
  assert.strictEqual(P.parseKapital('EK-950', '').season, null);
});

// 46. Chanel シリーズ幅 / Dior Homme エディ期 / Gucci 年なし
test('Chanel series, Dior Homme era, Gucci no-year', () => {
  assert.ok(P.parseChanel('1234567', '').season?.includes('1989〜1991年頃'));
  assert.ok(P.parseChanel('25123456', '').season?.includes('2018〜2020年頃'));
  assert.ok(P.parseChanel('A1B2C3D4', '').season?.includes('2021年以降'));
  assert.ok(P.parseDiorHomme('4EH1046688', '').season?.includes('2004SS'));
  assert.ok(P.parseDiorHomme('8E3110460187', '').alerts.some(a => a.text.includes('Van Assche')));
  assert.strictEqual(P.parseGucci('449661 525040', '').season, null);
  assert.ok(P.parseGucci('', '黒ラベル 027').season?.includes('2018年頃'));
  assert.ok(P.parseGucci('', '黒ラベル 040').season?.includes('2024年頃')); // 040-042=2024年頃（係争・low）
  assert.strictEqual(P.parseGucci('', '黒ラベル 040').confidence, 'low');
});

// 47. Supreme / C.P. Company / Stüssy
test('Supreme code, CP checkpoints, Stussy no code', () => {
  const s = P.parseSupreme('FW26SW67', '');
  assert.strictEqual(s.season, '2026AW');
  assert.ok(s.item?.includes('スウェット'));
  assert.ok((P.parseCpCompany('13CMOW027A006369G861', '').season || '').includes('2022AW頃')); // 先頭2桁の季節連番・推定
  assert.ok(P.parseCpCompany('261540223', '').season?.includes('1997SS'));
  assert.ok(P.parseStussy('黒タグ', '').alerts.some(a => a.text.includes('解読できません')));
});


// 48. doublet / SOPHNET. / White Mountaineering 先頭パース
test('Doublet, Sophnet, White Mountaineering codes', () => {
  assert.strictEqual(P.parseDoublet('25AW16PT320', '').season, '2025AW');
  assert.strictEqual(P.parseSophnet('UE-260032', '').season, '2026SS');
  assert.strictEqual(P.parseSophnet('SOPH-242120', '').season, '2024AW');
  assert.ok(P.parseSophnet('SOPH-000100', '').season?.includes('読めません'));
  assert.ok(P.parseWhiteMountaineering('WM2473511', '').season?.includes('2024AW'));
  assert.ok(P.parseWhiteMountaineering('BK2573505', '').line?.includes('BLK'));
});

// 49. Moncler シーズン文字＋生産年整合 / Burberry ラベル年代
test('Moncler season letter and Burberry label eras', () => {
  assert.ok(P.parseMoncler('G20931A00109', 'C-SCOM-20-2643').season?.includes('2021年'));
  const bad = P.parseMoncler('G20931A00109', 'C-SCOM-18-2643');
  assert.ok(bad.alerts.some(a => a.level === 'alert')); // 生産年が範囲外
  assert.ok(P.parseBurberry('BURBERRY BLUE LABEL', '').season?.includes('2015年6月終了'));
  assert.ok(P.parseBurberry('BURBERRYS', '').season?.includes('1999年より前'));
  assert.ok(P.parseBurberry('BURBERRY PRORSUM', '').line?.includes('PRORSUM'));
});

// 50. Loewe / Givenchy / Off-White / nonnative / FOG / VETEMENTS / FACETASM
test('Round-4 partial brands', () => {
  assert.ok(P.parseLoewe('262305', '').season?.includes('2023年頃'));
  const g = P.parseGivenchy('BM71333Y6B', '');
  assert.ok(g.line?.includes('メンズ'));
  assert.ok(g.item?.includes('Tシャツ'));
  assert.ok(P.parseGivenchy('12S7242651', '').season?.includes('2012年'));
  assert.ok(P.parseOffWhite('44MAA120F26J008001', '').season?.includes('2026AW'));
  assert.ok(P.parseNonnative('NN-JU4752', '').season?.includes('47th'));
  assert.ok(P.parseNonnative('NN-P4625', '').season?.includes('2025SS'));
  assert.ok(P.parseFearOfGod('192SP252052F', '').season?.includes('2025年'));
  assert.strictEqual(P.parseVetements('MSS18TR54', '').season, '2018SS');
  assert.ok(P.parseFacetasm('23SS-ABH-TEE-U08', '').season?.includes('2023SS'));
  assert.strictEqual(P.parseFacetasm('BQ-JK-M05', '').season, null);
});

// 51. チェックポイント型（第4弾）は年を断定しない
test('Round-4 checkpoint brands do not assert year', () => {
  assert.ok(P.parseFendi('ホログラム', '').season?.includes('2003年末'));
  assert.strictEqual(P.parseValentino('BL-L122NAP0', '').season, null);
  assert.ok(P.parseValentino('Mario Valentino', '').alerts.some(a => a.text.includes('別会社')));
  assert.strictEqual(P.parseThomBrowne('MJC001A 00626 415', '').season, null);
  assert.strictEqual(P.parseHyke('17461', '').season, null);
});

// 52. 検証2026-12-17 修正: Margielaカレンダー誤検出・生スタイルコード
test('Validation fix: Margiela no false calendar line', () => {
  const s = P.analyze('margiela', 'S31CT0866');
  assert.strictEqual(s.ok, true);
  assert.strictEqual(s.line, null);
  assert.strictEqual(s.season, null);
  assert.ok(s.alerts.some(a => a.text.includes('ケアラベル')));
  const tag = P.analyze('margiela', '02PR/2019/1327/2-2019 02 S50BN0387 S23168');
  assert.strictEqual(tag.line, null);
  assert.ok((tag.season || '').includes('2019'));
  const dist = P.analyze('margiela', '02494/03/01/0082');
  assert.strictEqual(dist.line, null);
  assert.ok((dist.season || '').includes('2008AW'));
  assert.strictEqual(P.analyze('margiela', '481').ok, false);
  assert.strictEqual(P.analyze('margiela', '30 K134').ok, false);
  const withSeason = P.analyze('margiela', 'S52CT0167 2016 02');
  assert.ok((withSeason.season || '').includes('2016AW'));
  assert.strictEqual(withSeason.line, null);
  const cal = P.analyze('margiela', '10 / 0052');
  assert.ok((cal.line || '').includes('メンズ'));
});

// 53. 検証修正: CDG SHIRT先頭F・2文字目Z
test('Validation fix: CDG F line and Z staple', () => {
  const f = P.analyze('cdg', 'FP-T029', 'AD2025');
  assert.ok((f.line || '').includes('SHIRT'));
  assert.strictEqual(f.season, '2025AW');
  const z = P.analyze('cdg', 'AZ-T118', 'AD2020');
  assert.ok((z.season || '').includes('2020AW'));
  assert.ok(!z.alerts.some(a => a.level === 'alert'));
  const pc = P.analyze('cdg', 'PC-B028', 'AD2019');
  assert.strictEqual(pc.season, null);
  assert.ok(pc.seasonCandidates && pc.seasonCandidates.length === 2);
  assert.ok(pc.alerts.some(a => a.text.includes('継続生産')));
});

// 54. 検証修正: UNDERCOVER 2005-07 A・アクセサリー品番
test('Validation fix: UNDERCOVER A letter and accessory codes', () => {
  assert.ok((P.analyze('undercover', '5A679-LM').season || '').includes('2005AW'));
  const w = P.analyze('undercover', '5W277');
  assert.strictEqual(w.confidence, 'low');
  assert.ok(w.alerts.some(a => a.text.includes('A')));
  assert.ok((P.analyze('undercover', 'UCX4H04').season || '').includes('2019AW'));
  assert.ok((P.analyze('undercover', 'UC1D8R01').season || '').includes('2024SS'));
});

// 55. 検証修正: MONCLER A/B/D/E・Dries接頭辞・SOPHNET SPNT/FCRB
test('Validation fix: Moncler letters, Dries prefix, Sophnet prefixes', () => {
  assert.ok((P.analyze('moncler', 'A20931A00109').season || '').includes('2015'));
  assert.ok((P.analyze('moncler', 'B20931A00109').season || '').includes('2016'));
  assert.ok((P.analyze('moncler', 'D20931A00109').season || '').includes('2018'));
  assert.ok((P.analyze('moncler', 'E20931A00109').season || '').includes('2019'));
  assert.ok((P.analyze('dries', 'BW232-MIGNON326-110').season || '').includes('2023AW'));
  assert.ok((P.analyze('dries', 'BM232-...').season || '').includes('2023AW'));
  const dom = P.analyze('dries', '73-02-34-02005');
  assert.strictEqual(dom.ok, true); // r4: 国内流通形式受付・シーズンなし明示
  assert.strictEqual(dom.season, null);
  assert.ok(dom.alerts.some(a => a.text.includes('シーズンは含まれていません')));
  assert.ok((P.analyze('sophnet', 'SPNT-252075').season || '').includes('2025AW'));
  const fcrb = P.analyze('sophnet', 'FCRB-252067');
  assert.ok((fcrb.line || '').includes('F.C.Real Bristol'));
  assert.ok((fcrb.season || '').includes('2025AW'));
});

// 56. 検証修正: BURBERRY入力順・カンマ・PRORSUM併記
test('Validation fix: Burberry input order', () => {
  assert.ok((P.analyze('burberry', 'BURBERRY', '騎士').season || '').includes('2023'));
  assert.ok((P.analyze('burberry', 'BURBERRY LONDON, ENGLAND').season || '').includes('2018'));
  const pr = P.analyze('burberry', "Burberrys' PRORSUM");
  assert.ok((pr.line || '').includes('PRORSUM'));
  assert.ok((pr.season || '').includes('1999年より前'));
  assert.ok((P.analyze('burberry', 'BURBERRY PRORSUM').season || '').includes('1999〜2016'));
});

// 57. 検証修正: Rick FOREVER/旧形式・NHコラボ・カテゴリ辞書
test('Validation fix: Rick, neighborhood collab, categories', () => {
  assert.ok((P.analyze('rick', 'RF00M6761').season || '').includes('FOREVER'));
  const old = P.analyze('rick', 'RU1764');
  assert.strictEqual(old.confidence, 'low');
  assert.ok((P.analyze('rick', 'RL01F2225-FTH').alerts || []).some(a => a.text.includes('未確認')));
  const collab = P.analyze('neighborhood', '242NNNNN-JKM01');
  assert.strictEqual(collab.ok, true);
  assert.ok((collab.season || '').includes('2024AW'));
  assert.strictEqual(collab.confidence, 'medium');
  assert.ok((P.analyze('neighborhood', 'PD-242-NH-BT-011').season || '').includes('2024AW'));
  assert.ok((P.analyze('kolor', '25SCM-V08101').item || '').includes('ベスト'));
  assert.ok((P.analyze('wtaps', '252TQDT-CG01').item || '').includes('バッグ'));
  assert.ok((P.analyze('neighborhood', '252SZNH-ST01').item || '').includes('ショートスリーブTシャツ'));
  assert.ok((P.analyze('doublet', '25AW52AC01').item || '').includes('アクセサリー'));
  assert.ok((P.analyze('doublet', '25AW52FT01').item || '').includes('フットウェア'));
});

// 58. 検証修正: CHANELマスク・Hermès R・警告追加群
test('Validation fix: Chanel mask, Hermes R, warnings', () => {
  assert.ok((P.analyze('chanel', '3127****').season || '').includes('2020'));
  assert.ok((P.analyze('chanel', '28番台').season || '').includes('2018'));
  assert.ok((P.analyze('hermes', 'R', '枠なし').season || '').includes('2014'));
  assert.ok(P.analyze('needles', 'MR509').alerts.some(a => a.text.includes('継続')));
  assert.ok(P.analyze('prada', 'ACU1 2021 1973').alerts.some(a => a.text.includes('コレクション年とは限りません')));
  const issey = P.analyze('issey', 'LA23JK096');
  assert.strictEqual(issey.confidence, 'low');
  assert.ok((issey.season || '').includes('推定'));
  const sup = P.analyze('supreme', 'SUP-FW23-342');
  assert.ok((sup.season || '').includes('2023AW'));
  assert.ok(sup.alerts.some(a => a.text.includes('管理番号')));
  assert.ok(P.analyze('sacai', '24-03339S').alerts.some(a => a.text.includes('末尾')));
  assert.ok((P.analyze('whitemountaineering', 'BK2573505').line || '').includes('BLK'));
});

// 59. 新規full 5ブランド
test('New full brands', () => {
  assert.ok((P.analyze('isabelmarant', 'VE1850-22A020I').season || '').includes('2022AW'));
  assert.ok((P.analyze('isabelmarant', 'MA0009FA-A1C18E').season || '').includes('2022AW以降'));
  assert.ok((P.analyze('patagonia', 'STY23056FA19').season || '').includes('2019AW'));
  assert.ok((P.analyze('patagonia', '23056F92').season || '').includes('1992AW'));
  assert.strictEqual(P.analyze('patagonia', '23056').season, null);
  assert.ok(P.analyze('patagonia', '23056SP20').links[3].url.includes('fr='));
  assert.ok((P.analyze('snowpeak', 'JK-25AU001').season || '').includes('2025AW'));
  assert.ok((P.analyze('graphpaper', 'GM241-50030B').season || '').includes('2024SS'));
  assert.ok((P.analyze('hystericglamour', '01241QG019').season || '').includes('2024SS'));
});

// 60. 新規partial 13ブランド
test('New partial brands', () => {
  assert.ok((P.analyze('lemaire', 'M193 CO142 LF393').season || '').includes('2019AW'));
  assert.ok((P.analyze('lemaire', 'SH1130 LF839').season || '').includes('2022AW以降'));
  assert.ok((P.analyze('kenzo', 'FA65SF307F20').season || '').includes('2020年'));
  assert.ok((P.analyze('thenorthface', 'N25FA087').season || '').includes('2025AW'));
  assert.strictEqual(P.analyze('thenorthface', 'ND92555').confidence, 'low');
  assert.ok((P.analyze('thenorthface', 'NF0A3C8D', 'F21').season || '').includes('2021AW'));
  assert.strictEqual(P.analyze('arcteryx', 'X000007319').season, null);
  assert.ok((P.analyze('arcteryx', '24108', 'Fall 2022').season || '').includes('2022AW'));
  assert.ok((P.analyze('nanamica', 'S24FA036').season || '').includes('2024AW'));
  assert.ok((P.analyze('canadagoose', '4660M', 'CL 2558986').season || '').includes('2017年秋以前'));
  assert.ok((P.analyze('canadagoose', '7999MB', 'CG5716602').season || '').includes('2017年秋以降'));
  assert.ok((P.analyze('goldwin', 'GL23349').season || '').includes('2023年導入候補'));
  assert.ok((P.analyze('unused', 'US2419').season || '').includes('2024SS'));
  assert.ok((P.analyze('unused', 'US2419').season || '').includes('連番'));
  assert.ok((P.analyze('unused', 'UW1134').season || '').includes('2024SS')); // UW1127=2024SS掲載アンカー追加（調査A）
  assert.ok((P.analyze('mastermind', 'MW25S14-TS055-021').season || '').includes('2025SS候補'));
  assert.ok((P.analyze('zucca', 'ZU41FF414').season || '').includes('2024SS'));
  assert.ok((P.analyze('mercibeaucoup', 'MB83FF805').season || '').includes('2018AW'));
  assert.ok((P.analyze('tsumorichisato', 'TC91-JK158').season || '').includes('2019SS'));
  assert.ok((P.analyze('levis', 'CW-4515').season || '').includes('2015年 第45週'));
  assert.ok((P.analyze('levis', 'PC9 00501-0193').item || '').includes('501'));
});

// 61. 新規チェックポイント型 17ブランド（年を断定しない）
test('New checkpoint brands do not assert year', () => {
  const cases = {
    acnestudios: 'B00592-900', abathingape: '001PPJ201005M', maisonkitsune: 'MM00313KM0321',
    amiparis: 'UKC368.018', marni: 'JUMU0189S1UTP771', msgm: '3541MDL08',
    neilbarrett: 'PBJT692S', woolrich: 'CFWOOU0483MBUT0001', ciota: 'PTLM-30STB',
    henderscheme: 'mip-28', porter: '622-76963', diesel: 'A0359409C51',
    limifeu: 'LR-P16-900', syte: 'US-T12-018', edwin: 'E403-86', nudiejeans: '112019',
    y3: 'EH2272', carharttwip: 'I032939-24S-D602', nike: 'DD1391-100'
  };
  Object.keys(cases).forEach(id => {
    const r = P.analyze(id, cases[id]);
    assert.strictEqual(r.ok, true, id);
    assert.strictEqual(r.season, null, id + ' season null');
    assert.ok(r.alerts.some(a => a.text.includes('真贋')), id + ' authenticity note');
  });
  const dsq = P.analyze('dsquared2', 'S71LB1165');
  assert.strictEqual(dsq.confidence, 'low');
  assert.strictEqual(dsq.season, null); // r4: LB連番の年推定は実測で崩れたため廃止
  assert.ok(dsq.alerts.some(a => a.text.includes('シーズンは含まれていません')));
  assert.ok((P.analyze('porter', '622-76963').item || '').includes('TANKER'));
  assert.ok(P.analyze('limifeu', 'LR-P16-900').alerts.some(a => a.text.includes('ヨウジ')));
});

// 62. 検証修正: BURBERRY連番レンジ推定（実測区間のみ・確度low）
test('Validation fix: Burberry serial ranges', () => {
  const a = P.analyze('burberry', '8026224');
  assert.ok((a.season || '').includes('2020〜2021年頃'));
  assert.ok((a.season || '').includes('推定'));
  assert.strictEqual(a.confidence, 'low');
  assert.ok((P.analyze('burberry', '8042699').season || '').includes('2021年頃'));
  assert.ok((P.analyze('burberry', '80509271').season || '').includes('2022年頃')); // 8桁は先頭7桁
  assert.ok((P.analyze('burberry', '8077235').season || '').includes('2023〜2024年頃'));
  assert.ok((P.analyze('burberry', '8088822').season || '').includes('2024年頃'));
  assert.ok((P.analyze('burberry', '8115663').season || '').includes('2025年頃'));
  assert.ok((P.analyze('burberry', '8100000').season || '').includes('2025年頃')); // r2実測で8100xxx帯を追加
  assert.ok((P.analyze('burberry', '8120000').season || '').includes('2026年頃')); // r3: 8118204/8132xxx実測で拡張
  assert.strictEqual(P.analyze('burberry', '8140000').season, null); // 実測外は出さない
  const alt = P.analyze('burberry', '4559203');
  assert.strictEqual(alt.season, null); // 45始まり別系統は警告のみ
  assert.ok(alt.alerts.some(x => x.text.includes('別系統')));
});

// 63. 検証修正: Margiela S+英字スタイルコード・併記・スラッシュ
test('Validation fix: Margiela style codes and combined season', () => {
  const sb = P.analyze('margiela', 'SB6WD0026');
  assert.strictEqual(sb.ok, true);
  assert.strictEqual(sb.season, null);
  assert.ok(sb.alerts.some(x => x.text.includes('ケアラベル')));
  assert.strictEqual(P.analyze('margiela', 'SH0AM0067').ok, true);
  assert.strictEqual(P.analyze('margiela', 'SI0GP0001').ok, true);
  assert.strictEqual(P.analyze('margiela', '1 2020 01 S51LA0075', 'マルジェラジャパン').season, '2020SS');
  assert.strictEqual(P.analyze('margiela', '2022/02 SI1GP0003').season, '2022AW');
});

// 64. 検証修正: nonnative 実測対応（42th以前は1シーズン前・例外警告）
test('Validation fix: nonnative collection mapping', () => {
  assert.ok((P.analyze('nonnative', 'NN-JU3803').season || '').includes('2020AW'));
  assert.ok((P.analyze('nonnative', 'NN-P4052').season || '').includes('2021AW'));
  assert.ok((P.analyze('nonnative', 'NN-SJ4102').season || '').includes('2022SS'));
  const c42 = P.analyze('nonnative', 'NN-P4210');
  assert.ok((c42.season || '').includes('2022AW'));
  assert.ok(c42.alerts.some(x => x.text.includes('下限')));
  assert.ok((P.analyze('nonnative', 'NN-P4321').season || '').includes('2023AW'));
  assert.ok((P.analyze('nonnative', 'NN-C4606').season || '').includes('2025SS'));
  assert.ok((P.analyze('nonnative', 'NN-V4701').season || '').includes('2025AW'));
});

// 65. 検証修正: mastermind 明示形式・MJ26EE1・MU接頭辞
test('Validation fix: mastermind explicit and variant codes', () => {
  assert.ok((P.analyze('mastermind', 'MJSW-26SS-003').season || '').includes('2026SS'));
  assert.ok((P.analyze('mastermind', 'SW-26SS-55').season || '').includes('2026SS'));
  const ee1 = P.analyze('mastermind', 'MJ26EE1-SH016');
  assert.ok((ee1.season || '').includes('2026SS'));
  assert.strictEqual(ee1.confidence, 'low');
  const mu = P.analyze('mastermind', 'MU23E11-BL027-502-1');
  assert.strictEqual(mu.ok, true);
  assert.ok((mu.season || '').includes('2023AW'));
  assert.strictEqual(mu.confidence, 'low');
});

// 66. 検証修正: visvim先頭0落ち・kolor空白・RW・SOPH旧形式・doublet別注・NH中間
test('Validation fix: visvim/kolor/RW/sophnet/doublet/neighborhood forms', () => {
  const v = P.analyze('visvim', '123205013010');
  assert.strictEqual(v.ok, true);
  assert.strictEqual(v.season, '2023AW');
  assert.ok(v.alerts.some(x => x.text.includes('先頭の「0」')));
  assert.strictEqual(P.analyze('kolor', '25SCM J08110').season, '2025SS');
  assert.ok((P.analyze('whitemountaineering', 'RW2573201').season || '').includes('2025AW'));
  assert.ok((P.analyze('whitemountaineering', 'RW2271102').season || '').includes('2022SS'));
  const soph = P.analyze('sophnet', 'SOPH-189049');
  assert.strictEqual(soph.ok, true);
  assert.strictEqual(soph.season, null);
  assert.strictEqual(P.analyze('doublet', '21AW04BL123-1').season, '2021AW');
  const nh = P.analyze('neighborhood', '251TS54N-JKM01');
  assert.strictEqual(nh.ok, true);
  assert.ok((nh.season || '').includes('2025SS'));
});

// 67. 検証修正: MONCLERコラボ変則・C.P. Company季節連番
test('Validation fix: Moncler collab code and CP Company serial', () => {
  const mo = P.analyze('moncler', 'H209U1A00015M2368');
  assert.strictEqual(mo.ok, true);
  assert.ok((mo.season || '').includes('2022年'));
  assert.strictEqual(mo.confidence, 'low');
  assert.ok((P.analyze('moncler', 'I209R1A00004').season || '').includes('2023年'));
  const cp = P.analyze('cpcompany', '13CMOW027A006369G861');
  assert.ok((cp.season || '').includes('2022AW頃'));
  assert.strictEqual(cp.confidence, 'low');
  assert.ok((P.analyze('cpcompany', '12CMOS241A').season || '').includes('2022SS頃'));
  assert.ok((P.analyze('cpcompany', '15CMKN226A005504M670').season || '').includes('2023AW頃'));
  const cp14 = P.analyze('cpcompany', '14CMOW027A006369G861');
  assert.ok((cp14.season || '').includes('2023SS頃'));
  assert.ok(cp14.alerts.some(x => x.text.includes('補間推定')));
  assert.ok((P.analyze('cpcompany', '16CMOW027A006369G861').season || '').includes('2024SS頃'));
});

// 68. 検証修正: チェックポイント型の実在形式受付（シーズンは出さない）
test('Validation fix: checkpoint brands accept real forms', () => {
  const cases = {
    mcqueen: ['6328964105Q'],
    edwin: ['TA1512-9101-03', 'EDW-7644'],
    acnestudios: ['CI0126 ALJ', 'A90498 BWL', 'FA-UX-SWEA000158 CI0131', 'CA0124 902'],
    marni: ['GCMG0345Q0', 'THJE0211X0', 'GCMD0454Q0 UFH544', 'DVMD0167Q0 UFW526'],
  };
  Object.keys(cases).forEach(id => {
    cases[id].forEach(code => {
      const r = P.analyze(id, code);
      assert.strictEqual(r.ok, true, id + ' ' + code);
      assert.strictEqual(r.season, null, id + ' ' + code + ' season null');
      assert.ok(r.checkpoints.length >= 2, id + ' checkpoints');
    });
  });
});

// 69. 検証修正: goldwin GC・snowpeak接頭辞・nanamica接尾辞・LEMAIRE・KENZO
test('Validation fix: goldwin/snowpeak/nanamica/lemaire/kenzo forms', () => {
  const gw = P.analyze('goldwin', 'GC44130');
  assert.strictEqual(gw.ok, true);
  assert.strictEqual(gw.season, null); // 44は20〜27ガード外（2026-12-21調査C: 旧4文字目読みは誤判定源）
  assert.ok((P.analyze('snowpeak', 'DMA4-JK-25SU701').season || '').includes('2025SS'));
  assert.ok((P.analyze('nanamica', 'S25SA070E').season || '').includes('2025SS'));
  ['PA326DLD068BL760', 'BG0003DLL095BK999', 'PH2705'].forEach(code => {
    const r = P.analyze('lemaire', code);
    assert.strictEqual(r.ok, true, code);
    assert.ok((r.season || '').includes('2022AW以降'), code);
    assert.strictEqual(r.confidence, 'low', code);
  });
  const kz = P.analyze('kenzo', '5SW018_4MO_94_21S');
  assert.ok((kz.season || '').includes('2021SS'));
  assert.ok((kz.season || '').includes('推定'));
  assert.strictEqual(kz.confidence, 'low');
});

// 70. 検証修正: EG/FACETASM未対応形式受付（シーズン根拠なし）・Isabel国内形式
test('Validation fix: EG/facetasm/isabel accept without season', () => {
  ['LN-033', '24FB-142', '13-19-0520-334'].forEach(code => {
    const r = P.analyze('engineeredgarments', code);
    assert.strictEqual(r.ok, true, code);
    assert.strictEqual(r.season, null, code);
  });
  ['RB JK M07', 'MORK-TEE-UI08'].forEach(code => {
    const r = P.analyze('facetasm', code);
    assert.strictEqual(r.ok, true, code);
    assert.strictEqual(r.season, null, code);
  });
  assert.ok(P.analyze('facetasm', 'KR JK M02').seasonCandidates.includes('2024AW')); // 調査Aで候補化
  ['78-08-96-08009', '19-080-410-0110', '78012301013'].forEach(code => {
    const r = P.analyze('isabelmarant', code);
    assert.strictEqual(r.ok, true, code);
    assert.strictEqual(r.season, null, code);
  });
});

// 71. r2修正: 誤判定解消（Stone Island新形式/Isabel/Patagonia/nanamica/nonnative等）
test('R2: misjudgment fixes', () => {
  const si = P.analyze('stoneisland', '4100020');
  assert.strictEqual(si.ok, true);
  assert.ok(!(si.season || '').includes('2004'));
  assert.ok((si.season || '').includes('2025SS以降'));
  assert.strictEqual(si.confidence, 'low');
  assert.strictEqual(P.analyze('stoneisland', 'Q100027').ok, true);
  assert.ok((P.analyze('stoneisland', 'Q100027').season || '').includes('2025AW以降')); // r3: Q1000xx実測で下限表示
  assert.ok((P.analyze('stoneisland', 'MO7615B0643').season || '').includes('2022SS候補'));
  const isa = P.analyze('isabelmarant', 'JU0020FA-A1J49E');
  assert.ok((isa.season || '').includes('2022AW以降'));
  assert.strictEqual(isa.confidence, 'low');
  assert.ok(isa.alerts.some(a => a.text.includes('シーズン符号ではありません')));
  assert.ok((P.analyze('isabelmarant', 'CA0004FB-A3L75E').season || '').includes('以降'));
  assert.ok((P.analyze('patagonia', '25310FA99').season || '').includes('1999AW'));
  assert.ok(P.analyze('patagonia', '84621F0').seasonCandidates.includes('2010AW'));
  const nn = P.analyze('nanamica', 'S25SC083');
  assert.ok(nn.seasonCandidates.includes('2025SS') && nn.seasonCandidates.includes('2025AW'));
  assert.strictEqual(P.analyze('nanamica', 'SUPS400E').ok, true);
  assert.strictEqual(P.analyze('nanamica', 'SUAF354U').ok, true);
  const non = P.analyze('nonnative', 'NN-F4053');
  assert.ok((non.season || '').includes('2021AW以降'));
  assert.strictEqual(non.confidence, 'low');
  assert.strictEqual(P.analyze('nonnative', 'UN-J0202').ok, true);
  const giv = P.analyze('givenchy', 'BM011S6Y16');
  assert.strictEqual(giv.ok, true);
  assert.strictEqual(giv.season, null);
  assert.ok(giv.alerts.some(a => a.text.includes('含まれていません')));
  const vet = P.analyze('vetements', 'UAH19TR321');
  assert.ok(vet.seasonCandidates.includes('2018AW'));
  assert.ok(vet.alerts.some(a => a.text.includes('ずれ')));
  assert.strictEqual(P.analyze('sacai', 'SCW-070').ok, true);
  assert.ok(P.analyze('offwhite', 'OMAA027T23JER020').seasonCandidates.includes('2023SS'));
  assert.strictEqual(P.analyze('offwhite', 'OMCA196C99FAB0011000').season, null);
  const un = P.analyze('unused', 'US2549');
  assert.ok((un.season || '').includes('2026SS'));
  assert.ok((un.season || '').includes('連番'));
  assert.ok((P.analyze('unused', 'US1558').season || '').includes('2019SS'));
  const kz = P.analyze('kenzo', 'FA65TS0504SK');
  assert.ok((kz.season || '').includes('2020年導入〜'));
  assert.ok(kz.alerts.some(a => a.text.includes('継続販売')));
});

// 72. r2修正: 規則追加（Ann/needles/zucca/goldwin/CP/Dior/Levis/margiela/yohji/ケアタグ）
test('R2: rule additions', () => {
  assert.ok((P.analyze('anndemeulemeester', '2301WJA11FA236').season || '').includes('2023SS'));
  assert.ok((P.analyze('anndemeulemeester', '2402-W-TR01-FA515-099').season || '').includes('2024AW'));
  assert.ok((P.analyze('anndemeulemeester', '2520-M-JR52-JW020-070').season || '').includes('2025AW'));
  assert.strictEqual(P.analyze('anndemeulemeester', '352-01-46011').season, null);
  assert.ok((P.analyze('needles', 'DI212').season || '').includes('2018AW'));
  assert.ok((P.analyze('needles', 'HM369').season || '').includes('2020AW'));
  const mr = P.analyze('needles', 'MR612');
  assert.ok(mr.seasonCandidates.includes('2023SS') && mr.seasonCandidates.includes('2023AW'));
  assert.ok(P.analyze('needles', 'JLQ275').seasonCandidates.includes('2022AW'));
  assert.ok(P.analyze('needles', 'QV093').seasonCandidates.includes('2024AW'));
  assert.ok((P.analyze('needles', '24AW-PA9-070').season || '').includes('2024AW'));
  assert.strictEqual(P.analyze('needles', 'BRPAN0028').ok, true);
  assert.strictEqual(P.analyze('needles', 'EJ981').season, null); // Eは未実測・反例あり
  assert.ok(P.analyze('zucca', 'CZ34FA938').seasonCandidates.includes('2023AW'));
  assert.ok(P.analyze('zucca', 'ZU21AG118').seasonCandidates.includes('2022SS')); // 季節数字1=SS
  assert.strictEqual(P.analyze('zucca', 'ZU05AG448').season, null); // 5=定番可能性
  const gw = P.analyze('goldwin', 'GL23349');
  assert.ok((gw.season || '').includes('2023年導入候補'));
  assert.strictEqual(gw.confidence, 'low');
  assert.ok(gw.alerts.some(a => a.text.includes('循環論証')));
  assert.ok((P.analyze('cpcompany', '09CMOW094A005782G999').season || '').includes('2020AW'));
  assert.ok((P.analyze('cpcompany', '21CMOW001A006097A999').season || '').includes('2026AW'));
  assert.ok((P.analyze('cpcompany', '18CLOW008A110031A999').season || '').includes('2025SS'));
  const dior = P.analyze('diorhomme', '533M665ZT011');
  assert.ok((dior.season || '').includes('2015年候補'));
  assert.ok(!(dior.season || '').includes('2015AW'));
  assert.strictEqual(dior.confidence, 'low');
  assert.ok((P.analyze('diorhomme', '313C402A5673').season || '').includes('2023年候補'));
  const lv = P.analyze('levis', 'CW-4819');
  assert.ok((lv.season || '').includes('2019年 第48週製造'));
  assert.ok(lv.alerts.some(a => a.text.includes('変換しません')));
  const pc9 = P.analyze('levis', 'PC9 00501-0193');
  assert.strictEqual(pc9.season, null);
  assert.ok(pc9.alerts.some(a => a.text.includes('含まれていません')));
  const mg = P.analyze('margiela', 'SI0TH0001S17802');
  assert.strictEqual(mg.ok, true);
  assert.strictEqual(mg.season, null);
  assert.ok((mg.item || '').includes('推定'));
  assert.ok((P.analyze('margiela', 'S52AA0140').item || '').includes('MM6'));
  assert.strictEqual(P.analyze('yohji', 'UU-B20-811').season, null);
  assert.ok(P.analyze('yohji', 'UU-B20-811').alerts.some(a => a.text.includes("S'YTE")));
  assert.strictEqual(P.analyze('yohji', 'FB-C53-900').confidence, 'low');
  // ケアタグ平文年（製造年≠コレクション年）
  (['balenciaga', 'saintlaurent', 'prada', 'miumiu', 'gucci', 'bottega', 'celine'] as P.BrandId[]).forEach(id => {
    const r = P.analyze(id, 'JP57 2020 01044');
    assert.ok((r.season || '').includes('2020年製造'), id + ' ' + r.season);
    assert.ok(r.alerts.some(a => a.text.includes('コレクション')), id);
  });
  assert.ok((P.analyze('mcqueen', 'UP55 2015 00319').season || '').includes('2015年製造'));
  const styleOnly = P.analyze('balenciaga', '674986 TLVF2');
  assert.ok(styleOnly.seasonCandidates.includes('2022年')); // r4: 連番レンジ候補・low
  assert.strictEqual(styleOnly.confidence, 'low');
});

// 73. r2修正: 形式受付（ok=true・シーズン断定なし）
test('R2: form acceptance', () => {
  const cases = {
    chanel: ['G39171', 'AA9468'],
    diesel: ['J02005 0EJAI K900', 'Y03375 P3997 T8013', 'A18974-09I27-01'],
    edwin: ['CW373175', 'SN941892', '02311101291', 'E042283'],
    acnestudios: ['C40135 X92', 'CI0137-BM0', 'CL0298-BM0', 'FNMNTROU001003'],
    auralee: ['A95P03TN'],
    facetasm: ['RB-JK-M07'], // NAT/KR/SROは2026-12-21調査Aでシーズン候補化
    engineeredgarments: ['6-0601S'],
  };
  Object.keys(cases).forEach(id => {
    (cases as Record<string, string[]>)[id].forEach(code => {
      const r = P.analyze(id as P.BrandId, code);
      assert.strictEqual(r.ok, true, id + ' ' + code);
      assert.strictEqual(r.season, null, id + ' ' + code + ' season null: ' + r.season);
    });
  });
  assert.ok((P.analyze('chanel', '2******').season || '').includes('1991〜1994'));
  const kids = P.analyze('msgm', 'F4MSJUHS057');
  assert.strictEqual(kids.ok, true);
  assert.ok((kids.season || '').includes('2024年頃'));
  assert.strictEqual(kids.confidence, 'low');
  assert.ok((P.analyze('cdg', 'OD-P003', 'AD2009').season || '').includes('2009AW'));
  assert.strictEqual(P.analyze('cdg', 'NN-K802-051-1-1').ok, true);
  assert.ok((P.analyze('comoli', 'Q03-01002').season || '').includes('2019AW'));
  assert.ok((P.analyze('comoli', 'T01-02025').season || '').includes('2021SS'));
  const kap = P.analyze('kapital', 'K2509XH523');
  assert.ok(kap.seasonCandidates.includes('2024年'));
  assert.ok(kap.alerts.some(a => a.text.includes('月')));
  const vis = P.analyze('visvim', '0124205010017');
  assert.ok(vis.seasonCandidates.includes('2024SS'));
  assert.ok(vis.alerts.some(a => a.text.includes('ずれる')));
  assert.ok((P.analyze('burberry', '8093183').season || '').includes('2024年頃'));
  assert.ok((P.analyze('burberry', '8102708').season || '').includes('2025年頃'));
  assert.ok(P.analyze('burberry', '8070279').alerts.some(a => a.text.includes('繰越')));
});

// 74. r3修正: 新形式誤判定防止・短縮形受付・繰越候補・出力なし形式の明示
test('R3: new-format and carryover fixes', () => {
  // 1. Stone Island x1000xx / Q / 4100
  ['3100015', '6100017', '2100001', '5100045', '7100007', '2200010'].forEach(code => {
    const r = P.analyze('stoneisland', code);
    assert.strictEqual(r.ok, true, code);
    assert.ok((r.season || '').includes('2025AW以降'), code + ' ' + r.season);
    assert.strictEqual(r.confidence, 'low', code);
  });
  assert.ok((P.analyze('stoneisland', '4100037').season || '').includes('2025SS以降'));
  assert.ok(P.analyze('stoneisland', 'Q100019').seasonCandidates.includes('2026AW'));
  // 2. MONCLER 短縮形・K2形式・連結形式・L年・ずれ候補
  const short = P.analyze('moncler', '1A52400');
  assert.strictEqual(short.ok, true); assert.strictEqual(short.season, null);
  assert.ok(short.alerts.some(a => a.text.includes('含まれていません')));
  assert.strictEqual(P.analyze('moncler', '8I00009').ok, true);
  assert.ok(P.analyze('moncler', 'K2-093-9B00023-M1131-999').seasonCandidates.includes('2025AW'));
  assert.strictEqual(P.analyze('moncler', '10918A0001984556001').ok, true);
  assert.ok((P.analyze('moncler', 'L20911A0026068950999').season || '').includes('2026年'));
  assert.ok(P.analyze('moncler', 'I209L8H0000189A6S999').seasonCandidates.includes('2025年'));
  assert.ok(P.analyze('moncler', 'J20911B56900').seasonCandidates.includes('2023年'));
  // 3. BURBERRY 40xxxxxx・境界・8桁候補
  assert.ok(P.analyze('burberry', '40733751').seasonCandidates.includes('2026AW'));
  assert.strictEqual(P.analyze('burberry', '40733751').confidence, 'low');
  assert.ok((P.analyze('burberry', '8118204').season || '').includes('2026年頃'));
  assert.ok(P.analyze('burberry', '80732111').seasonCandidates.includes('2021年'));
  assert.ok(P.analyze('burberry', '8070279').seasonCandidates.includes('2025年'));
  // 4. CHANEL AS形式
  assert.ok(P.analyze('chanel', 'AS4817').seasonCandidates.includes('2024年'));
  assert.ok(P.analyze('chanel', 'AS5345').seasonCandidates.includes('2025年'));
  assert.ok(P.analyze('chanel', 'AS6132').seasonCandidates.includes('2026年'));
  assert.strictEqual(P.analyze('chanel', 'AS9999').season, null);
  // 5. 出力なし形式の明示と受付
  assert.strictEqual(P.analyze('givenchy', 'BB5130B2B2 001').ok, true);
  assert.ok(P.analyze('givenchy', 'GW5120SS186 201').alerts.some(a => a.text.includes('含まれていません')));
  assert.ok(P.analyze('givenchy', '16S7316651').seasonCandidates.includes('2016SS'));
  assert.strictEqual(P.analyze('vetements', 'UA52TR830Y').ok, true);
  assert.ok(P.analyze('vetements', 'UA52TR830Y').alerts.some(a => a.text.includes('含まれていません')));
  assert.ok(P.analyze('vetements', 'USW21LS018').seasonCandidates.includes('2020AW'));
  assert.ok(P.analyze('msgm', '3541MDM155').alerts.some(a => a.text.includes('含まれていません')));
  assert.strictEqual(P.analyze('tsumorichisato', '2452300007 W').ok, true);
  assert.ok(P.analyze('tsumorichisato', 'TM23FA739').seasonCandidates.includes('2012AW'));
  assert.strictEqual(P.analyze('issey', 'IM23K068').ok, true);
  assert.ok(P.analyze('issey', 'HP58JF550').seasonCandidates.includes('2025年'));
  assert.ok(P.analyze('issey', 'PP36JK722').seasonCandidates.includes('2023年'));
  assert.ok(P.analyze('rafsimons', '222 W450 100000010').seasonCandidates.includes('2022AW'));
  assert.ok(P.analyze('rafsimons', '25008-09913').alerts.some(a => a.text.includes('含まれていません')));
  // 6. edwin / marni / neilbarrett 受付
  ['EDG51153 53', 'E50540', 'E55550', 'EDB80400 00'].forEach(code => assert.strictEqual(P.analyze('edwin', code).ok, true, code));
  assert.strictEqual(P.analyze('marni', 'THJE0400GPUSCZ30').ok, true);
  assert.strictEqual(P.analyze('marni', 'THJE0211X0UTCZ6800B18').ok, true);
  assert.strictEqual(P.analyze('neilbarrett', 'NBV7JT007S').ok, true);
  assert.strictEqual(P.analyze('neilbarrett', 'NBV7MA160AV605261').ok, true);
  // 7. Prada/MiuMiu SYY年候補・ケア平文年
  const s221 = P.analyze('prada', 'SPH177 S221 1XT0');
  assert.ok(s221.seasonCandidates.includes('2022年')); assert.strictEqual(s221.confidence, 'low');
  assert.ok(P.analyze('miumiu', 'MJN499 S232').alerts.some(a => a.text.includes('2023SS')));
  assert.ok((P.analyze('prada', 'ACU1 2013 4946').season || '').includes('2013年製造'));
  // 8. 繰越候補
  assert.ok(P.analyze('nanamica', 'S25FA048E').seasonCandidates.includes('2026AW'));
  assert.ok(P.analyze('nanamica', 'S25FA012E').seasonCandidates.includes('2026SS'));
  assert.ok(P.analyze('nanamica', 'S25SC084E').seasonCandidates.includes('2026AW'));
  assert.strictEqual(P.analyze('nanamica', 'SUGF350E HN').ok, true);
  assert.ok(P.analyze('offwhite', 'OMNB123F25FAB0051072').seasonCandidates.includes('2026AW'));
  assert.ok(P.analyze('fearofgod', '192HO256861F').seasonCandidates.includes('2026年'));
  assert.ok(P.analyze('cpcompany', '20CMSS027A').seasonCandidates.includes('2026AW'));
  assert.strictEqual(P.analyze('cpcompany', 'RCCMAC734A005269G888').ok, true);
  // 9. Helmut HL品番中の4桁を製造年と誤読しない
  const hl = P.analyze('helmut', '745 HL 0001 2002 9');
  assert.strictEqual(hl.season, null);
  assert.ok(hl.alerts.some(a => a.text.includes('製造年ではない')));
  assert.ok((P.analyze('helmut', '745 HL 5016 PRODUCED IN 1998').season || '').includes('1998年製造'));
  // 10. Rick x Moncler MU形式・WTAPS数字中間形式
  assert.ok(P.analyze('rick', 'MU02D1A10').seasonCandidates.includes('2024AW'));
  assert.ok(P.analyze('rick', 'MU01F1A09').seasonCandidates.includes('2026SS'));
  assert.ok((P.analyze('wtaps', '2628378D-CSM02S').season || '').includes('2026AW'));
  assert.ok(P.analyze('wtaps', '252NBNBD-FW01S').seasonCandidates.includes('2026SS'));
});

// 74. r4修正: 実出品形式の受付・誤判定修正・連番レンジ候補・出力なし明示
test('R4: listing-format acceptance and serial candidates', () => {
  // Hermès: 刻印表記そのまま＋アパレル品番
  assert.ok(P.analyze('hermes', 'T＋枠なし').seasonCandidates.includes('2015年（枠なし・2015年以降）'));
  assert.ok(P.analyze('hermes', 'K＋枠なし').seasonCandidates.includes('2025年（枠なし・2015年以降）'));
  const hAp = P.analyze('hermes', '2H0159D4');
  assert.ok(hAp.seasonCandidates.includes('2022AW')); assert.strictEqual(hAp.confidence, 'low');
  assert.ok(P.analyze('hermes', '4E2831DQ').seasonCandidates.includes('2024SS'));
  assert.ok(P.analyze('hermes', '32-5520').seasonCandidates.includes('2023年'));
  const hNo = P.analyze('hermes', 'H552040HY');
  assert.strictEqual(hNo.ok, true); assert.strictEqual(hNo.season, null);
  assert.ok(hNo.alerts.some(a => a.text.includes('シーズンは含まれていません')));
  // Louis Vuitton: アパレルRW/RM・1980年代形式・1990年代デートコード
  assert.ok((P.analyze('louisvuitton', 'RW242WB').season || '').includes('2024AW'));
  assert.ok((P.analyze('louisvuitton', 'RM241Q').season || '').includes('2024SS'));
  assert.ok((P.analyze('louisvuitton', 'VI871').season || '').includes('1987年'));
  assert.ok((P.analyze('louisvuitton', 'TH0915').season || '').includes('1995年'));
  assert.strictEqual(P.analyze('louisvuitton', '1ABJ5Y').ok, true);
  // THE NORTH FACE: WHITE LABEL・日本企画変則・Purple Label・導入下限
  assert.ok(P.analyze('thenorthface', 'NN2PR81A').seasonCandidates.includes('2025年'));
  assert.strictEqual(P.analyze('thenorthface', 'NN2PR81A').confidence, 'low');
  assert.ok(P.analyze('thenorthface', 'NN2PQ11A').seasonCandidates.includes('2024年'));
  assert.ok((P.analyze('thenorthface', 'NDW92451').season || '').includes('2024年導入候補〜'));
  assert.ok((P.analyze('thenorthface', 'NP62035').season || '').includes('2020年導入候補〜'));
  assert.ok((P.analyze('thenorthface', 'N24F0054').season || '').includes('2024AW'));
  // Dsquared2 / Stone Island 誤判定修正
  assert.strictEqual(P.analyze('dsquared2', 'S71LB1469').season, null);
  const siTail = P.analyze('stoneisland', '40823');
  assert.strictEqual(siTail.season, null);
  assert.ok(siTail.alerts.some(a => a.text.includes('後半のみ')));
  assert.ok(P.analyze('stoneisland', '54100019 S0019').seasonCandidates.includes('2026AW'));
  // Chanel P連番・変則形式
  assert.ok(P.analyze('chanel', 'P75656K10866').seasonCandidates.includes('2023年'));
  assert.strictEqual(P.analyze('chanel', 'P7771V69605').ok, true);
  assert.strictEqual(P.analyze('chanel', 'P74529-K10910-NR541').ok, true);
  // Moncler連結・sacai色コード・nonnativeハイフンなし・dries連結
  const mc = P.analyze('moncler', '1A00068597YF999');
  assert.strictEqual(mc.ok, true); assert.strictEqual(mc.season, null);
  assert.ok((P.analyze('sacai', '25-08206 327').season || '').includes('2025年'));
  assert.ok(P.analyze('sacai', '26-03956M 001').seasonCandidates.includes('2025AW'));
  assert.ok((P.analyze('nonnative', 'NNV4703').season || '').includes('2025AW'));
  assert.ok((P.analyze('dries', 'DVN-252-020904-2310-900').season || '').includes('2025AW'));
  assert.ok((P.analyze('dries', '2520112422723').season || '').includes('2025AW'));
  assert.strictEqual(P.analyze('dries', '021239 2726700').season, null);
  // 連番レンジ候補（ケリング系・tsumori・vetements・bape・cpcompany）
  assert.ok(P.analyze('balenciaga', '767943 TNW11').seasonCandidates.includes('2023年'));
  assert.ok(P.analyze('bottega', '730646 V2MS0 3052').seasonCandidates.includes('2023年'));
  assert.ok(P.analyze('mcqueen', '750655-QVZ06-0900').seasonCandidates.includes('2023年'));
  assert.ok(P.analyze('saintlaurent', '686733').seasonCandidates.includes('2022年'));
  assert.ok(P.analyze('gucci', '713023').seasonCandidates.includes('2022年'));
  assert.ok(P.analyze('tsumorichisato', '2452130003').seasonCandidates.includes('2025AW'));
  assert.ok(P.analyze('vetements', '261669F069003').seasonCandidates.includes('2026AW'));
  assert.ok((P.analyze('abathingape', '1K30-110-003').season || '').includes('2024年頃候補'));
  assert.ok(P.analyze('cpcompany', 'RCCMSS713A').seasonCandidates.includes('2025AW'));
  // 未対応形式の受付（シーズンなし明示）
  ['diesel|X08932 P4638', 'edwin|GMT59000', 'goldwin|GLW25339', 'wtaps|M990WT6',
   'neighborhood|SM-HR3-0000-C73', 'maisonkitsune|MTS1228', 'amiparis|SPUSW017.740.150',
   'lemaire|LJ031', 'kapital|KAP-304A', 'fearofgod|FGE2808006EVA'].forEach(pair => {
    const [brand, code] = pair.split('|');
    const r = P.analyze(brand, code);
    assert.strictEqual(r.ok, true, pair);
  });
  assert.ok(P.analyze('goldwin', 'GLW25339').seasonCandidates.includes('2025年'));
  // 出力なし全ブランド明示（代表例）
  const cg = P.analyze('canadagoose', '4660M');
  if (!cg.season) assert.ok(cg.alerts.some(a => a.text.includes('シーズンは含まれていません')));
  const apc = P.analyze('apc', 'COZZI M09047');
  if (!apc.season) assert.ok(apc.alerts.some(a => a.text.includes('シーズンは含まれていません')));
});




// 75. 2026-12-21 拡張8ブランド（93→101）
test('Expansion 2026-12-21: 8 new brands', () => {
  assert.ok((P.analyze('wackomaria', '24FW-WMO-BL15').season || '').includes('2024AW'));
  assert.ok((P.analyze('wackomaria', '23SS-WMS-TE01').season || '').includes('2023SS'));
  assert.strictEqual(P.analyze('wackomaria', 'WMGP-RG19').season, null);
  assert.ok(P.analyze('humanmade', 'HM30CS005').seasonCandidates.includes('2025AW'));
  assert.ok(P.analyze('humanmade', 'HM26TE005').seasonCandidates.includes('2023AW'));
  assert.ok(P.analyze('humanmade', 'HM28JK043').seasonCandidates.includes('2024AW'));
  assert.ok(P.analyze('ladmusician', '2221-031').seasonCandidates.includes('2021AW'));
  assert.ok(P.analyze('ladmusician', '2123-552').seasonCandidates.includes('2023SS'));
  assert.ok(P.analyze('ladmusician', '2219-305').seasonCandidates.includes('2019AW'));
  assert.ok((P.analyze('thesoloist', 'sj.0013AW22').season || '').includes('2022AW'));
  assert.ok((P.analyze('thesoloist', 'ss.0027AW25').season || '').includes('2025AW'));
  assert.ok(P.analyze('ambush', 'BMAB023S23JER001').seasonCandidates.includes('2023SS'));
  assert.ok(P.analyze('ambush', 'BMEN011F21FAB001').seasonCandidates.includes('2021AW'));
  assert.ok(P.analyze('miharayasuhiro', 'A13BL054').seasonCandidates.includes('2024AW'));
  assert.ok(P.analyze('miharayasuhiro', 'J15BL142').seasonCandidates.includes('2025AW'));
  assert.strictEqual(P.analyze('miharayasuhiro', 'A01FW702').season, null);
  const y3 = P.analyze('y3', 'EH2272');
  assert.strictEqual(y3.ok, true); assert.strictEqual(y3.season, null);
  assert.ok(y3.alerts.some(a => a.text.includes('シーズンは含まれていません')));
  const cw = P.analyze('carharttwip', 'I032939-24S-D602');
  assert.strictEqual(cw.ok, true); assert.strictEqual(cw.season, null);
  assert.ok((P.analyze('carharttwip', 'J001').line || '').includes('米国'));
  // 既存深掘り
  assert.ok((P.analyze('thombrowne', 'MJC001A 00626 415').item || '').includes('ジャケット'));
  assert.ok(P.analyze('hyke', '17461').checkpoints.some(c => c.includes('17461')));
});

// 2026-12-21 調査A/B/C反映: 誤判定修正（必須）
test('Research 2026-12-21: mandatory misjudgment fixes', () => {
  // WTAPS中間コード緩和 + STM
  assert.strictEqual(P.analyze('wtaps', '211GWDT-SHM02').season, '2021SS');
  assert.strictEqual(P.analyze('wtaps', '241WVDT-SHM04').season, '2024SS');
  assert.strictEqual(P.analyze('wtaps', '251CWDT-SHM03').season, '2025SS');
  assert.ok((P.analyze('wtaps', '231ATDT-STM09S').item || '').includes('半袖'));
  assert.strictEqual(P.analyze('neighborhood', '252SZNH-JKM06').season, '2025AW');
  // kolor PLライン
  const pl = P.analyze('kolor', '18WPL-C07107S');
  assert.strictEqual(pl.ok, true); assert.strictEqual(pl.season, '2018AW');
  assert.ok((pl.line || '').includes('PL'));
  assert.strictEqual(P.analyze('kolor', '15WBM-J05143S').confidence, 'high');
  // WACKO FWE / AMBUSH 8桁 / HYKE色番 / Soloistシーズンなし / PORTER HEAD PORTER
  assert.ok((P.analyze('wackomaria', '25FWE-WMC-SS03').season || '').includes('2025AW'));
  assert.ok((P.analyze('wackomaria', '25FW-WMO-DC03').item || '').includes('Dickies'));
  const amb = P.analyze('ambush', '12115757');
  assert.strictEqual(amb.ok, true); assert.strictEqual(amb.season, null);
  assert.ok(!(amb.line || '').includes('ジュエリー'));
  const hyke = P.analyze('hyke', '17461-0101');
  assert.strictEqual(hyke.ok, true); assert.ok((hyke.item || '').includes('M-65'));
  const solo = P.analyze('thesoloist', 'sg.0264');
  assert.strictEqual(solo.ok, true); assert.strictEqual(solo.season, null);
  assert.ok((P.analyze('thesoloist', 'sj.0036AW25').item || '').includes('ジャケット'));
  assert.ok((P.analyze('thesoloist', 'sc.0004SS25').item || '').includes('Tシャツ'));
  const head = P.analyze('porter', '47000487');
  assert.strictEqual(head.ok, true); assert.ok((head.line || '').includes('HEAD PORTER'));
  assert.ok((P.analyze('porter', '703-12345').item || '').includes('HEAT'));
  assert.ok((P.analyze('porter', '376-12345').item || '').includes('PX TANKER'));
  // COMOLIカテゴリ+確度+整合チェック
  const comoli = P.analyze('comoli', 'B01-01020');
  assert.strictEqual(comoli.confidence, 'medium');
  assert.ok((comoli.item || '').includes('ジャケット'));
  assert.ok((P.analyze('comoli', 'B01-06013').item || '').includes('ニット'));
  const comoliBad = P.analyze('comoli', 'V03-01020');
  assert.strictEqual(comoliBad.confidence, 'low');
  assert.ok(comoliBad.alerts.some(a => a.level === 'alert'));
  // goldwin年読みガード
  assert.strictEqual(P.analyze('goldwin', 'GM09300').season, null);
  assert.strictEqual(P.analyze('goldwin', 'GM79355P').season, null);
  assert.ok((P.analyze('goldwin', 'GL26338').season || '').includes('2026年導入候補'));
  assert.ok((P.analyze('goldwin', 'GL25337').season || '').includes('2025年導入候補'));
  // gucci 037-042
  assert.ok((P.analyze('gucci', '037').season || '').includes('2023年頃'));
  assert.ok((P.analyze('gucci', '040').season || '').includes('2024年頃'));
  assert.strictEqual(P.analyze('gucci', '037').confidence, 'low');
  assert.ok((P.analyze('gucci', 'G033123456').season || '').includes('2021年頃'));
  // stoneisland Junior Certilogo
  const juniorOld = P.analyze('stoneisland', '711664123'); // 2019AW Junior
  assert.ok(juniorOld.alerts.some(a => a.text.includes('2020AW')));
  assert.ok(!juniorOld.alerts.some(a => a.text.includes('2014SS以降はCertilogo')));
  // snowpeak SPF/新形式
  const spf = P.analyze('snowpeak', 'SPF-JK-25AU903');
  assert.ok((spf.line || '').includes('Fly Fishing'));
  assert.ok(!spf.alerts.some(a => a.text.includes('別注品の可能性')));
  assert.ok((P.analyze('snowpeak', 'SPF-SH-25AU901').item || '').includes('シャツ'));
  const spNew = P.analyze('snowpeak', '100261JK11');
  assert.strictEqual(spNew.ok, true); assert.strictEqual(spNew.season, null);
  // y3旧形式
  assert.strictEqual(P.analyze('y3', 'B35673').ok, true);
  assert.strictEqual(P.analyze('y3', 'S82123').ok, true);
  assert.ok((P.analyze('y3', 'S82123', '09/16').season || '').includes('2016年9月'));
  // fearofgod末尾
  const fogKids = P.analyze('fearofgod', '785SP262041K');
  assert.strictEqual(fogKids.ok, true);
  assert.ok((fogKids.item || '').includes('キッズ'));
  assert.ok((P.analyze('fearofgod', '125SP242050F').item || '').includes('Tシャツ'));
  // arcteryx製造年月
  assert.ok((P.analyze('arcteryx', 'X000005154 - 140341 - 09/22').season || '').includes('2022年9月製造'));
  assert.ok((P.analyze('arcteryx', 'X000007319', '10/18').season || '').includes('2018年10月製造'));
  // balenciagaシーズンレター継続
  assert.ok(P.analyze('balenciaga', '115748 Z').seasonCandidates.includes('2018SS'));
  assert.ok(P.analyze('balenciaga', '115748 Z').seasonCandidates.includes('2005AW'));
  assert.ok(P.analyze('balenciaga', '115748 W').seasonCandidates.includes('2019AW'));
  assert.ok(P.analyze('balenciaga', '115748 S').seasonCandidates.includes('2021AW'));
  // chalayan判定順バグ
  assert.ok((P.analyze('chalayan', 'Chalayan by Hussein Chalayan').line || '').includes('by Hussein'));
  assert.ok((P.analyze('chalayan', 'Grey Label').line || '').includes('Grey'));
  // anndemeulemeester 961
  assert.ok((P.analyze('anndemeulemeester', '961').season || '').includes('1996SS'));
  assert.ok(!(P.analyze('anndemeulemeester', '961').season || '').includes('2096'));
  assert.ok(P.analyze('anndemeulemeester', '1902', 'BLANCHE').alerts.some(a => a.text.includes('2008年開始')));
  // mcqueen UP60
  const mcq = P.analyze('mcqueen', 'UP60 2015 00319');
  assert.strictEqual(mcq.ok, true); assert.ok((mcq.line || '').includes('McQ メンズ'));
  // acnestudiosカテゴリ辞書
  assert.ok((P.analyze('acnestudios', 'FN-WN-KNIT000572').item || '').includes('ニット'));
  assert.ok((P.analyze('acnestudios', 'FN-MN-SHIR000972').item || '').includes('シャツ'));
  assert.ok((P.analyze('acnestudios', 'FN-WN-5PKT000313').item || '').includes('5ポケット'));
  assert.ok((P.analyze('acnestudios', 'FN-WN-OUTW001065', 'FW25').season || '').includes('2025AW'));
  // lemaire DR/SK
  assert.ok((P.analyze('lemaire', 'DR1092 LF839 PU807').item || '').includes('ドレス'));
  assert.ok((P.analyze('lemaire', 'SK288 LF839 WH048').item || '').includes('スカート'));
});

// 2026-12-21 調査A/B/C反映: 辞書追加・形式受付・確度調整
test('Research 2026-12-21: dictionaries, form acceptance, confidence', () => {
  // A: sacai/visvim/kapital/sophnet/WM/nonnative/facetasm/hysteric/humanmade/mihara
  assert.ok((P.analyze('sacai', '25-07826').line || '').includes('未検証'));
  const visShoe = P.analyze('visvim', '0125201001002');
  assert.strictEqual(visShoe.confidence, 'low');
  assert.ok((P.analyze('kapital', 'K2310LJ090').season || '').includes('2023年'));
  assert.ok(!(P.analyze('kapital', 'K2310LJ090').season || '').includes('秋冬寄り'));
  assert.ok((P.analyze('kapital', 'K2504SC160').item || '').includes('シャツ'));
  const sophItem = P.analyze('sophnet', '142520371104');
  assert.strictEqual(sophItem.ok, true); assert.strictEqual(sophItem.season, null);
  assert.ok((P.analyze('whitemountaineering', 'WM2573816').item || '').includes('シューズ'));
  assert.ok((P.analyze('whitemountaineering', 'WM2573206').item || '').includes('ジャケット'));
  assert.strictEqual(P.analyze('nonnative', 'NN-JU4852').confidence, 'medium');
  assert.ok(P.analyze('facetasm', 'NAT-JK-M12').seasonCandidates.includes('2025SS'));
  assert.ok(P.analyze('facetasm', 'KR-PT-M01').seasonCandidates.includes('2024AW'));
  assert.strictEqual(P.analyze('facetasm', 'RB-JK-M07').season, null);
  assert.ok((P.analyze('hystericglamour', '02251CT21').item || '').includes('Tシャツ'));
  assert.strictEqual(P.analyze('hystericglamour', '4AP-1251').ok, true);
  assert.strictEqual(P.analyze('humanmade', 'HM29SH026').confidence, 'low');
  assert.ok((P.analyze('miharayasuhiro', 'A14SH088').season || '').includes('2025SS'));
  assert.strictEqual(P.analyze('miharayasuhiro', 'A14FW701').confidence, 'low');
  assert.ok((P.analyze('ciota', 'PTLM-25BG').item || '').includes('パンツ'));
  assert.ok(P.analyze('henderscheme', 'mip-01').alerts.some(a => a.text.includes('2011SS')));
  assert.strictEqual(P.analyze('henderscheme', 'wt-rc-fbf').ok, true);
  assert.ok((P.analyze('mercibeaucoup', 'MB83FF805').item || '').includes('パンツ'));
  assert.strictEqual(P.analyze('tsumorichisato', 'TM91-JK702').confidence, 'medium');
  // B: helmut/gaultier/westwood/celine/prada/bottega/apc/loewe/valentino/amiparis/diesel
  assert.ok((P.analyze('helmut', 'HELMUT LANG JEANS', '06/1998').season || '').includes('1998年6月'));
  assert.ok((P.analyze('gaultier', "JEAN'S PAUL GAULTIER").season || '').includes('2004'));
  assert.ok((P.analyze('gaultier', 'SOLEIL').line || '').includes('Soleil'));
  assert.ok((P.analyze('westwood', 'RED+MAN GOLD').line || '').includes('RED+MAN'));
  assert.ok((P.analyze('celine', 'SCU3196').season || '').includes('2016年'));
  assert.strictEqual(P.analyze('prada', '2019').season, null); // 文脈なし4桁は年と読まない
  assert.ok((P.analyze('miumiu', '5BB117 2CRW F0002').item || '').includes('モデル'));
  assert.strictEqual(P.analyze('bottega', '2020').season, null);
  assert.ok((P.analyze('bottega', '192931 VFFA1 1000 2007').season || '').includes('2007年'));
  assert.ok((P.analyze('apc', 'ETE 24').season || '').includes('2024SS'));
  assert.strictEqual(P.analyze('loewe', '265005').season, null); // 中央50は範囲外
  assert.ok((P.analyze('loewe', '26 23 05').season || '').includes('2023年'));
  assert.ok((P.analyze('valentino', 'LW0B0122NAP').item || '').includes('バッグ'));
  assert.ok((P.analyze('amiparis', 'H25UKC367-018').season || '').includes('未検証'));
  assert.ok((P.analyze('diesel', 'A0359409C51').item || '').includes('SLEENKER'));
  assert.ok((P.analyze('maisonkitsune', 'MM00313KM0321P199').item || '').includes('モデル'));
  // C: chanel/fendi/auralee/cpcompany/moncler/patagonia/tnf/cg/woolrich/offwhite/levis/nudie
  assert.ok((P.analyze('chanel', '23A').season || '').includes('2023年'));
  assert.strictEqual(P.analyze('fendi', '8BH185-68B-168-3355').ok, true);
  assert.ok((P.analyze('auralee', 'A24AJ01MG').item || '').includes('ジャケット'));
  assert.ok((P.analyze('cpcompany', '07CMTS099A').season || '').includes('2019AW'));
  assert.ok((P.analyze('cpcompany', '20CMOW005A').item || '').includes('アウター'));
  const mon = P.analyze('moncler', 'G20931A00109');
  assert.ok(mon.seasonCandidates.includes('2021AW'));
  assert.ok((mon.item || '').includes('ウィメンズ'));
  assert.ok(!P.analyze('patagonia', '23056F9', 'カラーコードあり').seasonCandidates.some(c => c.startsWith('198')));
  assert.ok((P.analyze('thenorthface', 'NDW92555').item || '').includes('レディース'));
  assert.ok((P.analyze('canadagoose', '2506L').item || '').includes('Kensington'));
  assert.strictEqual(P.analyze('canadagoose', '4660M', 'CL2558986').confidence, 'low');
  assert.ok((P.analyze('woolrich', 'CFWOOU0483MBUT0001', 'WOOLEN MILLS').season || '').includes('2006年以降'));
  assert.ok((P.analyze('offwhite', 'OMBB034E18').season || '').includes('2018年候補'));
  assert.strictEqual(P.analyze('levis', '501', '大文字E ケアタグあり').season, null);
  assert.ok((P.analyze('nudiejeans', 'Lean Dean').item || '').includes('スリムテーパード'));
  assert.ok((P.analyze('thombrowne', 'MJC001A-F0920-001').item || '').includes('ジャケット'));
  assert.ok((P.analyze('supreme', 'FW26KN53').item || '').includes('ニット'));
});


test('NIKE style code and production dates', () => {
  const r = P.analyze('nike', 'DD1391-100', '05/12/21-07/08/21');
  assert.strictEqual(r.ok, true);
  assert.ok(r.season?.includes('2021'));
  const a = P.analyze('nike', 'CW2288-111', 'SP20');
  assert.ok(a.season?.includes('2020'));
  const bare = P.analyze('nike', '555088-101');
  assert.strictEqual(bare.ok, true);
  assert.strictEqual(bare.season, null);
});

test('POST ARCHIVE FACTION collection numbers', () => {
  assert.ok(P.analyze('postarchivefaction', '7.0 JACKET RIGHT').season?.includes('2024AW'));
  assert.ok(P.analyze('postarchivefaction', '7.0 JACKET RIGHT').line?.includes('RIGHT'));
  assert.ok(P.analyze('postarchivefaction', '7.0OJL WG').season?.includes('2024AW'));
  assert.ok(P.analyze('postarchivefaction', '7.0OJL WG').line?.includes('LEFT'));
  assert.ok(P.analyze('postarchivefaction', '60OJCB').season?.includes('2024SS'));
  assert.ok(P.analyze('postarchivefaction', '60OJCB').line?.includes('CENTER'));
  assert.ok(P.analyze('postarchivefaction', '5.1 OHC-B').season?.includes('2023AW'));
  assert.ok(P.analyze('postarchivefaction', '4.0+ ODL-BL').season?.includes('2021AW'));
  assert.ok(P.analyze('postarchivefaction', '1.0').season?.includes('2018AW'));
  assert.ok(P.analyze('postarchivefaction', '8.0').season?.includes('2025SS'));
  assert.ok(P.analyze('postarchivefaction', '26SS').season?.includes('2026SS'));
  assert.strictEqual(P.analyze('postarchivefaction', '9.0 JACKET').ok, false);
  assert.strictEqual(P.analyze('postarchivefaction', 'JACKET').ok, false);
});

test("overnight 2026-12-25: every brand placeholder example parses ok (104 brands)", () => {
  const { BRANDS } = require("../src/data/brands") as typeof import("../src/data/brands");
  assert.strictEqual(BRANDS.length, 104);
  for (const b of BRANDS) {
    const ex = b.codePlaceholder.replace(/^例:\s*/, "").trim();
    assert.ok(ex, `${b.id} has no placeholder example`);
    assert.strictEqual(P.analyze(b.id, ex, "", null).ok, true, `${b.id} example ${ex} should parse`);
  }
});

test("overnight 2026-12-25: Dries 271 is 2027SS not 1927, full-width parses, future downgraded", () => {
  assert.strictEqual(P.analyze("dries", "271-010224-4020", "", null).season, "2027SS");
  assert.strictEqual(P.analyze("cdg", "ＰＧ－Ｊ００１", "ＡＤ２０２０", null).season, "2021SS");
  const rick = P.analyze("rick", "RU02Z2395", "", null);
  assert.strictEqual(rick.confidence, "low");
  assert.ok(rick.alerts.some((a) => a.text.includes("現在より先")));
  const cdg = P.analyze("cdg", "PG-J001", "AD2020", null);
  assert.ok(!cdg.alerts.some((a) => a.level === "alert"));
});

test("overnight 2026-12-25: DESCENDANT street-YY codes", () => {
  assert.strictEqual(P.analyze("descendant", "261ATDS-STM02S", "", null).season, "2026SS");
  assert.strictEqual(P.analyze("descendant", "262MADS-JKM01", "", null).season, "2026AW");
  assert.strictEqual(P.analyze("descendant", "252EMDS-HT02", "", null).season, "2025AW");
});
