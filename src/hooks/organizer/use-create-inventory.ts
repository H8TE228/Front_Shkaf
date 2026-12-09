import { organizerQueries } from "@/api";
import { queryClient } from "@/lib";
import type { TInventory, TInventoryCreateRequest } from "@/types";
import { useMutation } from "@tanstack/react-query";
import type { AxiosError } from "axios";

export function useCreateInventory() {
  return useMutation<
    TInventory,
    AxiosError,
    { pointId: number; data: TInventoryCreateRequest }
  >({
    mutationFn: organizerQueries.createInventory,
    onSuccess: (_, { pointId }) => {
      queryClient.invalidateQueries({ queryKey: ["inventory", pointId] });
    },
  });
}
