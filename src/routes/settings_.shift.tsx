import { createFileRoute } from "@tanstack/react-router";
import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { InputNominal } from "@/components/input-nominal";
import { SelectCombobox } from "@/components/select-combobox";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { SettingCard } from "@/features/settings/setting-card";
import { StoreSettingsPage, type SaveStoreSettings } from "@/features/settings/store-settings-page";
import type { StoreSettings } from "@/features/settings/store-settings-query";

type Shift = StoreSettings["shift"][number];

export const Route = createFileRoute("/settings_/shift")({
  component: ShiftSettingsPage,
});

function ShiftSettingsPage() {
  const { t } = useTranslation();
  return (
    <StoreSettingsPage title={t("settings.shift.title")} allowEmptySettings>
      {(settings, update) => <ShiftSettings settings={settings} update={update} />}
    </StoreSettingsPage>
  );
}

function ShiftSettings({ settings, update }: { settings: StoreSettings; update: SaveStoreSettings }) {
  const { t } = useTranslation();
  const { shift, cash_tolerance } = settings;
  const workShifts = shift.filter((item) => item.code !== "none");
  const noShift = shift.find((item) => item.code === "none");
  const usesShifts = !noShift?.is_active && workShifts.some((item) => item.is_active);

  function saveShift(code: string, active: boolean, values?: FormData) {
    return update((current) => {
      if (!current.shift.some((entry) => entry.code === code)) {
        throw new Error(t("settings.shift.unavailableError"));
      }
      const shift = current.shift.map(({ start_time, end_time, ...entry }) => {
        const selected = entry.code === code;
        if (selected && values) {
          start_time = String(values.get("start_time") ?? "");
          end_time = String(values.get("end_time") ?? "");
        }
        const oppositeMode = (code === "none") !== (entry.code === "none");
        return {
          ...entry,
          is_active: selected ? active : entry.is_active && !(active && oppositeMode),
          ...(entry.code !== "none" && (start_time || end_time)
            ? { start_time, end_time }
            : {}),
        };
      });
      if (!shift.some((entry) => entry.is_active)) {
        throw new Error(t("settings.shift.minOneActiveError"));
      }
      return { shift };
    });
  }

  return (
    <div className="space-y-3">
      <section className="bento-surface flex flex-col items-start gap-3 p-4">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold">
            {usesShifts ? t("settings.shift.modeActiveTitle") : t("settings.shift.modeInactiveTitle")}
          </h2>
          {usesShifts && (
            <p className="text-sm text-muted-foreground">
              {t("settings.shift.modeActiveDesc")}
            </p>
          )}
          {!usesShifts && workShifts.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {t("settings.shift.modeInactiveDesc")}
            </p>
          )}
          {!usesShifts && workShifts.length === 0 && (
            <p className="text-sm text-muted-foreground">{t("settings.shift.noSchedules")}</p>
          )}
        </div>
        {usesShifts && noShift && <NoShiftDrawer onSave={() => saveShift(noShift.code, true)} />}
        {!usesShifts && workShifts.length > 0 && (
          <ActivateShiftDrawer shifts={workShifts} onSave={(code, values) => saveShift(code, true, values)} />
        )}
      </section>
      {usesShifts && workShifts.map((item) => (
        <SettingCard
          key={item.code}
          title={item.title}
          active={item.is_active}
          editOnActivate
          summary={shiftSchedule(t, item)}
          onSave={(active, values) => saveShift(item.code, active, values)}
        >
          <ShiftScheduleFields shift={item} />
        </SettingCard>
      ))}
      {usesShifts && (
        <CashToleranceForm
          key={cash_tolerance ?? 0}
          amount={cash_tolerance ?? 0}
          onSave={(value) => update(() => ({ cash_tolerance: value }))}
        />
      )}
    </div>
  );
}

function NoShiftDrawer({ onSave }: { onSave: () => Promise<void> }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function activate() {
    if (pending) return;
    setPending(true);
    try {
      await onSave();
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("settings.shift.modeChangeError"));
    } finally {
      setPending(false);
    }
  }

  return (
    <Drawer
      open={open}
      onOpenChange={(nextOpen) => {
        if (!pending) setOpen(nextOpen);
      }}
    >
      <DrawerTrigger asChild>
        <Button size="sm" variant="outline">{t("settings.shift.switchToNoShift")}</Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{t("settings.shift.switchToNoShiftTitle")}</DrawerTitle>
          <DrawerDescription>{t("settings.shift.switchToNoShiftDesc")}</DrawerDescription>
        </DrawerHeader>
        <DrawerFooter actions>
          <DrawerClose asChild>
            <Button type="button" variant="outline" disabled={pending}>{t("common.cancel")}</Button>
          </DrawerClose>
          <Button type="button" loading={pending} onClick={() => void activate()}>
            {t("settings.shift.switchToNoShift")}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

function ActivateShiftDrawer({
  shifts,
  onSave,
}: {
  shifts: Shift[];
  onSave: (code: string, values: FormData) => Promise<void>;
}) {
  const { t } = useTranslation();
  const id = useId();
  const [code, setCode] = useState("");
  const selected = shifts.find((item) => item.code === code);

  return (
    <SettingCard
      title={t("settings.shift.workShiftTitle")}
      trigger={<Button type="button" size="sm" variant="outline">{t("settings.shift.activateShift")}</Button>}
      active={false}
      editOnActivate
      saveDisabled={!selected}
      onClose={() => setCode("")}
      onSave={async (_, values) => {
        if (selected && values) await onSave(selected.code, values);
      }}
    >
      <div className="space-y-3">
        <div className="grid gap-2 text-sm">
          <label id={`${id}-label`} htmlFor={id}>{t("settings.shift.scheduleLabel")}</label>
          <SelectCombobox
            id={id}
            aria-labelledby={`${id}-label`}
            options={shifts.map((item) => ({ value: item.code, label: item.title }))}
            value={code}
            onChange={setCode}
            placeholder={t("settings.shift.selectPlaceholder")}
            searchable={false}
          />
        </div>
        {selected && <ShiftScheduleFields key={selected.code} shift={selected} />}
      </div>
    </SettingCard>
  );
}

function ShiftScheduleFields({ shift }: { shift: Shift }) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-2 gap-3">
      <label className="grid min-w-0 gap-2 text-sm">
        {t("settings.shift.startTime")}
        <Input
          type="time"
          name="start_time"
          defaultValue={shift.start_time?.padStart(5, "0")}
          required
        />
      </label>
      <label className="grid min-w-0 gap-2 text-sm">
        {t("settings.shift.endTime")}
        <Input
          type="time"
          name="end_time"
          defaultValue={shift.end_time?.padStart(5, "0")}
          required
        />
      </label>
    </div>
  );
}

function shiftSchedule(t: (key: string) => string, { start_time, end_time }: Shift) {
  if (!start_time && !end_time) return t("settings.shift.scheduleNotSet");
  const overnight = start_time && end_time && end_time < start_time;
  const suffix = overnight ? ` (${t("settings.shift.overnight")})` : "";
  return `${start_time || "—"} – ${end_time || "—"}${suffix}`;
}

function CashToleranceForm({
  amount,
  onSave,
}: {
  amount: number;
  onSave: (value: number) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [pending, setPending] = useState(false);
  const [nominal, setNominal] = useState(String(amount));

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const value = Number(nominal);
    if (!Number.isInteger(value) || value < 0 || value > 1_000_000) {
      toast.error(t("settings.shift.toleranceRangeError"));
      return;
    }
    setPending(true);
    try {
      await onSave(value);
      toast.success(t("settings.shift.toleranceSaveSuccess"));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("settings.shift.toleranceSaveError"),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={save}
      className="bento-surface grid gap-3 p-4"
    >
      <label className="grid gap-2 text-sm">
        <span className="font-semibold">{t("settings.shift.toleranceLabel")}</span>
        <InputNominal
          value={nominal}
          onValueChange={setNominal}
          disabled={pending}
        />
      </label>
      <Button type="submit" className="justify-self-end" loading={pending}>
        {t("settings.shift.saveTolerance")}
      </Button>
    </form>
  );
}
