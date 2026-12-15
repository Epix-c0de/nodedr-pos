import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface ExpiringBatch {
  batchId: number;
  productId: number;
  name: string;
  unit: string | null;
  code: string | null;
  expiryDate: string;
  remaining: number;
  expired: boolean;
}

export const useExpiring = (days: number) =>
  useQuery({ queryKey: ["stock", "expiry", days], queryFn: () => api.get<ExpiringBatch[]>(`/stock/expiry?days=${days}`) });
