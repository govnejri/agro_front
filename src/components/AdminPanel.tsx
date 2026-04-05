import React, { useEffect, useState } from "react";
import { Activity, Boxes, FolderKanban, Users } from "lucide-react";
import { useApp } from "../context/useApp";
import { apiService } from "../services/api";
import { AdminCreateRequest, AdminOverviewResponse } from "../types/api";
import { getErrorMessage } from "../utils/api-error";

const copy = {
  ru: {
    title: "Админ-панель",
    subtitle:
      "Контроль регистрации, сохранённых полей, AI-активности и общего использования продукта.",
    users: "Пользователи",
    fields: "Поля",
    analyses: "AI-активность",
    totalUsers: "Всего пользователей",
    totalFields: "Всего полей",
    totalAnalyses: "Всего AI-анализов",
    avgFields: "Полей на пользователя",
    loading: "Загрузка данных админки...",
    restricted: "Эта зона доступна только администраторам.",
    created: "Регистрация",
    owner: "Владелец",
    fieldCount: "Полей",
    analysisCount: "AI",
    lastLogin: "Последний вход",
    summary: "Краткий вывод",
    principalAdmin: "Главный админ",
    createAdmin: "Создать администратора",
    createAdminHint:
      "Только главный администратор может выпускать новые админ-аккаунты.",
    name: "Имя",
    email: "Email",
    password: "Пароль",
    createAdminSubmit: "Создать админа",
    createAdminSuccess: "Новый администратор создан.",
    creatingAdmin: "Создаём админа...",
  },
  kk: {
    title: "Админ панелі",
    subtitle:
      "Тіркелулерді, сақталған алқаптарды, AI белсенділігін және өнім қолданылуын бақылау.",
    users: "Пайдаланушылар",
    fields: "Алқаптар",
    analyses: "AI белсенділігі",
    totalUsers: "Барлық пайдаланушы",
    totalFields: "Барлық алқап",
    totalAnalyses: "Барлық AI талдаулар",
    avgFields: "Пайдаланушыға алқап",
    loading: "Админ панелі жүктелуде...",
    restricted: "Бұл бөлім тек әкімшілерге арналған.",
    created: "Тіркелу",
    owner: "Иесі",
    fieldCount: "Алқап саны",
    analysisCount: "AI",
    lastLogin: "Соңғы кіру",
    summary: "Қысқаша қорытынды",
    principalAdmin: "Бас әкімші",
    createAdmin: "Әкімші құру",
    createAdminHint:
      "Жаңа әкімші аккаунттарын тек бас әкімші жасай алады.",
    name: "Аты",
    email: "Email",
    password: "Құпиясөз",
    createAdminSubmit: "Әкімші қосу",
    createAdminSuccess: "Жаңа әкімші жасалды.",
    creatingAdmin: "Әкімші жасалуда...",
  },
  en: {
    title: "Admin",
    subtitle: "Visibility into signups, fields, AI activity, and overall product usage.",
    users: "Users",
    fields: "Fields",
    analyses: "AI activity",
    totalUsers: "Total users",
    totalFields: "Total fields",
    totalAnalyses: "Total AI analyses",
    avgFields: "Fields per user",
    loading: "Loading admin overview...",
    restricted: "This area is only available to administrators.",
    created: "Created",
    owner: "Owner",
    fieldCount: "Fields",
    analysisCount: "AI",
    lastLogin: "Last login",
    summary: "Summary",
    principalAdmin: "Principal admin",
    createAdmin: "Create administrator",
    createAdminHint:
      "Only the principal administrator can issue additional admin accounts.",
    name: "Name",
    email: "Email",
    password: "Password",
    createAdminSubmit: "Create admin",
    createAdminSuccess: "New administrator created.",
    creatingAdmin: "Creating admin...",
  },
} as const;

function formatDate(value: string | null | undefined, language: "ru" | "kk" | "en") {
  if (!value) {
    return "—";
  }

  const locale =
    language === "ru" ? "ru-RU" : language === "kk" ? "kk-KZ" : "en-US";
  return new Date(value).toLocaleString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function fetchAdminOverview() {
  return apiService.getAdminOverview();
}

export function AdminPanel() {
  const { state } = useApp();
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isCreatingAdmin, setIsCreatingAdmin] = useState(false);
  const [newAdmin, setNewAdmin] = useState<AdminCreateRequest>({
    name: "",
    email: "",
    password: "",
  });
  const text = copy[state.language];

  useEffect(() => {
    const loadOverview = async () => {
      if (!state.currentUser || state.currentUser.role !== "admin") {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);
      try {
        const response = await fetchAdminOverview();
        setOverview(response);
      } catch (unknownError) {
        setError(getErrorMessage(unknownError, "Admin loading failed"));
      } finally {
        setIsLoading(false);
      }
    };

    void loadOverview();
  }, [state.currentUser]);

  const handleCreateAdmin = async () => {
    setIsCreatingAdmin(true);
    setError(null);
    setSuccess(null);
    try {
      await apiService.createAdminUser(newAdmin);
      setSuccess(text.createAdminSuccess);
      setNewAdmin({ name: "", email: "", password: "" });
      const response = await fetchAdminOverview();
      setOverview(response);
    } catch (unknownError) {
      setError(getErrorMessage(unknownError, "Admin creation failed"));
    } finally {
      setIsCreatingAdmin(false);
    }
  };

  if (!state.currentUser || state.currentUser.role !== "admin") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 md:px-6">
        <div className="dd-card rounded-[28px] p-8 text-center">{text.restricted}</div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto pb-24 md:pb-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-4 md:px-6 md:py-6">
        <section className="dd-hero rounded-[32px] p-6 md:p-8">
          <h2 className="text-3xl font-semibold tracking-tight md:text-5xl">{text.title}</h2>
          <p className="mt-4 max-w-3xl text-sm leading-6 text-[var(--text-secondary)] md:text-base">
            {text.subtitle}
          </p>
        </section>

        {isLoading ? (
          <section className="dd-card rounded-[28px] p-6">{text.loading}</section>
        ) : (
          <>
            {error && (
              <section className="rounded-2xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm">
                {error}
              </section>
            )}

            {success && (
              <section className="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-sm text-[var(--text-primary)]">
                {success}
              </section>
            )}

            {overview && (
              <>
                {state.currentUser.is_primary_admin && (
                  <section className="dd-card rounded-[28px] p-5">
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-xl font-semibold">{text.createAdmin}</h3>
                        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
                          {text.createAdminHint}
                        </p>
                      </div>
                      <span className="dd-pill text-xs">{text.principalAdmin}</span>
                    </div>

                    <form
                      className="grid gap-3 md:grid-cols-3"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void handleCreateAdmin();
                      }}
                    >
                      <label className="grid gap-2 text-sm">
                        <span className="text-[var(--text-secondary)]">{text.name}</span>
                        <input
                          value={newAdmin.name}
                          onChange={(event) =>
                            setNewAdmin((current) => ({
                              ...current,
                              name: event.target.value,
                            }))
                          }
                          className="dd-input"
                          minLength={2}
                          required
                        />
                      </label>
                      <label className="grid gap-2 text-sm">
                        <span className="text-[var(--text-secondary)]">{text.email}</span>
                        <input
                          type="email"
                          value={newAdmin.email}
                          onChange={(event) =>
                            setNewAdmin((current) => ({
                              ...current,
                              email: event.target.value,
                            }))
                          }
                          className="dd-input"
                          required
                        />
                      </label>
                      <label className="grid gap-2 text-sm">
                        <span className="text-[var(--text-secondary)]">{text.password}</span>
                        <input
                          type="password"
                          value={newAdmin.password}
                          onChange={(event) =>
                            setNewAdmin((current) => ({
                              ...current,
                              password: event.target.value,
                            }))
                          }
                          className="dd-input"
                          minLength={8}
                          required
                        />
                      </label>
                      <div className="md:col-span-3">
                        <button
                          type="submit"
                          disabled={isCreatingAdmin}
                          className="dd-button-primary text-sm font-semibold"
                        >
                          {isCreatingAdmin ? text.creatingAdmin : text.createAdminSubmit}
                        </button>
                      </div>
                    </form>
                  </section>
                )}

                <section className="grid gap-4 md:grid-cols-4">
                  <div className="dd-card rounded-[28px] p-5">
                    <div className="flex items-center gap-3 text-[var(--text-secondary)]">
                      <Users className="h-5 w-5" />
                      {text.totalUsers}
                    </div>
                    <div className="mt-4 text-3xl font-semibold">{overview.total_users}</div>
                  </div>
                  <div className="dd-card rounded-[28px] p-5">
                    <div className="flex items-center gap-3 text-[var(--text-secondary)]">
                      <FolderKanban className="h-5 w-5" />
                      {text.totalFields}
                    </div>
                    <div className="mt-4 text-3xl font-semibold">{overview.total_fields}</div>
                  </div>
                  <div className="dd-card rounded-[28px] p-5">
                    <div className="flex items-center gap-3 text-[var(--text-secondary)]">
                      <Activity className="h-5 w-5" />
                      {text.totalAnalyses}
                    </div>
                    <div className="mt-4 text-3xl font-semibold">{overview.total_analyses}</div>
                  </div>
                  <div className="dd-card rounded-[28px] p-5">
                    <div className="flex items-center gap-3 text-[var(--text-secondary)]">
                      <Boxes className="h-5 w-5" />
                      {text.avgFields}
                    </div>
                    <div className="mt-4 text-3xl font-semibold">
                      {overview.total_users === 0
                        ? "0"
                        : (overview.total_fields / overview.total_users).toFixed(1)}
                    </div>
                  </div>
                </section>

                <section className="dd-card rounded-[28px] p-5">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h3 className="text-xl font-semibold">{text.users}</h3>
                    <span className="dd-pill text-xs">{overview.users.length}</span>
                  </div>
                  <div className="table-responsive">
                    <table className="dd-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>{text.fieldCount}</th>
                          <th>{text.analysisCount}</th>
                          <th>{text.created}</th>
                          <th>{text.lastLogin}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {overview.users.map((user) => (
                          <tr key={user.id}>
                            <td>
                              <div className="flex flex-wrap items-center gap-2">
                                <span>{user.name}</span>
                                {user.is_primary_admin && (
                                  <span className="dd-pill text-[10px]">{text.principalAdmin}</span>
                                )}
                              </div>
                            </td>
                            <td>{user.email}</td>
                            <td>{user.field_count}</td>
                            <td>{user.analysis_count}</td>
                            <td>{formatDate(user.created_at, state.language)}</td>
                            <td>{formatDate(user.last_login_at, state.language)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="dd-card rounded-[28px] p-5">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h3 className="text-xl font-semibold">{text.fields}</h3>
                    <span className="dd-pill text-xs">{overview.fields.length}</span>
                  </div>
                  <div className="table-responsive">
                    <table className="dd-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>{text.owner}</th>
                          <th>Email</th>
                          <th>{text.created}</th>
                          <th>Updated</th>
                        </tr>
                      </thead>
                      <tbody>
                        {overview.fields.map((field) => (
                          <tr key={field.id}>
                            <td>{field.name}</td>
                            <td>{field.owner_name}</td>
                            <td>{field.owner_email}</td>
                            <td>{formatDate(field.createdAt, state.language)}</td>
                            <td>{formatDate(field.updatedAt || field.createdAt, state.language)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="dd-card rounded-[28px] p-5">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h3 className="text-xl font-semibold">{text.analyses}</h3>
                    <span className="dd-pill text-xs">{overview.analyses.length}</span>
                  </div>
                  <div className="grid gap-3">
                    {overview.analyses.map((analysis) => (
                      <article key={analysis.id} className="dd-card rounded-[24px] p-4">
                        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                          <div>
                            <div className="text-sm font-semibold">
                              {analysis.field_name || "Field analysis"}
                            </div>
                            <div className="mt-1 text-xs text-[var(--text-muted)]">
                              {analysis.owner_name || "Unknown"} • {analysis.owner_email || "—"} •{" "}
                              {formatDate(analysis.created_at, state.language)}
                            </div>
                          </div>
                          <span className="dd-pill text-xs">{analysis.model}</span>
                        </div>
                        {analysis.executive_summary && (
                          <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                            <span className="font-medium text-[var(--text-primary)]">
                              {text.summary}:
                            </span>{" "}
                            {analysis.executive_summary}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
