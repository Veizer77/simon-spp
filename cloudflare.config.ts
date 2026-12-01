import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  accountId: "56539e765715a7df717cddb17ab43c68",
  worker: defineWorker({
    name: "simon-spp",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-11-30",
    compatibilityFlags: ["nodejs_compat"],
    workersDev: true,
    previewUrls: false,
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*", "!/assets/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      SIMON_STATE_KV: bindings.kv({
        id: "8e3c1e994a1c418490dcd4adc4e0c17c",
      }),
      ADMIN_USERNAME: bindings.secret(),
      ADMIN_PASSWORD: bindings.secret(),
      SESSION_SECRET: bindings.secret(),
    },
  }),
});
