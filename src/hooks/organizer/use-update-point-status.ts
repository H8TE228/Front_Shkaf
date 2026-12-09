import { organizerQueries } from "@/api";
import { queryClient } from "@/lib";
import type { TPointStatus } from "@/types";
import { useMutation } from "@tanstack/react-query";
import type { AxiosError } from "axios";

export function useUpdatePointStatus() {
  return useMutation<
    TPointStatus,
    AxiosError,
    { pointId: number; status: TPointStatus["status"] }
  >({
    mutationFn: organizerQueries.updatePointStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["exchangePoints"] });
    },
  });
}
