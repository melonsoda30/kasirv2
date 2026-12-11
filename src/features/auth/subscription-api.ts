import { z } from "zod";
import { request } from "@/lib/api";
import { registrationError } from "./registration-api";

const subscriptionUrl = "/registration.php";
const periodDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const renewalInvoiceSchema = z.object({
  created: z.boolean(),
  invoice_no: z.string().min(1),
  payment_url: z.string().nullish(),
  amount: z.number().nonnegative(),
  amount_text: z.string().min(1),
  duration_months: z.number().int().positive(),
  account_count: z.number().int().nonnegative(),
  period_end: z.union([periodDate, z.literal("")]),
  expires_at: z.string().nullish(),
  manual: z.boolean(),
  message: z.string().nullish(),
});

export const pendingRenewalSchema = z.object({
  invoice: renewalInvoiceSchema,
  previousExpiry: z.string().nullish(),
  plan: z.object({ code: z.string(), name: z.string() }).optional(),
});

export type PendingRenewal = z.infer<typeof pendingRenewalSchema>;

const renewalStatusSchema = z.object({
  license: z
    .object({
      status: z.string(),
      status_label: z.string(),
      expires_at: periodDate.nullish(),
      plan_code: z.string().optional(),
      plan_name: z.string().optional(),
    })
    .nullish(),
});

type SubscriptionResponse = { status?: string; msg?: string; data?: unknown };

export async function createRenewal(planCode?: string) {
  const data = new FormData();
  if (planCode) data.set("plan_code", planCode);
  try {
    const response = await request<SubscriptionResponse>({
      url: subscriptionUrl,
      method: "POST",
      params: { action: "renew" },
      data,
    });
    const invoice = renewalInvoiceSchema.safeParse(response?.data);
    if (response?.status !== "success" || !invoice.success) {
      throw new Error(response?.msg || "Tagihan langganan belum tersedia.");
    }
    return invoice.data;
  } catch (error) {
    throw new Error(
      registrationError(error, "Gagal membuat tagihan langganan."),
      { cause: error },
    );
  }
}

export async function fetchRenewalStatus(signal?: AbortSignal) {
  try {
    const response = await request<SubscriptionResponse>({
      url: subscriptionUrl,
      params: { action: "renew_status" },
      signal,
    });
    const status = renewalStatusSchema.safeParse(response?.data);
    if (response?.status !== "success" || !status.success) {
      throw new Error(response?.msg || "Status perpanjangan belum tersedia.");
    }
    return status.data;
  } catch (error) {
    throw new Error(
      registrationError(error, "Gagal memeriksa pembayaran langganan."),
      { cause: error },
    );
  }
}

type RenewalStatus = Awaited<ReturnType<typeof fetchRenewalStatus>>;

export function confirmedRenewal(
  pending: PendingRenewal | undefined,
  status: RenewalStatus | undefined,
) {
  const license = status?.license;
  if (!pending || license?.status !== "active" || !license.expires_at) return;
  const expiry = license.expires_at.slice(0, 10);
  const periodEnd = pending.invoice.period_end.slice(0, 10);
  const previousExpiry = pending.previousExpiry?.slice(0, 10);
  if (!periodEnd && !previousExpiry) return;
  if (
    (periodEnd && expiry < periodEnd) ||
    (previousExpiry && expiry <= previousExpiry)
  )
    return;
  return { ...license, expires_at: expiry };
}
