import path from "node:path";
import { defineConfig } from "vitest/config";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";

const alias = { "@": path.join(import.meta.dirname, "src") };

export default defineConfig({
  test: {
    projects: [
      {
        // Plain unit tests: cost engine, usage adapters, pricing import.
        resolve: { alias },
        test: {
          name: "unit",
          environment: "node",
          include: ["src/**/*.test.ts"],
        },
      },
      {
        // Every story runs as a test in a headless browser.
        extends: true,
        resolve: { alias },
        plugins: [storybookTest({ configDir: path.join(import.meta.dirname, ".storybook") })],
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({
              // Set CHROME_PATH to use an installed Chrome instead of `npx playwright install chromium`.
              launchOptions: process.env.CHROME_PATH
                ? { executablePath: process.env.CHROME_PATH }
                : {},
              // COLOR_SCHEME=dark runs every story (and its accessibility checks) in dark mode.
              contextOptions: { colorScheme: process.env.COLOR_SCHEME === "dark" ? "dark" : "light" },
            }),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
