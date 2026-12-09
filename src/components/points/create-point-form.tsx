import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronRight, MapPin } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import z from "zod";
import { STORAGE_KEY_LOCATION } from "@/constants";
import { useCreateExchangePoint, useItemTypes } from "@/hooks";
import type { TExchangePointCreateRequest } from "@/types";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Checkbox } from "../ui/checkbox";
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

const schema = z.object({
  title: z.string().trim().min(2, "Укажите название пункта"),
  description: z.string().trim(),
  city: z.string().trim().min(1, "Укажите город"),
  district: z.string().trim(),
  country: z.string().trim(),
  region: z.string().trim(),
  street: z.string().trim().min(1, "Укажите улицу"),
  building: z.string().trim().min(1, "Укажите номер дома"),
  postalCode: z.string().trim(),
  latitude: z
    .string()
    .trim()
    .refine(
      (value) =>
        Number.isFinite(Number(value)) &&
        Number(value) >= -90 &&
        Number(value) <= 90,
      "Укажите широту от −90 до 90",
    ),
  longitude: z
    .string()
    .trim()
    .refine(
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
    .optional(z.string().trim())
    .refine(
      (value) => !value || z.url().safeParse(value).success,
      "Укажите корректную ссылку",
    ),
  formats: z.array(z.enum(["free", "points", "charity"])),
  itemTypeIds: z.array(z.number()),
});
type Values = z.infer<typeof schema>;
type Schedule = Record<Day, { enabled: boolean; from: string; to: string }>;

function getLocation() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LOCATION);
    const location = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    return {
      city: typeof location.city === "string" ? location.city : "",
      latitude:
        typeof location.latitude === "number" ? String(location.latitude) : "",
      longitude:
        typeof location.longitude === "number"
          ? String(location.longitude)
          : "",
    };
  } catch {
    return { city: "", latitude: "", longitude: "" };
  }
}
function makeSchedule(): Schedule {
  return Object.fromEntries(
    days.map(([day]) => [day, { enabled: false, from: "09:00", to: "18:00" }]),
  ) as Schedule;
}
function optional(value: string) {
  return value ? value : undefined;
}
function serverError(error: unknown) {
  return isAxiosError(error) && typeof error.response?.data?.detail === "string"
    ? error.response.data.detail
    : "Не удалось создать пункт. Попробуйте ещё раз.";
}

export function CreatePointForm() {
  const navigate = useNavigate();
  const createPoint = useCreateExchangePoint();
  const itemTypes = useItemTypes();
  const location = getLocation();
  const [schedule, setSchedule] = useState<Schedule>(makeSchedule);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      city: location.city,
      district: "",
      country: "",
      region: "",
      street: "",
      building: "",
      postalCode: "",
      latitude: location.latitude,
      longitude: location.longitude,
      phone: "",
      email: "",
      website: "",
      formats: [],
      itemTypeIds: [],
    },
  });
  const pending = createPoint.isPending;

  async function submit(values: Values) {
    setError(null);
    const opening_hours = Object.fromEntries(
      days
        .filter(([day]) => schedule[day].enabled)
        .map(([day]) => [
          day,
          [{ from: schedule[day].from, to: schedule[day].to }],
        ]),
    );
    const request: TExchangePointCreateRequest = {
      title: values.title,
      address: {
        city: values.city,
        street: values.street,
        building: values.building,
        latitude: Number(values.latitude),
        longitude: Number(values.longitude),
        country: optional(values.country),
        region: optional(values.region),
        district: optional(values.district),
        postal_code: optional(values.postalCode),
      },
      description: optional(values.description),
      phone: optional(values.phone),
      email: optional(values.email),
      website: optional(values.website),
      formats: values.formats.length ? values.formats : undefined,
      item_type_ids: values.itemTypeIds.length ? values.itemTypeIds : undefined,
      opening_hours: Object.keys(opening_hours).length
        ? opening_hours
        : undefined,
    };
    try {
      const point = await createPoint.mutateAsync(request);
      navigate(`/points/${point.id}`);
    } catch (submitError) {
      setError(serverError(submitError));
    }
  }
  function clearError() {
    setError(null);
  }

  return (
    <section className="mx-auto w-full max-w-[1550px] px-6 pt-12 pb-12 lg:px-0">
      <nav className="text-muted-foreground mb-5 flex flex-wrap items-center gap-2 text-sm [&_svg]:size-4 [&_svg]:shrink-0">
        <Link to="/" className="hover:underline hover:underline-offset-4">
          Главная
        </Link>
        <ChevronRight />
        <Link
          to="/profile"
          className="hover:underline hover:underline-offset-4"
        >
          Мой профиль
        </Link>
        <ChevronRight />
        <Link
          to="/profile?tab=my-points"
          className="hover:underline hover:underline-offset-4"
        >
          Мои пункты
        </Link>
        <ChevronRight />
        <Link
          to="/points/new"
          className="hover:underline hover:underline-offset-4"
        >
          Добавить пункт
        </Link>
      </nav>
      <div className="mb-6">
        <h1 className="text-3xl font-semibold">Добавить пункт</h1>
        <p className="text-muted-foreground mt-2">
          Заполните данные пункта приёма.
        </p>
        <p className="text-muted-foreground mt-7 text-sm">
          * Обязательные поля
        </p>
      </div>
      <form
        noValidate
        onSubmit={form.handleSubmit(submit)}
        className="max-w-4xl space-y-6"
      >
        <Card>
          <CardHeader>
            <CardTitle>О пункте</CardTitle>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <TextField
                name="title"
                label="Название *"
                form={form}
                disabled={pending}
                onChange={clearError}
                placeholder="Например, Добрый шкаф на Ленина"
              />
              <AreaField
                name="description"
                label="Описание"
                form={form}
                disabled={pending}
                onChange={clearError}
                placeholder="Что принимает пункт и как проходит приём"
              />
            </FieldGroup>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Адрес</CardTitle>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <p className="text-muted-foreground flex items-center gap-2 text-sm">
                <MapPin className="size-4" />
                Координаты нужны, чтобы показать пункт на карте.
              </p>
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  name="city"
                  label="Город *"
                  form={form}
                  disabled={pending}
                  onChange={clearError}
                />
                <TextField
                  name="district"
                  label="Район"
                  form={form}
                  disabled={pending}
                  onChange={clearError}
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  name="street"
                  label="Улица *"
                  form={form}
                  disabled={pending}
                  onChange={clearError}
                />
                <TextField
                  name="building"
                  label="Дом *"
                  form={form}
                  disabled={pending}
                  onChange={clearError}
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  name="latitude"
                  label="Широта *"
                  type="number"
                  step="any"
                  form={form}
                  disabled={pending}
                  onChange={clearError}
                />
                <TextField
                  name="longitude"
                  label="Долгота *"
                  type="number"
                  step="any"
                  form={form}
                  disabled={pending}
                  onChange={clearError}
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-3">
                <TextField
                  name="country"
                  label="Страна"
                  form={form}
                  disabled={pending}
                  onChange={clearError}
                />
                <TextField
                  name="region"
                  label="Регион"
                  form={form}
                  disabled={pending}
                  onChange={clearError}
                />
                <TextField
                  name="postalCode"
                  label="Почтовый индекс"
                  form={form}
                  disabled={pending}
                  onChange={clearError}
                />
              </div>
            </FieldGroup>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Что принимает пункт</CardTitle>
          </CardHeader>
          <CardContent>
            {itemTypes.isError ? (
              <Alert variant="destructive">
                <AlertTitle>Не удалось загрузить категории</AlertTitle>
                <AlertDescription>
                  Попробуйте обновить страницу.
                </AlertDescription>
              </Alert>
            ) : (
              <Controller
                name="itemTypeIds"
                control={form.control}
                render={({ field }) => (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {itemTypes.data?.map((item) => (
                      <Check
                        key={item.id}
                        label={item.title}
                        checked={field.value.includes(item.id)}
                        disabled={pending || itemTypes.isLoading}
                        onChange={(checked) => {
                          field.onChange(
                            checked
                              ? [...field.value, item.id]
                              : field.value.filter((id) => id !== item.id),
                          );
                          clearError();
                        }}
                      />
                    ))}
                  </div>
                )}
              />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Условия приёма</CardTitle>
          </CardHeader>
          <CardContent>
            <Controller
              name="formats"
              control={form.control}
              render={({ field }) => (
                <Field>
                  <FieldLabel>Формат</FieldLabel>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {formats.map(([value, label]) => (
                      <Check
                        key={value}
                        label={label}
                        checked={field.value.includes(value)}
                        disabled={pending}
                        onChange={(checked) => {
                          field.onChange(
                            checked
                              ? [...field.value, value]
                              : field.value.filter(
                                  (format) => format !== value,
                                ),
                          );
                          clearError();
                        }}
                      />
                    ))}
                  </div>
                </Field>
              )}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Часы работы</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {days.map(([day, label]) => (
                <div
                  key={day}
                  className="border-border flex w-full cursor-pointer flex-wrap items-center gap-3 rounded-xl border p-3"
                  onClick={(event) => {
                    if (
                      event.target instanceof HTMLElement &&
                      event.target.closest("button, input")
                    ) {
                      return;
                    }
                    setSchedule((current) => ({
                      ...current,
                      [day]: {
                        ...current[day],
                        enabled: !current[day].enabled,
                      },
                    }));
                  }}
                >
                  <Checkbox
                    checked={schedule[day].enabled}
                    disabled={pending}
                    aria-label={`${label}, часы работы`}
                    onCheckedChange={(enabled) =>
                      setSchedule((current) => ({
                        ...current,
                        [day]: { ...current[day], enabled: enabled === true },
                      }))
                    }
                  />
                  <span className="min-w-8 text-sm">{label}</span>
                  {schedule[day].enabled && (
                    <>
                      <Input
                        type="time"
                        value={schedule[day].from}
                        className="h-10 max-w-36 rounded-lg"
                        disabled={pending}
                        onChange={(event) =>
                          setSchedule((current) => ({
                            ...current,
                            [day]: {
                              ...current[day],
                              from: event.target.value,
                            },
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
                    </>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Контакты</CardTitle>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  name="phone"
                  label="Телефон"
                  type="tel"
                  form={form}
                  disabled={pending}
                  onChange={clearError}
                />
                <TextField
                  name="email"
                  label="Email"
                  type="email"
                  form={form}
                  disabled={pending}
                  onChange={clearError}
                />
              </div>
              <TextField
                name="website"
                label="Сайт"
                type="url"
                placeholder="https://example.org"
                form={form}
                disabled={pending}
                onChange={clearError}
              />
            </FieldGroup>
          </CardContent>
        </Card>
        {error && (
          <Alert variant="destructive">
            <AlertTitle>Не удалось отправить форму</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" className="h-11" disabled={pending}>
            {pending ? "Создаём..." : "Создать пункт"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-11"
            disabled={pending}
            onClick={() => navigate("/profile?tab=my-points")}
          >
            Отмена
          </Button>
        </div>
      </form>
    </section>
  );
}

function Check({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled: boolean;
}) {
  return (
    <label className="border-border hover:bg-muted/50 has-[:checked]:border-primary has-[:checked]:bg-secondary has-[:focus-visible]:ring-ring/30 flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm has-[:focus-visible]:ring-3">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      {label}
    </label>
  );
}
function TextField({
  name,
  label,
  form,
  onChange,
  ...props
}: {
  name: Exclude<keyof Values, "description" | "formats" | "itemTypeIds">;
  label: string;
  form: ReturnType<typeof useForm<Values>>;
  onChange: () => void;
} & Omit<React.ComponentProps<typeof Input>, "name" | "form">) {
  return (
    <Controller
      name={name}
      control={form.control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={name}>{label}</FieldLabel>
          <Input
            id={name}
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
function AreaField({
  name,
  label,
  form,
  onChange,
  ...props
}: {
  name: "description";
  label: string;
  form: ReturnType<typeof useForm<Values>>;
  onChange: () => void;
} & Omit<React.ComponentProps<typeof Textarea>, "name" | "form">) {
  return (
    <Controller
      name={name}
      control={form.control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={name}>{label}</FieldLabel>
          <Textarea
            id={name}
            rows={5}
            className="min-h-32 rounded-lg"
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
