import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useAuthStore } from "@/features/auth/auth-store";
import { paymentMethodsKey } from "@/features/orders/payment-methods";
import { refreshCashSessionData } from "@/features/cash-session/cash-session-query";
import { settingsUrl, useStoreSettings, type StoreSettings } from "./store-settings-query";
import { request } from "@/lib/api";

type SettingsPatch = Partial<Pick<StoreSettings, "shift" | "ppn" | "hpp_enabled" | "cash_tolerance" | "payment">>;
type SettingsUpdate = (current: StoreSettings) => SettingsPatch;
type QrisUpload = { file: File; paymentCode: string };
export type SaveStoreSettings = (change: SettingsUpdate, upload?: QrisUpload) => Promise<void>;
type SettingsResponse = { status: string; msg?: string; data?: Partial<StoreSettings> };

function settingsBody(patch: SettingsPatch, upload?: QrisUpload) {
  const body = upload ? new FormData() : new URLSearchParams();

  function append(name: string, value: unknown) {
    if (value === undefined) return;
    if (Array.isArray(value) && value.length === 0) {
      body.append(name, "[]");
      return;
    }
    if (value !== null && typeof value === "object") {
      for (const [key, entry] of Object.entries(value)) append(`${name}[${key}]`, entry);
      return;
    }
    body.append(name, typeof value === "boolean" ? String(Number(value)) : String(value ?? ""));
  }

  for (const [key, value] of Object.entries(patch)) append(key, value);
  if (body instanceof FormData && upload) {
    body.append("qris", upload.file);
    body.append("qris_payment_code", upload.paymentCode);
  }
  return body;
}

export function useEditableStoreSettings(allowEmptySettings = false) {
  const queryClient = useQueryClient();
  const { query: { data, isPending, error, refetch, isFetching }, queryKey } = useStoreSettings();
  const storeId = useAuthStore((state) => state.session?.account.store?.id || state.session?.account.event_id);
  const emptySettings: StoreSettings | undefined = allowEmptySettings && storeId ? {
    store_id: storeId,
    shift: [],
    ppn: { value: 0, is_active: false },
    payment: [],
  } : undefined;
  const settings = data === null ? emptySettings : data;
  const { mutateAsync: update } = useMutation({
    scope: { id: JSON.stringify(queryKey) },
    mutationFn: async ({ change, upload }: { change: SettingsUpdate; upload?: QrisUpload }) => {
      const account = useAuthStore.getState().session?.account;
      await queryClient.cancelQueries({ queryKey, exact: true });
      const cached = queryClient.getQueryData<StoreSettings | null>(queryKey);
      const current = cached === null ? emptySettings : cached;
      if (!current) throw new Error("Pengaturan toko belum dimuat.");

      const patch = change(current);
      if (!upload && !Object.keys(patch).length) return;
      const response = await request<SettingsResponse | null>({
        url: settingsUrl,
        method: "POST",
        params: { action: "edit_setting" },
        data: settingsBody(patch, upload),
      }).catch((error: unknown) => {
        if (isAxiosError<SettingsResponse>(error) && error.response?.data?.msg) {
          throw new Error(error.response.data.msg);
        }
        throw error;
      });
      if (response?.status !== "success") {
        throw new Error(response?.msg || "Gagal menyimpan pengaturan.");
      }

      await queryClient.cancelQueries({ queryKey, exact: true });
      const updatingHpp = patch.hpp_enabled !== undefined;
      if (!updatingHpp) queryClient.setQueryData(queryKey, { ...current, ...patch, ...response.data });
      if (patch.shift || patch.cash_tolerance !== undefined) refreshCashSessionData(queryClient);
      const paymentStoreId = response.data?.store_id || account?.store?.id || account?.event_id || current.store_id;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey, exact: true }, { throwOnError: updatingHpp }),
        ...(patch.payment || patch.ppn || upload
          ? [queryClient.invalidateQueries({ queryKey: paymentMethodsKey(paymentStoreId) })]
          : []),
        ...(patch.payment ? [queryClient.invalidateQueries({ queryKey: ["transactions", queryKey[2]] })] : []),
      ]);
      if (updatingHpp && queryClient.getQueryData<StoreSettings | null>(queryKey)?.hpp_enabled !== patch.hpp_enabled) {
        throw new Error("Status HPP belum tersimpan di server.");
      }
    },
    meta: { toast: false },
  });
  const save: SaveStoreSettings = (change, upload) => update({ change, upload });
  return { data, settings, isPending, error, refetch, isFetching, save };
}
