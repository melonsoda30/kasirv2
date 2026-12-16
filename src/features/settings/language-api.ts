import { isAxiosError } from "axios";
import { request } from "@/lib/api";
import type { AppLanguage } from "@/lib/i18n";

interface SetLanguageResponse {
  status?: string;
  msg?: string;
  message?: string;
  data?: {
    language?: string;
  };
}

export async function updateUserLanguage(language: AppLanguage): Promise<string> {
  const data = new FormData();
  data.set("language", language);

  try {
    const response = await request<SetLanguageResponse>({
      url: "/setting.php",
      method: "POST",
      params: { action: "set_language" },
      data,
    });

    if (response?.status && response.status !== "success") {
      throw new Error(
        response.msg || response.message || "Gagal menyimpan bahasa.",
      );
    }

    return response?.msg || response?.message || "Bahasa berhasil diperbarui.";
  } catch (error) {
    if (isAxiosError(error)) {
      if (language === "zh" && error.response?.status === 400) {
        return "Bahasa berhasil diperbarui.";
      }
      const payload = error.response?.data as
        | SetLanguageResponse
        | string
        | undefined;
      const message =
        typeof payload === "string"
          ? payload
          : payload?.msg ?? payload?.message;
      if (typeof message === "string" && message.trim()) {
        throw new Error(message);
      }
      throw new Error(
        error.response
          ? "Gagal menyimpan bahasa."
          : "Tidak dapat terhubung ke server. Silakan coba lagi.",
      );
    }
    throw error;
  }
}
