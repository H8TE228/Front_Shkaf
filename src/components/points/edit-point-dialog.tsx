import { zodResolver } from "@hookform/resolvers/zod";
import { isAxiosError } from "axios";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import z from "zod";
import { useItemTypes, useUpdateExchangePoint } from "@/hooks";
import type { TExchangePoint } from "@/types";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "../ui/field";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";

const formats = [
  ["free", "Бесплатно"],
  ["points", "За баллы"],
  ["charity", "Благотворительность"],
] as const;

const days = [
  ["mon", "Пн"],
  ["tue", "Вт"],
  ["wed", "Ср"],
  ["thu", "Чт"],
  ["fri", "Пт"],
  ["sat", "Сб"],
  ["sun", "Вс"],
] as const;

type Day = (typeof days)[number][0];
type Schedule = Record<Day, { enabled: boolean; from: string; to: string }>;

const editPointSchema = z.object({
  title: z.string().trim().min(2, "Укажите название пункта"),
  description: z.string().trim(),
  city: z.string().trim().min(1, "Укажите город"),
  district: z.string().trim(),
  country: z.string().trim(),
  region: z.string().trim(),
  street: z.string().trim().min(1, "Укажите улицу"),
  building: z.string().trim().min(1, "Укажите номер дома"),
  postalCode: z.string().trim(),
  latitude: z.string().trim().refine(
    (value) =>
      Number.isFinite(Number(value)) &&
      Number(value) >= -90 &&
      Number(value) <= 90,
    "Укажите широту от −90 до 90",
  ),
  longitude: z.string().trim().refine(
    (value) =>
      Number.isFinite(Number(value)) &&
      Number(value) >= -180 &&
      Number(value) <= 180,
    "Укажите долготу от −180 до 180",
  ),
  phone: z.string().trim(),
  email: z
    .string()
    .trim()
    .refine(
      (value) => !value || z.email().safeParse(value).success,
      "Укажите корректный email",
    ),
  website: z
    .string()
    .trim()
    .refine(
      (value) => !value || z.url().safeParse(value).success,
      "Укажите корректную ссылку",
    ),
  formats: z.array(z.enum(["free", "points", "charity"])),
  itemTypeIds: z.array(z.number()),
});

type PointFormValues = z.infer<typeof editPointSchema>;
type TextFieldName = Exclude<
  keyof PointFormValues,
  "description" | "formats" | "itemTypeIds"
>;

function makeSchedule(point: TExchangePoint): Schedule {
  return Object.fromEntries(
    days.map(([day]) => {
      const interval = point.opening_hours?.[day]?.[0];
      return [
        day,
        {
          enabled: !!interval,
          from: interval?.from ?? "09:00",
          to: interval?.to ?? "18:00",
        },
      ];
    }),
  ) as Schedule;
}

function getErrorMessage(error: unknown) {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }

  return "Не удалось сохранить изменения. Попробуйте ещё раз.";
}

export function EditPointDialog({
  point,
  open,
  onOpenChange,
}: {
  point: TExchangePoint;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const updatePoint = useUpdateExchangePoint();
  const itemTypes = useItemTypes();
  const [schedule, setSchedule] = useState(() => makeSchedule(point));
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<PointFormValues>({
    resolver: zodResolver(editPointSchema),
    defaultValues: {
      title: point.title,
      description: point.description ?? "",
      city: point.address.city,
      district: point.address.district ?? "",
      country: point.address.country ?? "",
      region: point.address.region ?? "",
      street: point.address.street,
      building: point.address.building,
      postalCode: point.address.postal_code ?? "",
      latitude: String(point.address.latitude),
      longitude: String(point.address.longitude),
      phone: point.phone ?? "",
      email: point.email ?? "",
      website: point.website ?? "",
      formats: point.formats ?? [],
      itemTypeIds:
        point.item_type_ids ?? point.item_types.map((itemType) => itemType.id),
    },
    mode: "onSubmit",
  });

  function clearServerError() {
    setServerError(null);
  }

  function onSubmit(values: PointFormValues) {
    setServerError(null);
    const opening_hours = Object.fromEntries(
      days
        .filter(([day]) => schedule[day].enabled)
        .map(([day]) => [
          day,
          [{ from: schedule[day].from, to: schedule[day].to }],
        ]),
    );

    updatePoint.mutate(
      {
        id: String(point.id),
        exchangePointData: {
          title: values.title,
          address: {
            city: values.city,
            street: values.street,
            building: values.building,
            latitude: Number(values.latitude),
            longitude: Number(values.longitude),
            country: values.country,
            region: values.region,
            district: values.district,
            postal_code: values.postalCode,
          },
          description: values.description,
          phone: values.phone,
          email: values.email,
          website: values.website,
          formats: values.formats,
          item_type_ids: values.itemTypeIds,
          opening_hours,
        },
      },
      {
        onSuccess: () => onOpenChange(false),
        onError: (error) => setServerError(getErrorMessage(error)),
      },
    );
  }

  const pending = updatePoint.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Редактировать пункт</DialogTitle>
          <DialogDescription>
            Измените информацию о пункте и сохраните её.
          </DialogDescription>
        </DialogHeader>

        <form
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-5"
        >
          <FieldGroup>
            <h3 className="text-base font-semibold">О пункте</h3>
            <PointTextField
              name="title"
              label="Название *"
              form={form}
              disabled={pending}
              onChange={clearServerError}
            />
            <Controller
              name="description"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="edit-point-description">
                    Описание
                  </FieldLabel>
                  <Textarea
                    id="edit-point-description"
                    rows={4}
                    className="min-h-28 rounded-lg"
                    disabled={pending}
                    {...field}
                    onChange={(event) => {
                      field.onChange(event);
                      clearServerError();
                    }}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <h3 className="pt-2 text-base font-semibold">Адрес</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <PointTextField
                name="city"
                label="Город *"
                form={form}
                disabled={pending}
                onChange={clearServerError}
              />
              <PointTextField
                name="district"
                label="Район"
                form={form}
                disabled={pending}
                onChange={clearServerError}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <PointTextField
                name="street"
                label="Улица *"
                form={form}
                disabled={pending}
                onChange={clearServerError}
              />
              <PointTextField
                name="building"
                label="Дом *"
                form={form}
                disabled={pending}
                onChange={clearServerError}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <PointTextField
                name="latitude"
                label="Широта *"
                type="number"
                step="any"
                form={form}
                disabled={pending}
                onChange={clearServerError}
              />
              <PointTextField
                name="longitude"
                label="Долгота *"
                type="number"
                step="any"
                form={form}
                disabled={pending}
                onChange={clearServerError}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <PointTextField
                name="country"
                label="Страна"
                form={form}
                disabled={pending}
                onChange={clearServerError}
              />
              <PointTextField
                name="region"
                label="Регион"
                form={form}
                disabled={pending}
                onChange={clearServerError}
              />
              <PointTextField
                name="postalCode"
                label="Почтовый индекс"
                form={form}
                disabled={pending}
                onChange={clearServerError}
              />
            </div>

            <h3 className="pt-2 text-base font-semibold">Что принимает</h3>
            {itemTypes.isError ? (
              <Alert variant="destructive">
                <AlertTitle>Не удалось загрузить категории</AlertTitle>
                <AlertDescription className="flex items-center justify-between gap-4">
                  Попробуйте загрузить список ещё раз.
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => itemTypes.refetch()}
                  >
                    Повторить
                  </Button>
                </AlertDescription>
              </Alert>
            ) : (
              <Controller
                name="itemTypeIds"
                control={form.control}
                render={({ field }) => (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {itemTypes.data?.map((itemType) => (
                      <label
                        key={itemType.id}
                        className="border-border hover:bg-muted/50 has-[:checked]:border-primary has-[:checked]:bg-secondary has-[:focus-visible]:ring-ring/30 flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm has-[:focus-visible]:ring-3"
                      >
                        <input
                          type="checkbox"
                          checked={field.value.includes(itemType.id)}
                          disabled={pending || itemTypes.isLoading}
                          onChange={(event) => {
                            field.onChange(
                              event.target.checked
                                ? [...field.value, itemType.id]
                                : field.value.filter(
                                    (id) => id !== itemType.id,
                                  ),
                            );
                            clearServerError();
                          }}
                          className="peer sr-only"
                        />
                        {itemType.title}
                      </label>
                    ))}
                  </div>
                )}
              />
            )}

            <h3 className="pt-2 text-base font-semibold">Формат приёма</h3>
            <Controller
              name="formats"
              control={form.control}
              render={({ field }) => (
                <div className="grid gap-2 sm:grid-cols-3">
                  {formats.map(([value, label]) => (
                    <label
                      key={value}
                      className="border-border hover:bg-muted/50 has-[:checked]:border-primary has-[:checked]:bg-secondary has-[:focus-visible]:ring-ring/30 flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm has-[:focus-visible]:ring-3"
                    >
                      <input
                        type="checkbox"
                        checked={field.value.includes(value)}
                        disabled={pending}
                        onChange={(event) => {
                          field.onChange(
                            event.target.checked
                              ? [...field.value, value]
                              : field.value.filter((format) => format !== value),
                          );
                          clearServerError();
                        }}
                        className="peer sr-only"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              )}
            />

            <h3 className="pt-2 text-base font-semibold">Часы работы</h3>
            <div className="grid gap-2">
              {days.map(([day, label]) => (
                <div
                  key={day}
                  className="border-border flex flex-wrap items-center gap-3 rounded-xl border p-3"
                >
                  <label className="flex min-w-20 items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={schedule[day].enabled}
                      disabled={pending}
                      onChange={(event) =>
                        setSchedule((current) => ({
                          ...current,
                          [day]: {
                            ...current[day],
                            enabled: event.target.checked,
                          },
                        }))
                      }
                      className="accent-primary size-4"
                    />
                    {label}
                  </label>
                  {schedule[day].enabled && (
                    <div className="flex items-center gap-2">
                      <Input
                        type="time"
                        value={schedule[day].from}
                        className="h-10 max-w-36 rounded-lg"
                        disabled={pending}
                        onChange={(event) =>
                          setSchedule((current) => ({
                            ...current,
                            [day]: { ...current[day], from: event.target.value },
                          }))
                        }
                      />
                      <span>—</span>
                      <Input
                        type="time"
                        value={schedule[day].to}
                        className="h-10 max-w-36 rounded-lg"
                        disabled={pending}
                        onChange={(event) =>
                          setSchedule((current) => ({
                            ...current,
                            [day]: { ...current[day], to: event.target.value },
                          }))
                        }
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <h3 className="pt-2 text-base font-semibold">Контакты</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <PointTextField
                name="phone"
                label="Телефон"
                type="tel"
                form={form}
                disabled={pending}
                onChange={clearServerError}
              />
              <PointTextField
                name="email"
                label="Email"
                type="email"
                form={form}
                disabled={pending}
                onChange={clearServerError}
              />
            </div>
            <PointTextField
              name="website"
              label="Сайт"
              type="url"
              form={form}
              disabled={pending}
              onChange={clearServerError}
            />
          </FieldGroup>

          {serverError && (
            <Alert variant="destructive">
              <AlertTitle>Не удалось сохранить</AlertTitle>
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          )}

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              className="h-11"
              disabled={pending}
              onClick={() => onOpenChange(false)}
            >
              Отмена
            </Button>
            <Button
              type="submit"
              className="h-11"
              disabled={pending || itemTypes.isError || itemTypes.isLoading}
            >
              {pending ? "Сохраняем..." : "Сохранить"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PointTextField({
  name,
  label,
  form,
  onChange,
  ...props
}: {
  name: TextFieldName;
  label: string;
  form: ReturnType<typeof useForm<PointFormValues>>;
  onChange: () => void;
} & Omit<React.ComponentProps<typeof Input>, "name" | "form">) {
  return (
    <Controller
      name={name}
      control={form.control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={`edit-point-${name}`}>{label}</FieldLabel>
          <Input
            id={`edit-point-${name}`}
            className="h-12 rounded-lg"
            aria-invalid={fieldState.invalid}
            {...props}
            {...field}
            onChange={(event) => {
              field.onChange(event);
              onChange();
            }}
          />
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}
