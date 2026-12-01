import { Button } from "@/components/ui/button";

export function SalesLoadError({
  loading,
  onRetry,
}: {
  loading: boolean;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className="space-y-3 py-16 text-center">
      <p className="text-sm">Gagal memuat penjualan. Silakan coba lagi.</p>
      <Button
        type="button"
        variant="outline"
        loading={loading}
        onClick={onRetry}
      >
        Coba lagi
      </Button>
    </div>
  );
}
