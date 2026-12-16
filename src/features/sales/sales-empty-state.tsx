import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

export function SalesEmptyState({
  userScoped,
  hasQuery,
  onReset,
}: {
  userScoped: boolean;
  hasQuery: boolean;
  onReset: () => void;
}) {
  const { t } = useTranslation();
  if (userScoped) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        {t("sales.emptyUserScoped")}
      </p>
    );
  }

  return (
    <div className="py-16 text-center">
      <h2 className="text-sm font-medium">
        {hasQuery ? t("sales.emptyNotFound") : t("sales.emptyTitle")}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {hasQuery
          ? t("sales.emptyNotFoundDesc")
          : t("sales.emptyDesc")}
      </p>
      {hasQuery && (
        <Button
          type="button"
          variant="outline"
          className="mt-4"
          onClick={onReset}
        >
          {t("sales.resetSearch")}
        </Button>
      )}
    </div>
  );
}
