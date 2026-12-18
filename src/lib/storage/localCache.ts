export function saveLocalPreference(key: string, value: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, value);
}

export function loadLocalPreference(key: string): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(key);
}
