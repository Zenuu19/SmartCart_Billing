export default function ToastStack({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <section className="toast-stack" aria-live="polite" aria-label="Notifications">
      {toasts.map((toast) => (
        <article key={toast.id} className={`toast toast-${toast.type || "info"}`}>
          <p>{toast.message}</p>
          <button type="button" onClick={() => onDismiss(toast.id)}>
            Close
          </button>
        </article>
      ))}
    </section>
  );
}
