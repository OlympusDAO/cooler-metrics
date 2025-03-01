import { GraphQLClient } from "graphql-request";

const GRAPHQL_ENDPOINT =
  "https://api.studio.thegraph.com/query/46563/cooler-loans/version/latest/graphql";

export const graphqlClient = new GraphQLClient(GRAPHQL_ENDPOINT);
