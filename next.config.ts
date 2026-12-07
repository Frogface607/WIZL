import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const isCapacitor = process.env.BUILD_TARGET === 'capacitor';

const nextConfig: NextConfig = {
  output: isCapacitor ? 'export' : undefined,
  images: isCapacitor ? { unoptimized: true } : undefined,
  ...(isCapacitor ? {} : {
    async redirects() {
      return [
        { source: "/:locale(en|th)/:page(pro|pricing|refund)", destination: "/:locale/strains", permanent: false },
        { source: "/:page(pro|pricing|refund)", destination: "/strains", permanent: false },
      ];
    },
  }),
};

export default withNextIntl(nextConfig);
