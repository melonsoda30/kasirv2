import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

export function SalesLoadError({
  loading,
  onRetry,
}: {
  loading: boolean;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="space-y-3 py-16 text-center">
      <p className="text-sm">{t("sales.loadError")}</p>
      <Button
        type="button"
        variant="outline"
        loading={loading}
        onClick={onRetry}
      >
        {t("sales.retry")}
      </Button>
    </div>
  );
}
