import type { NextConfig } from "next";
import path from "node:path";

/** Turbopack sonst oft ~/package-lock.json als Root — dann laden Chunks/HMR nicht zuverlässig. */
const nextConfig: NextConfig = {
  turbopack: {
    root: path.join(__dirname),
  },
  // Alte Adressen aus der Fassung vor dem Umbau auf die innerklinische Reanimation.
  async redirects() {
    const zu = (source: string, destination: string) => ({ source, destination, permanent: false });
    return [
      zu("/bls/:id*", "/"),
      zu("/als/:id*", "/"),
      zu("/learn/:id*", "/wissen"),
      zu("/aed", "/wissen"),
      zu("/progress", "/lernstand"),
      zu("/guideline", "/leitlinie"),
      zu("/method", "/methode"),
    ];
  },
  experimental: {
    // Verhindert SST-/Compaction-Fehler („Persisting failed“, „Compaction failed“), wenn der
    // Dev-Cache korrupt ist, iCloud/Desktop sync greift oder zwei `next dev` laufen.
    turbopackFileSystemCacheForDev: false,
  },
};

export default nextConfig;
