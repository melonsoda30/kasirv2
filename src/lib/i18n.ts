import i18n from "i18next";
import { initReactI18next } from "react-i18next";

const LANGUAGE_STORAGE_KEY = "kasirv2.language";

export type AppLanguage = "id" | "en" | "ja" | "zh";

export const SUPPORTED_LANGUAGES: ReadonlyArray<{
  value: AppLanguage;
  label: string;
}> = [
  { value: "id", label: "Indonesia" },
  { value: "en", label: "English" },
  { value: "ja", label: "日本語" },
  { value: "zh", label: "中文" },
];

export function isAppLanguage(value: unknown): value is AppLanguage {
  return value === "id" || value === "en" || value === "ja" || value === "zh";
}

function getSavedLanguage(): AppLanguage {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isAppLanguage(saved)) return saved;
  } catch {
    // Ignore storage read errors.
  }
  return "id";
}

export function getCurrentLanguage(): AppLanguage {
  const current = i18n.resolvedLanguage ?? i18n.language;
  if (isAppLanguage(current)) return current;
  return "id";
}

export async function setAppLanguage(language: AppLanguage) {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Ignore storage write errors.
  }
  if (typeof document !== "undefined") {
    document.documentElement.lang = language;
  }
  await i18n.changeLanguage(language);
}

const resources = {
  id: {
    translation: {
      login: {
        subtitle: "Masuk untuk mulai mengelola bisnis Anda hari ini.",
        usernameLabel: "Username",
        usernamePlaceholder: "Username",
        passwordLabel: "Password",
        showPassword: "Tampilkan password",
        hidePassword: "Sembunyikan password",
        rememberMe: "Ingat saya",
        forgotPassword: "Lupa password?",
        submit: "Login",
        submitting: "Sedang masuk…",
        noAccount: "Belum punya akun?",
        register: "Daftar",
        languageLabel: "Bahasa",
      },
    },
  },
  en: {
    translation: {
      login: {
        subtitle: "Sign in to start managing your business today.",
        usernameLabel: "Username",
        usernamePlaceholder: "Username",
        passwordLabel: "Password",
        showPassword: "Show password",
        hidePassword: "Hide password",
        rememberMe: "Remember me",
        forgotPassword: "Forgot password?",
        submit: "Login",
        submitting: "Signing in…",
        noAccount: "Don't have an account?",
        register: "Sign up",
        languageLabel: "Language",
      },
    },
  },
  ja: {
    translation: {
      login: {
        subtitle: "ログインして今日のビジネス管理を始めましょう。",
        usernameLabel: "ユーザー名",
        usernamePlaceholder: "ユーザー名",
        passwordLabel: "パスワード",
        showPassword: "パスワードを表示",
        hidePassword: "パスワードを非表示",
        rememberMe: "ログイン状態を保持",
        forgotPassword: "パスワードをお忘れですか？",
        submit: "ログイン",
        submitting: "ログイン中…",
        noAccount: "アカウントをお持ちでないですか？",
        register: "新規登録",
        languageLabel: "言語",
      },
    },
  },
  zh: {
    translation: {
      login: {
        subtitle: "登录以开始管理您今天的业务。",
        usernameLabel: "用户名",
        usernamePlaceholder: "用户名",
        passwordLabel: "密码",
        showPassword: "显示密码",
        hidePassword: "隐藏密码",
        rememberMe: "记住我",
        forgotPassword: "忘记密码？",
        submit: "登录",
        submitting: "正在登录…",
        noAccount: "还没有账号？",
        register: "注册",
        languageLabel: "语言",
      },
    },
  },
} as const;

const initialLanguage = getSavedLanguage();

void i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage,
  fallbackLng: "id",
  interpolation: {
    escapeValue: false,
  },
});

if (typeof document !== "undefined") {
  document.documentElement.lang = initialLanguage;
}

export default i18n;
