import { ImageOff } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { cn } from "cn";
import { getAccountBranches, getCashierBranch, useAuthStore } from "@/features/auth/auth-store";
import { refreshCashSessionData } from "@/features/cash-session/cash-session-query";
import {
  editSalePayment,
  recordedPaymentTotals,
  refundSale,
  resolvePendingTransaction,
  type SalePaymentChanges,
  type TransactionRefund,
} from "@/features/orders/payment-details";
import {
  findRecordedPaymentMethod,
  type PaymentMethod,
} from "@/features/orders/payment-methods";
import { fetchTransactionDetail } from "./sales-api";
import { SalePaymentEditor } from "./sale-payment-editor";
import { SaleRefundForm } from "./sale-refund-form";
import { ProductPrice } from "@/features/products/product-price";
import { getProductPricing } from "@/features/products/product-pricing";
import { useProductStore } from "@/features/products/product-store";
import type { Product } from "@/features/products/sample-products";
import { Button } from "@/components/ui/button";
import { SkeletonGroup, SkeletonRows } from "@/components/ui/skeleton";
import { SkeletonImage } from "@/components/ui/skeleton-image";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerTrigger,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from "@/components/ui/drawer";
import { formatCurrency, formatNominal } from "@/lib/currency";
import type { Sale, SaleItem, SaleStatus } from "./sales-summary";

const saleStatusTones: Record<SaleStatus, StatusTone> = {
  complete: "success",
  pending: "warning",
  delete: "danger",
  refund_partial: "warning",
  refund_full: "danger",
  unknown: "neutral",
};

function SaleStatusBadge({ status }: { status: SaleStatus }) {
  const { t } = useTranslation();
  return (
    <StatusBadge tone={saleStatusTones[status]} className="shrink-0">
      {t(`sales.statuses.${status}`)}
    </StatusBadge>
  );
}

const dateTime = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

function SaleInformation({ sale }: { sale: Sale }) {
  const { t } = useTranslation();
  const date = new Date(sale.occurredAt);
  const details = [
    [
      t("sales.detail.dateTime"),
      Number.isNaN(date.getTime())
        ? t("sales.detail.dateUnavailable")
        : dateTime.format(date),
    ],
    [t("sales.cashier"), sale.cashier],
    ...(sale.salesperson ? [[t("sales.detail.salesperson"), sale.salesperson.name]] : []),
  ];
  return (
    <dl className="space-y-2 text-sm">
      {details.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="shrink-0 text-muted-foreground">{label}</dt>
          <dd className="min-w-0 break-words text-right">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function SaleRefundInformation({ sale }: { sale: Sale }) {
  const { t } = useTranslation();
  const { refund, netRevenue } = sale;
  const details = [
    ...(refund?.amount !== undefined
      ? [[t("sales.refund.amountLabel"), formatCurrency(refund.amount, 2)]]
      : []),
    ...(refund?.method
      ? [[t("sales.refund.methodLabel"), refund.method === "cash" ? t("sales.refund.cash") : refund.method]]
      : []),
    ...(netRevenue !== undefined
      ? [[t("sales.refund.netRevenue"), formatCurrency(netRevenue, 2)]]
      : []),
    ...(refund?.restored !== undefined
      ? [[t("sales.refund.stockRestored"), t("sales.refund.unitCount", { count: formatNominal(refund.restored) })]]
      : []),
    ...(refund?.reason ? [[t("sales.refund.reasonDetail"), refund.reason]] : []),
  ];
  return (
    <section
      aria-label={t("sales.refund.title")}
      className="bento-surface space-y-3 p-4"
    >
      <h3 className="font-semibold">{t("sales.refund.title")}</h3>
      <dl className="space-y-2 text-sm">
        {details.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="shrink-0 text-muted-foreground">{label}</dt>
            <dd className="min-w-0 whitespace-pre-wrap wrap-anywhere text-right">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function SaleCardAmount({ label, value }: { label: string; value: string }) {
  return (
    <span
      className={cn(
        "flex items-center justify-between gap-3 rounded-md bg-muted/60 px-3 py-2 text-sm",
        label === "Refund" && "bg-destructive/40",
      )}
    >
      <span
        className={cn(
          "text-foreground",
          label === "Refund" && "text-destructive-foreground",
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          "font-medium text-foreground tabular-nums",
          label === "Refund" && "text-destructive-foreground",
        )}
      >
        {value}
      </span>
    </span>
  );
}

function saleItemPricing(item: SaleItem) {
  const price = item.unitPrice ?? 0;
  const recordedUnitPrice =
    item.lineTotal !== undefined && item.quantity > 0
      ? item.lineTotal / item.quantity
      : undefined;
  let discount = item.discount ?? 0;
  let discountType = "Tanpa diskon";
  if (discount > 0 && item.discountType === "percent")
    discountType = "Persentase (%)";
  if (discount > 0 && item.discountType === "fixed") discountType = "Nominal";
  if (
    discountType === "Tanpa diskon" &&
    recordedUnitPrice !== undefined &&
    recordedUnitPrice < price
  ) {
    discount = price - recordedUnitPrice;
    discountType = "Nominal";
  }
  const product = { price, discount, discountType };
  const pricing = getProductPricing(product);
  const unitPrice = recordedUnitPrice ?? pricing.finalPrice;
  return {
    product,
    unitPrice,
    hasDiscount: pricing.hasDiscount && unitPrice < price,
    lineTotal: item.lineTotal ?? unitPrice * item.quantity,
  };
}

function SaleItemRow({ item, image }: { item: SaleItem; image?: string }) {
  const { t } = useTranslation();
  const { product, unitPrice, hasDiscount, lineTotal } = saleItemPricing(item);
  const showTotal =
    item.unitPrice !== undefined || item.lineTotal !== undefined;

  return (
    <li className="flex items-start gap-3 py-3">
      <div className="relative flex size-18 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
        <ImageOff className="size-4 text-muted-foreground" aria-hidden="true" />
        <SkeletonImage
          src={item.image || image}
          alt=""
          loading="lazy"
          className="absolute inset-0 size-full"
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm leading-tight font-medium">
          {item.title}
        </p>
        {hasDiscount && (
          <div className="mt-1">
            <ProductPrice
              product={product}
              unitPrice={unitPrice}
              inline
              quantity={item.quantity}
              showSingleQuantity
            />
          </div>
        )}
        {!hasDiscount && (
          <p className="mt-1 text-sm text-muted-foreground">
            {item.quantity} ×{" "}
            {item.unitPrice == null
              ? t("sales.detail.priceUnavailable")
              : formatCurrency(item.unitPrice)}
          </p>
        )}
        {showTotal && (
          <p className="mt-1 text-sm leading-tight font-bold tabular-nums">
            {formatCurrency(lineTotal)}
          </p>
        )}
      </div>
    </li>
  );
}

function SaleCardContent({ sale, location }: { sale: Sale; location: string }) {
  const { t } = useTranslation();
  const date = new Date(sale.occurredAt);
  const cash = ["tunai", "cash"].includes(
    sale.paymentMethod.trim().toLowerCase(),
  );
  const refunded =
    sale.status === "refund_partial" || sale.status === "refund_full";
  const refundAmount = sale.refund?.amount;
  return (
    <span className="flex flex-col gap-3">
      <span className="flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">
            {location}
          </span>
          <span className="mt-1 block text-xs text-muted-foreground">
            {Number.isNaN(date.getTime())
              ? t("sales.detail.dateUnavailable")
              : dateTime.format(date)}
          </span>
        </span>
        <SaleStatusBadge status={sale.status} />
      </span>
      <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span
          className="text-lg font-semibold tabular-nums"
          aria-label={`Total ${formatCurrency(sale.total)}`}
        >
          {formatCurrency(sale.total)}
        </span>
        <span className="text-xs text-muted-foreground">
          {sale.paymentMethod}
        </span>
      </span>
      {cash && sale.status !== "pending" && (
        <SaleCardAmount
          label={t("sales.paymentEditor.changeLabel")}
          value={formatCurrency(
            sale.change ?? Math.max(0, sale.paid - sale.total),
          )}
        />
      )}
      {refunded && refundAmount !== undefined && (
        <SaleCardAmount
          label={t("sales.detail.refundLabel")}
          value={formatCurrency(refundAmount, 2)}
        />
      )}
      {sale.note && (
        <span className="whitespace-pre-wrap break-words text-sm">
          {sale.note}
        </span>
      )}
      <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t pt-2 text-xs text-muted-foreground">
        <span
          className="min-w-0 break-all font-mono"
          aria-label={t("sales.detail.saleIdAria", { id: sale.id })}
        >
          {sale.id}
        </span>
        <span aria-label={t("sales.detail.cashierAria", { name: sale.cashier })}>{sale.cashier}</span>
      </span>
    </span>
  );
}

type RefundConfirmation = { sale: Sale; option: TransactionRefund };

export function SalesTransactionList({
  sales,
  queue = false,
  headerAction,
  renderActions,
  catalogProducts,
  paymentMethods = [],
}: {
  sales: readonly Sale[];
  queue?: boolean;
  headerAction?: ReactNode;
  renderActions?: (sale: Sale) => ReactNode;
  catalogProducts?: readonly Product[];
  paymentMethods?: readonly PaymentMethod[];
}) {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<"detail" | "edit" | "cancel" | "refund">(
    "detail",
  );
  const [refundConfirmation, setRefundConfirmation] =
    useState<RefundConfirmation | null>(null);
  const queryClient = useQueryClient();
  const username = useAuthStore(
    (state) => state.session?.account.account_username,
  );
  const branchId = useAuthStore((state) => getCashierBranch(state.session)?.id);
  const store = useAuthStore((state) => state.session?.account.store);
  const branches = getAccountBranches(store);
  const detail = useQuery({
    queryKey: ["transactions", "detail", username, selectedId],
    queryFn: ({ signal }) => fetchTransactionDetail(selectedId!, signal),
    enabled: !!selectedId && !!username,
    staleTime: 0,
  });
  const edit = useMutation({
    mutationFn: ({
      sale,
      changes,
    }: {
      sale: Sale;
      changes: SalePaymentChanges;
    }) => editSalePayment(sale, changes, branchId),
    onSuccess: async () => {
      refreshCashSessionData(queryClient);
      await queryClient.invalidateQueries({ queryKey: ["transactions"] });
      setView("detail");
      toast.success("Perubahan pembayaran tersimpan.");
    },
    meta: { toast: false },
  });
  const cancel = useMutation({
    mutationFn: (id: string) =>
      resolvePendingTransaction(id, undefined, branchId),
    onSuccess: async () => {
      refreshCashSessionData(queryClient);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["transactions"] }),
        queryClient.invalidateQueries({ queryKey: ["products"] }),
      ]);
      setView("detail");
      toast.success("Transaksi dibatalkan.");
    },
    meta: { toast: false },
  });
  const refund = useMutation({
    mutationFn: ({ sale, option }: RefundConfirmation) =>
      refundSale(sale, option, branchId),
    onSuccess: (result) => {
      setRefundConfirmation(null);
      setView("detail");
      toast.success("Refund berhasil diproses.", {
        description: `Tunai ${formatCurrency(result.refund.amount, 2)} · Penjualan bersih ${formatCurrency(result.netRevenue, 2)}`,
      });
    },
    onSettled: async (_result, _error, { option }) => {
      refreshCashSessionData(queryClient);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["transactions"] }),
        ...(!option.isPartial
          ? [queryClient.invalidateQueries({ queryKey: ["products"] })]
          : []),
      ]);
    },
    retry: false,
    meta: { toast: false },
  });
  const busy = edit.isPending || cancel.isPending || refund.isPending;
  const currentSale = detail.data;
  const paymentCode =
    currentSale?.paymentCode ?? currentSale?.paymentMethod ?? "";
  const method = findRecordedPaymentMethod(paymentMethods, paymentCode);
  const isCash = method
    ? method.kind === "cash"
    : ["tunai", "cash"].includes(paymentCode.trim().toLowerCase());
  const refundDetailChanged =
    !!refundConfirmation &&
    (currentSale?.id !== refundConfirmation.sale.id ||
      currentSale.status !== "complete" ||
      currentSale.total !== refundConfirmation.sale.total ||
      (!!branchId && currentSale.branchId !== branchId));
  const products = useProductStore((state) => state.products);
  const productImages = new Map(
    (catalogProducts ?? products).map((product) => [
      product.id,
      product.photo ||
        (product.image
          ? `https://images.unsplash.com/${product.image}?auto=format&fit=crop&w=120&q=80`
          : ""),
    ]),
  );
  if (!sales.length && !headerAction) return null;
  return (
    <section
      className={cn(!queue && "mt-6 space-y-3")}
      aria-label={queue ? t("sales.detail.queueAria") : undefined}
      aria-labelledby={queue ? undefined : "sales-transactions-title"}
    >
      {!queue && (
        <div className="flex items-center justify-between gap-3">
          <h2 id="sales-transactions-title" className="font-semibold">
            {t("sales.detail.historyHeading")}
          </h2>
          {headerAction ?? (
            <span className="text-sm text-muted-foreground">
              {t("sales.trxCount", { count: sales.length })}
            </span>
          )}
        </div>
      )}
      {sales.length > 0 && (
        <ul className="grid min-w-0 grid-cols-1 gap-2">
          {sales.map((listedSale) => {
            const detailLoading =
              detail.isPending || selectedId !== listedSale.id;
            const transaction =
              selectedId === listedSale.id && detail.data
                ? {
                    ...detail.data,
                    note: detail.data.note ?? listedSale.note,
                    salesperson:
                      detail.data.salesperson ?? listedSale.salesperson,
                    refund: detail.data.refund ?? listedSale.refund,
                    netRevenue: detail.data.netRevenue ?? listedSale.netRevenue,
                  }
                : listedSale;
            const completedRefund =
              refund.data?.id === listedSale.id ? refund.data : undefined;
            const cardSale = completedRefund
              ? { ...listedSale, ...completedRefund }
              : listedSale;
            const cardLocation = cardSale.branchName ?? cardSale.store;
            const sale = completedRefund
              ? { ...transaction, ...completedRefund }
              : transaction;
            const itemCount = sale.items.reduce(
              (count, item) => count + item.quantity,
              0,
            );
            const hasRefundDetails =
              !!sale.refund || sale.netRevenue !== undefined;
            const note = sale.note?.trim();
            let subtotal = sale.subtotal;
            if (
              subtotal === undefined &&
              sale.items.length > 0 &&
              sale.items.every(
                ({ lineTotal, unitPrice }) =>
                  lineTotal !== undefined || unitPrice !== undefined,
              )
            ) {
              subtotal = sale.items.reduce(
                (sum, item) => sum + saleItemPricing(item).lineTotal,
                0,
              );
            }
            const additionalPrices =
              sale.additionalPrices?.filter(({ value }) => value !== 0) ?? [];
            const paymentFeeRate = sale.paymentFee ?? 0;
            const taxRate = sale.tax ?? 0;
            const discounts = sale.discounts ?? [];
            const hasDiscounts = discounts.some(({ value }) => value !== 0);
            const paymentTotals =
              subtotal !== undefined &&
              (taxRate > 0 || paymentFeeRate > 0 || hasDiscounts)
                ? recordedPaymentTotals(sale, subtotal)
                : undefined;
            const taxAmount = paymentTotals?.taxAmount;
            const paymentFeeAmount = paymentTotals?.methodFeeAmount;
            const selected = selectedId === sale.id;
            const showingEdit = selected && view === "edit";
            const showingCancel = selected && view === "cancel";
            const showingRefund = selected && view === "refund";
            const showingDetail =
              !showingEdit && !showingCancel && !showingRefund;
            const actionReady =
              !queue &&
              !detailLoading &&
              !detail.isError &&
              (!branchId || sale.branchId === branchId);
            const canEdit =
              actionReady &&
              (sale.status === "complete" || sale.status === "pending");
            const canCancel = actionReady && sale.status === "pending";
            const canRefund =
              actionReady &&
              !detail.isFetching &&
              sale.status === "complete" &&
              sale.total > 0;
            let drawerTitle = t("sales.detail.drawerDetailTitle");
            if (showingEdit) drawerTitle = t("sales.detail.drawerEditTitle");
            if (showingCancel) drawerTitle = t("sales.detail.drawerCancelTitle");
            if (showingRefund) drawerTitle = t("sales.detail.drawerRefundTitle");
            return (
              <li key={sale.id} className="min-w-0">
                <Drawer
                  dismissible={!busy && !refundConfirmation}
                  onOpenChange={(open) => {
                    setRefundConfirmation(null);
                    setView("detail");
                    setSelectedId(open ? listedSale.id : null);
                  }}
                >
                  <DrawerTrigger asChild>
                    <button
                      type="button"
                      aria-label={t("sales.detail.cardAria", {
                        id: cardSale.id,
                        location: cardLocation,
                      })}
                      className="bento-surface w-full p-4 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <SaleCardContent sale={cardSale} location={cardLocation} />
                    </button>
                  </DrawerTrigger>
                  <DrawerContent>
                    <DrawerHeader>
                      <DrawerTitle>{drawerTitle}</DrawerTitle>
                      <DrawerDescription className="break-all font-mono text-xs">
                        {sale.id}
                      </DrawerDescription>
                    </DrawerHeader>
                    {showingEdit && (
                      <SalePaymentEditor
                        sale={sale}
                        busy={edit.isPending}
                        error={edit.error?.message}
                        onBack={() => setView("detail")}
                        onSave={(changes) => edit.mutate({ sale, changes })}
                      />
                    )}
                    {showingRefund && (
                      <SaleRefundForm
                        total={sale.total}
                        available={canRefund}
                        busy={refund.isPending}
                        onBack={() => setView("detail")}
                        onContinue={(option) => {
                          refund.reset();
                          setRefundConfirmation({ sale, option });
                        }}
                      />
                    )}
                    {showingCancel && (
                      <>
                        <DrawerBody className="flow-panel space-y-2">
                          <p>{t("sales.detail.cancelNotice")}</p>
                          {cancel.error && (
                            <p role="alert" className="text-destructive">
                              {cancel.error.message}
                            </p>
                          )}
                        </DrawerBody>
                        <DrawerFooter>
                          <div className="modal-actions">
                            <Button
                              type="button"
                              variant="outline"
                              disabled={cancel.isPending}
                              onClick={() => setView("detail")}
                            >
                              {t("sales.refund.back")}
                            </Button>
                            <Button
                              type="button"
                              variant="destructive"
                              loading={cancel.isPending}
                              disabled={cancel.isPending || !canCancel}
                              onClick={() => cancel.mutate(sale.id)}
                            >
                              {t("sales.detail.cancelAction")}
                            </Button>
                          </div>
                        </DrawerFooter>
                      </>
                    )}
                    {showingDetail && (
                      <DrawerBody
                        className="flow-panel grid auto-rows-max grid-cols-1 content-start gap-3 touch-pan-y sm:grid-cols-2"
                        data-vaul-no-drag=""
                      >
                        {detailLoading && (
                          <SkeletonGroup
                            label={t("sales.detail.loadingDetail")}
                            className="sm:col-span-2"
                          >
                            <SkeletonRows media="thumbnail" />
                          </SkeletonGroup>
                        )}
                        {!detailLoading && detail.isError && (
                          <div
                            role="alert"
                            className="space-y-3 py-6 text-center sm:col-span-2"
                          >
                            <p className="text-sm">
                              {t("sales.detail.loadDetailError")}
                            </p>
                            <Button
                              type="button"
                              variant="outline"
                              loading={detail.isFetching}
                              onClick={() => void detail.refetch()}
                            >
                              {t("sales.retry")}
                            </Button>
                          </div>
                        )}
                        {!detailLoading && !detail.isError && (
                          <>
                            <div className="flex items-center justify-between gap-3 sm:col-span-2">
                              <p className="min-w-0 break-words text-base font-semibold">
                                {branches.find(({ id }) => id === sale.branchId)?.name || sale.store}
                              </p>
                              <SaleStatusBadge status={sale.status} />
                            </div>
                            <section
                              aria-label={t("sales.productsSold")}
                              className="bento-surface px-4"
                            >
                              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b py-3">
                                <h3 className="font-semibold">
                                  {t("sales.productsSold")}
                                </h3>
                                {sale.items.length > 0 && (
                                  <span className="text-xs text-muted-foreground">
                                    {t("sales.detail.itemCount", {
                                      count: formatNominal(itemCount),
                                    })}
                                  </span>
                                )}
                              </div>
                              {sale.items.length > 0 && (
                                <ul className="divide-y">
                                  {sale.items.map((item, index) => (
                                    <SaleItemRow
                                      key={`${item.productId}-${index}`}
                                      item={item}
                                      image={productImages.get(item.productId)}
                                    />
                                  ))}
                                </ul>
                              )}
                              {!sale.items.length && (
                                <p className="py-3 text-sm text-muted-foreground">
                                  {t("sales.detail.itemsUnavailable")}
                                </p>
                              )}
                              {note && (
                                <div className="space-y-1 border-t py-3">
                                  <h4 className="font-medium">
                                    {t("sales.detail.orderNote")}
                                  </h4>
                                  <p className="wrap-anywhere whitespace-pre-wrap text-muted-foreground">
                                    {note}
                                  </p>
                                </div>
                              )}
                            </section>
                            <section
                              aria-label={t("sales.detail.paymentSummary")}
                              className="bento-surface space-y-2 p-4"
                            >
                              <h3 className="font-semibold">
                                {t("sales.detail.paymentSummary")}
                              </h3>
                              <div className="flex justify-between gap-3 text-sm">
                                <span className="text-muted-foreground">
                                  {t("sales.paymentMethod")}
                                </span>
                                <span className="min-w-0 wrap-anywhere text-right font-medium">
                                  {sale.paymentMethod}
                                </span>
                              </div>
                              {subtotal !== undefined && (
                                <div className="flex justify-between gap-3 text-sm">
                                  <span className="text-muted-foreground">
                                    {t("sales.detail.productSubtotal")}
                                  </span>
                                  <span className="shrink-0 tabular-nums">
                                    {formatCurrency(subtotal)}
                                  </span>
                                </div>
                              )}
                              {additionalPrices.length > 0 && (
                                <div className="space-y-1 border-t pt-2 text-sm">
                                  <h4 className="font-medium">
                                    {t("sales.paymentEditor.additionalFees")}
                                  </h4>
                                  <dl className="space-y-1">
                                    {additionalPrices.map(
                                      ({ title, value }, index) => (
                                        <div
                                          key={`${title}-${index}`}
                                          className="flex justify-between gap-3"
                                        >
                                          <dt className="min-w-0 break-words text-muted-foreground">
                                            {title}
                                          </dt>
                                          <dd className="shrink-0 tabular-nums">
                                            {formatCurrency(value)}
                                          </dd>
                                        </div>
                                      ),
                                    )}
                                  </dl>
                                </div>
                              )}
                              {hasDiscounts && (
                                <section
                                  aria-label={t("sales.paymentEditor.discounts")}
                                  className="space-y-1 border-t pt-2 text-sm"
                                >
                                  <h4 className="font-medium">
                                    {t("sales.paymentEditor.discounts")}
                                  </h4>
                                  <dl className="space-y-1">
                                    {discounts.map(
                                      ({ title, type, value }, index) => {
                                        if (!value) return null;
                                        const percent = type === "percent";
                                        const amount = percent
                                          ? paymentTotals?.discountAmounts[
                                              index
                                            ]
                                          : value;
                                        const rate = percent
                                          ? `${value.toLocaleString("id-ID")}%`
                                          : undefined;
                                        return (
                                          <div
                                            key={`${title}-${index}`}
                                            className="flex justify-between gap-3"
                                          >
                                            <dt className="min-w-0 break-words text-muted-foreground">
                                              {title}
                                              {rate &&
                                                amount !== undefined &&
                                                ` (${rate})`}
                                            </dt>
                                            <dd className="shrink-0 tabular-nums">
                                              {amount === undefined
                                                ? `−${rate}`
                                                : formatCurrency(-amount)}
                                            </dd>
                                          </div>
                                        );
                                      },
                                    )}
                                  </dl>
                                </section>
                              )}
                              {taxRate > 0 && taxAmount !== 0 && (
                                <div
                                  className={cn(
                                    "flex justify-between gap-3 text-sm",
                                    hasDiscounts && "border-t pt-2",
                                  )}
                                >
                                  <span className="text-muted-foreground">
                                    {t("sales.detail.tax")}
                                    {taxAmount !== undefined &&
                                      ` (${taxRate.toLocaleString("id-ID")}%)`}
                                  </span>
                                  <span className="shrink-0 tabular-nums">
                                    {taxAmount === undefined
                                      ? `${taxRate.toLocaleString("id-ID")}%`
                                      : formatCurrency(taxAmount)}
                                  </span>
                                </div>
                              )}
                              {paymentFeeRate > 0 && paymentFeeAmount !== 0 && (
                                <div className="flex justify-between gap-3 text-sm">
                                  <span className="text-muted-foreground">
                                    {t("sales.detail.paymentFee")}
                                    {paymentFeeAmount !== undefined &&
                                      ` (${paymentFeeRate.toLocaleString("id-ID")}%)`}
                                  </span>
                                  <span className="shrink-0 tabular-nums">
                                    {paymentFeeAmount === undefined
                                      ? `${paymentFeeRate.toLocaleString("id-ID")}%`
                                      : formatCurrency(paymentFeeAmount)}
                                  </span>
                                </div>
                              )}
                              <div className="flex items-baseline justify-between gap-3 border-t pt-2 font-semibold">
                                <span>{t("sales.refund.totalPayment")}</span>
                                <span className="shrink-0 text-lg tabular-nums">
                                  {formatCurrency(sale.total)}
                                </span>
                              </div>
                              {isCash && (
                                <div className="flex items-center justify-between gap-3 text-sm">
                                  <span className="text-muted-foreground">
                                    {t("sales.detail.paidLabel")}
                                  </span>
                                  <span className="font-medium tabular-nums">
                                    {formatCurrency(sale.paid)}
                                  </span>
                                </div>
                              )}
                              {isCash && sale.status !== "pending" && (
                                <div className="flex items-center justify-between gap-3 text-sm">
                                  <span className="text-muted-foreground">
                                    {t("sales.paymentEditor.changeLabel")}
                                  </span>
                                  <span className="font-medium tabular-nums">
                                    {formatCurrency(
                                      sale.change ??
                                        Math.max(0, sale.paid - sale.total),
                                    )}
                                  </span>
                                </div>
                              )}
                            </section>
                            {hasRefundDetails && (
                              <SaleRefundInformation sale={sale} />
                            )}
                            <section
                              aria-label={t("sales.detail.transactionInfo")}
                              className={cn(
                                "bento-surface space-y-3 p-4",
                                !hasRefundDetails && "sm:col-span-2",
                              )}
                            >
                              <h3 className="font-semibold">
                                {t("sales.detail.transactionInfo")}
                              </h3>
                              <SaleInformation sale={sale} />
                            </section>
                            {sale.paymentProof && (
                              <section
                                aria-label={t("sales.paymentEditor.proofTitle")}
                                className="bento-surface overflow-hidden sm:col-span-2"
                              >
                                <h3 className="border-b p-4 font-semibold">
                                  {t("sales.paymentEditor.proofTitle")}
                                </h3>
                                <a
                                  href={sale.paymentProof.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={
                                    sale.paymentProof.type === "image"
                                      ? t("sales.detail.openProofAria", { id: sale.id })
                                      : undefined
                                  }
                                  className={cn(
                                    "block focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                                    sale.paymentProof.type !== "image" &&
                                      "p-4 font-medium text-link underline",
                                  )}
                                >
                                  {sale.paymentProof.type === "image" ? (
                                    <SkeletonImage
                                      src={sale.paymentProof.url}
                                      alt={`${t("sales.paymentEditor.proofTitle")} ${sale.id}`}
                                      loading="lazy"
                                      className="bg-muted/45 p-4"
                                      imageClassName="mx-auto h-auto max-w-full object-contain"
                                      pendingClassName="min-h-48"
                                      fallback={
                                        <span className="block p-4 font-medium text-link underline">
                                          {t("sales.detail.openProof")}
                                        </span>
                                      }
                                    />
                                  ) : (
                                    (sale.paymentProof.name ??
                                    t("sales.detail.openProof"))
                                  )}
                                </a>
                              </section>
                            )}
                          </>
                        )}
                      </DrawerBody>
                    )}
                    {showingDetail && (canEdit || canCancel || canRefund) && (
                      <DrawerFooter>
                        <div className="modal-actions">
                          {canEdit && (
                            <Button
                              type="button"
                              variant="outline"
                              disabled={busy}
                              onClick={() => {
                                edit.reset();
                                setView("edit");
                              }}
                            >
                              {t("sales.detail.editButton")}
                            </Button>
                          )}
                          {canCancel && (
                            <Button
                              type="button"
                              variant="destructive"
                              disabled={busy}
                              onClick={() => {
                                cancel.reset();
                                setView("cancel");
                              }}
                            >
                              {t("sales.detail.cancelButton")}
                            </Button>
                          )}
                          {canRefund && (
                            <Button
                              type="button"
                              variant="destructive"
                              disabled={busy}
                              onClick={() => setView("refund")}
                            >
                              {t("sales.detail.refundLabel")}
                            </Button>
                          )}
                        </div>
                      </DrawerFooter>
                    )}
                    {showingDetail && !canEdit && !canCancel && !canRefund && (
                      <DrawerFooter>
                        <DrawerClose asChild>
                          <Button type="button" variant="outline">
                            {t("sales.detail.closeButton")}
                          </Button>
                        </DrawerClose>
                      </DrawerFooter>
                    )}
                  </DrawerContent>
                </Drawer>
                {renderActions?.(listedSale)}
              </li>
            );
          })}
        </ul>
      )}
      {refundConfirmation && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !refund.isPending) setRefundConfirmation(null);
          }}
        >
          <DialogContent
            role="alertdialog"
            closeDisabled={refund.isPending}
            onPointerDownOutside={(event) => event.preventDefault()}
            onEscapeKeyDown={(event) => {
              if (refund.isPending) event.preventDefault();
            }}
          >
            <DialogHeader>
              <DialogTitle>
                {refundConfirmation.option.isPartial
                  ? t("sales.detail.confirmPartialRefundTitle")
                  : t("sales.detail.confirmFullRefundTitle")}
              </DialogTitle>
              <DialogDescription>
                {refundConfirmation.option.isPartial
                  ? t("sales.detail.confirmRefundDescPartial", {
                      amount: formatCurrency(refundConfirmation.option.nominal, 2),
                      id: refundConfirmation.sale.id,
                    })
                  : t("sales.detail.confirmRefundDescFull", {
                      amount: formatCurrency(refundConfirmation.sale.total, 2),
                      id: refundConfirmation.sale.id,
                    })}
              </DialogDescription>
            </DialogHeader>
            <DialogBody className="space-y-3">
              <div className="bento-surface space-y-1 p-3">
                <p className="text-xs font-medium text-muted-foreground">
                  {t("sales.refund.reasonDetail")}
                </p>
                <p className="whitespace-pre-wrap wrap-anywhere">
                  {refundConfirmation.option.reason}
                </p>
              </div>
              {refund.isError && (
                <p role="alert" className="text-destructive">
                  {refund.error.message}
                </p>
              )}
              {refundDetailChanged && !refund.isError && (
                <p role="alert" className="text-destructive">
                  {t("sales.detail.detailChangedError")}
                </p>
              )}
            </DialogBody>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={refund.isPending}
                onClick={() => setRefundConfirmation(null)}
              >
                {t("sales.refund.back")}
              </Button>
              <Button
                type="button"
                variant="destructive"
                loading={refund.isPending}
                disabled={
                  refundDetailChanged ||
                  detail.isFetching ||
                  detail.isError ||
                  refund.isError
                }
                onClick={() => refund.mutate(refundConfirmation)}
              >
                {t("sales.detail.refundLabel")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
