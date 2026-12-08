import { meQueries } from "@/api";
import type { TRecentlyViewedQueryParams } from "@/types";
import { useQuery } from "@tanstack/react-query";

export function useRecentlyViewed(params?: TRecentlyViewedQueryParams) {
  return useQuery({
    queryKey: ["recently-viewed", params],
    queryFn: () => meQueries.getRecentlyViewed(params),
  });
}
