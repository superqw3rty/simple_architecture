// The toast queue (D-61): a module store outside React, so a presenter or a task can call
// showToast() directly, and the Toaster follows it through useToasts().
// The store keeps data only: the text comes ready from the presenter (D-53).

export type ToastKind = 'added' | 'removed' | 'error';

export interface Toast {
  id: number;
  kind: ToastKind;
  text: string;
}

// More than this at once is noise: the oldest one makes room for a new one.
export const MAX_TOASTS = 3;

type Listener = () => void;

// A new array on every change, never a mutated one: useSyncExternalStore compares snapshots by
// reference, and the same reference means "nothing changed".
let toasts: readonly Toast[] = [];
let nextId = 1;
const listeners = new Set<Listener>();

function update(next: readonly Toast[]): void {
  toasts = next;
  listeners.forEach((listener) => listener());
}

// Returns the id, so the caller can close this very toast later.
export function showToast(kind: ToastKind, text: string): number {
  const id = nextId++;
  update([...toasts, { id, kind, text }].slice(-MAX_TOASTS));
  return id;
}

export function dismissToast(id: number): void {
  if (toasts.some((toast) => toast.id === id)) {
    update(toasts.filter((toast) => toast.id !== id));
  }
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return (): void => {
    listeners.delete(listener);
  };
}

export function getSnapshot(): readonly Toast[] {
  return toasts;
}

// For tests: an empty queue and fresh ids.
export function resetToasts(): void {
  toasts = [];
  nextId = 1;
}
