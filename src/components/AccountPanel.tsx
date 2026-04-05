import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  BrainCircuit,
  LogOut,
  Shield,
  UserRound,
} from "lucide-react";
import { useApp } from "../context/useApp";
import { apiService } from "../services/api";
import { AnalysisRecord } from "../types/api";
import { getErrorMessage } from "../utils/api-error";

const copy = {
  ru: {
    title: "Личный кабинет",
    subtitle:
      "Авторизация сохраняет все поля, аналитику и AI-историю между устройствами и сессиями.",
    login: "Войти",
    register: "Регистрация",
    name: "Имя",
    email: "Email",
    password: "Пароль",
    submitLogin: "Войти в аккаунт",
    submitRegister: "Создать аккаунт",
    syncHint: "После входа локальные поля автоматически подтянутся в кабинет.",
    signedIn: "Вы авторизованы",
    role: "Роль",
    fields: "Сохранённых полей",
    analyses: "AI-анализов",
    admin: "Открыть админку",
    library: "Открыть библиотеку полей",
    logout: "Выйти",
    processing: "Обрабатываем запрос...",
    welcome: "Рабочее пространство пользователя",
    recentAnalyses: "Последние AI-анализы",
    noAnalyses: "AI-история появится после первого анализа поля.",
    summary: "Краткий вывод",
    passwordHint: "Минимум 8 символов.",
  },
  kk: {
    title: "Жеке кабинет",
    subtitle:
      "Авторизация барлық алқаптарды, аналитиканы және AI тарихын құрылғылар арасында сақтайды.",
    login: "Кіру",
    register: "Тіркелу",
    name: "Аты",
    email: "Email",
    password: "Құпиясөз",
    submitLogin: "Аккаунтқа кіру",
    submitRegister: "Аккаунт ашу",
    syncHint: "Кіргеннен кейін локал алқаптар автоматты түрде кабинетке өтеді.",
    signedIn: "Сіз жүйеге кірдіңіз",
    role: "Рөл",
    fields: "Сақталған алқаптар",
    analyses: "AI талдаулар",
    admin: "Админканы ашу",
    library: "Алқап кітапханасын ашу",
    logout: "Шығу",
    processing: "Сұраныс өңделуде...",
    welcome: "Пайдаланушы workspace",
    recentAnalyses: "Соңғы AI талдаулар",
    noAnalyses: "AI тарихы алғашқы талдаудан кейін пайда болады.",
    summary: "Қысқаша қорытынды",
    passwordHint: "Кемінде 8 таңба.",
  },
  en: {
    title: "Account",
    subtitle:
      "Authentication keeps fields, analytics, and AI history available across sessions and devices.",
    login: "Sign in",
    register: "Register",
    name: "Name",
    email: "Email",
    password: "Password",
    submitLogin: "Sign in to account",
    submitRegister: "Create account",
    syncHint: "After sign-in, local fields are automatically synced into the account.",
    signedIn: "You are signed in",
    role: "Role",
    fields: "Saved fields",
    analyses: "AI analyses",
    admin: "Open admin",
    library: "Open field library",
    logout: "Sign out",
    processing: "Processing request...",
    welcome: "User workspace",
    recentAnalyses: "Recent AI analyses",
    noAnalyses: "AI history appears after the first field analysis.",
    summary: "Summary",
    passwordHint: "Use at least 8 characters.",
  },
} as const;

function formatDate(value: string, language: "ru" | "kk" | "en") {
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

export function AccountPanel() {
  const { state, dispatch } = useApp();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analyses, setAnalyses] = useState<AnalysisRecord[]>([]);
  const [isLoadingAnalyses, setIsLoadingAnalyses] = useState(false);
  const text = copy[state.language];

  useEffect(() => {
    const loadAnalyses = async () => {
      if (!state.currentUser || !state.authToken) {
        setAnalyses([]);
        return;
      }

      setIsLoadingAnalyses(true);
      try {
        const response = await apiService.getAnalyses();
        setAnalyses(response.items);
      } catch (unknownError) {
        setError(getErrorMessage(unknownError, "Failed to load analyses"));
      } finally {
        setIsLoadingAnalyses(false);
      }
    };

    void loadAnalyses();
  }, [state.currentUser, state.authToken]);

  const handleAuth = async () => {
    setIsSubmitting(true);
    setError(null);

    try {
      if (mode === "register") {
        await apiService.register({
          name,
          email,
          password,
        });
      }

      const session = await apiService.login({ email, password });
      dispatch({
        type: "SET_AUTH",
        payload: { user: session.user, token: session.token },
      });
      dispatch({ type: "SET_VIEW", payload: "library" });
      setName("");
      setEmail("");
      setPassword("");
    } catch (unknownError) {
      setError(getErrorMessage(unknownError, "Authentication failed"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      if (state.authToken) {
        await apiService.logout();
      }
      dispatch({ type: "CLEAR_AUTH_WORKSPACE" });
    } catch (unknownError) {
      setError(getErrorMessage(unknownError, "Logout failed"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto pb-24 md:pb-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-4 md:px-6 md:py-6">
        <section className="dd-hero rounded-[32px] p-6 md:p-8">
          <div className="max-w-3xl">
            <div className="dd-pill bg-white/5 text-xs uppercase tracking-[0.24em]">
              {text.welcome}
            </div>
            <h2 className="mt-5 text-3xl font-semibold tracking-tight md:text-5xl">
              {text.title}
            </h2>
            <p className="mt-4 text-sm leading-6 text-[var(--text-secondary)] md:text-base">
              {text.subtitle}
            </p>
          </div>
        </section>

        {state.currentUser ? (
          <>
            <section className="grid gap-4 lg:grid-cols-[1fr_0.8fr]">
              <div className="dd-card rounded-[28px] p-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--surface-brand)]">
                    <UserRound className="h-7 w-7" />
                  </div>
                  <div>
                    <p className="text-sm text-[var(--text-muted)]">{text.signedIn}</p>
                    <h3 className="mt-1 text-2xl font-semibold">{state.currentUser.name}</h3>
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">
                      {state.currentUser.email}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  <div className="dd-card rounded-[24px] p-4">
                    <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
                      {text.role}
                    </div>
                    <div className="mt-3 text-xl font-semibold capitalize">
                      {state.currentUser.role}
                    </div>
                  </div>
                  <div className="dd-card rounded-[24px] p-4">
                    <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
                      {text.fields}
                    </div>
                    <div className="mt-3 text-xl font-semibold">{state.savedFields.length}</div>
                  </div>
                  <div className="dd-card rounded-[24px] p-4">
                    <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
                      {text.analyses}
                    </div>
                    <div className="mt-3 text-xl font-semibold">{analyses.length}</div>
                  </div>
                </div>
              </div>

              <div className="dd-card rounded-[28px] p-6">
                <div className="space-y-3">
                  <button
                    onClick={() => dispatch({ type: "SET_VIEW", payload: "library" })}
                    className="dd-button-primary w-full justify-between text-sm font-semibold"
                  >
                    <span>{text.library}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  {state.currentUser.role === "admin" && (
                    <button
                      onClick={() => dispatch({ type: "SET_VIEW", payload: "admin" })}
                      className="dd-button-secondary w-full justify-between text-sm font-semibold"
                    >
                      <span>{text.admin}</span>
                      <Shield className="h-4 w-4" />
                    </button>
                  )}

                  <button
                    onClick={() => void handleLogout()}
                    disabled={isSubmitting}
                    className="dd-button-danger w-full justify-between text-sm font-semibold"
                  >
                    <span>{text.logout}</span>
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </section>

            <section className="dd-card rounded-[28px] p-6">
              <div className="mb-4 flex items-center gap-3">
                <BrainCircuit className="h-5 w-5 text-[var(--accent-strong)]" />
                <h3 className="text-xl font-semibold">{text.recentAnalyses}</h3>
              </div>

              {isLoadingAnalyses ? (
                <div className="text-sm text-[var(--text-secondary)]">Loading...</div>
              ) : analyses.length === 0 ? (
                <div className="text-sm text-[var(--text-secondary)]">{text.noAnalyses}</div>
              ) : (
                <div className="grid gap-3">
                  {analyses.slice(0, 6).map((analysis) => (
                    <article key={analysis.id} className="dd-card rounded-[24px] p-4">
                      <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                        <div>
                          <div className="text-sm font-semibold">
                            {analysis.field_name || "Field analysis"}
                          </div>
                          <div className="mt-1 text-xs text-[var(--text-muted)]">
                            {analysis.model} • {formatDate(analysis.created_at, state.language)}
                          </div>
                        </div>
                        <span className="dd-pill text-xs uppercase">{analysis.language}</span>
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
              )}
            </section>
          </>
        ) : (
          <section className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="dd-card rounded-[28px] p-6">
              <div className="flex gap-2">
                <button
                  onClick={() => setMode("login")}
                  className={`rounded-2xl px-4 py-3 text-sm font-medium ${
                    mode === "login" ? "dd-button-primary" : "dd-button-ghost"
                  }`}
                >
                  {text.login}
                </button>
                <button
                  onClick={() => setMode("register")}
                  className={`rounded-2xl px-4 py-3 text-sm font-medium ${
                    mode === "register" ? "dd-button-primary" : "dd-button-ghost"
                  }`}
                >
                  {text.register}
                </button>
              </div>

              <form
                className="mt-6 grid gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleAuth();
                }}
              >
                {mode === "register" && (
                  <label className="grid gap-2 text-sm">
                    <span className="text-[var(--text-secondary)]">{text.name}</span>
                    <input
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      className="dd-input"
                      autoComplete="name"
                      minLength={2}
                      required
                    />
                  </label>
                )}

                <label className="grid gap-2 text-sm">
                  <span className="text-[var(--text-secondary)]">{text.email}</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="dd-input"
                    autoComplete="email"
                    required
                  />
                </label>

                <label className="grid gap-2 text-sm">
                  <span className="text-[var(--text-secondary)]">{text.password}</span>
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="dd-input"
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    minLength={8}
                    required
                  />
                  {mode === "register" && (
                    <span className="text-xs text-[var(--text-muted)]">{text.passwordHint}</span>
                  )}
                </label>

                {error && (
                  <div className="rounded-2xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm">
                    {error}
                  </div>
                )}

                <button type="submit" disabled={isSubmitting} className="dd-button-primary text-sm font-semibold">
                  {isSubmitting
                    ? text.processing
                    : mode === "login"
                    ? text.submitLogin
                    : text.submitRegister}
                </button>
              </form>
            </div>

            <div className="dd-card rounded-[28px] p-6">
              <h3 className="text-2xl font-semibold">{text.syncHint}</h3>
              <p className="mt-4 text-sm leading-6 text-[var(--text-secondary)]">
                DeepDala keeps your field list, admin visibility, and AI analyses attached to the
                account instead of a single browser tab.
              </p>
            </div>
          </section>
        )}

        {error && state.currentUser && (
          <div className="rounded-2xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
