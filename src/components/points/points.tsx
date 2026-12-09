import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronRight, MapPin, Search } from "lucide-react";
import { Button } from "../ui/button";
import { OpenStreetMap } from "./open-street-map";
import { useExchangePoints, useItemTypes } from "@/hooks";
import { useYandexMaps } from "@/hooks/use-yandex-maps";
import { getCurrentDay } from "@/lib";
import { Label } from "../ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "../ui/select";
import { getSavedCoordinates } from "@/lib/get-saved-coords";
import {
  STORAGE_KEY_LOCATION,
  STORAGE_KEY_USER_LOCATION_UPDATED_EVENT,
} from "@/constants";
import type {
  TExchangePoint,
  TExchangePointsQueryParams,
  TLocationData,
} from "@/types";

const formatLabels = {
  free: "Бесплатно",
  points: "За баллы",
  charity: "Благотворительность",
} as const;

const pointStatus = {
  active: "Принимает",
  needs_check: "Нужна проверка",
  closed: "Приём закрыт",
} as const;

const yekaterinburgCenter: [number, number] = [60.597465, 56.838011];
const allFilterValue = "__all__";

function readSavedCity() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_LOCATION);
    if (!saved) return "";
    const data = JSON.parse(saved) as TLocationData;
    if (typeof data.city !== "string") return "";
    const city = data.city.trim();
    if (!city || city === "Неизвестный город") return "";
    return city;
  } catch {
    return "";
  }
}

function readSavedCenter(): [number, number] | null {
  const saved = getSavedCoordinates();
  return saved ? [saved[0], saved[1]] : null;
}

function todayHours(point: TExchangePoint) {
  const currentDay = getCurrentDay();
  const openingHours =
    point.opening_hours?.[currentDay as keyof typeof point.opening_hours];

  return (
    openingHours?.map(({ from, to }) => `${from}–${to}`).join(", ") ||
    "выходной"
  );
}

function pointsCenter(points: TExchangePoint[]): [number, number] | null {
  const located = points.filter(
    (point) =>
      Number.isFinite(point.address.longitude) &&
      Number.isFinite(point.address.latitude),
  );
  if (!located.length) return null;

  const longitude =
    located.reduce((sum, point) => sum + point.address.longitude, 0) /
    located.length;
  const latitude =
    located.reduce((sum, point) => sum + point.address.latitude, 0) /
    located.length;

  return [longitude, latitude];
}

function addressLine(point: TExchangePoint) {
  return [point.address.street, point.address.building]
    .filter(Boolean)
    .join(", ");
}

export function Points() {
  const navigate = useNavigate();
  const { data: itemTypes } = useItemTypes();
  const [itemType, setItemType] = useState("");
  const [format, setFormat] = useState("");
  const [status, setStatus] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [savedCity, setSavedCity] = useState(readSavedCity);
  const [savedCenter, setSavedCenter] = useState(readSavedCenter);

  const query: NonNullable<TExchangePointsQueryParams> = {};
  if (savedCity) query.city = savedCity;
  if (itemType) query.item_type = itemType;
  if (format)
    query.exchange_format =
      format as NonNullable<TExchangePointsQueryParams>["exchange_format"];
  if (status === "accepting") query.status = "active";

  const { data, isLoading, isError } = useExchangePoints(query);
  const points =
    status === "paused"
      ? (data ?? []).filter((point) => point.status !== "active")
      : (data ?? []);
  const selected = points.find((point) => point.id === selectedId) ?? points[0];
  const hasFilters = Boolean(itemType || format || status);
  const count = points.length;
  const countText = `${count} ${count === 1 ? "пункт" : count >= 2 && count <= 4 ? "пункта" : "пунктов"}`;
  const selectedFormat = selected?.formats?.[0];
  const mapCenter = savedCenter ?? pointsCenter(points) ?? yekaterinburgCenter;

  useEffect(() => {
    const updateLocation = () => {
      setSavedCity(readSavedCity());
      setSavedCenter(readSavedCenter());
    };

    window.addEventListener(
      STORAGE_KEY_USER_LOCATION_UPDATED_EVENT,
      updateLocation,
    );
    return () => {
      window.removeEventListener(
        STORAGE_KEY_USER_LOCATION_UPDATED_EVENT,
        updateLocation,
      );
    };
  }, []);

  function reset() {
    setItemType("");
    setFormat("");
    setStatus("");
    setSelectedId(null);
  }

  return (
    <div>
      <section className="mx-auto w-full max-w-[1550px] px-6 pt-12 lg:px-0">
        <nav className="text-muted-foreground mb-5 flex items-center gap-2 text-sm [&_svg]:size-4 [&_svg]:shrink-0">
          <Link to="/" className="hover:underline hover:underline-offset-4">
            Главная
          </Link>
          <ChevronRight />
          <Link
            to="/points"
            className="hover:underline hover:underline-offset-4"
          >
            Пункты приёма
          </Link>
        </nav>

        <div className="mb-6">
          <h1 className="text-[32px] leading-10 font-semibold tracking-tight">
            Пункты приёма
          </h1>
          {savedCity && (
            <p className="text-muted-foreground mt-1.5 flex flex-wrap items-center gap-2 text-sm">
              <span className="flex items-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0">
                <MapPin />
                {savedCity}
              </span>
            </p>
          )}
        </div>
      </section>

      <section className="mx-auto mb-5 grid w-full max-w-[1550px] grid-cols-1 gap-4 px-6 md:grid-cols-3 lg:px-0">
        <div className="text-muted-foreground grid min-w-0 gap-1.5 text-[13px]">
          <Label htmlFor="point-filter-category" className="text-sm">
            Что сдаёте
          </Label>
          <Select
            value={itemType || allFilterValue}
            onValueChange={(value) =>
              setItemType(value === allFilterValue ? "" : (value ?? ""))
            }
          >
            <SelectTrigger
              id="point-filter-category"
              aria-label="Что сдаёте"
              className="bg-muted h-11! w-full cursor-pointer rounded-xl px-3 text-sm"
            >
              <span className="min-w-0 flex-1 truncate text-left">
                {itemTypes?.find((type) => type.title === itemType)?.title ??
                  "Все вещи"}
              </span>
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              <SelectItem value={allFilterValue}>Все вещи</SelectItem>
              {itemTypes?.map((type) => (
                <SelectItem key={type.id} value={type.title}>
                  {type.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="text-muted-foreground grid min-w-0 gap-1.5 text-[13px]">
          <Label htmlFor="point-filter-format" className="text-sm">
            Формат передачи
          </Label>
          <Select
            value={format || allFilterValue}
            onValueChange={(value) =>
              setFormat(value === allFilterValue ? "" : (value ?? ""))
            }
          >
            <SelectTrigger
              id="point-filter-format"
              aria-label="Формат передачи"
              className="bg-muted h-11! w-full cursor-pointer rounded-xl px-3 text-sm"
            >
              <span className="min-w-0 flex-1 truncate text-left">
                {formatLabels[format as keyof typeof formatLabels] ??
                  "Все форматы"}
              </span>
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              <SelectItem value={allFilterValue}>Все форматы</SelectItem>
              {Object.entries(formatLabels).map(([value, text]) => (
                <SelectItem key={value} value={value}>
                  {text}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="text-muted-foreground grid min-w-0 gap-1.5 text-[13px]">
          <Label htmlFor="point-filter-status" className="text-sm">
            Статус приёма
          </Label>
          <Select
            value={status || allFilterValue}
            onValueChange={(value) =>
              setStatus(value === allFilterValue ? "" : (value ?? ""))
            }
          >
            <SelectTrigger
              id="point-filter-status"
              aria-label="Статус приёма"
              className="bg-muted h-11! w-full cursor-pointer rounded-xl px-3 text-sm"
            >
              <span className="min-w-0 flex-1 truncate text-left">
                {status === "accepting"
                  ? "Принимает вещи"
                  : status === "paused"
                    ? "Временно не принимает"
                    : "Все статусы"}
              </span>
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              <SelectItem value={allFilterValue}>Все статусы</SelectItem>
              <SelectItem value="accepting">Принимает вещи</SelectItem>
              <SelectItem value="paused">Временно не принимает</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </section>

      <section className="mx-auto mb-12 grid w-full max-w-[1550px] grid-cols-1 gap-5 px-6 lg:grid-cols-[minmax(310px,32%)_minmax(0,1fr)] lg:px-0">
        <div className="border-border bg-card flex h-128 min-w-0 flex-col rounded-2xl border">
          <div className="flex min-h-14 items-center justify-between px-4.5 py-3">
            <h2 className="text-[17px] font-semibold">
              {isLoading
                ? "Загрузка..."
                : isError
                  ? "Ошибка загрузки данных"
                  : countText}
            </h2>
            {hasFilters && count > 0 && (
              <button
                type="button"
                onClick={reset}
                className="text-primary text-sm font-medium hover:underline hover:underline-offset-4"
              >
                Сбросить
              </button>
            )}
          </div>

          {isLoading && <span className="px-4.5 pb-4">Загрузка...</span>}

          {!isLoading && isError && (
            <span className="px-4.5 pb-4">Ошибка загрузки данных</span>
          )}

          {!isLoading && !isError && selected && (
            <>
              <article className="bg-secondary mx-3 mb-2 grid justify-items-start gap-1.5 rounded-xl px-4 pt-3.5 pb-4">
                <h3 className="text-xl leading-6.5 font-semibold">
                  {selected.title}
                </h3>
                <p className="text-secondary-foreground text-sm">
                  {addressLine(selected)}
                </p>
                {selected.description && (
                  <p className="text-muted-foreground text-sm">
                    {selected.description}
                  </p>
                )}
                <span
                  className="text-primary data-[paused=true]:text-foreground flex w-fit items-center gap-2 text-[13px] font-semibold [&>span]:size-2 [&>span]:rounded-full [&>span]:bg-current data-[paused=true]:[&>span]:border-[1.5px] data-[paused=true]:[&>span]:border-current data-[paused=true]:[&>span]:bg-transparent"
                  data-paused={selected.status !== "active"}
                >
                  <span />
                  {selected.status !== "active"
                    ? "Временно не принимает"
                    : "Принимает вещи"}
                </span>
                <p className="text-secondary-foreground flex flex-wrap gap-x-3 gap-y-1 text-[13px]">
                  <span>{todayHours(selected)}</span>
                  {selectedFormat && (
                    <span>{formatLabels[selectedFormat]}</span>
                  )}
                </p>
                <Button
                  type="button"
                  onClick={() => navigate(`/points/${selected.id}`)}
                  className="mt-1 h-11 px-4 font-medium"
                >
                  Открыть пункт <ChevronRight />
                </Button>
              </article>
              {points.length > 1 && (
                <ul className="min-h-0 overflow-y-auto px-3 pb-2">
                  {points
                    .filter((point) => point.id !== selected.id)
                    .map((point) => (
                      <li key={point.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(point.id)}
                          className="hover:bg-muted grid min-h-16 w-full grid-cols-[34px_minmax(0,1fr)_16px] items-center gap-2.5 rounded-[10px] p-2 text-left"
                        >
                          <span className="bg-muted text-primary grid size-8.5 place-items-center rounded-[9px]">
                            <MapPin className="size-4" />
                          </span>
                          <span>
                            <strong className="block text-sm font-semibold wrap-break-word">
                              {point.title}
                            </strong>
                            <small className="text-muted-foreground mt-0.5 block text-xs wrap-break-word">
                              {`${addressLine(point)}${point.status !== "active" ? ", приём приостановлен" : ""}`}
                            </small>
                          </span>
                          <ChevronRight className="size-4 shrink-0" />
                        </button>
                      </li>
                    ))}
                </ul>
              )}
            </>
          )}

          {!isLoading && !isError && !selected && (
            <div className="grid min-h-0 flex-1 content-center justify-items-center gap-2 p-4.5 text-center">
              <Search className="text-primary size-6.5" />
              <h2 className="text-lg font-semibold">Подходящих пунктов нет</h2>
              <p className="text-muted-foreground max-w-[30ch] text-sm">
                Выберите другую категорию или сбросьте фильтры.
              </p>
              <Button
                type="button"
                variant="secondary"
                onClick={reset}
                className="mt-1.5 h-11 px-4 font-medium"
              >
                Сбросить фильтры
              </Button>
            </div>
          )}
        </div>

        <div className="border-border bg-card grid h-100 min-w-0 grid-rows-[minmax(0,1fr)_auto] overflow-hidden rounded-2xl border lg:h-128">
          <div className="bg-secondary relative h-full min-h-0 w-full overflow-hidden">
            <PointsMap
              points={points}
              selectedId={selected?.id}
              center={mapCenter}
              userLocation={savedCenter}
              onSelect={setSelectedId}
            />
          </div>
          <div className="border-border flex flex-wrap gap-x-5.5 gap-y-2.5 border-t px-4 py-3">
            {selected && (
              <span className="text-muted-foreground flex items-center gap-2 text-[13px]">
                <span
                  className={`size-4 rounded-full border-[1.5px] ${
                    selected.status === "active"
                      ? "border-primary bg-card"
                      : "border-dashed border-current"
                  }`}
                />
                {selected.status
                  ? pointStatus[selected.status]
                  : "Статус не указан"}
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

type PointsMapProps = {
  points: TExchangePoint[];
  selectedId?: number;
  center: [number, number];
  userLocation: [number, number] | null;
  onSelect: (id: number) => void;
};

function PointsMap(props: PointsMapProps) {
  const maps = useYandexMaps();

  if (maps === null) {
    return (
      <OpenStreetMap
        {...props}
        zoom={12}
        onSelect={(point) => props.onSelect(point.id)}
      />
    );
  }

  if (!maps) return null;

  return <PointsMapView maps={maps} {...props} />;
}

function PointsMapView({
  maps,
  points,
  selectedId,
  center,
  userLocation,
  onSelect,
}: PointsMapProps & {
  maps: typeof import("@/lib/ymaps3");
}) {
  const location = maps.reactify.useDefault(
    {
      center,
      zoom: 12,
      duration: 500,
    },
    [center],
  );
  const userCoordinates = maps.reactify.useDefault(userLocation ?? center, [
    userLocation,
    center,
  ]);

  return (
    <maps.YMap location={location} className="size-full">
      <maps.YMapDefaultSchemeLayer />
      <maps.YMapDefaultFeaturesLayer />
      {points.map((point) => (
        <PointMarker
          key={point.id}
          maps={maps}
          point={point}
          active={selectedId === point.id}
          onSelect={onSelect}
        />
      ))}
      {userLocation && (
        <maps.YMapMarker coordinates={userCoordinates} zIndex={10}>
          <span
            role="img"
            aria-label="Ваше местоположение"
            title="Ваше местоположение"
            className="block size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-blue-600 shadow"
          />
        </maps.YMapMarker>
      )}
    </maps.YMap>
  );
}

function PointMarker({
  maps,
  point,
  active,
  onSelect,
}: {
  maps: typeof import("@/lib/ymaps3");
  point: TExchangePoint;
  active: boolean;
  onSelect: (id: number) => void;
}) {
  const paused = point.status !== "active";

  return (
    <maps.YMapMarker
      coordinates={maps.reactify.useDefault([
        point.address.longitude,
        point.address.latitude,
      ])}
      onClick={() => onSelect(point.id)}
    >
      <button
        type="button"
        aria-label={point.title}
        className={`flex size-7 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-[1.5px] ${
          active
            ? "border-card bg-primary text-primary-foreground"
            : paused
              ? "text-muted-foreground border-muted-foreground bg-card border-dashed"
              : "text-secondary-foreground border-primary bg-card"
        } ${active && paused ? "border-dashed" : ""}`}
      >
        <MapPin className="size-3.5" />
      </button>
    </maps.YMapMarker>
  );
}
