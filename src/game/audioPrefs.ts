/** Music and sound-effect preferences. Safe to import from tests (no browser APIs). */

export const MUSIC_STORAGE_KEY = "kiriko-music";
export const SFX_STORAGE_KEY = "kiriko-sfx";

function readSearchFlag(search: string, name: string): string | null {
  const trimmed = search.startsWith("?") ? search.slice(1) : search;
  try {
    return new URLSearchParams(trimmed).get(name);
  } catch {
    return null;
  }
}

/** URL `?music=off` (or `on`) wins over the saved preference. */
export function musicStartsOn(search: string, stored: string | null): boolean {
  const flag = readSearchFlag(search, "music");
  if (flag === "off") return false;
  if (flag === "on") return true;
  return stored !== "off";
}

export function sfxStartsOn(stored: string | null): boolean {
  return stored !== "off";
}

/** Music may only run after a click or key, only if the Music pill is on, and never while paused. */
export function shouldPlayMusic(opts: {
  interacted: boolean;
  musicOn: boolean;
  paused: boolean;
}): boolean {
  return opts.interacted && opts.musicOn && !opts.paused;
}

export function readStoredPref(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStoredPref(key: string, on: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, on ? "on" : "off");
  } catch {
    // Private mode can refuse localStorage. The toggle still works for this visit.
  }
}

export function readInitialMusicOn(): boolean {
  const search = typeof window === "undefined" ? "" : window.location.search;
  return musicStartsOn(search, readStoredPref(MUSIC_STORAGE_KEY));
}

export function readInitialSfxOn(): boolean {
  return sfxStartsOn(readStoredPref(SFX_STORAGE_KEY));
}
