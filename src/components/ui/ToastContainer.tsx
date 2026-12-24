import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useAdmin } from '../../context/adminStore';

export function ToastContainer() {
  const { toasts, dismissToast } = useAdmin();
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => {
        const iconColor =
          t.variant === 'success'
            ? 'var(--success)'
            : t.variant === 'warning'
              ? 'var(--warning)'
              : t.variant === 'danger'
                ? 'var(--danger)'
                : 'var(--brand)';
        return (
          <div key={t.id} className={`toast-card ${t.variant}`}>
            <div style={{ color: iconColor, marginTop: 1, flexShrink: 0 }}>
              {t.variant === 'success' && <CheckCircle2 size={18} />}
              {t.variant === 'info' && <Info size={18} />}
              {t.variant === 'warning' && <AlertTriangle size={18} />}
              {t.variant === 'danger' && <XCircle size={18} />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--text-primary)' }}>
                {t.title}
              </div>
              {t.message && (
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                  {t.message}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              style={{
                border: 'none',
                background: 'transparent',
                color: 'var(--text-faint)',
                padding: 2,
              }}
              aria-label="Đóng thông báo"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
