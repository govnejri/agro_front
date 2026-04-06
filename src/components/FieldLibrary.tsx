import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Cloud,
  PencilLine,
  Map,
  Plus,
  Search,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "../context/useApp";
import { apiService } from "../services/api";
import { CropType, FieldPolygon } from "../types/api";
import { getErrorMessage } from "../utils/api-error";

type LibraryFilter = "all" | "account" | "local";

const copy = {
  ru: {
    title: "Мои поля",
    subtitle:
      "Все сохранённые поля собраны в одном месте: можно открыть карту, аналитику или продолжить настройку без потери истории.",
    create: "Добавить поле",
    account: "Личный кабинет",
    search: "Поиск по названию поля",
    emptyTitle: "Поля ещё не добавлены",
    emptyBody:
      "Начните с одного контура, а дальше библиотека будет хранить все участки и быстро переключать между ними.",
    current: "Активное поле",
    openMap: "Открыть карту",
    openDashboard: "Открыть аналитику",
    vertices: "вершин",
    created: "Создано",
    delete: "Удалить",
    totalFields: "Всего полей",
    withAccount: "В аккаунте",
    localDrafts: "Локальные черновики",
    synced: "История полей синхронизируется с аккаунтом",
    anonymous: "Сейчас поля хранятся локально",
    noResults: "По этому запросу поля не найдены.",
    filterAll: "Все",
    filterAccount: "Аккаунт",
    filterLocal: "Локальные",
    edit: "Редактировать",
    save: "Сохранить изменения",
    cancel: "Отмена",
    crop: "Культура",
    seasonYear: "Сезонный год",
    plantingDate: "Дата посева",
    harvestDate: "Плановая уборка",
    area: "Площадь",
    metadata: "Контекст сезона",
    updated: "Обновлено",
    deleteConfirmTitle: "Удалить поле?",
    deleteConfirmBody:
      "Поле исчезнет из библиотеки и аналитики. Это действие нельзя отменить.",
    deleteConfirmName: "Поле",
    deleteConfirmAction: "Да, удалить",
  },
  kk: {
    title: "Менің алқаптарым",
    subtitle:
      "Барлық сақталған алқаптар бір жерде: картаны, аналитиканы ашуға немесе баптауды жалғастыруға болады.",
    create: "Алқап қосу",
    account: "Жеке кабинет",
    search: "Алқап атауы бойынша іздеу",
    emptyTitle: "Алқаптар әлі қосылмаған",
    emptyBody:
      "Бір контурдан бастаңыз, кейін кітапхана барлық алқаптарды сақтап, тез ауысуға көмектеседі.",
    current: "Белсенді алқап",
    openMap: "Картаны ашу",
    openDashboard: "Аналитиканы ашу",
    vertices: "төбе",
    created: "Жасалды",
    delete: "Жою",
    totalFields: "Барлық алқап",
    withAccount: "Аккаунтта",
    localDrafts: "Локал черновиктер",
    synced: "Алқап тарихы аккаунтпен синхрондалады",
    anonymous: "Қазір алқаптар тек құрылғыда сақталады",
    noResults: "Бұл сұрау бойынша алқап табылмады.",
    filterAll: "Барлығы",
    filterAccount: "Аккаунт",
    filterLocal: "Локал",
    edit: "Өңдеу",
    save: "Өзгерістерді сақтау",
    cancel: "Бас тарту",
    crop: "Дақыл",
    seasonYear: "Маусым жылы",
    plantingDate: "Егу күні",
    harvestDate: "Жоспарлы жинау",
    area: "Аумағы",
    metadata: "Маусым контексті",
    updated: "Жаңартылды",
    deleteConfirmTitle: "Алқапты жою керек пе?",
    deleteConfirmBody:
      "Алқап кітапханадан және аналитикадан өшеді. Бұл әрекетті қайтару мүмкін емес.",
    deleteConfirmName: "Алқап",
    deleteConfirmAction: "Иә, жою",
  },
  en: {
    title: "My fields",
    subtitle:
      "Every saved field lives here, so you can jump into the map, analytics, or setup without losing history.",
    create: "Add field",
    account: "Account",
    search: "Search field by name",
    emptyTitle: "No fields yet",
    emptyBody:
      "Start with one boundary and the library will keep every field ready for quick switching.",
    current: "Active field",
    openMap: "Open map",
    openDashboard: "Open analytics",
    vertices: "vertices",
    created: "Created",
    delete: "Delete",
    totalFields: "Total fields",
    withAccount: "In account",
    localDrafts: "Local drafts",
    synced: "Field history is syncing with your account",
    anonymous: "Fields are currently stored only on this device",
    noResults: "No fields matched this search.",
    filterAll: "All",
    filterAccount: "Account",
    filterLocal: "Local",
    edit: "Edit",
    save: "Save changes",
    cancel: "Cancel",
    crop: "Crop",
    seasonYear: "Season year",
    plantingDate: "Planting date",
    harvestDate: "Planned harvest",
    area: "Area",
    metadata: "Season context",
    updated: "Updated",
    deleteConfirmTitle: "Delete this field?",
    deleteConfirmBody:
      "The field will disappear from the library and analytics. This action cannot be undone.",
    deleteConfirmName: "Field",
    deleteConfirmAction: "Yes, delete",
  },
} as const;

type FieldEditDraft = {
  name: string;
  crop_type: CropType | "";
  season_year: string;
  planting_date: string;
  expected_harvest_date: string;
};

function formatDate(value: string | undefined, language: "ru" | "kk" | "en") {
  if (!value) {
    return "—";
  }

  const locale =
    language === "ru" ? "ru-RU" : language === "kk" ? "kk-KZ" : "en-US";
  return new Date(value).toLocaleDateString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function buildCropMetadataFromField(field: FieldPolygon) {
  const cropType =
    field.crop_type &&
    [
      "wheat",
      "barley",
      "corn",
      "sunflower",
      "canola",
      "cotton",
      "rice",
      "soybean",
      "other",
    ].includes(field.crop_type)
      ? (field.crop_type as CropType)
      : "";

  return {
    cropType,
    customCropName: cropType === "other" ? field.crop_type ?? undefined : undefined,
    seasonYear: field.season_year ?? null,
    seasonLabel:
      field.planting_date && field.expected_harvest_date
        ? `${field.planting_date} -> ${field.expected_harvest_date}`
        : undefined,
  };
}

function getCropLabel(
  field: FieldPolygon,
  cropLabels: Record<CropType, string>,
  notSpecified: string
) {
  if (!field.crop_type) {
    return notSpecified;
  }

  if (field.crop_type in cropLabels) {
    return cropLabels[field.crop_type as CropType];
  }

  return field.crop_type;
}

export function FieldLibrary() {
  const { state, dispatch, t } = useApp();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<LibraryFilter>("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<FieldEditDraft | null>(null);
  const [savingEditId, setSavingEditId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteField, setPendingDeleteField] = useState<FieldPolygon | null>(null);
  const text = copy[state.language];
  const cropOptions = [
    { value: "", label: t.dashboard.fieldInfo.notSpecified },
    { value: "wheat", label: t.fieldSetup.metadata.cropOptions.wheat },
    { value: "barley", label: t.fieldSetup.metadata.cropOptions.barley },
    { value: "corn", label: t.fieldSetup.metadata.cropOptions.corn },
    { value: "sunflower", label: t.fieldSetup.metadata.cropOptions.sunflower },
    { value: "canola", label: t.fieldSetup.metadata.cropOptions.canola },
    { value: "cotton", label: t.fieldSetup.metadata.cropOptions.cotton },
    { value: "rice", label: t.fieldSetup.metadata.cropOptions.rice },
    { value: "soybean", label: t.fieldSetup.metadata.cropOptions.soybean },
    { value: "other", label: t.fieldSetup.metadata.cropOptions.other },
  ] as const;
  const cropLabelMap = Object.fromEntries(
    cropOptions
      .filter((option) => option.value)
      .map((option) => [option.value, option.label])
  ) as Record<CropType, string>;

  const filteredFields = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return state.savedFields
      .filter((field) => {
        if (filter === "account") return Boolean(field.user_id);
        if (filter === "local") return !field.user_id;
        return true;
      })
      .filter((field) =>
        normalized ? field.name.toLowerCase().includes(normalized) : true
      );
  }, [filter, query, state.savedFields]);

  const cloudFields = state.savedFields.filter((field) => Boolean(field.user_id)).length;
  const localDrafts = state.savedFields.length - cloudFields;

  const openField = (field: FieldPolygon, view: "map" | "dashboard") => {
    dispatch({ type: "SET_CURRENT_FIELD", payload: field });
    dispatch({ type: "SET_VIEW", payload: view });
  };

  const startEditing = (field: FieldPolygon) => {
    setError(null);
    setEditingId(field.id);
    setEditDraft({
      name: field.name,
      crop_type:
        field.crop_type &&
        cropOptions.some((option) => option.value === field.crop_type)
          ? (field.crop_type as CropType)
          : "",
      season_year: field.season_year?.toString() ?? "",
      planting_date: field.planting_date ?? "",
      expected_harvest_date: field.expected_harvest_date ?? "",
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditDraft(null);
  };

  const saveField = async (field: FieldPolygon) => {
    if (!editDraft) {
      return;
    }

    setSavingEditId(field.id);
    setError(null);

    try {
      const seasonYear = editDraft.season_year.trim()
        ? Number.parseInt(editDraft.season_year.trim(), 10)
        : null;
      const payload = {
        name: editDraft.name.trim(),
        crop_type: editDraft.crop_type || null,
        season_year: Number.isNaN(seasonYear) ? null : seasonYear,
        planting_date: editDraft.planting_date || null,
        expected_harvest_date: editDraft.expected_harvest_date || null,
      };

      const updatedField =
        state.authToken && field.user_id
          ? await apiService.updateField(field.id, payload)
          : {
              ...field,
              ...payload,
              updatedAt: new Date().toISOString(),
            };

      dispatch({
        type: "UPDATE_FIELD",
        payload: {
          ...updatedField,
          cropMetadata: buildCropMetadataFromField(updatedField),
        },
      });
      cancelEditing();
    } catch (unknownError) {
      setError(getErrorMessage(unknownError, "Failed to update field"));
    } finally {
      setSavingEditId(null);
    }
  };

  const deleteField = async (field: FieldPolygon) => {
    setDeletingId(field.id);
    setError(null);

    try {
      if (state.authToken && field.user_id) {
        await apiService.deleteField(field.id);
      }
      setPendingDeleteField(null);
      dispatch({ type: "REMOVE_FIELD", payload: field.id });
    } catch (unknownError) {
      setError(getErrorMessage(unknownError, "Failed to delete field"));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="h-full overflow-y-auto pb-24 md:pb-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-4 md:px-6 md:py-6">
        <section className="dd-hero overflow-hidden rounded-[32px] p-6 md:p-8">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <div className="dd-pill text-xs uppercase tracking-[0.24em]">
                DeepDala Workspace
              </div>
              <h2 className="mt-5 max-w-3xl text-3xl font-semibold tracking-tight md:text-5xl">
                {text.title}
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-[var(--text-secondary)] md:text-base">
                {text.subtitle}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="dd-card rounded-[26px] p-5">
                <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  {text.totalFields}
                </div>
                <div className="mt-3 text-3xl font-semibold">{state.savedFields.length}</div>
              </div>
              <div className="dd-card rounded-[26px] p-5">
                <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  {text.withAccount}
                </div>
                <div className="mt-3 text-3xl font-semibold">{cloudFields}</div>
              </div>
              <div className="dd-card rounded-[26px] p-5">
                <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  {text.localDrafts}
                </div>
                <div className="mt-3 text-3xl font-semibold">{localDrafts}</div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <button
              onClick={() => dispatch({ type: "SET_VIEW", payload: "setup" })}
              className="dd-button-primary text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              {text.create}
            </button>
            <button
              onClick={() => dispatch({ type: "SET_VIEW", payload: "account" })}
              className="dd-button-ghost text-sm font-semibold"
            >
              <ShieldCheck className="h-4 w-4" />
              {text.account}
            </button>
            <div className="dd-pill text-sm">
              {state.currentUser ? text.synced : text.anonymous}
            </div>
          </div>
        </section>

        <section className="dd-card rounded-[28px] p-4 md:p-5">
          <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
            <label className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={text.search}
                className="dd-input pl-10"
              />
            </label>

            {state.currentField && (
              <div className="dd-pill text-sm">
                <span className="font-medium">{text.current}:</span>
                <span>{state.currentField.name}</span>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {[
              { key: "all" as const, label: text.filterAll, icon: Cloud },
              { key: "account" as const, label: text.filterAccount, icon: ShieldCheck },
              { key: "local" as const, label: text.filterLocal, icon: Plus },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  filter === key
                    ? "bg-[var(--surface-brand)] text-[var(--text-primary)]"
                    : "bg-[var(--surface-soft)] text-[var(--text-secondary)]"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  {label}
                </span>
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-4 rounded-2xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-[var(--text-primary)]">
              {error}
            </div>
          )}
        </section>

        {filteredFields.length === 0 ? (
          <section className="dd-card rounded-[30px] p-10 text-center">
            <h3 className="text-2xl font-semibold">{query ? text.noResults : text.emptyTitle}</h3>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[var(--text-secondary)]">
              {query ? text.noResults : text.emptyBody}
            </p>
            {!query && (
              <div className="mt-6">
                <button
                  onClick={() => dispatch({ type: "SET_VIEW", payload: "setup" })}
                  className="dd-button-primary text-sm font-semibold"
                >
                  <Plus className="h-4 w-4" />
                  {text.create}
                </button>
              </div>
            )}
          </section>
        ) : (
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredFields.map((field) => {
              const isCurrent = state.currentField?.id === field.id;
              return (
                <article
                  key={field.id}
                  className={`rounded-[28px] p-5 transition-transform duration-200 hover:-translate-y-0.5 ${
                    isCurrent ? "dd-card-strong" : "dd-card"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xl font-semibold">{field.name}</h3>
                        {isCurrent && (
                          <span className="dd-pill text-xs font-medium">{text.current}</span>
                        )}
                        {field.user_id && <span className="dd-pill text-xs">{text.filterAccount}</span>}
                      </div>
                      <p className="mt-3 text-sm text-[var(--text-secondary)]">
                        {field.geometry[0]?.length ?? 0} {text.vertices}
                      </p>
                      <p className="mt-1 text-sm text-[var(--text-muted)]">
                        {text.updated}: {formatDate(field.updatedAt || field.createdAt, state.language)}
                      </p>
                      <div className="mt-4 grid gap-2 text-sm text-[var(--text-secondary)] sm:grid-cols-2">
                        <div className="rounded-2xl bg-[var(--surface-soft)] px-3 py-2">
                          <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                            {text.crop}
                          </div>
                          <div className="mt-1 font-medium text-[var(--text-primary)]">
                            {getCropLabel(field, cropLabelMap, t.dashboard.fieldInfo.notSpecified)}
                          </div>
                        </div>
                        <div className="rounded-2xl bg-[var(--surface-soft)] px-3 py-2">
                          <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                            {text.area}
                          </div>
                          <div className="mt-1 font-medium text-[var(--text-primary)]">
                            {field.area_ha ? `${field.area_ha.toFixed(1)} ha` : "—"}
                          </div>
                        </div>
                        <div className="rounded-2xl bg-[var(--surface-soft)] px-3 py-2">
                          <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                            {text.seasonYear}
                          </div>
                          <div className="mt-1 font-medium text-[var(--text-primary)]">
                            {field.season_year ?? "—"}
                          </div>
                        </div>
                        <div className="rounded-2xl bg-[var(--surface-soft)] px-3 py-2">
                          <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                            {text.metadata}
                          </div>
                          <div className="mt-1 font-medium text-[var(--text-primary)]">
                            {field.planting_date && field.expected_harvest_date
                              ? `${field.planting_date} -> ${field.expected_harvest_date}`
                              : t.dashboard.fieldInfo.notSpecified}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <button
                        onClick={() => startEditing(field)}
                        className="dd-button-ghost h-11 w-11 p-0"
                        title={text.edit}
                        aria-label={text.edit}
                      >
                        <PencilLine className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => {
                          setError(null);
                          setPendingDeleteField(field);
                        }}
                        disabled={deletingId === field.id}
                        className="dd-button-danger h-11 w-11 p-0"
                        title={text.delete}
                        aria-label={text.delete}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {editingId === field.id && editDraft && (
                    <div className="mt-5 rounded-[24px] border border-[var(--border-color)] bg-[var(--surface-soft)] p-4">
                      <div className="grid gap-3 md:grid-cols-2">
                        <label className="grid gap-2 text-sm">
                          <span className="text-[var(--text-secondary)]">{t.dashboard.fieldInfo.fieldName}</span>
                          <input
                            value={editDraft.name}
                            onChange={(event) =>
                              setEditDraft((current) =>
                                current ? { ...current, name: event.target.value } : current
                              )
                            }
                            className="dd-input"
                          />
                        </label>
                        <label className="grid gap-2 text-sm">
                          <span className="text-[var(--text-secondary)]">{text.crop}</span>
                          <select
                            value={editDraft.crop_type}
                            onChange={(event) =>
                              setEditDraft((current) =>
                                current
                                  ? {
                                      ...current,
                                      crop_type: event.target.value as CropType | "",
                                    }
                                  : current
                              )
                            }
                            className="dd-input"
                          >
                            {cropOptions.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="grid gap-2 text-sm">
                          <span className="text-[var(--text-secondary)]">{text.seasonYear}</span>
                          <input
                            value={editDraft.season_year}
                            onChange={(event) =>
                              setEditDraft((current) =>
                                current ? { ...current, season_year: event.target.value } : current
                              )
                            }
                            className="dd-input"
                            inputMode="numeric"
                          />
                        </label>
                        <label className="grid gap-2 text-sm">
                          <span className="text-[var(--text-secondary)]">{text.plantingDate}</span>
                          <input
                            type="date"
                            value={editDraft.planting_date}
                            onChange={(event) =>
                              setEditDraft((current) =>
                                current
                                  ? { ...current, planting_date: event.target.value }
                                  : current
                              )
                            }
                            className="dd-input"
                          />
                        </label>
                        <label className="grid gap-2 text-sm md:col-span-2">
                          <span className="text-[var(--text-secondary)]">{text.harvestDate}</span>
                          <input
                            type="date"
                            value={editDraft.expected_harvest_date}
                            onChange={(event) =>
                              setEditDraft((current) =>
                                current
                                  ? {
                                      ...current,
                                      expected_harvest_date: event.target.value,
                                    }
                                  : current
                              )
                            }
                            className="dd-input"
                          />
                        </label>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          onClick={() => void saveField(field)}
                          disabled={savingEditId === field.id || !editDraft.name.trim()}
                          className="dd-button-primary text-sm font-semibold"
                        >
                          <Save className="h-4 w-4" />
                          {text.save}
                        </button>
                        <button
                          onClick={cancelEditing}
                          disabled={savingEditId === field.id}
                          className="dd-button-ghost text-sm font-semibold"
                        >
                          <X className="h-4 w-4" />
                          {text.cancel}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="mt-6 grid gap-3">
                    <button
                      onClick={() => openField(field, "map")}
                      className="dd-button-primary justify-between text-sm font-semibold"
                    >
                      <span className="flex items-center gap-2">
                        <Map className="h-4 w-4" />
                        {text.openMap}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => openField(field, "dashboard")}
                      className="dd-button-ghost justify-between text-sm font-semibold"
                    >
                      <span className="flex items-center gap-2">
                        <BarChart3 className="h-4 w-4" />
                        {text.openDashboard}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {pendingDeleteField && (
          <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 px-4 py-6">
            <div className="dd-card-strong w-full max-w-md rounded-[30px] p-6">
              <h3 className="text-xl font-semibold">{text.deleteConfirmTitle}</h3>
              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                {text.deleteConfirmBody}
              </p>
              <div className="mt-4 rounded-2xl bg-[var(--surface-soft)] px-4 py-3 text-sm">
                <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {text.deleteConfirmName}
                </div>
                <div className="mt-1 font-medium text-[var(--text-primary)]">
                  {pendingDeleteField.name}
                </div>
              </div>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={() => void deleteField(pendingDeleteField)}
                  disabled={deletingId === pendingDeleteField.id}
                  className="dd-button-danger flex-1 text-sm font-semibold"
                >
                  <Trash2 className="h-4 w-4" />
                  {text.deleteConfirmAction}
                </button>
                <button
                  onClick={() => setPendingDeleteField(null)}
                  disabled={deletingId === pendingDeleteField.id}
                  className="dd-button-ghost flex-1 text-sm font-semibold"
                >
                  <X className="h-4 w-4" />
                  {text.cancel}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
