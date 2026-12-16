import { isAxiosError } from "axios";
import { authUrl, request } from "@/lib/api";

interface PasswordResetApiResponse {
  status?: string;
  msg?: string;
  message?: string;
}

export function passwordResetError(error: unknown, fallback: string) {
  if (isAxiosError(error)) {
    const data = error.response?.data as PasswordResetApiResponse | string | undefined;
    const message =
      typeof data === "string" ? data : data?.msg ?? data?.message;
    if (typeof message === "string" && message.trim()) return message;
    return error.response
      ? fallback
      : "Tidak dapat terhubung ke server. Silakan coba lagi.";
  }
  return error instanceof Error && error.message.trim()
    ? error.message
    : fallback;
}

export async function requestPasswordReset(email: string): Promise<string> {
  const normalized = email.trim();
  if (!normalized) {
    throw new Error("Parameter email wajib diisi.");
  }

  const data = new FormData();
  data.set("action", "forgot_password");
  data.set("email", normalized);

  const response = await request<PasswordResetApiResponse>({
    url: authUrl,
    method: "POST",
    data,
  });

  if (response?.status && response.status !== "success") {
    throw new Error(
      response.msg || response.message || "Gagal mengirim permintaan reset password.",
    );
  }

  return (
    response?.msg ||
    response?.message ||
    "Jika email terdaftar, link reset password sudah kami kirim ke email tersebut."
  );
}

export async function confirmPasswordReset(
  token: string,
  newPassword: string,
): Promise<string> {
  const normalized = token.trim();
  if (!normalized) {
    throw new Error("Token verifikasi tidak ditemukan.");
  }
  if (newPassword.length < 8) {
    throw new Error("Password baru minimal 8 karakter.");
  }

  const data = new FormData();
  data.set("action", "reset_password");
  data.set("token", normalized);
  data.set("password", newPassword);

  const response = await request<PasswordResetApiResponse>({
    url: authUrl,
    method: "POST",
    data,
  });

  if (response?.status && response.status !== "success") {
    throw new Error(
      response.msg || response.message || "Gagal mengubah password.",
    );
  }

  return (
    response?.msg ||
    response?.message ||
    "Password berhasil diubah, silakan login kembali."
  );
}
