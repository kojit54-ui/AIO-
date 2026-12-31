import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      // 2026-12-31 田村さん「まとめる」：同じ問いに答えていた読みものを1本にまとめ、なくした側は残した側へ転送する
      { source: "/column/aio-cost-factors", destination: "/column/aio-cost", permanent: true },
      { source: "/column/ai-names", destination: "/column/llmo", permanent: true },
      { source: "/column/where-to-consult", destination: "/column/aio-choose", permanent: true },
    ];
  },
};

export default nextConfig;
