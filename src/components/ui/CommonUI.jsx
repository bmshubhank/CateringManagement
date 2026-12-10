import React, { useEffect } from 'react';
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';

export function StatusBadge({ status }) {
  const styles = {
    // Event & Order statuses
    Confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Completed: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Upcoming: 'bg-sky-50 text-sky-700 border-sky-200',
    Preparing: 'bg-orange-50 text-orange-700 border-orange-200',
    'In Progress': 'bg-orange-50 text-orange-700 border-orange-200',
    'Partially Paid': 'bg-amber-50 text-amber-700 border-amber-200',
    Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
    Unavailable: 'bg-slate-100 text-slate-600 border-slate-200',
  };

  const cls = styles[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {status}
    </span>
  );
}

export function Modal({ open, onClose, title, subtitle, children, maxWidth = 'max-w-2xl' }) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px] no-print">
      <div
        className={`w-full ${maxWidth} bg-white rounded-2xl shadow-2xl border border-[#E8E4DC] flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150`}
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-[#E8E4DC] bg-[#FAF8F5]">
          <div>
            <h3 className="text-lg font-bold text-[#1E2329]">{title}</h3>
            {subtitle && <p className="text-xs text-[#5A6577] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#5A6577] hover:text-[#1E2329] hover:bg-[#EAE5DC] transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ state, onClose }) {
  if (!state) return null;
  const isWarningOnly = Boolean(state.infoOnly);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-[2px] no-print">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-[#E8E4DC] p-6">
        <div className="flex items-start gap-4">
          <div
            className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
              isWarningOnly
                ? 'bg-amber-50 border-amber-200 text-amber-600'
                : 'bg-rose-50 border-rose-200 text-rose-600'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-base font-bold text-[#1E2329]">{state.title}</h4>
            <p className="text-sm text-[#5A6577] mt-1 leading-relaxed">{state.message}</p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 mt-6">
          {!isWarningOnly && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold rounded-xl border border-[#E8E4DC] text-[#1E2329] hover:bg-[#FAF8F5] transition-colors"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              state.onConfirm?.();
              onClose();
            }}
            className={`px-4 py-2 text-sm font-semibold rounded-xl text-white transition-colors shadow-sm ${
              isWarningOnly
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            {isWarningOnly ? state.confirmLabel || 'Understood' : state.confirmLabel || 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  const iconMap = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />,
    info: <Info className="w-5 h-5 text-orange-600 shrink-0" />,
  };

  const borderMap = {
    success: 'border-emerald-200 bg-white',
    error: 'border-rose-200 bg-white',
    info: 'border-orange-200 bg-white',
  };

  return (
    <div className="fixed bottom-5 right-5 z-[70] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none no-print">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg ${
            borderMap[toast.type] || borderMap.success
          }`}
        >
          {iconMap[toast.type] || iconMap.success}
          <p className="text-sm font-medium text-[#1E2329] flex-1">{toast.message}</p>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="text-[#8B95A5] hover:text-[#1E2329]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="bg-white rounded-2xl border border-dashed border-[#D6D0C4] p-10 text-center">
      <div className="w-12 h-12 rounded-2xl bg-[#FAF8F5] border border-[#E8E4DC] flex items-center justify-center mx-auto text-[#059669]">
        {Icon && <Icon className="w-6 h-6" />}
      </div>
      <h4 className="text-base font-bold text-[#1E2329] mt-4">{title}</h4>
      <p className="text-sm text-[#5A6577] mt-1 max-w-md mx-auto">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
