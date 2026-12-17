import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.zhyar.clanwar",
  appName: "ZHYAR CLAN WAR",
  webDir: "out",
  bundledWebRuntime: false,
  android: { allowMixedContent: false },
};

export default config;
