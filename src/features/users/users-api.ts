import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { z } from "zod";
import {
  isAdminAccount,
  isTrialAccount,
  useAuthStore,
} from "@/features/auth/auth-store";
import { isEmptyListResponse, request } from "@/lib/api";

export interface UserRecord {
  user_store_name: string;
  user_store_id: string;
  user_branch_id: string;
  user_fullname: string;
  user_id: string;
  user_foto: string;
  user_level: string;
  user_level_slug: string;
  user_role: string;
  user_status: "active" | "noactive";
  is_cashier: boolean;
  user_username?: string;
  user_email?: string;
  user_phone?: string;
  user_address?: string;
  needs_payment?: boolean;
  user_license_key?: string | null;
  user_license_status?: string | null;
  user_license_label?: string | null;
  user_license_expires_at?: string | null;
  user_license_plan?: string | null;
  user_last_payment?: string | null;
}

export type UserFields = {
  fullname?: string;
  email?: string;
  phone?: string;
  address?: string;
  level_user?: string;
  is_cashier?: boolean;
  branch_id?: string;
  img?: File;
};

export type UserChange =
  | {
      action: "add_user";
      fields: UserFields & { username: string; password?: string };
    }
  | {
      action: "edit_user";
      userId: string;
      fields: UserFields & { username: string };
    }
  | {
      action: "status_user";
      userId: string;
      status: UserRecord["user_status"];
    };

const cashierPaymentSchema = z.object({
  invoice_no: z.string().nullish(),
  license_key: z.string().nullish(),
  payment_url: z.string().nullish(),
  amount: z.number().nonnegative().optional(),
  amount_text: z.string().optional(),
  duration_months: z.number().int().nonnegative().optional(),
  period_end: z.string().nullish(),
  expires_at: z.string().nullish(),
  method: z.string().nullish(),
  manual: z.boolean().optional(),
  message: z.string().nullish(),
});

export type CashierPayment = z.infer<typeof cashierPaymentSchema>;

export function readCashierPayment(data: unknown) {
  const payment = cashierPaymentSchema.safeParse(data).data;
  if (payment && (payment.invoice_no || payment.payment_url || payment.manual || payment.method === "manual" || (payment.amount ?? 0) > 0)) {
    return payment;
  }
}

type UserChangeResponse = {
  status?: string;
  msg?: string;
  data?: CashierPayment & { user_id?: string; store_id?: string; branch_id?: string };
};

const usersUrl = "/admin/setting";
const messages = {
  add_user: {
    error: "Gagal menambah pengguna.",
    success: "Pengguna berhasil ditambahkan.",
  },
  edit_user: {
    error: "Gagal mengubah pengguna.",
    success: "Pengguna berhasil diperbarui.",
  },
  status_user: {
    error: "Gagal mengubah status pengguna.",
    success: "Status pengguna berhasil diperbarui.",
  },
};

export function userDisplayName(user: UserRecord) {
  return user.user_fullname || user.user_username || user.user_id;
}

export function hasActiveUserLicense(
  user: Pick<UserRecord, "user_license_status">,
) {
  return user.user_license_status?.trim().toLowerCase() === "active";
}

export { isAdminAccount as canManageUsers };

export async function fetchUsers(signal?: AbortSignal): Promise<UserRecord[]> {
  const response = await request<{
    status?: string;
    msg?: string;
    data?: UserRecord[];
  } | null>({
    url: usersUrl,
    method: "GET",
    params: { action: "list_user" },
    signal,
  });
  if (isEmptyListResponse(response)) return [];
  if (response?.status !== "success" || !Array.isArray(response.data)) {
    throw new Error(response?.msg || "Gagal memuat daftar pengguna.");
  }
  if (
    response.data.some(
      (user) => typeof user?.user_id !== "string" || !user.user_id.trim(),
    )
  ) {
    throw new Error("ID pengguna dari server tidak valid.");
  }
  return response.data;
}

export async function fetchCashierStatus(userId: string, signal?: AbortSignal) {
  const response = await request<{
    status?: string;
    msg?: string;
    data?: { status?: string; message?: string; payment?: unknown } | null;
  }>({
    url: "/registration.php",
    method: "GET",
    params: { action: "cashier_status", user_id: userId, role: "admin" },
    signal,
  });
  if (response?.status !== "success") {
    throw new Error(response?.msg || "Gagal memuat status kasir.");
  }
  return response.data ?? null;
}

export async function changeUser(change: UserChange) {
  if (
    change.action === "add_user" &&
    isTrialAccount(useAuthStore.getState().session?.account)
  ) {
    throw new Error(
      "Akun trial tidak dapat membuat pengguna baru selama masa uji.",
    );
  }
  const photo = change.action !== "status_user" ? change.fields.img : undefined;
  const data = photo ? new FormData() : new URLSearchParams();
  data.set("action", change.action);
  if (change.action !== "add_user") data.set("user_id", change.userId);
  if (change.action === "status_user") {
    data.set("status", change.status);
  } else {
    const { fields } = change;
    data.set("username", fields.username.trim());
    for (const field of [
      "fullname",
      "email",
      "phone",
      "address",
      "level_user",
    ] as const) {
      if (fields[field] !== undefined) data.set(field, fields[field].trim());
    }
    if (fields.is_cashier !== undefined)
      data.set("is_cashier", fields.is_cashier ? "1" : "0");
    const branchId = fields.branch_id?.trim();
    if (branchId || (change.action === "edit_user" && branchId !== undefined))
      data.set("branch_id", branchId);
    if (change.action === "add_user") {
      const { password } = change.fields;
      if (password) data.set("password", password);
    }
    if (data instanceof FormData && photo) data.set("img", photo, photo.name);
  }

  const fallback = messages[change.action].error;
  let response: UserChangeResponse | null;
  try {
    response = await request<UserChangeResponse | null>({
      url: usersUrl,
      method: "POST",
      data,
    });
  } catch (error) {
    if (!isAxiosError<UserChangeResponse>(error)) throw error;
    throw new Error(error.response?.data?.msg || fallback, { cause: error });
  }
  if (response?.status !== "success")
    throw new Error(response?.msg || fallback);
  return response;
}

function useUsersQueryKey() {
  const username = useAuthStore(
    (state) => state.session?.account.account_username,
  );
  return ["admin", "users", username] as const;
}

export function useUsers(enabled = true) {
  const queryKey = useUsersQueryKey();
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchUsers(signal),
    enabled: enabled && !!queryKey[2],
    meta: { toast: false },
  });
}

export function useCashierStatus(
  userId: string,
  { enabled = true, poll = false } = {},
) {
  const session = useAuthStore((state) => state.session);
  return useQuery({
    queryKey: [
      "admin",
      "cashier-status",
      session?.account.account_username,
      userId,
    ],
    queryFn: ({ signal }) => fetchCashierStatus(userId, signal),
    enabled:
      enabled &&
      !!session?.token &&
      isAdminAccount(session.account) &&
      !!userId.trim(),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return poll && (!status || status === "pending") ? 5_000 : false;
    },
    refetchIntervalInBackground: poll,
    meta: { toast: false },
  });
}

export function useChangeUser() {
  const queryClient = useQueryClient();
  const queryKey = useUsersQueryKey();
  return useMutation({
    mutationFn: changeUser,
    gcTime: 0,
    scope: { id: JSON.stringify(queryKey) },
    onSuccess: async (_, change) => {
      await queryClient.invalidateQueries({ queryKey, exact: true });
      toast.success(messages[change.action].success);
    },
    meta: { toast: false },
  });
}
