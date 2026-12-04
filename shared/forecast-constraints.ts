export const LOCATION_COUNT = { min: 1, max: 3 } as const;
export const SESSION_HOURS = { min: 0, max: 24 } as const;
export const WIND_SPEED = { min: 0, max: 200 } as const;
export const WAVE_HEIGHT = { min: 0, max: 20 } as const;
export const WAVE_PERIOD_MIN = 0;

export const WAVE_SOURCES = ["total", "swell"] as const;
