import { meQueries } from "@/api";
import { useQuery } from "@tanstack/react-query";

export function useEcoStats() {
  return useQuery({
    queryKey: ["eco-stats"],
    queryFn: () => meQueries.getEcoStats(),
  });
}
