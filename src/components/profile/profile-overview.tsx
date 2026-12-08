import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, Camera, Feather, Plus } from "lucide-react";
import { Button } from "../ui/button";
import { useEcoStats, useExchanges, useRecentlyViewed } from "@/hooks";
import type { TExchange } from "@/types";
import { exchangeMoment, exchangeStatusLabel, formatDayMonth } from "./format";
import { MediaCover } from "./media-cover";

export function ProfileOverview({ onHistory }: { onHistory: () => void }) {
  const navigate = useNavigate();
  const { data: exchangePage, isLoading, isError } = useExchanges();
  const {
    data: ecoStats,
    isLoading: isEcoStatsLoading,
    isError: isEcoStatsError,
  } = useEcoStats();
  const {
    data: recentlyViewedPage,
    isLoading: isRecentlyViewedLoading,
    isError: isRecentlyViewedError,
  } = useRecentlyViewed({ page_size: 20 });
  const exchanges = exchangePage?.results ?? [];
  const recentlyViewed = recentlyViewedPage?.results ?? [];
  const latest = [...exchanges].sort(
    (a, b) =>
      new Date(exchangeMoment(b)).getTime() -
      new Date(exchangeMoment(a)).getTime(),
  )[0];

  return (
    <div className="grid w-full min-w-0 gap-7">
      <section className="border-border bg-card flex flex-col items-start justify-between gap-6 rounded-2xl border p-6 sm:flex-row">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <span className="bg-secondary text-primary grid size-8 place-items-center rounded-[10px]">
              <Feather className="size-4" />
            </span>
            <h2 className="text-primary text-[15px] font-semibold">
              Экологический вклад
            </h2>
          </div>
          {isEcoStatsLoading && <p className="mt-3.5 text-sm">Загрузка...</p>}
          {!isEcoStatsLoading && isEcoStatsError && (
            <p className="mt-3.5 text-sm">Ошибка загрузки данных</p>
          )}
          {!isEcoStatsLoading && !isEcoStatsError && (
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
              <EcoStat
                label="Передано вещей"
                value={ecoStats?.items_count ?? 0}
              />
              <EcoStat
                label="Передано людям"
                value={ecoStats?.p2p_items_count ?? 0}
              />
              <EcoStat
                label="Передано в пункты"
                value={ecoStats?.point_items_count ?? 0}
              />
              <EcoStat
                label="Сэкономлено веса"
                value={formatEcoValue(ecoStats?.estimated_weight_kg)}
                unit="кг"
              />
              <EcoStat
                label="Сокращено CO₂"
                value={formatEcoValue(ecoStats?.estimated_co2_kg)}
                unit="кг"
              />
              <EcoStat
                label="Без данных о весе"
                value={ecoStats?.items_without_weight ?? 0}
              />
              <EcoStat
                label="Без коэффициента CO₂"
                value={ecoStats?.items_without_co2_factor ?? 0}
              />
            </dl>
          )}
        </div>
        <Button
          onClick={() => navigate("/items/new")}
          type="button"
          className="h-11 rounded-xl px-5 font-semibold"
        >
          <Plus /> Отдать вещь
        </Button>
      </section>

      {!isLoading && !isError && latest && (
        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Статус последней передачи</h2>
            <Button
              type="button"
              variant="link"
              onClick={onHistory}
              className="h-auto px-0 text-sm font-semibold"
            >
              Открыть историю
            </Button>
          </div>
          <ExchangeCard exchange={latest} />
        </section>
      )}

      <section aria-label="История просмотров" className="w-full min-w-0">
        <h2 className="mb-3 text-xl font-semibold">История просмотров</h2>
        {isRecentlyViewedLoading && (
          <p className="text-muted-foreground text-sm">Загрузка...</p>
        )}
        {!isRecentlyViewedLoading && isRecentlyViewedError && (
          <p className="text-sm">Ошибка загрузки данных</p>
        )}
        {!isRecentlyViewedLoading &&
          !isRecentlyViewedError &&
          !recentlyViewed.length && (
            <p className="text-muted-foreground text-sm">
              История просмотров пуста
            </p>
          )}
        {!isRecentlyViewedLoading &&
          !isRecentlyViewedError &&
          recentlyViewed.length > 0 && (
            <div className="flex w-full max-w-full min-w-0 snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-3">
              {recentlyViewed.map((item) => {
                const photo = [...item.photos].sort(
                  (a, b) => a.position - b.position,
                )[0];

                return (
                  <Link
                    key={item.id}
                    to={`/item/${item.id}`}
                    className="group w-40 shrink-0 snap-start"
                  >
                    <div className="border-border bg-muted relative aspect-square overflow-hidden rounded-xl border">
                      {photo ? (
                        <img
                          src={photo.image}
                          alt={item.title}
                          className="size-full object-cover transition-transform group-hover:scale-105"
                        />
                      ) : (
                        <div className="text-muted-foreground flex size-full items-center justify-center">
                          <Camera className="size-10 stroke-[1.5]" />
                        </div>
                      )}
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm font-semibold">
                      {item.title}
                    </p>
                    <p className="text-muted-foreground mt-1 text-xs">
                      {formatDayMonth(item.viewed_at)}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
      </section>
    </div>
  );
}

function EcoStat({
  label,
  value,
  unit,
}: {
  label: string;
  value: number | string;
  unit?: string;
}) {
  return (
    <div>
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="mt-0.5 text-lg font-semibold">
        {value}
        {unit && value !== "—" && (
          <span className="ml-1 text-sm font-normal">{unit}</span>
        )}
      </dd>
    </div>
  );
}

function formatEcoValue(value?: string | null) {
  if (value == null || value.trim() === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(
    number,
  );
}

function ExchangeCard({ exchange }: { exchange: TExchange }) {
  const done = exchange.status === "completed";
  const when = formatDayMonth(exchangeMoment(exchange));
  const navigate = useNavigate();

  return (
    <article
      onClick={() => navigate(`/item/${exchange.item.id}`)}
      className="hover:text-primary hover:bg-muted/70 border-border bg-card line-clamp-2 flex items-center gap-4 rounded-2xl border p-4 font-semibold transition hover:cursor-pointer"
    >
      <MediaCover src={exchange.item.cover} />
      <div className="min-w-0 flex-1">{exchange.item.title}</div>
      <div className="flex shrink-0 flex-col items-end gap-0.5 text-sm">
        <span
          className={`inline-flex items-center gap-1 font-semibold ${
            done ? "text-primary" : "text-foreground"
          }`}
        >
          {done && <ArrowUpRight className="size-4" />}
          {exchangeStatusLabel[exchange.status]}
        </span>
        {when && <span className="text-muted-foreground">{when}</span>}
      </div>
    </article>
  );
}
