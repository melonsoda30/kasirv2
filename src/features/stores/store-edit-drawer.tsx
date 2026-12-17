import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useEditStore, type AdminStore } from "./stores-api";

export function StoreEditDrawer({ store }: { store: AdminStore }) {
  const { t } = useTranslation();
  const [editingStore, setEditingStore] = useState<AdminStore | null>(null);
  const save = useEditStore(store.store_id);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingStore || save.isPending) return;

    const fields = new FormData(event.currentTarget);
    const name = String(fields.get("name") ?? "").trim();
    const address = String(fields.get("address") ?? "").trim();
    const nameChanged = name !== editingStore.store_name.trim();
    const addressChanged = address !== (editingStore.store_address ?? "").trim();
    if (!nameChanged && !addressChanged) {
      setEditingStore(null);
      return;
    }

    save.mutate({
      ...(nameChanged && { name }),
      ...(addressChanged && { address }),
    }, { onSuccess: () => setEditingStore(null) });
  }

  return (
    <Drawer open={!!editingStore} dismissible={!save.isPending} onOpenChange={(open) => {
      if (save.isPending) return;
      if (open) save.reset();
      setEditingStore(open ? store : null);
    }}>
      <DrawerTrigger asChild>
        <Button type="button" variant="outline" size="icon" className="shrink-0" aria-label={t("stores.edit.title")} title={t("stores.edit.title")}>
          <Pencil aria-hidden="true" />
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{t("stores.edit.title")}</DrawerTitle>
          <DrawerDescription className="sr-only">{t("stores.edit.description")}</DrawerDescription>
        </DrawerHeader>
        {editingStore && (
          <form id="store-edit-form" onSubmit={submit} className="modal-body">
            <fieldset disabled={save.isPending} className="min-w-0 space-y-4">
              <div className="space-y-2">
                <label htmlFor="store-edit-name" className="block text-sm font-medium">{t("stores.edit.nameLabel")}</label>
                <Input id="store-edit-name" name="name" defaultValue={editingStore.store_name} maxLength={200} required />
              </div>
              <div className="space-y-2">
                <label htmlFor="store-edit-address" className="block text-sm font-medium">{t("stores.edit.addressLabel")}</label>
                <Textarea id="store-edit-address" name="address" defaultValue={editingStore.store_address ?? ""} />
              </div>
            </fieldset>
            {save.error && <p role="alert" className="mt-4 text-sm text-destructive">{save.error.message}</p>}
          </form>
        )}
        <DrawerFooter actions>
          <Button type="button" variant="outline" disabled={save.isPending} onClick={() => setEditingStore(null)}>{t("common.cancel")}</Button>
          <Button type="submit" form="store-edit-form" loading={save.isPending}>{t("common.save")}</Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
