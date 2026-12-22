export function hasForgeBridge(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as Window & { __bridge?: { callBridge?: unknown } };
  return Boolean(win.__bridge?.callBridge);
}

export async function loadForgeBridge() {
  if (!hasForgeBridge()) {
    return null;
  }
  return import('@forge/bridge');
}
