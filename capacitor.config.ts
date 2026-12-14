import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.waked.Lynx",
  appName: "Lynx",
  webDir: "dist",
  plugins: { SystemBars: { style: "LIGHT", initialViewportFitValueHint: "cover" } },
};
export default config;
