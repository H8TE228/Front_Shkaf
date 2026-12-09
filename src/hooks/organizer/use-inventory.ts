import { organizerQueries } from "@/api";
import { useQuery } from "@tanstack/react-query";

export function useInventory(pointId: number | null) {
  return useQuery({
    queryKey: ["inventory", pointId],
    queryFn: () => organizerQueries.getInventory(pointId!),
    enabled: pointId !== null,
  });
}
