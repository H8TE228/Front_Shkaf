import type {
  TInventory,
  TInventoryCreateRequest,
  TPointRole,
  TPointStatus,
} from "@/types";
import { api } from "../api";

export const organizerQueries = {
  getMyPointRoles: async () => {
    const res = await api.get<TPointRole[]>("/me/point-roles");
    return res.data;
  },

  getInventory: async (pointId: number) => {
    const res = await api.get<TInventory[]>(
      `/organizer/points/${pointId}/inventory`,
    );
    return res.data;
  },

  createInventory: async ({
    pointId,
    data,
  }: {
    pointId: number;
    data: TInventoryCreateRequest;
  }) => {
    const res = await api.post<TInventory>(
      `/organizer/points/${pointId}/inventory`,
      data,
    );
    return res.data;
  },

  updatePointStatus: async ({
    pointId,
    status,
  }: {
    pointId: number;
    status: TPointStatus["status"];
  }) => {
    const res = await api.patch<TPointStatus>(
      `/organizer/points/${pointId}/status`,
      { status },
    );
    return res.data;
  },
};
