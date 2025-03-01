import type { CodegenConfig } from "@graphql-codegen/cli";

const config: CodegenConfig = {
  schema:
    "https://api.studio.thegraph.com/query/100912/cl-test/version/latest",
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
          endpoint:
            "https://api.studio.thegraph.com/query/100912/cl-test/version/latest",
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
