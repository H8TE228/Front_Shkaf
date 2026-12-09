import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardList,
  MapPin,
  PackagePlus,
  Pencil,
  Plus,
} from "lucide-react";
import {
  useCreateInventory,
  useExchangePoints,
  useInventory,
  useItemTypes,
  useMyPointRoles,
  useUpdatePointStatus,
} from "@/hooks";
import type { TExchangePoint, TUser } from "@/types";
import { Button } from "../ui/button";
import { EditPointDialog } from "../points/edit-point-dialog";
import { Input } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";

const statusLabels = {
  active: "Принимает",
  needs_check: "Нужна проверка",
  closed: "Закрыт",
} as const;

const directionLabels = { intake: "Приём", issue: "Выдача" } as const;

function hasOrganizerWorkspaceAccess(user: TUser) {
  return (
    user.role === "organizer" || user.role === "admin" || user.can_manage_roles
  );
}

function canViewAllPoints(user: TUser) {
  return user.role === "admin" || user.can_manage_roles;
}

function useAvailablePoints(user: TUser) {
  const {
    data: allPoints,
    isLoading: pointsLoading,
    isError: pointsError,
  } = useExchangePoints();
  const {
    data: roles,
    isLoading: rolesLoading,
    isError: rolesError,
  } = useMyPointRoles(hasOrganizerWorkspaceAccess(user));

  const points = useMemo(() => {
    if (!allPoints) return [];
    if (canViewAllPoints(user)) return allPoints;
    const organizerPointIds = new Set(
      (roles ?? [])
        .filter((role) => role.role === "organizer")
        .map((role) => role.point),
    );
    return allPoints.filter((point) => organizerPointIds.has(point.id));
  }, [allPoints, roles, user]);

  return {
    points,
    isLoading: pointsLoading || (!canViewAllPoints(user) && rolesLoading),
    isError: pointsError || (!canViewAllPoints(user) && rolesError),
  };
}

function pointAddress(point: TExchangePoint) {
  return [point.address.city, point.address.street, point.address.building]
    .filter(Boolean)
    .join(", ");
}

export function MyPoints({ user }: { user: TUser }) {
  const { points, isLoading, isError } = useAvailablePoints(user);
  const updateStatus = useUpdatePointStatus();
  const [editingPoint, setEditingPoint] = useState<TExchangePoint | null>(null);
  const addButton = (
    <Button
      render={<Link to="/points/new" />}
      nativeButton={false}
      className="h-10 w-full max-w-full min-w-0 shrink rounded-xl px-4"
    >
      <Plus />
      Добавить пункт
    </Button>
  );

  if (isLoading) {
    return (
      <div className="grid w-full max-w-full min-w-0 gap-4">
        <div className="w-full sm:ml-auto sm:w-fit">{addButton}</div>
        <span>Загрузка...</span>
      </div>
    );
  }
  if (isError) {
    return (
      <div className="grid w-full max-w-full min-w-0 gap-4">
        <div className="w-full sm:ml-auto sm:w-fit">{addButton}</div>
        <span>Не удалось загрузить пункты.</span>
      </div>
    );
  }
  if (!points.length) {
    return (
      <div className="grid w-full max-w-full min-w-0 gap-4">
        <div className="w-full sm:ml-auto sm:w-fit">{addButton}</div>
        <EmptyState
          title="Пунктов пока нет"
          text="Когда вам назначат пункт, он появится в этом разделе."
        />
      </div>
    );
  }

  return (
    <div className="grid w-full max-w-full min-w-0 gap-4">
      <div className="w-full sm:ml-auto sm:w-fit">{addButton}</div>
      <p className="text-muted-foreground text-sm">
        {canViewAllPoints(user)
          ? "Доступны все пункты приёма."
          : "Здесь собраны пункты, которыми вы управляете."}
      </p>
      <div className="grid w-full max-w-full min-w-0 gap-4 xl:grid-cols-2">
        {points.map((point) => (
          <article
            key={point.id}
            className="border-border bg-card w-full max-w-full min-w-0 rounded-2xl border p-4 sm:p-5"
          >
            <div className="xs:flex-row xs:items-start xs:justify-between flex flex-col gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-semibold wrap-break-word">
                  {point.title}
                </h2>
                <p className="text-muted-foreground mt-1 flex min-w-0 gap-1.5 text-sm">
                  <MapPin className="mt-0.5 size-4 shrink-0" />
                  <span className="min-w-0 wrap-break-word">
                    {pointAddress(point)}
                  </span>
                </p>
              </div>
              <span className="bg-muted w-fit shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium">
                {statusLabels[point.status ?? "active"]}
              </span>
            </div>
            <div className="xs:flex xs:flex-wrap xs:items-center mt-5 grid w-full gap-3">
              <Select
                value={point.status ?? "active"}
                onValueChange={(value) =>
                  updateStatus.mutate({
                    pointId: point.id,
                    status: value as TExchangePoint["status"],
                  })
                }
                disabled={updateStatus.isPending}
              >
                <SelectTrigger className="xs:w-auto xs:min-w-44 h-10! w-full">
                  <SelectValue className="cursor-pointer">
                    {statusLabels[point.status ?? "active"]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  {Object.entries(statusLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                render={<Link to={`/points/${point.id}`} />}
                nativeButton={false}
                variant="secondary"
                className="xs:w-auto h-10 w-full rounded-xl px-4"
              >
                Открыть пункт
              </Button>
              <Button
                type="button"
                variant="outline"
                className="xs:w-auto h-10 w-full rounded-xl px-4"
                onClick={() => setEditingPoint(point)}
              >
                <Pencil />
                Редактировать
              </Button>
            </div>
          </article>
        ))}
      </div>
      {editingPoint && (
        <EditPointDialog
          point={editingPoint}
          open
          onOpenChange={(open) => {
            if (!open) setEditingPoint(null);
          }}
        />
      )}
    </div>
  );
}

export function Inventory({ user }: { user: TUser }) {
  const {
    points,
    isLoading: pointsLoading,
    isError: pointsError,
  } = useAvailablePoints(user);
  const [pointId, setPointId] = useState<number | null>(null);
  const activePointId =
    pointId && points.some((point) => point.id === pointId)
      ? pointId
      : (points[0]?.id ?? null);
  const activePoint = points.find((point) => point.id === activePointId);
  const availableItemTypes = activePoint?.item_types ?? [];
  const { data: inventory, isLoading, isError } = useInventory(activePointId);
  const { data: itemTypes } = useItemTypes();
  const createInventory = useCreateInventory();
  const [itemTypeId, setItemTypeId] = useState("");
  const [direction, setDirection] = useState<"intake" | "issue">("intake");
  const [quantity, setQuantity] = useState("1");
  const [weight, setWeight] = useState("");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !activePointId ||
      !itemTypeId ||
      !availableItemTypes.some((item) => item.id === Number(itemTypeId)) ||
      Number(quantity) < 1
    )
      return;
    createInventory.mutate(
      {
        pointId: activePointId,
        data: {
          item_type: Number(itemTypeId),
          direction,
          quantity: Number(quantity),
          weight_kg: weight.trim() || null,
        },
      },
      { onSuccess: () => setWeight("") },
    );
  }

  const itemTitle = (id: number) =>
    itemTypes?.find((item) => item.id === id)?.title ?? `Категория #${id}`;

  if (pointsLoading) return <span>Загрузка...</span>;
  if (pointsError) return <span>Не удалось загрузить пункты.</span>;
  if (!points.length) {
    return (
      <EmptyState
        title="Нет доступных пунктов"
        text="Учёт доступен после назначения организатором пункта."
      />
    );
  }

  return (
    <div className="grid w-full max-w-full min-w-0 gap-6">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Журнал учёта</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Фиксируйте приём и выдачу вещей по каждому пункту.
          </p>
        </div>
        <Select
          value={activePointId ? String(activePointId) : undefined}
          onValueChange={(value) => {
            const nextPoint = points.find(
              (point) => point.id === Number(value),
            );
            setPointId(Number(value));
            setItemTypeId((current) =>
              nextPoint?.item_types.some((item) => item.id === Number(current))
                ? current
                : "",
            );
          }}
        >
          <SelectTrigger className="h-auto min-h-12 w-full max-w-full min-w-0 cursor-pointer py-3 whitespace-normal sm:max-w-md sm:min-w-56">
            <SelectValue
              placeholder="Выберите пункт"
              className="line-clamp-none! whitespace-normal!"
            >
              {activePoint?.title}
            </SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {points.map((point) => (
              <SelectItem key={point.id} value={String(point.id)}>
                {point.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <form
        onSubmit={submit}
        className="border-border bg-card grid w-full max-w-full min-w-0 gap-4 rounded-2xl border p-4 sm:p-5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_110px_110px_auto] md:items-end"
      >
        <label className="grid gap-1.5 text-sm font-medium">
          Категория вещей
          <Select value={itemTypeId} onValueChange={setItemTypeId}>
            <SelectTrigger className="h-10! w-full cursor-pointer">
              <SelectValue placeholder="Выберите категорию">
                {itemTypeId
                  ? availableItemTypes.find(
                      (item) => item.id === Number(itemTypeId),
                    )?.title
                  : undefined}
              </SelectValue>
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {availableItemTypes.map((item) => (
                <SelectItem key={item.id} value={String(item.id)}>
                  {item.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Операция
          <Select
            value={direction}
            onValueChange={(value) => setDirection(value as typeof direction)}
          >
            <SelectTrigger className="h-10! w-full cursor-pointer">
              <SelectValue>{directionLabels[direction]}</SelectValue>
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectItem value="intake">Приём</SelectItem>
              <SelectItem value="issue">Выдача</SelectItem>
            </SelectContent>
          </Select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Количество
          <Input
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            type="number"
            min="1"
            required
            className="h-10"
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Вес, кг
          <Input
            value={weight}
            onChange={(event) => setWeight(event.target.value)}
            type="number"
            min="0"
            step="0.01"
            className="h-10"
          />
        </label>
        <Button
          type="submit"
          disabled={createInventory.isPending || !itemTypeId}
          className="h-10 w-full rounded-xl px-4 font-semibold md:w-auto"
        >
          <PackagePlus /> Добавить
        </Button>
      </form>

      {isLoading && <span>Загрузка журнала...</span>}
      {isError && <span>Не удалось загрузить журнал учёта.</span>}
      {!isLoading && !isError && !(inventory?.length ?? 0) && (
        <EmptyState
          title="Операций ещё нет"
          text="Добавьте первую запись о приёме или выдаче вещей."
        />
      )}
      {!isLoading && !isError && !!inventory?.length && (
        <div className="border-border bg-card w-full max-w-full overflow-x-auto rounded-2xl border">
          <Table className="min-w-[640px]">
            <TableHeader>
              <TableRow>
                <TableHead className="px-5 py-4">Дата</TableHead>
                <TableHead className="px-5 py-4">Операция</TableHead>
                <TableHead className="px-5 py-4">Категория</TableHead>
                <TableHead className="px-5 py-4 text-right">
                  Количество
                </TableHead>
                <TableHead className="px-5 py-4 text-right">Вес</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {inventory.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="text-muted-foreground px-5 py-4">
                    {new Intl.DateTimeFormat("ru-RU", {
                      dateStyle: "short",
                      timeStyle: "short",
                    }).format(new Date(entry.created_at))}
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <span className="bg-muted rounded-lg px-2.5 py-1 text-xs font-medium">
                      {directionLabels[entry.direction]}
                    </span>
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    {itemTitle(entry.item_type)}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-right">
                    {entry.quantity}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-right">
                    {entry.weight_kg ? `${entry.weight_kg} кг` : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="border-border bg-card grid min-h-48 place-items-center rounded-2xl border px-6 py-10 text-center">
      <div>
        <ClipboardList className="text-muted-foreground mx-auto mb-3 size-8" />
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-muted-foreground mt-1 text-sm">{text}</p>
      </div>
    </div>
  );
}
