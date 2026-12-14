import { NextResponse } from "next/server";
import { mfgDatabaseView } from "@/lib/manufacturing";
import { MFG_HISTORY } from "@/lib/manufacturing/history";
import { todayJst } from "@/lib/inquiries/summary";

// お客様の画面「製造業データベース」の数字と例。知識表のデータは大きいので、ブラウザに送らずここでまとめる。
// 会社の説明はURLに載せない（POSTの本文で受け取り、ログにも出さない）。
export async function POST(req: Request) {
  let body: { business?: unknown };
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const business = typeof body.business === "string" ? body.business.slice(0, 2000) : "";
  return NextResponse.json(mfgDatabaseView(business, todayJst(), MFG_HISTORY));
}
