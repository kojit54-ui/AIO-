"use client";

// カード登録が終わったことを1回だけ数える（読み直しや「もう一度確かめる」で二重に数えない）。
// 2026-12-24 田村さん「まずは1度購入されること」。申し込みのどこで止まったかを見るため。

import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";

export function TrackStart({ status }: { status: string }) {
  useEffect(() => {
    const key = "aio-trial-start-tracked";
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      // 保存できない設定のブラウザでも、数えることはする
    }
    trackEvent("trial_start", { status });
  }, [status]);
  return null;
}
