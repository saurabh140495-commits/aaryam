/**
 * Data models + seed data for the Aaryam Foundation app.
 *
 * These types mirror the intended database tables (panchang_days, rituals,
 * chants) one-to-one, so swapping this module for real queries later is a
 * drop-in change.
 */

export type PanchangDay = {
  id: string;
  date: string; // YYYY-MM-DD
  tithi: string;
  nakshatra: string;
  navamsha: string;
  sunrise: string;
  sunset: string;
  auspicious_muhurta_start: string;
  auspicious_muhurta_end: string;
  rahu_kalam: string;
  gurudev_daily_message: string;
  /** Location-computed extras (present when a location is known). */
  abhijit?: string;
  yamaganda?: string;
  gulika?: string;
  tithi_ends?: string;
};

export type SamagriItem = { item: string; qty: string };

export type Ritual = {
  id: string;
  title: string;
  category: string;
  duration_minutes: number;
  overview: string;
  procedure_steps: string[];
  samagri_list: SamagriItem[];
  audio_url: string;
  dos_and_donts: string;
};

export type Chant = {
  id: string;
  title: string;
  text_sanskrit: string;
  text_transliterated: string;
  audio_url: string;
  recommended_count: number;
  svara_marks?: unknown;
  reference_audio_url?: string | null;
};

function isoDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export const panchangDays: PanchangDay[] = [
  {
    id: "pd-001",
    date: isoDate(0),
    tithi: "Shukla Saptami",
    nakshatra: "Uttara Phalguni",
    navamsha: "Simha Navamsha",
    sunrise: "05:58",
    sunset: "18:42",
    auspicious_muhurta_start: "04:24",
    auspicious_muhurta_end: "05:12",
    rahu_kalam: "09:12 – 10:48",
    gurudev_daily_message:
      "Sit with your breath before the sun rises. The mind that greets the dawn quietly carries that quiet through the whole day.",
  },
  {
    id: "pd-002",
    date: isoDate(1),
    tithi: "Shukla Ashtami",
    nakshatra: "Hasta",
    navamsha: "Kanya Navamsha",
    sunrise: "05:59",
    sunset: "18:41",
    auspicious_muhurta_start: "04:25",
    auspicious_muhurta_end: "05:13",
    rahu_kalam: "10:48 – 12:24",
    gurudev_daily_message:
      "Ashtami asks for restraint. Offer one small comfort today and notice how light the heart becomes.",
  },
  {
    id: "pd-003",
    date: isoDate(2),
    tithi: "Shukla Navami",
    nakshatra: "Chitra",
    navamsha: "Tula Navamsha",
    sunrise: "05:59",
    sunset: "18:40",
    auspicious_muhurta_start: "04:26",
    auspicious_muhurta_end: "05:14",
    rahu_kalam: "07:36 – 09:12",
    gurudev_daily_message:
      "Chitra is the star of the craftsman. Do your ordinary work today as an offering, with full attention.",
  },
  {
    id: "pd-004",
    date: isoDate(3),
    tithi: "Shukla Dashami",
    nakshatra: "Swati",
    navamsha: "Vrishchika Navamsha",
    sunrise: "06:00",
    sunset: "18:39",
    auspicious_muhurta_start: "04:27",
    auspicious_muhurta_end: "05:15",
    rahu_kalam: "13:60 – 15:36",
    gurudev_daily_message:
      "Swati moves like wind. Let go of one opinion you are holding too tightly.",
  },
  {
    id: "pd-005",
    date: isoDate(4),
    tithi: "Shukla Ekadashi",
    nakshatra: "Vishakha",
    navamsha: "Dhanu Navamsha",
    sunrise: "06:01",
    sunset: "18:38",
    auspicious_muhurta_start: "04:28",
    auspicious_muhurta_end: "05:16",
    rahu_kalam: "15:36 – 17:12",
    gurudev_daily_message:
      "Ekadashi is a day of lightness. Eat simply, speak less, and chant more than you plan to.",
  },
];

export const todayPanchang: PanchangDay = panchangDays[0]!;

export const rituals: Ritual[] = [
  {
    id: "rt-001",
    title: "Prātaḥ Sandhyā Vandana",
    category: "Daily",
    duration_minutes: 15,
    overview:
      "The dawn observance offered at the meeting of night and day. A short purification, breath regulation and Gayatri offering that steadies the whole morning.",
    procedure_steps: [
      "Bathe and sit facing east on a clean mat before sunrise.",
      "Sip water three times with Achamana, naming Keshava, Narayana, Madhava.",
      "Perform Pranayama for nine cycles, keeping the breath soft and even.",
      "Offer Arghya — three handfuls of water to the rising sun.",
      "Chant the Gayatri Mantra 108 times on a rudraksha mala.",
      "Close with Shanti Path and sit in silence for two minutes.",
    ],
    samagri_list: [
      { item: "Copper vessel (kalash)", qty: "1" },
      { item: "Clean water", qty: "500 ml" },
      { item: "Rudraksha mala", qty: "1" },
      { item: "Cotton mat / asana", qty: "1" },
      { item: "Kumkum", qty: "a pinch" },
    ],
    audio_url: "/audio/sandhya-vandana.mp3",
    dos_and_donts:
      "Do sit at a fixed place and time daily. Do keep the spine upright and the breath unforced. Don't perform after a heavy meal, and don't rush the count — fewer repetitions done attentively are better than many done in haste.",
  },
  {
    id: "rt-002",
    title: "Satyanārāyaṇa Pūjā",
    category: "Monthly",
    duration_minutes: 90,
    overview:
      "A gratitude puja traditionally performed on Purnima or after a wish is fulfilled. The family gathers, the katha is read, and sanctified sheera prasad is shared.",
    procedure_steps: [
      "Clean the space and set a chowki with a fresh yellow cloth.",
      "Install the kalash with water, mango leaves and a coconut.",
      "Perform Ganesha puja and Sankalpa naming the intention.",
      "Offer panchamrita abhisheka, then flowers, dhoop and deepa.",
      "Read all five chapters of the Satyanarayana Katha aloud.",
      "Offer sheera (rava prasad) and perform aarti.",
      "Distribute prasad to every person present before eating.",
    ],
    samagri_list: [
      { item: "Banana leaves", qty: "4" },
      { item: "Rava (semolina)", qty: "250 g" },
      { item: "Jaggery", qty: "200 g" },
      { item: "Ghee", qty: "100 g" },
      { item: "Panchamrita set (milk, curd, ghee, honey, sugar)", qty: "1 set" },
      { item: "Coconut", qty: "1" },
      { item: "Yellow flowers", qty: "1 bunch" },
      { item: "Dhoop and camphor", qty: "1 pack" },
    ],
    audio_url: "/audio/satyanarayana-katha.mp3",
    dos_and_donts:
      "Do complete the katha in one sitting without leaving the seat. Do use only fresh, unsalted ingredients for prasad. Don't schedule during Rahu Kalam, and don't skip the distribution of prasad.",
  },
  {
    id: "rt-003",
    title: "Rudra Abhiṣeka",
    category: "Weekly",
    duration_minutes: 45,
    overview:
      "Monday abhisheka of the Shiva linga with water, milk and bilva leaves while Rudram is recited. Traditionally offered for health and inner steadiness.",
    procedure_steps: [
      "Bathe, wear clean cotton, and light a ghee lamp facing north-east.",
      "Offer water to the linga while chanting Om Namah Shivaya.",
      "Abhisheka in order: water, milk, honey, curd, ghee, then water again.",
      "Place bilva leaves with the smooth side down.",
      "Recite Rudram or 108 Om Namah Shivaya.",
      "Offer bhasma, then sit quietly for five minutes.",
    ],
    samagri_list: [
      { item: "Bilva (bel) leaves", qty: "21" },
      { item: "Raw milk", qty: "250 ml" },
      { item: "Honey", qty: "2 tbsp" },
      { item: "Bhasma (sacred ash)", qty: "a pinch" },
      { item: "Ghee lamp", qty: "1" },
    ],
    audio_url: "/audio/rudram.mp3",
    dos_and_donts:
      "Do offer with the right hand and a slow, continuous stream. Don't use tulsi leaves for Shiva, and don't step over the abhisheka water.",
  },
  {
    id: "rt-004",
    title: "Sandhyā Dīpa Ārādhana",
    category: "Daily",
    duration_minutes: 8,
    overview:
      "The simplest evening practice: a lamp at the threshold at dusk, two mantras, and one minute of silence. Suitable for every household, every day.",
    procedure_steps: [
      "Wash hands and feet at dusk, just before lamp-lighting time.",
      "Light a two-wick ghee lamp at the doorway or altar.",
      "Chant Shubham Karoti Kalyanam and the Dipa Mantra.",
      "Ring the bell gently three times.",
      "Sit in silence for one minute before resuming the evening.",
    ],
    samagri_list: [
      { item: "Brass lamp", qty: "1" },
      { item: "Ghee", qty: "2 tsp" },
      { item: "Cotton wicks", qty: "2" },
      { item: "Small bell", qty: "1" },
    ],
    audio_url: "/audio/deepa-aradhana.mp3",
    dos_and_donts:
      "Do light the lamp before full darkness. Don't sweep the house or sleep during this period, and don't blow out the flame — let it complete.",
  },
];

export const chants: Chant[] = [
  {
    id: "ch-001",
    title: "Gāyatrī Mantra",
    text_sanskrit:
      "ॐ भूर्भुवः स्वः । तत्सवितुर्वरेण्यं । भर्गो देवस्य धीमहि । धियो यो नः प्रचोदयात् ॥",
    text_transliterated:
      "Oṁ bhūr bhuvaḥ svaḥ | tat savitur vareṇyaṁ | bhargo devasya dhīmahi | dhiyo yo naḥ pracodayāt ||",
    audio_url: "/audio/gayatri.mp3",
    recommended_count: 108,
  },
  {
    id: "ch-002",
    title: "Mahā Mṛtyuñjaya Mantra",
    text_sanskrit:
      "ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम् । उर्वारुकमिव बन्धनान् मृत्योर्मुक्षीय मामृतात् ॥",
    text_transliterated:
      "Oṁ tryambakaṁ yajāmahe sugandhiṁ puṣṭi-vardhanam | urvārukam iva bandhanān mṛtyor mukṣīya māmṛtāt ||",
    audio_url: "/audio/mrityunjaya.mp3",
    recommended_count: 54,
  },
  {
    id: "ch-003",
    title: "Śānti Pāṭha",
    text_sanskrit:
      "ॐ सह नाववतु । सह नौ भुनक्तु । सह वीर्यं करवावहै । ॐ शान्तिः शान्तिः शान्तिः ॥",
    text_transliterated:
      "Oṁ saha nāvavatu | saha nau bhunaktu | saha vīryaṁ karavāvahai | Oṁ śāntiḥ śāntiḥ śāntiḥ ||",
    audio_url: "/audio/shanti-patha.mp3",
    recommended_count: 3,
  },
  {
    id: "ch-004",
    title: "Gaṇeśa Vandanā",
    text_sanskrit:
      "वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ । निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा ॥",
    text_transliterated:
      "Vakratuṇḍa mahākāya sūrya-koṭi samaprabha | nirvighnaṁ kuru me deva sarva-kāryeṣu sarvadā ||",
    audio_url: "/audio/ganesha-vandana.mp3",
    recommended_count: 21,
  },
];

export const satsangToday = {
  title: "Evening Satsang with Gurudev Aaryam",
  theme: "Sthitaprajña — the mind that does not waver",
  time: "19:30",
  venue: "Aaryam Ashram, Hall of Silence · streamed live",
};

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Locale-independent so server and browser render identical text. */
export function formatLongDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y!, (m ?? 1) - 1, d ?? 1));
  return `${WEEKDAYS[dt.getUTCDay()]}, ${dt.getUTCDate()} ${MONTHS[dt.getUTCMonth()]}`;
}

export type LiveEvent = {
  id: string;
  title: string;
  speaker: string;
  date: string;
  time: string;
  duration_minutes: number;
  channel: string;
  description: string;
  timezone?: string;
};

/** Upcoming satsangs and pujas streamed live from the ashram. */
export const liveEvents: LiveEvent[] = [
  {
    id: "evt-evening-satsang",
    title: "Evening Satsang with Gurudev Aaryam",
    speaker: "Gurudev Aaryam",
    date: panchangDays[0]!.date,
    time: "19:30",
    duration_minutes: 75,
    channel: "YouTube Live · Aaryam Foundation",
    description: "Sthitaprajña — the mind that does not waver. Live from the Hall of Silence.",
  },
  {
    id: "evt-rudra-abhisheka",
    title: "Rudra Abhisheka — Pradosha Kalam",
    speaker: "Ved Pandit Sri Krishnamurthy",
    date: panchangDays[1]!.date,
    time: "17:45",
    duration_minutes: 90,
    channel: "In-app stream · Shiva Sannidhi",
    description: "Eleven rounds of Rudram with abhisheka, streamed with on-screen mantra text.",
  },
  {
    id: "evt-gayatri-anushthana",
    title: "Collective Gayatri Anushthana",
    speaker: "Aaryam Sadhana Kendra",
    date: panchangDays[2]!.date,
    time: "05:15",
    duration_minutes: 45,
    channel: "In-app stream · Brahma Muhurta",
    description: "108 repetitions chanted together at Brahma Muhurta. Japa counter syncs live.",
  },
  {
    id: "evt-bhagavad-gita",
    title: "Bhagavad Gita Adhyaya 12 — Bhakti Yoga",
    speaker: "Gurudev Aaryam",
    date: panchangDays[3]!.date,
    time: "20:00",
    duration_minutes: 60,
    channel: "YouTube Live · Aaryam Foundation",
    description: "Verse-by-verse exposition with Sanskrit recitation and English commentary.",
  },
];
