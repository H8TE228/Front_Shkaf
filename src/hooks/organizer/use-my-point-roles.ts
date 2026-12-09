import { organizerQueries } from "@/api";
import { useQuery } from "@tanstack/react-query";

export function useMyPointRoles(enabled = true) {
  return useQuery({
    queryKey: ["myPointRoles"],
    queryFn: organizerQueries.getMyPointRoles,
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}
