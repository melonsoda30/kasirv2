import { isAxiosError } from "axios";
import { Button } from "@/components/ui/button";

export function DashboardError({
  error,
  isFetching,
  onRetry,
}: {
  error: unknown;
  isFetching: boolean;
  onRetry: () => void;
}) {
  const validationMessage =
    isAxiosError<{ msg?: unknown }>(error) &&
    error.response?.status === 400
      ? error.response.data?.msg
      : undefined;
  const errorMessage =
    typeof validationMessage === "string" && validationMessage
      ? validationMessage
      : "Gagal memuat dashboard.";

  return (
    <div className="bento-surface space-y-3 p-4 text-sm">
      <p role="alert" className="text-destructive">
        {errorMessage}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        loading={isFetching}
        onClick={onRetry}
      >
        Coba lagi
      </Button>
    </div>
  );
}
