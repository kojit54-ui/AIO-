// 製造業の知識表（国内）の件数の移り変わり。お客様の画面「製造業データベース」で、増えていることを見せる（2026-12-14 田村さん）。
// 知識表を足したら、いちばん上に1行足す（日付は足した日、件数は国内の件数）。data.json の件数とそろっているかはテストで確かめる。

export interface MfgHistoryPoint {
  /** YYYY-MM-DD（日本時間） */
  date: string;
  /** 国内の件数 */
  domestic: number;
}

export const MFG_HISTORY: MfgHistoryPoint[] = [
  { date: "2027-01-01", domestic: 16739 },
  { date: "2026-12-31", domestic: 16400 },
  { date: "2026-12-29", domestic: 16231 },
  { date: "2026-12-28", domestic: 15909 },
  { date: "2026-12-25", domestic: 15715 },
  { date: "2026-12-24", domestic: 15405 },
  { date: "2026-12-22", domestic: 15207 },
  { date: "2026-12-21", domestic: 14899 },
  { date: "2026-12-18", domestic: 14697 },
  { date: "2026-12-17", domestic: 14398 },
  { date: "2026-12-15", domestic: 14177 },
  { date: "2026-12-14", domestic: 13869 },
  { date: "2026-12-11", domestic: 13650 },
  { date: "2026-12-10", domestic: 13360 },
  { date: "2026-12-08", domestic: 13141 },
  { date: "2026-12-07", domestic: 12845 },
  { date: "2026-12-04", domestic: 12616 },
  { date: "2026-12-01", domestic: 12352 },
  { date: "2026-11-27", domestic: 12064 },
  { date: "2026-11-24", domestic: 11770 },
  { date: "2026-11-20", domestic: 11475 },
  { date: "2026-11-17", domestic: 11182 },
  { date: "2026-11-13", domestic: 10837 },
  { date: "2026-11-12", domestic: 10522 },
  { date: "2026-11-05", domestic: 6683 },
  { date: "2026-11-04", domestic: 213 },
];
