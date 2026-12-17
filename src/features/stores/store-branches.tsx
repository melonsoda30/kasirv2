import { useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import type { Branch } from "@/features/auth/auth-store";
import { useSaveBranch } from "./stores-api";

type BranchEditor =
  | { type: "add" }
  | { type: "edit"; branch: Branch }
  | { type: "delete"; branch: Branch };

export function StoreBranches({ storeId, branches }: { storeId: string; branches: Branch[] }) {
  const { t } = useTranslation();
  const [editor, setEditor] = useState<BranchEditor | null>(null);
  const [validationError, setValidationError] = useState("");
  const addButton = useRef<HTMLButtonElement>(null);
  const actionButton = useRef<HTMLButtonElement>(null);
  const save = useSaveBranch(storeId);
  const editingBranch = editor?.type === "edit" ? editor.branch : null;
  const deletingBranch = editor?.type === "delete" ? editor.branch : null;
  const savingBranch = editor?.type === "add" || editor?.type === "edit";

  function openEditor(next: BranchEditor, trigger: HTMLButtonElement) {
    actionButton.current = trigger;
    save.reset();
    setValidationError("");
    setEditor(next);
  }

  function closeEditor() {
    if (!save.isPending) setEditor(null);
  }

  function restoreFocus(event: Event) {
    event.preventDefault();
    const trigger = actionButton.current;
    (trigger?.isConnected ? trigger : addButton.current)?.focus();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!savingBranch || save.isPending) return;

    const fields = new FormData(event.currentTarget);
    const name = String(fields.get("name") ?? "").trim();
    if (!name) {
      setValidationError(t("stores.branches.nameRequired"));
      return;
    }

    setValidationError("");
    save.mutate(editingBranch
      ? { action: "edit_branch", branchId: editingBranch.id, name }
      : { action: "add_branch", name },
    { onSuccess: () => setEditor(null) });
  }

  return (
    <section className="mt-5" aria-labelledby="store-branches-heading">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 id="store-branches-heading" className="px-1 text-sm font-semibold text-muted-foreground">{t("stores.branches.heading")}</h2>
        <Button ref={addButton} type="button" onClick={(event) => openEditor({ type: "add" }, event.currentTarget)}>
          <Plus aria-hidden="true" /> {t("stores.branches.addButton")}
        </Button>
      </div>
      {branches.length ? (
        <ul className="bento-surface divide-y overflow-hidden">
          {branches.map((branch) => (
            <li key={branch.id} className="flex items-center gap-2 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium wrap-anywhere">{branch.name}</p>
                {branch.address && (
                  <p className="mt-1 text-sm wrap-anywhere whitespace-pre-line text-muted-foreground">
                    {branch.address}
                  </p>
                )}
              </div>
              <Button type="button" variant="outline" size="icon" className="shrink-0"
                aria-label={t("stores.branches.editAria", { name: branch.name })}
                onClick={(event) => openEditor({ type: "edit", branch }, event.currentTarget)}>
                <Pencil aria-hidden="true" />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="shrink-0 text-destructive hover:text-destructive"
                aria-label={t("stores.branches.deleteAria", { name: branch.name })}
                onClick={(event) => openEditor({ type: "delete", branch }, event.currentTarget)}>
                <Trash2 aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="bento-surface p-4 text-sm text-muted-foreground">{t("stores.branches.empty")}</p>
      )}

      <Drawer open={savingBranch} dismissible={!save.isPending} onOpenChange={(open) => { if (!open) closeEditor(); }}>
        <DrawerContent onCloseAutoFocus={restoreFocus}>
          <DrawerHeader>
            <DrawerTitle>{editingBranch ? t("stores.branches.editTitle") : t("stores.branches.addTitle")}</DrawerTitle>
            <DrawerDescription className="sr-only">{t("stores.branches.formDesc")}</DrawerDescription>
          </DrawerHeader>
          <form key={editingBranch?.id ?? "new"} id="store-branch-form" onSubmit={submit} className="modal-body">
            <fieldset disabled={save.isPending} className="min-w-0 space-y-4">
              <div className="space-y-2">
                <label htmlFor="store-branch-name" className="block text-sm font-medium">{t("stores.branches.nameLabel")}</label>
                <Input id="store-branch-name" name="name" defaultValue={editingBranch?.name} required
                  aria-invalid={!!validationError} onChange={() => setValidationError("")} />
              </div>
            </fieldset>
            {(validationError || save.error) && (
              <p role="alert" className="mt-4 text-sm text-destructive">{validationError || save.error?.message}</p>
            )}
          </form>
          <DrawerFooter actions>
            <Button type="button" variant="outline" disabled={save.isPending} onClick={closeEditor}>{t("common.cancel")}</Button>
            <Button type="submit" form="store-branch-form" loading={save.isPending}>{t("common.save")}</Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      <Dialog open={!!deletingBranch} onOpenChange={(open) => { if (!open) closeEditor(); }}>
        <DialogContent role="alertdialog" closeDisabled={save.isPending} onCloseAutoFocus={restoreFocus}>
          <DialogHeader>
            <DialogTitle>{t("stores.branches.deleteConfirmTitle")}</DialogTitle>
            <DialogDescription>{t("stores.branches.deleteConfirmDesc", { name: deletingBranch?.name })}</DialogDescription>
          </DialogHeader>
          {save.error && (
            <DialogBody><p role="alert" className="text-destructive">{save.error.message}</p></DialogBody>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={save.isPending} onClick={closeEditor}>{t("common.cancel")}</Button>
            <Button type="button" variant="destructive" loading={save.isPending} onClick={() => {
              if (!deletingBranch || save.isPending) return;
              save.mutate({ action: "delete_branch", branchId: deletingBranch.id }, { onSuccess: () => setEditor(null) });
            }}>{t("stores.branches.deleteAction")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
