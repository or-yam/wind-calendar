import type { LOCATIONS } from "./locations";

export const hebrewLocations = {
  ashkelon: "אשקלון",
  atlit: "עתלית",
  "bat-galim": "בת גלים (חיפה)",
  "bat-yam": "בת ים",
  "beit-yanai": "בית ינאי",
  bezet: "בצת (ראש הנקרה)",
  caesarea: "קיסריה",
  eilat: "אילת",
  hadera: "חדרה",
  herzliya: "הרצליה",
  "kiryat-yam": "קריית ים",
  "maagan-michael": "מעגן מיכאל",
  naharia: "נהריה",
  "sea-of-galilee": "כנרת",
  "shave-ziyyon": "שבי ציון",
  "tel-aviv": "תל אביב",
  zichron: "זכרון יעקב",
} satisfies Record<keyof typeof LOCATIONS, string>;
