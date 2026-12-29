/**
 * Dāna (donation) catalogue — mock phase.
 *
 * Donations are demarcated into classes so a sādhaka always knows exactly which
 * seva their contribution funds. Each class carries scheduled drives that are
 * dated, so the monthly calendar can surface them alongside the parva map.
 */

export type DonationClassId =
  | "arogya"
  | "vriksha"
  | "kutumba"
  | "gouseva"
  | "annadana"
  | "vidya"
  | "mandira";

export type DonationClass = {
  id: DonationClassId;
  name: string;
  sanskrit: string;
  /** Why this class is kept separate — the demarcation the donor is trusting. */
  purpose: string;
  detail: string;
  /** Suggested contribution ladder in INR. */
  amounts: number[];
  unit: string;
  /** Where a single unit of this dāna goes. */
  impact: string;
  accent: "ember" | "gold" | "leaf" | "sky";
};

export const donationClasses: DonationClass[] = [
  {
    id: "arogya",
    name: "Eye camps & health care",
    sanskrit: "Ārogya Dāna",
    purpose: "Funds only cataract surgeries, spectacles and rural health camps.",
    detail:
      "Every rupee in this class is ring-fenced for the Aaryam Arogya Kendra — surgeon honorarium, lenses, medicines and the camp transport for village elders.",
    amounts: [500, 1500, 5000, 25000],
    unit: "one surgery",
    impact: "₹5,000 restores sight for one elder through a free cataract surgery.",
    accent: "sky",
  },
  {
    id: "vriksha",
    name: "Plantation drives",
    sanskrit: "Vṛkṣa Dāna",
    purpose: "Saplings, tree guards and three years of upkeep — nothing else.",
    detail:
      "Native and sacred species — peepal, banyan, bilva, neem — planted along ashram groves, school grounds and village ponds, each geotagged and watered for three monsoons.",
    amounts: [251, 1100, 2500, 11000],
    unit: "one sapling",
    impact: "₹251 plants and protects one native sapling for three years.",
    accent: "leaf",
  },
  {
    id: "kutumba",
    name: "Adopt a family",
    sanskrit: "Kuṭumba Sevā",
    purpose: "Monthly ration, school fees and medicine for one identified family.",
    detail:
      "You are matched with a specific family, receive a quarterly report, and may meet them at the ashram. Administrative costs are borne separately by the Foundation.",
    amounts: [2100, 4100, 8100, 25000],
    unit: "one family / month",
    impact: "₹4,100 a month carries a family of four — grain, oil, fees, medicine.",
    accent: "ember",
  },
  {
    id: "gouseva",
    name: "Cows, pets & strays",
    sanskrit: "Go & Jīva Sevā",
    purpose: "Goshala fodder, stray feeding rounds and free animal treatment.",
    detail:
      "Covers green fodder for the ashram goshala, daily feeding of community dogs and cats, sterilisation drives and the mobile veterinary van.",
    amounts: [301, 900, 3000, 12000],
    unit: "one animal / month",
    impact: "₹900 feeds and treats one rescued animal for a full month.",
    accent: "gold",
  },
  {
    id: "annadana",
    name: "Annadāna kitchen",
    sanskrit: "Anna Dāna",
    purpose: "Cooked meals and grain kits served at the Anna Kshetra.",
    detail:
      "The kitchen runs every parva and every Ekadashi. This class pays for grain, vegetables, firewood and the steel plate wash — never for events or publicity.",
    amounts: [201, 1008, 5100, 21000],
    unit: "one meal",
    impact: "₹201 offers 10 hot meals at the Anna Kshetra.",
    accent: "ember",
  },
  {
    id: "vidya",
    name: "Veda & school learning",
    sanskrit: "Vidyā Dāna",
    purpose: "Pathashala scholarships, slates, books and teacher honorarium.",
    detail:
      "Supports Veda students at the Aaryam Pathashala and slate-and-book kits for village children distributed on Vasanta Panchami and Vijayadashami.",
    amounts: [500, 2500, 7500, 30000],
    unit: "one student / month",
    impact: "₹2,500 keeps one Veda student in study for a month.",
    accent: "gold",
  },
  {
    id: "mandira",
    name: "Mandira & lamp seva",
    sanskrit: "Dīpa & Mandira Sevā",
    purpose: "Ghee lamps, abhisheka dravya and shrine upkeep.",
    detail:
      "Keeps the akhanda deepa lit, funds abhisheka materials for the four-prahara pujas and maintains the sannidhis and ghat.",
    amounts: [151, 501, 2100, 11000],
    unit: "one lamp / day",
    impact: "₹151 keeps a ghee lamp lit for a full day in your name.",
    accent: "gold",
  },
];

export function donationClassById(id: DonationClassId): DonationClass {
  return donationClasses.find((c) => c.id === id) ?? donationClasses[0]!;
}

export type DonationDrive = {
  id: string;
  classId: DonationClassId;
  title: string;
  /** ISO date the drive is held on — used by the calendar. */
  date: string;
  time: string;
  /** IANA zone the venue clock follows (default IST). */
  timezone?: string;
  venue: string;
  need: string;
  /** Target and progress in INR (mock). */
  target: number;
  raised: number;
  /** true when hands-on volunteering is needed besides funds. */
  volunteers: boolean;
};

/** Scheduled drives, mostly aligned to parvas so the calendar links up. */
export const donationDrives: DonationDrive[] = [
  {
    id: "drive-eye-jan",
    classId: "arogya",
    title: "Makara Sankranti free eye camp",
    date: "2026-01-14",
    time: "08:00",
    venue: "Aaryam Arogya Kendra, ashram precinct",
    need: "120 cataract screenings, 40 surgeries",
    target: 200000,
    raised: 118500,
    volunteers: true,
  },
  {
    id: "drive-vriksha-mar",
    classId: "vriksha",
    title: "Ugadi native-sapling plantation",
    date: "2026-03-19",
    time: "07:00",
    venue: "Ashram grove & Kaveri bank",
    need: "1,008 saplings with tree guards",
    target: 253000,
    raised: 96700,
    volunteers: true,
  },
  {
    id: "drive-kutumba-apr",
    classId: "kutumba",
    title: "Akshaya Tritiya family adoption drive",
    date: "2026-04-19",
    time: "09:00",
    venue: "Anna Kshetra hall",
    need: "500 families matched with sponsors",
    target: 2050000,
    raised: 861000,
    volunteers: false,
  },
  {
    id: "drive-jiva-may",
    classId: "gouseva",
    title: "Summer water-bowl & stray feeding round",
    date: "2026-05-15",
    time: "17:00",
    venue: "Ashram goshala and 12 city wards",
    need: "600 water bowls, 30 days of feed",
    target: 90000,
    raised: 41200,
    volunteers: true,
  },
  {
    id: "drive-vidya-jul",
    classId: "vidya",
    title: "Guru Purnima Pathashala scholarships",
    date: "2026-07-29",
    time: "07:00",
    venue: "Veda Pathashala",
    need: "60 students for the coming year",
    target: 1800000,
    raised: 742000,
    volunteers: false,
  },
  {
    id: "drive-annadana-aug",
    classId: "annadana",
    title: "Shravana month annadāna",
    date: "2026-08-28",
    time: "11:00",
    venue: "Anna Kshetra",
    need: "9,000 meals through the month",
    target: 181000,
    raised: 132400,
    volunteers: true,
  },
  {
    id: "drive-vriksha-sep",
    classId: "vriksha",
    title: "Ganesha Chaturthi clay & green drive",
    date: "2026-09-14",
    time: "10:30",
    venue: "Ashram courtyard",
    need: "2,000 clay murtis, 300 saplings",
    target: 140000,
    raised: 58900,
    volunteers: true,
  },
  {
    id: "drive-arogya-nov",
    classId: "arogya",
    title: "Dhanteras Dhanvantari health camp",
    date: "2026-11-06",
    time: "17:30",
    venue: "Aaryam Arogya Kendra",
    need: "Ayurveda OPD for 800 villagers",
    target: 160000,
    raised: 73500,
    volunteers: true,
  },
  {
    id: "drive-gouseva-nov",
    classId: "gouseva",
    title: "Govardhana Go-Puja fodder seva",
    date: "2026-11-09",
    time: "11:00",
    venue: "Aaryam Goshala",
    need: "Green fodder for 140 cows, 3 months",
    target: 210000,
    raised: 155600,
    volunteers: true,
  },
  {
    id: "drive-mandira-dec",
    classId: "mandira",
    title: "Gita Jayanti akhanda deepa seva",
    date: "2026-12-20",
    time: "06:00",
    venue: "Hall of Silence",
    need: "1,008 ghee lamps for the parayana",
    target: 152000,
    raised: 60400,
    volunteers: false,
  },
];

export function drivesOnDate(iso: string): DonationDrive[] {
  return donationDrives.filter((d) => d.date === iso);
}

export function drivesInMonth(year: number, month: number): DonationDrive[] {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  return donationDrives.filter((d) => d.date.startsWith(prefix));
}

export function drivesForClass(id: DonationClassId): DonationDrive[] {
  return donationDrives.filter((d) => d.classId === id);
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}
