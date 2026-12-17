import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/page-layout";
import { Button } from "@/components/ui/button";
import { SkeletonGroup, SkeletonRows } from "@/components/ui/skeleton";
import type { StoreSettings } from "./store-settings-query";
import { useEditableStoreSettings, type SaveStoreSettings } from "./use-editable-store-settings";

export type { SaveStoreSettings } from "./use-editable-store-settings";

export function StoreSettingsPage({
  title,
  headerAction,
  compactHeader,
  allowEmptySettings = false,
  children,
}: {
  title: string;
  headerAction?: (data: StoreSettings, update: SaveStoreSettings) => ReactNode;
  compactHeader?: boolean;
  allowEmptySettings?: boolean;
  children: (
    data: StoreSettings,
    update: SaveStoreSettings,
  ) => ReactNode;
}) {
  const { t } = useTranslation();
  const { data, settings, isPending, error, refetch, isFetching, save } = useEditableStoreSettings(allowEmptySettings);
  return (
    <PageLayout title={title} prevLink="/profil" compactHeader={compactHeader} headerAction={settings && headerAction?.(settings, save)}>
      {isPending && (
        <SkeletonGroup label={t("settings.loading")}>
          <SkeletonRows />
        </SkeletonGroup>
      )}
      {error && (
        <div className="mb-4 space-y-2">
          <p role="alert" className="text-sm text-destructive">
            {error.message}
          </p>
          <Button
            variant="outline"
            size="sm"
            loading={isFetching}
            onClick={() => void refetch()}
          >
            {t("common.retry")}
          </Button>
        </div>
      )}
      {data === null && !settings && <p className="text-sm text-muted-foreground">{t("settings.empty")}</p>}
      {settings && <>{children(settings, save)}</>}
    </PageLayout>
  );
}
