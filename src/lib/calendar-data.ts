/**
 * Calendar engine: derives a Panchang entry for any date, plus the festival
 * (parva) map used to highlight major Hindu occasions.
 *
 * The derivations are deterministic approximations built for the mock phase —
 * the shape matches `PanchangDay`, so replacing this with real ephemeris
 * queries later is a drop-in change.
 */

import { panchangDays, type PanchangDay } from "@/lib/vedic-data";

export const TITHI_NAMES = [
  "Pratipada",
  "Dvitiya",
  "Tritiya",
  "Chaturthi",
  "Panchami",
  "Shashthi",
  "Saptami",
  "Ashtami",
  "Navami",
  "Dashami",
  "Ekadashi",
  "Dvadashi",
  "Trayodashi",
  "Chaturdashi",
];

export const NAKSHATRA_NAMES = [
  "Ashwini",
  "Bharani",
  "Krittika",
  "Rohini",
  "Mrigashira",
  "Ardra",
  "Punarvasu",
  "Pushya",
  "Ashlesha",
  "Magha",
  "Purva Phalguni",
  "Uttara Phalguni",
  "Hasta",
  "Chitra",
  "Swati",
  "Vishakha",
  "Anuradha",
  "Jyeshtha",
  "Mula",
  "Purva Ashadha",
  "Uttara Ashadha",
  "Shravana",
  "Dhanishta",
  "Shatabhisha",
  "Purva Bhadrapada",
  "Uttara Bhadrapada",
  "Revati",
];

const NAVAMSHA_NAMES = [
  "Mesha",
  "Vrishabha",
  "Mithuna",
  "Karka",
  "Simha",
  "Kanya",
  "Tula",
  "Vrishchika",
  "Dhanu",
  "Makara",
  "Kumbha",
  "Meena",
];

const RAHU_WINDOWS = [
  "16:48 – 18:24", // Sunday
  "07:36 – 09:12", // Monday
  "15:12 – 16:48",
  "12:24 – 14:00",
  "14:00 – 15:36",
  "10:48 – 12:24",
  "09:12 – 10:48", // Saturday
];

const MESSAGES = [
  "Sit with your breath before the sun rises. A quiet dawn carries quiet through the whole day.",
  "Offer one small comfort today and notice how light the heart becomes.",
  "Do your ordinary work today as an offering, with full attention.",
  "Let go of one opinion you are holding too tightly.",
  "Eat simply, speak less, and chant more than you plan to.",
  "Serve someone without letting them know it was you.",
  "Silence for ten minutes is worth more today than any advice you may give.",
];

export type FestivalKind = "major" | "vrata" | "observance";

export type Festival = {
  name: string;
  kind: FestivalKind;
  note: string;
  /** Aaryam Foundation programme held on this parva. */
  activity?: FestivalActivity;
};


/** The Aaryam Foundation programme held on a parva — what sadhakas can sign up
 * for or be notified about, straight from the calendar. */
export type FestivalActivity = {
  /** Stable id shared with the live-alert subscription store. */
  eventId: string;
  title: string;
  time: string;
  /** IANA zone the venue clock follows (default IST). */
  timezone?: string;
  duration_minutes: number;
  venue: string;
  seva: string;
  /** true when in-person seats are limited and registration matters. */
  registration: boolean;
};

/** Keyed by MM-DD so the calendar highlights the same parva every year in the
 * mock phase; real panchang dates arrive with the live engine. */
export const FESTIVALS: Record<string, Festival> = {
  "01-14": {
    name: "Makara Sankranti",
    kind: "major",
    note: "Sun enters Makara — til, gud and Surya Arghya.",
    activity: {
      eventId: "parva-01-14",
      title: "Surya Arghya & Til-Gud Annadana",
      time: "06:30",
      duration_minutes: 120,
      venue: "Aaryam Ashram, Surya Prangana · streamed live",
      seva: "Til-gud packet packing seva from 05:30",
      registration: true,
    },
  },
  "01-23": {
    name: "Vasanta Panchami",
    kind: "major",
    note: "Saraswati Puja — first letters written by children.",
    activity: {
      eventId: "parva-01-23",
      title: "Saraswati Puja & Vidyarambha for children",
      time: "09:00",
      duration_minutes: 90,
      venue: "Aaryam Ashram, Vidya Mandapa",
      seva: "Slate and chalk distribution for 200 children",
      registration: true,
    },
  },
  "02-15": {
    name: "Mahā Śivarātri",
    kind: "major",
    note: "Night-long Rudra Abhisheka in four praharas.",
    activity: {
      eventId: "parva-02-15",
      title: "Four-Prahara Rudra Abhisheka",
      time: "18:00",
      duration_minutes: 720,
      venue: "Shiva Sannidhi · streamed live all night",
      seva: "Bilva leaf sorting and lamp seva",
      registration: true,
    },
  },
  "03-03": {
    name: "Holika Dahan",
    kind: "observance",
    note: "Evening bonfire after Pradosha.",
    activity: {
      eventId: "parva-03-03",
      title: "Holika Dahan & Rakshoghna Parayana",
      time: "19:15",
      duration_minutes: 60,
      venue: "Ashram grounds · streamed live",
      seva: "Firewood and cow-dung cake collection",
      registration: false,
    },
  },
  "03-04": {
    name: "Holi",
    kind: "major",
    note: "Phalguna Purnima — colours and Vasanta greetings.",
    activity: {
      eventId: "parva-03-04",
      title: "Vasanta Utsava — natural-colour Holi & bhajan",
      time: "10:00",
      duration_minutes: 150,
      venue: "Ashram grounds",
      seva: "Herbal colour preparation the evening before",
      registration: true,
    },
  },
  "03-19": {
    name: "Ugadi / Gudi Padwa",
    kind: "major",
    note: "Vedic new year — Panchanga Shravana.",
    activity: {
      eventId: "parva-03-19",
      title: "Panchanga Shravana with Gurudev Aaryam",
      time: "08:00",
      duration_minutes: 90,
      venue: "Hall of Silence · streamed live",
      seva: "Bevu-bella prasad distribution",
      registration: false,
    },
  },
  "03-27": {
    name: "Rāma Navamī",
    kind: "major",
    note: "Midday abhisheka and Sundara Kanda paatha.",
    activity: {
      eventId: "parva-03-27",
      title: "Sri Rama Abhisheka & Sundara Kanda Parayana",
      time: "11:30",
      duration_minutes: 180,
      venue: "Rama Sannidhi · streamed live",
      seva: "Panaka and kosambari annadana",
      registration: true,
    },
  },
  "04-02": {
    name: "Hanumān Jayantī",
    kind: "major",
    note: "Chalisa 108 times, sindoor and vada offering.",
    activity: {
      eventId: "parva-04-02",
      title: "Collective Hanuman Chalisa — 108 rounds",
      time: "06:00",
      duration_minutes: 240,
      venue: "In-app stream · Hanuman Sannidhi",
      seva: "Vada mala preparation seva",
      registration: false,
    },
  },
  "04-19": {
    name: "Akṣaya Tṛtīyā",
    kind: "major",
    note: "Whole day is muhurta — begin anything auspicious.",
    activity: {
      eventId: "parva-04-19",
      title: "Akshaya Annadana & new-sadhana sankalpa",
      time: "07:30",
      duration_minutes: 120,
      venue: "Aaryam Ashram, Anna Kshetra",
      seva: "Grain donation drive for 500 families",
      registration: true,
    },
  },
  "05-01": {
    name: "Narasimha Jayantī",
    kind: "observance",
    note: "Sandhya-kala worship with panaka.",
    activity: {
      eventId: "parva-05-01",
      title: "Narasimha Sandhya Puja",
      time: "18:30",
      duration_minutes: 75,
      venue: "Narasimha Sannidhi · streamed live",
      seva: "Panaka distribution",
      registration: false,
    },
  },
  "05-15": {
    name: "Vaṭa Sāvitrī Vrata",
    kind: "vrata",
    note: "Banyan circumambulation for family wellbeing.",
    activity: {
      eventId: "parva-05-15",
      title: "Vata Savitri Vrata — guided katha & pradakshina",
      time: "08:00",
      duration_minutes: 90,
      venue: "Ashram banyan grove",
      seva: "Sapling planting with the vrata group",
      registration: true,
    },
  },
  "07-29": {
    name: "Guru Pūrṇimā",
    kind: "major",
    note: "Guru Padapuja and Vyasa Puja at the ashram.",
    activity: {
      eventId: "parva-07-29",
      title: "Guru Padapuja & Vyasa Puja with Gurudev",
      time: "07:00",
      duration_minutes: 180,
      venue: "Hall of Silence · streamed live",
      seva: "Guru-bhiksha annadana seva",
      registration: true,
    },
  },
  "08-18": {
    name: "Nāga Panchamī",
    kind: "observance",
    note: "Milk offering at the anthill or Naga stone.",
    activity: {
      eventId: "parva-08-18",
      title: "Naga Puja & Sarpa Samskara guidance",
      time: "07:45",
      duration_minutes: 60,
      venue: "Naga Bana, ashram precinct",
      seva: "Milk and tambittu offering seva",
      registration: false,
    },
  },
  "08-28": {
    name: "Rakṣā Bandhan",
    kind: "major",
    note: "Shravana Purnima — Upakarma and rakhi.",
    activity: {
      eventId: "parva-08-28",
      title: "Shravani Upakarma & Raksha Sutra tying",
      time: "06:45",
      duration_minutes: 150,
      venue: "Veda Pathashala · streamed live",
      seva: "Hand-spun raksha sutra making",
      registration: true,
    },
  },
  "09-04": {
    name: "Kṛṣṇa Janmāṣṭamī",
    kind: "major",
    note: "Midnight abhisheka, fast broken after Rohini.",
    activity: {
      eventId: "parva-09-04",
      title: "Nishita Kala Krishna Abhisheka",
      time: "23:30",
      duration_minutes: 120,
      venue: "Krishna Sannidhi · streamed live",
      seva: "Makhana-mishri prasad seva",
      registration: true,
    },
  },
  "09-14": {
    name: "Gaṇeśa Chaturthī",
    kind: "major",
    note: "Ten-day sthapana with modaka naivedya.",
    activity: {
      eventId: "parva-09-14",
      title: "Ganesha Sthapana & clay-murti workshop",
      time: "10:30",
      duration_minutes: 120,
      venue: "Ashram courtyard · streamed live",
      seva: "Clay murti making for households",
      registration: true,
    },
  },
  "10-11": {
    name: "Śāradīya Navarātri begins",
    kind: "major",
    note: "Ghatasthapana at Pratipada muhurta.",
    activity: {
      eventId: "parva-10-11",
      title: "Ghatasthapana & nine-night Chandi Parayana",
      time: "07:15",
      duration_minutes: 120,
      venue: "Devi Mandapa · streamed nightly",
      seva: "Navaratri lamp and garland seva",
      registration: true,
    },
  },
  "10-18": {
    name: "Durgā Aṣṭamī",
    kind: "major",
    note: "Kumari Puja and Chandi Homa.",
    activity: {
      eventId: "parva-10-18",
      title: "Chandi Homa & Kumari Puja",
      time: "08:00",
      duration_minutes: 240,
      venue: "Devi Mandapa · streamed live",
      seva: "Homa dravya preparation",
      registration: true,
    },
  },
  "10-20": {
    name: "Vijayadaśamī",
    kind: "major",
    note: "Ayudha Puja, Vidyarambha and Shami leaves.",
    activity: {
      eventId: "parva-10-20",
      title: "Ayudha Puja & Vidyarambha for new learners",
      time: "09:30",
      duration_minutes: 120,
      venue: "Vidya Mandapa · streamed live",
      seva: "Book and slate donation drive",
      registration: true,
    },
  },
  "10-29": {
    name: "Karvā Chauth",
    kind: "vrata",
    note: "Moonrise fast-breaking after Chandra Arghya.",
    activity: {
      eventId: "parva-10-29",
      title: "Karva Chauth katha & Chandra Arghya",
      time: "19:45",
      duration_minutes: 75,
      venue: "In-app stream · moonrise timings shown live",
      seva: "Sargi packet seva for elders",
      registration: false,
    },
  },
  "11-06": {
    name: "Dhanteras",
    kind: "observance",
    note: "Dhanvantari Puja and Yama Deepa at dusk.",
    activity: {
      eventId: "parva-11-06",
      title: "Dhanvantari Puja & free health camp",
      time: "17:30",
      duration_minutes: 150,
      venue: "Aaryam Arogya Kendra",
      seva: "Ayurveda camp volunteering",
      registration: true,
    },
  },
  "11-08": {
    name: "Dīpāvalī",
    kind: "major",
    note: "Lakshmi–Kubera Puja in the Pradosha window.",
    activity: {
      eventId: "parva-11-08",
      title: "Lakshmi–Kubera Puja & Deepa Utsava",
      time: "18:15",
      duration_minutes: 120,
      venue: "Hall of Silence · streamed live",
      seva: "Lighting 1,008 lamps together",
      registration: true,
    },
  },
  "11-09": {
    name: "Govardhana Pūjā",
    kind: "observance",
    note: "Annakuta offering to Sri Krishna.",
    activity: {
      eventId: "parva-11-09",
      title: "Annakuta Seva & Go-Puja",
      time: "11:00",
      duration_minutes: 120,
      venue: "Goshala, Aaryam Ashram",
      seva: "Annakuta cooking and goshala seva",
      registration: true,
    },
  },
  "11-11": {
    name: "Bhrātṛ Dvitīyā",
    kind: "observance",
    note: "Yama Dvitiya — tilaka from sisters.",
    activity: {
      eventId: "parva-11-11",
      title: "Yama Dvitiya satsang & family blessing",
      time: "17:00",
      duration_minutes: 60,
      venue: "In-app stream",
      seva: "Sweet distribution at the ashram gate",
      registration: false,
    },
  },
  "11-15": {
    name: "Chhaṭh Pūjā",
    kind: "vrata",
    note: "Sandhya and Usha Arghya at the water's edge.",
    activity: {
      eventId: "parva-11-15",
      title: "Chhath Arghya — Sandhya and Usha sessions",
      time: "16:30",
      duration_minutes: 90,
      venue: "Ashram ghat · streamed live",
      seva: "Ghat cleaning and thekua prasad seva",
      registration: true,
    },
  },
  "12-20": {
    name: "Gītā Jayantī",
    kind: "major",
    note: "Full Bhagavad Gita paarayana at the ashram.",
    activity: {
      eventId: "parva-12-20",
      title: "Complete Bhagavad Gita Parayana (700 verses)",
      time: "06:00",
      duration_minutes: 420,
      venue: "Hall of Silence · streamed live",
      seva: "Reading slot sign-up, one adhyaya each",
      registration: true,
    },
  },
};

export function festivalFor(iso: string): Festival | null {
  return FESTIVALS[iso.slice(5)] ?? null;
}


function dayIndex(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.floor(Date.UTC(y!, (m ?? 1) - 1, d ?? 1) / 86400000);
}

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

function hhmm(minutesFromMidnight: number): string {
  const m = ((Math.round(minutesFromMidnight) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

/** Tithi number 1..30 (1–15 Shukla, 16–30 Krishna) for a date. */
export function tithiIndex(iso: string): number {
  const synodic = 29.5306;
  // Reference new moon: 2000-01-06 (day index 10962).
  const phase = ((dayIndex(iso) - 10962) % synodic + synodic) % synodic;
  return Math.floor((phase / synodic) * 30) + 1;
}

export function tithiLabel(iso: string): string {
  const t = tithiIndex(iso);
  if (t === 15) return "Pūrṇimā";
  if (t === 30) return "Amāvāsyā";
  const paksha = t <= 15 ? "Shukla" : "Krishna";
  const name = TITHI_NAMES[(t - 1) % 15] ?? "Pratipada";
  return `${paksha} ${name}`;
}

export function isEkadashi(iso: string): boolean {
  const t = tithiIndex(iso);
  return t === 11 || t === 26;
}

export function derivePanchang(iso: string): PanchangDay {
  const seeded = panchangDays.find((d) => d.date === iso);
  if (seeded) return seeded;

  const idx = dayIndex(iso);
  const [, month, day] = iso.split("-").map(Number);
  const dow = ((idx + 4) % 7 + 7) % 7; // 1970-01-01 was a Thursday

  // Sunrise drifts seasonally between ~05:50 and ~06:45 (northern latitudes).
  const seasonal = Math.cos(((month! - 1) * 30 + day!) * (Math.PI / 182.5));
  const sunriseMin = 375 + seasonal * 27;
  const sunsetMin = 1122 - seasonal * 30;

  return {
    id: `pd-${iso}`,
    date: iso,
    tithi: tithiLabel(iso),
    nakshatra: NAKSHATRA_NAMES[Math.floor((((idx - 10962) % 27.3217) + 27.3217) % 27.3217)] ?? "Ashwini",
    navamsha: `${NAVAMSHA_NAMES[idx % 12]} Navamsha`,
    sunrise: hhmm(sunriseMin),
    sunset: hhmm(sunsetMin),
    auspicious_muhurta_start: hhmm(sunriseMin - 96),
    auspicious_muhurta_end: hhmm(sunriseMin - 48),
    rahu_kalam: RAHU_WINDOWS[dow] ?? "09:12 – 10:48",
    gurudev_daily_message: MESSAGES[idx % MESSAGES.length]!,
  };
}

export function toISO(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayISO(): string {
  return toISO(new Date());
}

/** Sunday-first grid covering the whole month plus leading/trailing padding. */
export function monthGrid(year: number, month: number): string[] {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return toISO(d);
  });
}

/** Seven days beginning on the Sunday of the week containing `iso`. */
export function weekGrid(iso: string): string[] {
  const [y, m, d] = iso.split("-").map(Number);
  const base = new Date(y!, (m ?? 1) - 1, d ?? 1);
  const start = new Date(base);
  start.setDate(base.getDate() - base.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(start);
    x.setDate(start.getDate() + i);
    return toISO(x);
  });
}

export function festivalsInMonth(year: number, month: number): { date: string; festival: Festival }[] {
  const out: { date: string; festival: Festival }[] = [];
  const days = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= days; d++) {
    const iso = `${year}-${pad(month + 1)}-${pad(d)}`;
    const f = festivalFor(iso);
    if (f) out.push({ date: iso, festival: f });
  }
  return out;
}

export const WEEKDAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export const MONTH_LABELS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
