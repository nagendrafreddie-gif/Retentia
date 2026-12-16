/** Shared by client and server. */

export const PRESET_AVATARS = [
  { url: "/avatars/preset-male-1.svg", label: "Male avatar 1", group: "Male" },
  { url: "/avatars/preset-male-2.svg", label: "Male avatar 2", group: "Male" },
  { url: "/avatars/preset-male-3.svg", label: "Male avatar 3", group: "Male" },
  { url: "/avatars/preset-female-1.svg", label: "Female avatar 1", group: "Female" },
  { url: "/avatars/preset-female-2.svg", label: "Female avatar 2", group: "Female" },
  { url: "/avatars/preset-female-3.svg", label: "Female avatar 3", group: "Female" },
] as const;

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const UPLOAD_PREFIX = "/uploads/avatars/";
export const UPLOAD_FILE_RE = /^u\d+-[a-f0-9]{16}\.(jpg|png|webp)$/;

export function isPresetAvatar(url: string | null | undefined): boolean {
  return !!url && PRESET_AVATARS.some((p) => p.url === url);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export const GENDERS = ["Male", "Female", "Non-binary", "Prefer not to say"] as const;
