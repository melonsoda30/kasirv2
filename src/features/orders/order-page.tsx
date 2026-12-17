import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { cn } from "cn";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CatalogSkeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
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
import {
  isAdminAccount,
  getCashierBranch,
  useAuthStore,
  usesCashierMode,
} from "@/features/auth/auth-store";
import { ProductImage } from "@/features/products/product-card";
import { ProductPrice } from "@/features/products/product-price";
import { ProductSortDrawer } from "@/features/products/product-sort-drawer";
import { defaultProductSort, productSortOptions, type ProductSort } from "@/features/products/product-sort";
import { getProductPricing } from "@/features/products/product-pricing";
import { availableProductStock } from "@/features/products/product-stock";
import type { Product } from "@/features/products/sample-products";
import { useProductCategories } from "@/features/products/use-product-categories";
import { formatCurrency } from "@/lib/currency";
import { fetchTransactionDetail } from "@/features/sales/sales-api";
import {
  orderOwner,
  orderTotal,
  pendingOrderDraft,
  productKey,
  useOrderStore,
  type OrderDraft,
  type OrderLine,
} from "./order-store";
import { OrderSummary, PayOrderButton } from "./order-summary";
import { PendingOrderButton } from "./pending-order-button";
import { CashSessionControl } from "@/features/cash-session/cash-session-control";
import {
  cashSessionAllowsSales,
  useCashSession,
} from "@/features/cash-session/cash-session-query";
import {
  isLowStock,
  useOrderProducts,
} from "./order-products";
import { LowStockReminder } from "./low-stock-reminder";
import {
  OrderQuantityButtons,
  QuantityButtons,
  QuantityStepButton,
} from "./order-quantity-buttons";
import {
  changePendingQuantity,
  pendingQuantityLimit,
  usePendingOrderCancellation,
  usePendingOrderEdit,
} from "./pending-order-edit";
import { OrderCategoryReorderDrawer } from "./order-category-reorder-drawer";
import { OrderProductReorderDrawer } from "./order-product-reorder-drawer";
import {
  getOrderCategories,
  useOrderCategoryOrder,
} from "./order-category-order";

type PendingProductEdit = {
  line?: OrderLine;
  maximum: number;
  busy: boolean;
  change: (quantity: number) => void;
};

function OrderProductCard({
  product,
  edit,
}: {
  product: Product;
  edit?: PendingProductEdit;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const orders = useOrderStore((state) => state.orders);
  const activeId = useOrderStore((state) => state.activeId);
  const active = orders.find((order) => order.id === activeId);
  const key = productKey(product);
  const line = active?.items.find((item) => item.key === key);
  const currentQuantity = edit ? edit.line?.quantity : line?.quantity;
  const reserved = orders.reduce(
    (sum, order) =>
      sum +
      order.items.reduce(
        (count, item) => count + (item.key === key ? item.quantity : 0),
        0,
      ),
    0,
  );
  const usesStock = product.useStock !== false;
  const remaining = edit
    ? Math.max(0, edit.maximum - (currentQuantity ?? 0))
    : availableProductStock(product, reserved);
  const stockLimit = product.active
    ? availableProductStock(product, reserved - (line?.quantity ?? 0))
    : 0;
  const maximum =
    edit?.maximum ?? Math.max(stockLimit, (currentQuantity ?? 1) - 1);
  const unavailable = edit
    ? edit.busy || (!edit.line && maximum <= 0)
    : !line && (!product.active || availableProductStock(product) <= 0);
  let actionLabel = t("cashier.order.addToCart");
  if (edit) actionLabel = t("cashier.order.addProduct");
  if (currentQuantity !== undefined) actionLabel = t("cashier.order.updateCart");
  const lowStock = isLowStock(product, remaining);
  const outOfStock = usesStock && remaining <= 0;
  let stockLabel = "";
  if (usesStock)
    stockLabel = outOfStock ? t("products.stockEmpty") : t("cashier.order.stockAvailable", { count: remaining });
  const stockWarning = lowStock && (
    <StatusBadge tone="warning">{t("stock.lowBadge")}</StatusBadge>
  );
  let stock = null;
  if (usesStock) {
    stock =
      outOfStock && product.stock > 0 ? (
        <StatusBadge tone="danger">{stockLabel}</StatusBadge>
      ) : (
        <span
          className={cn(
            "text-xs",
            outOfStock ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {stockLabel}
        </span>
      );
  }
  let cardAriaLabel = t("products.viewDetail", { title: product.title });
  if (usesStock) {
    cardAriaLabel = lowStock
      ? t("cashier.order.productCardLowStockAria", { title: product.title, stock: stockLabel })
      : t("cashier.order.productCardAria", { title: product.title, stock: stockLabel });
  }
  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (next) setQuantity(currentQuantity ?? 1);
        setOpen(next);
      }}
    >
      <DrawerTrigger asChild>
        <button
          type="button"
          disabled={unavailable}
          aria-label={cardAriaLabel}
          className="flex w-full flex-1 flex-col rounded-2xl text-left outline-none transition-colors enabled:hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed"
        >
          <div className="relative w-full">
            <ProductImage product={product} showActiveStatus={false} />
            {stockWarning && (
              <div className="pointer-events-none absolute bottom-2 left-2">
                {stockWarning}
              </div>
            )}
          </div>
          <div className="w-full flex-1 space-y-1 p-3">
            <h2 className="text-sm font-medium leading-5">{product.title}</h2>
            <ProductPrice product={product} />
            {(product.isBestSeller || stock) && (
              <div className="grid justify-items-start gap-1">
                {product.isBestSeller && (
                  <StatusBadge tone="success">{t("products.sort.best_seller")}</StatusBadge>
                )}
                {stock}
              </div>
            )}
          </div>
        </button>
      </DrawerTrigger>
      {!edit && active && line && (
        <div className="@container border-t p-3">
          <OrderQuantityButtons
            orderId={active.id}
            item={line}
            catalogProduct={product}
          />
        </div>
      )}
      {edit?.line && (
        <div className="@container border-t p-3">
          <QuantityButtons
            title={product.title}
            quantity={edit.line.quantity}
            disabled={edit.busy}
            canIncrease={remaining > 0}
            onChange={(delta) =>
              edit.change((edit.line?.quantity ?? 0) + delta)
            }
          />
        </div>
      )}
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle className="break-words">{product.title}</DrawerTitle>
        </DrawerHeader>
        <DrawerBody className="space-y-3">
          <div className="relative">
            <ProductImage product={product} detail />
            {stockWarning && (
              <div className="pointer-events-none absolute bottom-6 left-6">
                {stockWarning}
              </div>
            )}
          </div>
          <div className="flex items-start justify-between gap-3">
            <ProductPrice product={product} detail />
            {stock}
          </div>
          {product.description && (
            <DrawerDescription>{product.description}</DrawerDescription>
          )}
        </DrawerBody>
        <DrawerFooter className="@container">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-1 @min-[26rem]:gap-x-3">
            <div className="col-start-2 row-start-1 flex items-center gap-1 @min-[26rem]:gap-2">
              <QuantityStepButton
                delta={-1}
                label={t("cashier.order.decreaseQty")}
                disabled={quantity <= 1}
                onClick={() => setQuantity((value) => value - 1)}
              />
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={usesStock ? maximum : undefined}
                step={1}
                aria-label={t("cashier.order.productQtyAria")}
                value={quantity || ""}
                onChange={(event) => setQuantity(Number(event.target.value))}
                className="h-11 w-12 text-center tabular-nums @min-[26rem]:h-12 @min-[26rem]:w-16 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [appearance:textfield]"
              />
              <QuantityStepButton
                delta={1}
                label={t("cashier.order.increaseQty")}
                disabled={quantity >= maximum}
                onClick={() => setQuantity((value) => value + 1)}
              />
            </div>
            <p className="col-start-3 row-start-1 min-w-0 wrap-anywhere text-right text-xs leading-tight font-semibold tabular-nums @min-[20rem]:text-sm @min-[26rem]:text-base">
              {formatCurrency(
                (edit?.line?.unitPrice ??
                  getProductPricing(product).finalPrice) * quantity,
              )}
            </p>
          </div>
          <Button
            type="button"
            disabled={
              unavailable ||
              !Number.isSafeInteger(quantity) ||
              quantity < 1 ||
              quantity === currentQuantity ||
              quantity > maximum
            }
            onClick={() => {
              if (edit) {
                edit.change(quantity);
                setOpen(false);
                return;
              }
              const error = useOrderStore
                .getState()
                .setQuantity(product, quantity);
              if (error) {
                toast.error(error);
                return;
              }
              const state = useOrderStore.getState();
              const order = state.orders.find(
                (order) => order.id === state.activeId,
              );
              const orderName = order?.name ?? t("cashier.order.defaultOrderName");
              toast.success(
                currentQuantity === undefined
                  ? t("cashier.order.addedToOrder", { order: orderName })
                  : t("cashier.order.updatedInOrder", { order: orderName }),
              );
              setOpen(false);
            }}
          >
            {actionLabel}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

export function OrderPage({
  home = false,
  editTrxId,
  returnSession,
}: {
  home?: boolean;
  editTrxId?: string;
  returnSession?: string;
}) {
  const { t } = useTranslation();
  const account = useAuthStore((state) => state.session?.account);
  const cashierMode = useAuthStore((state) => usesCashierMode(state.session));
  const draftOwner = useAuthStore((state) => orderOwner(state.session));
  const branchId = useAuthStore((state) => getCashierBranch(state.session)?.id);
  const navigate = useNavigate();
  const pendingEdit = usePendingOrderEdit(draftOwner, !!editTrxId);
  const detail = useQuery({
    queryKey: ["transactions", "detail", account?.account_username, editTrxId],
    queryFn: ({ signal }) => fetchTransactionDetail(editTrxId!, signal),
    enabled: !!account && !!editTrxId,
    staleTime: 0,
  });
  const [edits, setEdits] = useState<{
    owner: string;
    original: OrderDraft;
    order: OrderDraft;
  }>();
  const wrongBranch =
    !!branchId && !!detail.data && detail.data.branchId !== branchId;
  const serverOrder =
    detail.data?.status === "pending" && !wrongBranch ? detail.data : undefined;
  const currentEdits = edits?.owner === draftOwner ? edits : undefined;
  const pendingOriginal =
    currentEdits?.original ?? (serverOrder && pendingOrderDraft(serverOrder));
  const pendingOrder = currentEdits?.order ?? pendingOriginal;
  const transactionBranch =
    serverOrder?.branchId ?? branchId ?? account?.store?.branch_id;
  const requiresShift = !isAdminAccount(account);
  const cashSession = useCashSession(requiresShift);
  const canTransact =
    !requiresShift ||
    (cashSessionAllowsSales(cashSession.data, branchId) &&
      !cashSession.isError);
  const catalog = useOrderProducts();
  const reminderScope = JSON.stringify([
    draftOwner,
    account?.store?.id ?? account?.event_id,
    branchId ?? account?.store?.branch_id,
  ]);
  const canLoadAdminCatalog = isAdminAccount(account) && !!branchId;
  function matchesOrderBranch(product: Product) {
    return !editTrxId || (
      !!transactionBranch &&
      transactionBranch !== "all" &&
      product.branchId === transactionBranch
    );
  }
  const products = (catalog.data?.products ?? []).filter(matchesOrderBranch);
  const canManageCategories = !cashierMode && isAdminAccount(account);
  const storeCategories = useProductCategories(canManageCategories);
  const categoryOrder = useOrderCategoryOrder(
    canManageCategories ? undefined : account,
  );
  const { owner, orders, activeId, initialize } = useOrderStore();
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const cancelPending = usePendingOrderCancellation(draftOwner, branchId);
  const sessionControl = useRef<{ openMenu: () => void }>(null);
  const openShiftAfterSummary = useRef(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [selectedSort, setSelectedSort] = useState<{ scope: string; value: ProductSort }>();
  const sortScope = JSON.stringify([reminderScope, transactionBranch]);
  const sort = selectedSort?.scope === sortScope ? selectedSort.value : defaultProductSort;
  const sortedCatalog = useOrderProducts(sort, sort !== defaultProductSort);
  const displayCatalog = sort === defaultProductSort ? catalog : sortedCatalog;
  const displayUnavailable = displayCatalog.isError && !displayCatalog.data;
  const showProducts =
    !displayCatalog.isPending && !displayUnavailable && (!editTrxId || !!serverOrder);

  function setSort(value: ProductSort) {
    setSelectedSort({ scope: sortScope, value });
  }
  useEffect(() => {
    if (draftOwner) initialize(draftOwner);
  }, [draftOwner, initialize]);
  const categories = getOrderCategories(
    products,
    canManageCategories ? (storeCategories.data ?? []) : [],
    categoryOrder.order,
  );
  const selectedCategory = categories.some(
    ({ category_slug }) => category_slug === category,
  )
    ? category
    : null;
  const keyword = search.trim().toLocaleLowerCase("id-ID");
  const visible = (displayCatalog.data?.products ?? []).filter(
    (product) =>
      matchesOrderBranch(product) &&
      (selectedCategory === null || product.category === selectedCategory) &&
      product.title.toLocaleLowerCase("id-ID").includes(keyword),
  );
  const active = editTrxId
    ? pendingOrder
    : orders.find((order) => order.id === activeId);
  const hasItems = !!active?.items.length;
  if (summaryOpen && !hasItems) setSummaryOpen(false);

  function changeEditedQuantity(
    id: string,
    quantity: number,
    product?: Product,
  ) {
    if (
      !draftOwner ||
      !pendingOriginal ||
      !serverOrder ||
      pendingEdit.isPending ||
      cancelId
    )
      return;
    if (
      quantity === 0 &&
      pendingOrder?.items.length === 1 &&
      pendingOrder.items[0].product.id === id
    ) {
      cancelPending.reset();
      setCancelId(serverOrder.id);
      return;
    }
    setEdits((previous) => {
      const order =
        previous?.owner === draftOwner ? previous.order : pendingOriginal;
      return {
        owner: draftOwner,
        original: pendingOriginal,
        order: changePendingQuantity(
          order,
          pendingOriginal,
          id,
          quantity,
          product,
        ),
      };
    });
  }

  function saveEditedOrder() {
    if (
      !pendingOrder?.items.length ||
      !serverOrder ||
      !currentEdits ||
      pendingEdit.isPending ||
      cancelId
    )
      return;
    pendingEdit.mutate(
      { order: pendingOrder, transaction: serverOrder },
      {
        onSuccess: () => {
          toast.success(t("cashier.order.changesSaved"));
          void navigate({
            to: "/cart",
            search: { session: returnSession },
            replace: true,
          });
        },
      },
    );
  }
  if (!draftOwner || owner !== draftOwner)
    return (
      <main id="main-content" className="page-gutter py-4">
        <p role="status" className="text-sm text-muted-foreground">
          {t("cashier.order.preparing")}
        </p>
      </main>
    );
  return (
    <>
      {!editTrxId && (
        <LowStockReminder
          key={reminderScope}
          scope={reminderScope}
          products={products}
          ready={catalog.isSuccess && !catalog.isFetching}
        />
      )}
      <header className="products-toolbar sticky top-0 z-20 w-full border-b bg-background pt-[env(safe-area-inset-top)]">
        <div className="page-gutter flex h-12 items-center gap-2">
          {editTrxId && (
            <Button asChild variant="ghost" size="icon">
              <Link
                to="/cart"
                search={{ session: returnSession }}
                aria-label={t("cashier.order.backToQueue")}
              >
                <ArrowLeft />
              </Link>
            </Button>
          )}
          {!home && !editTrxId && (
            <Button asChild type="button" variant="ghost" size="icon">
              <Link to="/profil" aria-label={t("users.backToProfile")}>
                <ArrowLeft />
              </Link>
            </Button>
          )}
          <h1 className="flex-1 text-lg font-semibold">
            {editTrxId ? t("cashier.order.editTitle") : t("cashier.order.title")}
          </h1>
          {requiresShift && (
            <CashSessionControl presentation="popover" ref={sessionControl} />
          )}
        </div>
        <div className="page-gutter flex items-center gap-2">
          <Input
            type="search"
            aria-label={t("cashier.order.searchAria")}
            placeholder={t("products.searchPlaceholder")}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="flex-1"
          />
          <ProductSortDrawer
            options={productSortOptions}
            sort={sort}
            defaultSort={defaultProductSort}
            onSave={setSort}
            triggerClassName="size-12"
          />
        </div>
        <div className="page-gutter flex h-14 items-center gap-2">
          <div
            role="group"
            aria-label={t("products.categoriesAria")}
            className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto"
          >
            <Button
              type="button"
              size="sm"
              className="w-fit rounded-full px-3"
              variant={selectedCategory === null ? "default" : "outline"}
              aria-pressed={selectedCategory === null}
              onClick={() => setCategory(null)}
            >
              {t("common.all")}
            </Button>
            {categories.map(({ category_slug: value, category_name: name }) => (
              <Button
                key={value}
                type="button"
                size="sm"
                className="w-fit rounded-full px-3"
                variant={selectedCategory === value ? "default" : "outline"}
                aria-pressed={selectedCategory === value}
                onClick={() => setCategory(value)}
              >
                {name}
              </Button>
            ))}
          </div>
          {cashierMode && catalog.data && (
            <OrderProductReorderDrawer
              key={sortScope}
              branchId={branchId}
              orderCatalog={canLoadAdminCatalog ? undefined : catalog}
              onSave={() => setSort(defaultProductSort)}
            />
          )}

          {canManageCategories ? (
            <OrderCategoryReorderDrawer
              source="store"
              query={storeCategories}
            />
          ) : (
            catalog.data && (
              <OrderCategoryReorderDrawer
                source="local"
                categories={categories}
                onSave={categoryOrder.save}
              />
            )
          )}
        </div>
      </header>
      <main
        id="main-content"
        className="page-gutter min-w-0 flex-1 pt-4 pb-28 sm:pt-6"
      >
        {editTrxId && detail.isPending && (
          <CatalogSkeleton label={t("cashier.order.loadingOrder")} />
        )}
        {editTrxId && detail.isError && (
          <div className="space-y-3">
            <p role="alert">{detail.error.message}</p>
            <Button
              type="button"
              variant="outline"
              loading={detail.isFetching}
              onClick={() => void detail.refetch()}
            >
              {t("common.retry")}
            </Button>
          </div>
        )}
        {editTrxId && detail.isSuccess && !serverOrder && (
          <p role="status">
            {wrongBranch
              ? t("cashier.order.wrongBranch")
              : t("cashier.order.noLongerPending")}
          </p>
        )}
        {displayCatalog.isPending && (!editTrxId || serverOrder) && (
          <CatalogSkeleton label={t("products.loading")} />
        )}
        {displayUnavailable && (
          <div className="space-y-3 py-12 text-center">
            <p role="alert" className="text-sm text-destructive">
              {t("products.loadErrorShort")}
            </p>
            <Button
              type="button"
              variant="outline"
              loading={displayCatalog.isFetching}
              onClick={() => void displayCatalog.refetch()}
            >
              {t("common.retry")}
            </Button>
          </div>
        )}
        {showProducts && visible.length > 0 && (
          <ul className="bento-catalog">
            {visible.map((product) => {
              const line = pendingOrder?.items.find(
                (item) => item.product.id === product.id,
              );
              return (
                <li
                  key={productKey(product)}
                  className="bento-surface flex flex-col"
                >
                  <OrderProductCard
                    product={product}
                    edit={
                      pendingOriginal && {
                        line,
                        busy: pendingEdit.isPending,
                        maximum: pendingQuantityLimit(
                          pendingOriginal,
                          product.id,
                          product,
                        ),
                        change: (quantity) =>
                          changeEditedQuantity(product.id, quantity, product),
                      }
                    }
                  />
                </li>
              );
            })}
          </ul>
        )}
        {showProducts && visible.length === 0 && (
          <p className="py-16 text-center text-sm text-muted-foreground">
            {t("stock.notFound")}
          </p>
        )}
      </main>
      {active && hasItems && account && (!editTrxId || serverOrder) && (
        <Drawer
          open={summaryOpen}
          dismissible={!pendingEdit.isPending}
          onOpenChange={setSummaryOpen}
        >
          <div className="order-cart-bar fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 py-3 pl-[calc(1rem+env(safe-area-inset-left))] pr-[calc(1rem+env(safe-area-inset-right))] sm:pl-[calc(1.5rem+env(safe-area-inset-left))] sm:pr-[calc(1.5rem+env(safe-area-inset-right))]">
            <DrawerTrigger asChild>
              <Button
                type="button"
                className="ml-auto flex h-12 w-full justify-between rounded-xl shadow-lg sm:max-w-sm"
              >
                <span className="flex items-center gap-2">
                  <ShoppingBag aria-hidden="true" />
                  {t("cashier.order.itemCount", {
                    count: active.items.reduce(
                      (sum, item) => sum + item.quantity,
                      0,
                    ),
                  })}
                </span>
                <span className="tabular-nums">
                  {formatCurrency(orderTotal(active))}
                </span>
              </Button>
            </DrawerTrigger>
          </div>
          <DrawerContent
            onCloseAutoFocus={(event) => {
              if (!openShiftAfterSummary.current) return;
              event.preventDefault();
              openShiftAfterSummary.current = false;
              sessionControl.current?.openMenu();
            }}
          >
            <DrawerHeader>
              <DrawerTitle>{t("cashier.order.summaryTitle")}</DrawerTitle>
              <DrawerDescription>{active.name}</DrawerDescription>
            </DrawerHeader>
            <DrawerBody>
              <OrderSummary
                order={active}
                productsByKey={catalog.data?.byKey}
                renderQuantity={
                  pendingOriginal &&
                  ((item) => {
                    const product = products.find(
                      (entry) => entry.id === item.product.id,
                    );
                    return (
                      <QuantityButtons
                        title={item.product.title}
                        quantity={item.quantity}
                        disabled={pendingEdit.isPending}
                        canIncrease={
                          item.quantity <
                          pendingQuantityLimit(
                            pendingOriginal,
                            item.product.id,
                            product,
                          )
                        }
                        onChange={(delta) =>
                          changeEditedQuantity(
                            item.product.id,
                            item.quantity + delta,
                            product,
                          )
                        }
                      />
                    );
                  })
                }
              />
              {/* <Button asChild variant="ghost" className="mt-3 w-full">
                <Link to="/cart">Lihat semua pesanan</Link>
              </Button> */}
            </DrawerBody>
            <DrawerFooter>
              {editTrxId && (
                <>
                  {pendingEdit.isError && (
                    <p role="alert" className="text-sm text-destructive">
                      {pendingEdit.error.message}
                    </p>
                  )}
                  <Button
                    type="button"
                    disabled={!currentEdits || pendingEdit.isPending}
                    loading={pendingEdit.isPending}
                    onClick={saveEditedOrder}
                  >
                    {t("common.save")}
                  </Button>
                </>
              )}
              {!editTrxId && canTransact && (
                <div className="modal-actions">
                  <PendingOrderButton
                    key={active.id}
                    account={account}
                    order={active}
                    onQueued={() => setSummaryOpen(false)}
                    onShiftRequired={() => {
                      openShiftAfterSummary.current = true;
                      setSummaryOpen(false);
                    }}
                  />
                  <PayOrderButton order={active} />
                </div>
              )}
              {!editTrxId && !canTransact && (
                <DrawerClose asChild>
                  <Button
                    type="button"
                    className="w-full"
                    disabled={cashSession.isPending}
                    loading={cashSession.isPending}
                    onClick={() => {
                      openShiftAfterSummary.current = true;
                    }}
                  >
                    {cashSession.isError ? t("cashier.order.checkShift") : t("cashSession.control.openShift")}
                  </Button>
                </DrawerClose>
              )}
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      )}
      <Dialog
        open={!!cancelId}
        onOpenChange={(open) => {
          if (!open && !cancelPending.isPending) setCancelId(null);
        }}
      >
        <DialogContent
          role="alertdialog"
          closeDisabled={cancelPending.isPending}
        >
          <DialogHeader>
            <DialogTitle>{t("cashier.order.removeLastItemTitle")}</DialogTitle>
            <DialogDescription>
              {t("cashier.order.removeLastItemDesc")}
            </DialogDescription>
          </DialogHeader>
          {cancelPending.isError && (
            <DialogBody>
              <p role="alert" className="text-destructive">
                {cancelPending.error.message}
              </p>
            </DialogBody>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={cancelPending.isPending}
              onClick={() => setCancelId(null)}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={cancelPending.isPending}
              disabled={cancelPending.isPending || cancelId !== serverOrder?.id}
              onClick={() => {
                if (!cancelId || cancelId !== serverOrder?.id) return;
                cancelPending.mutate(cancelId, {
                  onSuccess: () => {
                    setCancelId(null);
                    setSummaryOpen(false);
                    void navigate({
                      to: "/cart",
                      search: { session: returnSession },
                      replace: true,
                    });
                  },
                });
              }}
            >
              {t("common.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
