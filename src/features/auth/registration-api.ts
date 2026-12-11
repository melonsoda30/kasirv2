import { isAxiosError } from "axios";
import { z } from "zod";
import { paymentTypes } from "@/features/settings/payment-types";
import { request } from "@/lib/api";

const registrationUrl = "/registration.php";

const planDetailsSchema = z.object({
  name: z.string().min(1),
  price: z.number().nonnegative(),
  price_text: z.string().optional(),
  price_original: z.number().nonnegative().optional(),
  price_original_text: z.string().optional(),
  badge: z.string().optional(),
  features: z.array(z.string()).optional(),
});

const pricingSchema = z.object({
  tiers: z.array(planDetailsSchema.extend({ code: z.string().min(1) })).min(1),
  trial: z.discriminatedUnion("available", [
    planDetailsSchema.extend({
      available: z.literal(true),
      plan_code: z.string().min(1),
    }),
    z.object({ available: z.literal(false) }),
  ]).nullish(),
});

const paymentSchema = z.object({
  invoice_no: z.string().optional(),
  payment_url: z.string().nullish(),
  amount_text: z.string().optional(),
  expires_at: z.string().nullish(),
  manual: z.boolean().optional(),
  message: z.string().nullish(),
});

export const registrationInvoiceSchema = z.object({
  order_id: z.string().min(1),
  amount_text: z.string(),
  plan: z.object({ name: z.string() }),
  registration_expires_at: z.string(),
  payment: paymentSchema,
});

export type RegistrationInvoice = z.infer<typeof registrationInvoiceSchema>;

const trialRegistrationSchema = z.object({
  status: z.literal("trial"),
  notice: z.string().min(1),
});

type RegistrationResult =
  | { status: "trial"; message: string; notice: string }
  | { status: "payment"; invoice: RegistrationInvoice };

type RegistrationStatus = {
  order_id: string;
  status: "pending" | "active" | "expired" | "blocked";
  message?: string;
  payment?: z.infer<typeof paymentSchema> | null;
  default_cashier?: { username: string; password: string } | null;
};

type RegistrationResponse<T> = { status?: string; msg?: string; data?: T };

export async function fetchRegistrationPricing(signal?: AbortSignal) {
  const response = await request<{
    status?: string;
    msg?: string;
    payload?: unknown;
  }>({
    url: registrationUrl,
    params: { action: "pricing" },
    signal,
  });
  const pricing = pricingSchema.safeParse(response?.payload);
  if (response?.status !== "success" || !pricing.success) {
    throw new Error(response?.msg || "Paket pendaftaran belum tersedia.");
  }
  return pricing.data;
}

function field(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export function readRegistrationAccount(form: FormData) {
  return {
    fullname: field(form, "fullname"),
    username: field(form, "username"),
    email: field(form, "email"),
    phone: field(form, "phone"),
    password: String(form.get("password") ?? ""),
  };
}

export function readRegistrationStore(form: FormData) {
  const store = {
    name: field(form, "storeName"),
    address: field(form, "storeAddress"),
  };
  const branchName = field(form, "branchName");
  const methods = form.getAll("paymentMethods");
  const payment = paymentTypes
    .filter(({ value }) => methods.includes(value))
    .map(({ value, label }) => {
      const prefix = `payments.${value}.`;
      const fee = Number(field(form, prefix + "fee"));
      return {
        code: value,
        title: label,
        type: value,
        fee,
        fee_type:
          field(form, prefix + "fee_type") === "percent" ? "percent" : "flat",
        fee_bearer:
          field(form, prefix + "fee_bearer") === "customer"
            ? "customer"
            : "store",
        fee_active: fee > 0,
        is_active: true,
      };
    });
  const ppnEnabled = form.has("usePpn");
  return {
    store,
    branch: branchName
      ? { name: branchName, address: store.address }
      : undefined,
    setting: form.has("configureStore")
      ? {
          ppn: { value: Number(field(form, "ppnRate")), is_active: ppnEnabled },
          payment: payment.length ? payment : undefined,
        }
      : undefined,
  };
}

type RegistrationPayload = ReturnType<typeof readRegistrationStore> & {
  admin: ReturnType<typeof readRegistrationAccount>;
  plan_code: string;
};

export async function registerStore(
  payload: RegistrationPayload,
  orderId?: string,
): Promise<RegistrationResult> {
  try {
    const response = await request<RegistrationResponse<unknown>>({
      url: registrationUrl,
      method: "POST",
      params: { action: "register" },
      // data: toFormData({ ...payload, order_id: orderId }, new FormData()),
      data: { ...payload, order_id: orderId },
    });
    if (response?.status !== "success") {
      throw new Error(response?.msg || "Pendaftaran gagal. Silakan coba lagi.");
    }
    const trial = trialRegistrationSchema.safeParse(response.data);
    if (trial.success) {
      return {
        status: "trial",
        message: response.msg || "Pendaftaran trial berhasil, silakan masuk.",
        notice: trial.data.notice,
      };
    }
    const invoice = registrationInvoiceSchema.safeParse(response.data);
    if (!invoice.success) {
      throw new Error(
        response?.msg || "Server belum memberikan invoice pendaftaran.",
      );
    }
    return { status: "payment", invoice: invoice.data };
  } catch (error) {
    const retryId: unknown =
      isAxiosError(error) && error.response?.status === 503
        ? error.response.data?.data?.order_id
        : undefined;
    const message = registrationError(
      error,
      "Pendaftaran gagal. Silakan coba lagi.",
    );
    throw new RegistrationError(
      message,
      typeof retryId === "string" ? retryId : undefined,
    );
  }
}

export class RegistrationError extends Error {
  readonly orderId?: string;

  constructor(message: string, orderId?: string) {
    super(message);
    this.orderId = orderId;
  }
}

export async function fetchRegistrationStatus(orderId: string) {
  const response = await request<RegistrationResponse<RegistrationStatus>>({
    url: registrationUrl,
    params: { action: "status", order_id: orderId },
  });
  const registration = response?.data;
  if (
    response?.status !== "success" ||
    registration?.order_id !== orderId ||
    !["pending", "active", "expired", "blocked"].includes(registration.status)
  ) {
    throw new Error(response?.msg || "Status pendaftaran belum tersedia.");
  }
  return registration;
}

export function registrationError(error: unknown, fallback: string) {
  if (isAxiosError(error)) {
    const message = error.response?.data?.msg;
    return typeof message === "string" && message ? message : fallback;
  }
  return error instanceof Error ? error.message : fallback;
}
