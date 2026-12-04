import { hebrewLocations } from "@shared/hebrew-locations";
import { LOCATIONS } from "@shared/locations";
import type { Locale } from "./locale";

export function getLocationName(id: string, locale: Locale, fallback?: string): string {
  const location = LOCATIONS[id as keyof typeof LOCATIONS];
  if (locale === "he" && id in hebrewLocations) {
    return hebrewLocations[id as keyof typeof LOCATIONS];
  }
  return location?.label ?? fallback ?? id;
}
