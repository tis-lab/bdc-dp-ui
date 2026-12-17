import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CriteriaProvider } from "../contexts/CriteriaContext";

export const AUTH_ENDPOINT = "/api/cb/auth/query";
export const OPEN_ENDPOINT = "/api/cb/open/query";

export const createWrapper = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <CriteriaProvider>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </CriteriaProvider>
  );
  return { client, wrapper };
};
