import { usersQueries } from "@/api";
import { useQuery } from "@tanstack/react-query";

export function usePublicUser(id?: number) {
  return useQuery({
    queryKey: ["public-user", id],
    queryFn: () => {
      if (id === undefined) {
        throw new Error("User ID is required");
      }
      return usersQueries.getPublicUser(id);
    },
    enabled: id !== undefined,
  });
}
