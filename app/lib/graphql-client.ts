import { GraphQLClient } from "graphql-request";

const GRAPHQL_ENDPOINT =
  "https://api.studio.thegraph.com/query/100912/cl-test/version/latest";

export const graphqlClient = new GraphQLClient(GRAPHQL_ENDPOINT);
