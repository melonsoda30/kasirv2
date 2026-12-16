import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SkeletonGroup, SkeletonRows } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import {
  addCategory,
  deleteCategory,
  editCategory,
  type Category,
  type CategoryInput,
} from "./category-api";
import type { useProductCategories } from "./use-product-categories";

type ManageableCategory = Category & {
  category_id: NonNullable<Category["category_id"]>;
};
type Editor =
  | { type: "save"; category?: ManageableCategory }
  | { type: "delete"; category: ManageableCategory };
type Change =
  | { type: "save"; input: CategoryInput; category?: ManageableCategory }
  | Extract<Editor, { type: "delete" }>;

function CategorySummary({ category }: { category: Category }) {
  const { t } = useTranslation();
  return (
    <div className="min-w-0 flex-1">
      <p className="break-words font-medium">{category.category_name}</p>
      <p className="text-xs text-muted-foreground">
        {t("products.categories.productCount", { count: category.product_count })}
      </p>
    </div>
  );
}

export function CategorySettingsDrawer({
  categories,
  open,
  onOpenChange,
  onCloseAutoFocus,
}: {
  categories: ReturnType<typeof useProductCategories>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const { t } = useTranslation();
  const [editor, setEditor] = useState<Editor | null>(null);
  const [validationError, setValidationError] = useState("");
  const queryClient = useQueryClient();
  const change = useMutation({
    mutationFn: async (action: Change) => {
      if (action.type === "delete")
        return deleteCategory(action.category.category_id);
      if (action.category)
        return editCategory(action.category.category_id, action.input);
      return addCategory(action.input);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["product-categories"] }),
        queryClient.invalidateQueries({ queryKey: ["products", "catalog"] }),
      ]);
      setEditor(null);
    },
  });
  const error = isAxiosError<{ msg?: string }>(change.error)
    ? change.error.response?.data?.msg || t("products.categories.saveError")
    : change.error?.message;

  function showEditor(next: Editor | null) {
    change.reset();
    setValidationError("");
    setEditor(next);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (change.isPending || editor?.type !== "save") return;
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get("name") ?? "").trim();
    if (!name) {
      setValidationError(t("products.categories.nameRequired"));
      return;
    }
    setValidationError("");
    change.mutate({
      type: "save",
      category: editor.category,
      input: { name },
    });
  }

  return (
    <Drawer
      open={open}
      autoFocus
      dismissible={!change.isPending}
      onOpenChange={(next) => {
        if (!next) showEditor(null);
        onOpenChange(next);
      }}
    >
      <DrawerContent
        aria-describedby={undefined}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DrawerHeader>
          <DrawerTitle>
            {editor?.type === "save" && editor.category && t("products.categories.editTitle")}
            {editor?.type === "save" && !editor.category && t("products.categories.addTitle")}
            {editor?.type !== "save" && t("products.categorySettings")}
          </DrawerTitle>
        </DrawerHeader>
        <DrawerBody className="space-y-6">
          {editor?.type === "save" && (
            <form
              id="category-settings-form"
              onSubmit={save}
              className="space-y-6"
            >
              <fieldset
                disabled={change.isPending}
                className="min-w-0 space-y-6"
              >
                <div className="space-y-2">
                  <label
                    htmlFor="category-name"
                    className="text-sm font-medium"
                  >
                    {t("products.categories.nameLabel")}
                  </label>
                  <Input
                    id="category-name"
                    name="name"
                    defaultValue={editor.category?.category_name}
                    required
                  />
                </div>
              </fieldset>
              {(validationError || error) && (
                <p role="alert" className="text-destructive">
                  {validationError || error}
                </p>
              )}
            </form>
          )}
          {editor?.type !== "save" && (
            <>
              {categories.isPending && (
                <SkeletonGroup label={t("products.categories.loading")}>
                  <SkeletonRows />
                </SkeletonGroup>
              )}
              {categories.isError && (
                <div className="space-y-2">
                  <p role="alert" className="text-destructive">
                    {t("products.categories.loadError")}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    loading={categories.isFetching}
                    onClick={() => void categories.refetch()}
                  >
                    {t("products.retry")}
                  </Button>
                </div>
              )}
              {categories.data?.length === 0 && (
                <p className="text-muted-foreground">{t("products.categories.empty")}</p>
              )}
              <ul className="divide-y">
                {categories.data?.map((category) => {
                  const id = category.category_id;
                  return (
                    <li
                      key={category.category_slug}
                      className="flex items-center gap-2 py-3"
                    >
                      <CategorySummary category={category} />
                      {id !== null && (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label={t("products.categories.editAria", { name: category.category_name })}
                            onClick={() =>
                              showEditor({
                                type: "save",
                                category: { ...category, category_id: id },
                              })
                            }
                          >
                            <Pencil aria-hidden="true" />
                          </Button>
                          <Dialog
                            open={
                              editor?.type === "delete" &&
                              editor.category.category_id === id
                            }
                            onOpenChange={(next) => {
                              if (!change.isPending)
                                showEditor(
                                  next
                                    ? {
                                        type: "delete",
                                        category: {
                                          ...category,
                                          category_id: id,
                                        },
                                      }
                                    : null,
                                );
                            }}
                          >
                            <DialogTrigger asChild>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                aria-label={t("products.categories.deleteAria", { name: category.category_name })}
                              >
                                <Trash2 aria-hidden="true" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent role="alertdialog" closeDisabled={change.isPending}>
                              <DialogHeader>
                                <DialogTitle>{t("products.categories.deleteConfirmTitle")}</DialogTitle>
                                <DialogDescription>
                                  {t("products.categories.deleteConfirmDesc", { name: category.category_name })}
                                </DialogDescription>
                              </DialogHeader>
                              {error && (
                                <DialogBody>
                                  <p role="alert" className="text-destructive">
                                    {error}
                                  </p>
                                </DialogBody>
                              )}
                              <DialogFooter>
                                <DialogClose asChild>
                                  <Button type="button" variant="outline" disabled={change.isPending}>{t("products.cancel")}</Button>
                                </DialogClose>
                                <Button
                                  type="button"
                                  variant="destructive"
                                  loading={change.isPending}
                                  onClick={() =>
                                    change.mutate({
                                      type: "delete",
                                      category: {
                                        ...category,
                                        category_id: id,
                                      },
                                    })
                                  }
                                >
                                  {t("products.categories.deleteAction")}
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </DrawerBody>
        <DrawerFooter>
          {editor?.type === "save" ? (
            <div className="modal-actions">
              <Button
                type="button"
                variant="outline"
                disabled={change.isPending}
                onClick={() => showEditor(null)}
              >
                {t("products.cancel")}
              </Button>
              <Button
                type="submit"
                form="category-settings-form"
                loading={change.isPending}
              >
                {t("products.save")}
              </Button>
            </div>
          ) : (
            <Button type="button" onClick={() => showEditor({ type: "save" })}>
              <Plus aria-hidden="true" /> {t("products.categories.addTitle")}
            </Button>
          )}
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
