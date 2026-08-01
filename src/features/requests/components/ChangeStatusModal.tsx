import { useEffect, useId, useRef, useState } from 'react';
import type { ServiceRequestStatus } from '../../../types/domain';
import { ApiError } from '../../../shared/api/client';
import { StatusBadge } from './StatusBadge';

interface ChangeStatusModalProps {
  from: ServiceRequestStatus;
  to: ServiceRequestStatus;
  isPending: boolean;
  /** Set when the previous confirm attempt failed with a 422. */
  error: unknown;
  onConfirm: (note: string | undefined) => void;
  onCancel: () => void;
}

const NOTE_MAX = 500;
const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function ChangeStatusModal({
  from,
  to,
  isPending,
  error,
  onConfirm,
  onCancel,
}: ChangeStatusModalProps) {
  const titleId = useId();
  const noteId = useId();
  const [note, setNote] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const problem =
    error instanceof ApiError && error.status === 422 ? error.problem : undefined;

  // Move focus into the dialog on open, and return it to the element that
  // triggered it on close — standard modal behaviour for keyboard/screen
  // reader users.
  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();
    return () => trigger?.focus();
  }, []);

  // Escape closes the dialog; Tab is trapped inside it.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onCancel();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      );
      if (focusable.length === 0) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={onCancel}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl"
      >
        {' '}
        <div className="flex items-start justify-between">
          <h2 id={titleId} className="text-lg font-semibold text-slate-900">
            Change status
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            ✕
          </button>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-slate-500">Current status</span>
            <StatusBadge status={from} />
          </div>
          <span aria-hidden="true" className="mt-4 text-slate-400">
            →
          </span>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-slate-500">New status</span>
            <StatusBadge status={to} />
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-1">
          <label htmlFor={noteId} className="text-sm text-slate-700">
            You can add a note about this status change (optional).
          </label>
          <textarea
            id={noteId}
            value={note}
            maxLength={NOTE_MAX}
            onChange={(e) => setNote(e.target.value)}
            rows={4}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <span className="self-end text-xs text-slate-400">
            {note.length} / {NOTE_MAX}
          </span>
        </div>
        {problem && (
          <p
            role="alert"
            aria-live="assertive"
            className="mt-2 text-sm text-red-700"
          >
            {problem.detail ?? problem.title}
          </p>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(note.trim() === '' ? undefined : note.trim())}
            disabled={isPending}
            className="rounded-md bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {isPending ? 'Confirming…' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}
