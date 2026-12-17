// código nuevo edizon
const labels = {
  loading: "Cargando…",
  empty: "No hay registros para mostrar.",
  error: "No pudimos completar la acción.",
  saving: "Guardando…",
  saved: "Cambios guardados.",
} as const;

export type FeedbackState = keyof typeof labels;

export function Feedback({ state, message, onRetry }: {
  state?: FeedbackState;
  message?: string;
  onRetry?: () => void;
}) {
  const text = state ? message ?? labels[state] : "";
  const isError = state === "error";
  const isSaved = state === "saved";
  const isBusy = state === "loading" || state === "saving";

  return (
    <>
      <div role="status" aria-atomic="true" className={text && !isError ? "mt-1" : "sr-only"}>
        {text && !isError && (
          <p className={`rounded-lg border px-3 py-2 text-sm font-medium ${
            isSaved
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : isBusy
                ? "border-amber-200 bg-amber-50 text-amber-900"
                : "border-cms-border bg-cms-surface-alt text-cms-muted"
          }`}>
            {text}
          </p>
        )}
      </div>
      <div role="alert" aria-atomic="true" className={isError ? "mt-1" : "sr-only"}>
        {isError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-cms-error">
            <p>{text}</p>
            {onRetry && (
              <button type="button" className="cms-btn-secondary mt-2" onClick={onRetry}>
                Reintentar
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );
}
