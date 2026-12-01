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
  if (userScoped) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        Tidak ada transaksi untuk pengguna dan filter ini.
      </p>
    );
  }

  return (
    <div className="py-16 text-center">
      <h2 className="text-sm font-medium">
        {hasQuery ? "Penjualan tidak ditemukan" : "Belum ada penjualan"}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {hasQuery
          ? "Coba pencarian atau filter lain."
          : "Transaksi penjualan akan tampil di sini."}
      </p>
      {hasQuery && (
        <Button
          type="button"
          variant="outline"
          className="mt-4"
          onClick={onReset}
        >
          Reset pencarian
        </Button>
      )}
    </div>
  );
}
