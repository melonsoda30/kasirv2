import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/features/auth/auth-store";
import { API_BASE_URL, isEmptyListResponse, request } from "@/lib/api";

type SettingItem = { code: string; title: string; is_active: boolean };

export type PaymentFeeBearer = "store" | "customer";

export type StoreSettings = {
  store_id: string;
  shift: (SettingItem & { start_time?: string; end_time?: string })[];
  shift_mode?: "none" | "shift";
  cash_tolerance?: number;
  ppn: { value: number; is_active: boolean };
  hpp?: { is_active: boolean };
  payment: (SettingItem & {
    type: string;
    fee: number;
    fee_type: string;
    fee_active: boolean;
    fee_bearer: PaymentFeeBearer;
    image: string;
  })[];
};

export const settingsUrl = "/admin/setting.php";

export async function clearStoreCache() {
  const response = await request<{ status: string; msg?: string } | null>({
    url: settingsUrl,
    method: "POST",
    params: { action: "clear_cache" },
  });
  if (response?.status !== "success") {
    throw new Error(response?.msg || "Gagal membersihkan cache.");
  }
}

export function isPaymentFeeBearer(value: unknown): value is PaymentFeeBearer {
  return value === "store" || value === "customer";
}

export async function fetchStoreSettings(signal?: AbortSignal): Promise<StoreSettings | null> {
  const response = await request<{ status: string; msg?: string; data?: StoreSettings | null } | null>({
    url: settingsUrl,
    method: "GET",
    params: { action: "setting" },
    signal,
  });
  if (isEmptyListResponse(response) || (response?.status === "success" && response.data === null)) return null;
  if (response?.status !== "success" || !response.data) {
    throw new Error(response?.msg || "Gagal memuat pengaturan.");
  }
  const data = response.data;
  const shift = data.shift ?? [];
  const payment = data.payment ?? [];
  if (Array.isArray(data) || !Array.isArray(shift) || !Array.isArray(payment)) {
    throw new Error("Format pengaturan toko dari server tidak valid.");
  }
  return { ...data, shift, payment };
}

export function useStoreSettings() {
  const username = useAuthStore((state) => state.session?.account.account_username);
  const queryKey = ["admin", "settings", username] as const;
  const query = useQuery({
    queryKey,
    enabled: !!username,
    queryFn: ({ signal }) => fetchStoreSettings(signal),
    meta: { toast: false },
  });
  return { query, queryKey };
}

export function paymentImageUrl(image?: string, directory = "admin") {
  if (!image) return undefined;
  try {
    const base = new URL(API_BASE_URL.replace(/\/$/, "") + `/${directory}/`, globalThis.location?.origin);
    const url = new URL(image, base);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}
