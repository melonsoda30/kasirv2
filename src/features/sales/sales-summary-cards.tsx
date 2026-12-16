import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { Collapsible } from "@base-ui/react/collapsible";
import { cn } from "cn";
import {
  Banknote,
  ChevronDown,
  Package,
  ReceiptText,
  Repeat2,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import { formatCurrency, formatNominal } from "@/lib/currency";
import { salesBreakdownStatuses, summarizeSales } from "./sales-summary";
import type { Sale, SalesStatusBreakdown, SalesSummary } from "./sales-summary";

const statusTones: Record<keyof SalesStatusBreakdown, StatusTone> = {
  completed: "success",
  pending: "warning",
  cancelled: "danger",
  refund_partial: "warning",
  refund_full: "danger",
};

type SummaryMetric = {
  label: string;
  value: string;
  icon?: LucideIcon;
  tone?: StatusTone;
  count?: number;
};

export function SalesSummaryCards({
  sales,
  summary: apiSummary,
  hideCancelled = false,
  hppEnabled,
}: {
  sales: readonly Sale[];
  summary?: SalesSummary;
  hideCancelled?: boolean;
  hppEnabled: boolean;
}) {
  const { t } = useTranslation();
  const metricsId = useId();
  const metricsRef = useRef<HTMLDivElement>(null);
  const flipButtonRef = useRef<HTMLButtonElement>(null);
  const restoreFlipFocus = useRef(false);
  const [visibleStart, setVisibleStart] = useState(0);
  const [summaryView, setSummaryView] = useState<"sales" | "hpp">("sales");
  const [closingTarget, setClosingTarget] = useState<"sales" | "hpp" | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const showHpp = summaryView === "hpp";
  const isClosingDetails = closingTarget !== null;
  const summary = apiSummary ?? summarizeSales(sales);
  const methods = Object.entries(summary.paymentTotals);
  const hppDetails = [
    [t("sales.grossProfit"), summary.profit],
    [t("sales.totalSales"), summary.total],
    [t("sales.cashIn"), summary.cashIn],
  ].filter((entry): entry is [string, number] => entry[1] !== undefined);
  const metrics: SummaryMetric[] = [
    {
      label: t("sales.totalTransactions"),
      icon: ReceiptText,
      value: formatNominal(summary.transactions),
    },
    {
      label: t("sales.productsSold"),
      icon: Package,
      value: formatNominal(summary.productsSold),
    },
  ];
  for (const status of salesBreakdownStatuses) {
    if (hideCancelled && status === "cancelled") continue;
    const entry = summary.statusBreakdown?.[status];
    if (!entry) continue;
    metrics.push({
      label: t(`sales.statuses.${status}`),
      tone: statusTones[status],
      value: formatCurrency(entry.total),
      count: entry.count,
    });
  }
  const lastStart = metrics.length - 2;
  const canSlide = lastStart > 0;
  const activeStart = Math.min(visibleStart, lastStart);

  useEffect(() => {
    if (!closingTarget) return;

    // Let the card return to its collapsed layout before starting the flip.
    let flipFrame = 0;
    const layoutFrame = requestAnimationFrame(() => {
      flipFrame = requestAnimationFrame(() => {
        setSummaryView(closingTarget);
        setClosingTarget(null);
      });
    });
    return () => {
      cancelAnimationFrame(layoutFrame);
      cancelAnimationFrame(flipFrame);
    };
  }, [closingTarget]);

  useEffect(() => {
    if (!restoreFlipFocus.current) return;
    restoreFlipFocus.current = false;
    flipButtonRef.current?.focus({ preventScroll: true });
  }, [showHpp]);

  function flipSummary(event: MouseEvent<HTMLButtonElement>) {
    if (isClosingDetails) return;
    restoreFlipFocus.current = event.currentTarget === document.activeElement;
    const nextView = showHpp ? "sales" : "hpp";
    if (detailsOpen) {
      setDetailsOpen(false);
      setClosingTarget(nextView);
      return;
    }
    setSummaryView(nextView);
  }

  function renderFlipButton(label: string, isActive: boolean) {
    return (
      <Button
        ref={isActive ? flipButtonRef : undefined}
        type="button"
        variant="default"
        size="xs"
        className="cursor-pointer aria-disabled:cursor-wait"
        aria-disabled={isClosingDetails}
        onClick={flipSummary}
      >
        <Repeat2 aria-hidden="true" />
        {label}
      </Button>
    );
  }

  function scrollToMetrics(index: number) {
    const scroller = metricsRef.current;
    if (!scroller || !canSlide) return;
    scroller.scrollTo({
      left: ((scroller.scrollWidth - scroller.clientWidth) * index) / lastStart,
    });
  }

  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:has-[[data-open]]:items-start">
      <Collapsible.Root
        render={<section />}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        disabled={isClosingDetails}
        aria-labelledby={showHpp ? "sales-hpp-title" : "sales-summary-title"}
        className={cn(
          "grid min-w-0 perspective-[1000px]",
          canSlide && "lg:mb-9 lg:data-open:mb-0",
        )}
      >
        <div
          className={cn(
            "grid min-w-0 transform-3d motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-in-out",
            showHpp && "rotate-y-180",
          )}
        >
          <div
            inert={showHpp}
            className="bento-surface col-start-1 row-start-1 flex flex-col justify-between gap-3 p-4 backface-hidden sm:p-5"
          >
            <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Banknote
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <h2 id="sales-summary-title" className="text-sm font-medium">
                  {t("sales.totalSales")}
                </h2>
              </div>
              {methods.length > 0 && (
                <Collapsible.Trigger
                  render={
                    <Button
                      variant="secondary"
                      size="sm"
                      className="group max-w-full cursor-pointer justify-end whitespace-normal px-2 text-right"
                    />
                  }
                >
                  <span>{t("sales.paymentBreakdown")}</span>
                  <ChevronDown
                    className="size-4 text-muted-foreground motion-safe:transition-transform group-aria-expanded:rotate-180"
                    aria-hidden="true"
                  />
                </Collapsible.Trigger>
              )}
            </div>
            <div className="flex min-h-9 items-center gap-2">
              <p className="min-w-0 text-3xl font-semibold tracking-tight wrap-anywhere tabular-nums">
                {formatCurrency(summary.total)}
              </p>
              {hppEnabled && renderFlipButton(t("sales.hppButton"), !showHpp)}
            </div>
            {methods.length > 0 && (
              <Collapsible.Panel className={cn("data-closed:hidden", showHpp && "hidden")}>
                <dl className="space-y-3 text-sm">
                  {methods.map(([method, total]) => {
                    const isCash = ["cash", "tunai"].includes(
                      method.trim().toLowerCase(),
                    );
                    const cash = isCash ? summary.cash : undefined;
                    return (
                      <div
                        key={method}
                        className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-2"
                      >
                        <dt className="wrap-anywhere text-muted-foreground">
                          {method}
                        </dt>
                        <dd className="text-right font-medium tabular-nums">
                          {formatCurrency(total)}
                        </dd>
                        {cash && (
                          <dd className="col-span-2">
                            <dl className="space-y-1.5 border-l pl-3 text-xs">
                              {cash.received !== undefined && (
                                <div className="flex justify-between gap-3">
                                  <dt className="text-muted-foreground">
                                    {t("sales.customerPaid")}
                                  </dt>
                                  <dd className="shrink-0 text-right tabular-nums">
                                    {formatCurrency(cash.received)}
                                  </dd>
                                </div>
                              )}
                              {cash.change !== undefined && (
                                <div className="flex justify-between gap-3">
                                  <dt className="text-muted-foreground">
                                    {t("sales.change")}
                                  </dt>
                                  <dd className="shrink-0 text-right tabular-nums">
                                    {formatCurrency(cash.change)}
                                  </dd>
                                </div>
                              )}
                            </dl>
                          </dd>
                        )}
                      </div>
                    );
                  })}
                </dl>
              </Collapsible.Panel>
            )}
          </div>
          {hppEnabled && (
            <div
              inert={!showHpp}
              className="bento-surface col-start-1 row-start-1 flex rotate-y-180 flex-col justify-between gap-3 p-4 backface-hidden sm:p-5"
            >
              <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <Banknote
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <h2 id="sales-hpp-title" className="text-sm font-medium">
                    {t("sales.totalHpp")}
                  </h2>
                </div>
                {hppDetails.length > 0 && (
                  <Collapsible.Trigger
                    render={
                      <Button
                        variant="secondary"
                        size="sm"
                        className="group max-w-full cursor-pointer justify-end whitespace-normal px-2 text-right"
                      />
                    }
                  >
                    <span>{t("sales.profitBreakdown")}</span>
                    <ChevronDown
                      className="size-4 text-muted-foreground motion-safe:transition-transform group-aria-expanded:rotate-180"
                      aria-hidden="true"
                    />
                  </Collapsible.Trigger>
                )}
              </div>
              <div className="flex min-h-9 items-center gap-2">
                <p className="min-w-0 text-3xl font-semibold tracking-tight wrap-anywhere tabular-nums">
                  {formatCurrency(summary.hpp ?? 0)}
                </p>
                {renderFlipButton(t("sales.salesButton"), showHpp)}
              </div>
              {hppDetails.length > 0 && (
                <Collapsible.Panel className={cn("data-closed:hidden", !showHpp && "hidden")}>
                  <dl className="space-y-3 text-sm">
                    {hppDetails.map(([label, amount]) => (
                      <div
                        key={label}
                        className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-2"
                      >
                        <dt className="wrap-anywhere text-muted-foreground">
                          {label}
                        </dt>
                        <dd className="text-right font-medium tabular-nums">
                          {formatCurrency(amount)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </Collapsible.Panel>
              )}
            </div>
          )}
        </div>
      </Collapsible.Root>
      <div className="flex min-w-0 flex-col">
        <div
          ref={metricsRef}
          id={metricsId}
          role="group"
          aria-label={t("sales.summaryGroupAria")}
          tabIndex={canSlide ? 0 : undefined}
          className="grid flex-1 snap-x snap-mandatory auto-cols-[calc((100%_-_0.75rem)/2)] grid-flow-col gap-3 overflow-x-auto rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:scroll-smooth [scrollbar-width:none]"
          onScroll={({ currentTarget }) => {
            const { clientWidth, scrollLeft, scrollWidth } = currentTarget;
            const scrollRange = scrollWidth - clientWidth;
            if (scrollRange > 0) {
              setVisibleStart(
                Math.max(0, Math.round((scrollLeft / scrollRange) * lastStart)),
              );
            }
          }}
        >
          {metrics.map(({ label, icon: Icon, tone, value, count }) => (
            <section
              key={label}
              aria-label={label}
              className="bento-surface flex snap-start flex-col justify-between gap-3 p-4 sm:p-5"
            >
              <h2 className="flex flex-wrap items-center gap-2 text-sm font-medium">
                {Icon && (
                  <Icon
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
                {tone ? <StatusBadge tone={tone}>{label}</StatusBadge> : label}
              </h2>
              <div className="space-y-1">
                <p className="wrap-anywhere text-2xl font-semibold tracking-tight tabular-nums">
                  {value}
                </p>
                {count !== undefined && (
                  <p className="text-xs text-muted-foreground">
                    {t("sales.trxCount", { count: formatNominal(count) })}
                  </p>
                )}
              </div>
            </section>
          ))}
        </div>
        {canSlide && (
          <div className="flex justify-center mt-2">
            {metrics.slice(0, -1).map(({ label }, index) => (
              <button
                key={label}
                type="button"
                aria-controls={metricsId}
                aria-label={t("sales.showMetricsAria", {
                  first: label,
                  second: metrics[index + 1].label,
                })}
                aria-pressed={activeStart === index}
                className="grid size-4 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                onClick={() => scrollToMetrics(index)}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    activeStart === index
                      ? "bg-ring"
                      : "bg-muted-foreground/30",
                  )}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
