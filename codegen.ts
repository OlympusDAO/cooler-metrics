import type { CodegenConfig } from "@graphql-codegen/cli";
import { config as dotenvConfig } from "dotenv";

// Load environment variables from .env file
dotenvConfig();

const config: CodegenConfig = {
  schema: process.env.VITE_COOLER_METRICS_SUBGRAPH,
  documents: ["app/**/*.graphql"],
  generates: {
    "./app/types/graphql.ts": {
      plugins: [
        "typescript",
        "typescript-operations",
        "typescript-react-query",
      ],
      config: {
        fetcher: {
          fetchParams: {
            headers: {
              "Content-Type": "application/json",
            },
          },
          endpoint: process.env.VITE_COOLER_METRICS_SUBGRAPH || "",
        },
        dedupeFragments: true,
        legacyMode: false,
        useTypeImports: true,
        exposeQueryKeys: true,
        exposeFetcher: true,
        reactQueryVersion: 5, // Specify v5
        addInfiniteQuery: true
      },
    },
  },
};

export default config;
