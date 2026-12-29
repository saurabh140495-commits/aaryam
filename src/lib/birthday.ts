/**
 * Birthday intelligence derived from a precise date of birth.
 *
 * Everything here is pure and date-based so a backend engine can reuse the same
 * rules to schedule push notifications, admin wishes and ritual guidance.
 */

export type BirthdayGuidance = {
  specialty: string;
  ritual: string;
  timings: string;
  steps: string[];
  adminMessage: string;
};

export function parseDob(dob: string): Date | null {
  const [y, m, d] = dob.split("-").map(Number);
  if (!y || !m || !d) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function ageFromDob(dob: string, now = new Date()): number | null {
  const birth = parseDob(dob);
  if (!birth) return null;
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  const beforeBirthday =
    now.getUTCMonth() < birth.getUTCMonth() ||
    (now.getUTCMonth() === birth.getUTCMonth() && now.getUTCDate() < birth.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age >= 0 && age < 130 ? age : null;
}

export function formatDob(dob: string): string {
  const birth = parseDob(dob);
  if (!birth) return dob;
  return birth.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Days until the next birthday; 0 means it is today. */
export function daysUntilBirthday(dob: string, now = new Date()): number | null {
  const birth = parseDob(dob);
  if (!birth) return null;
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  let next = Date.UTC(now.getUTCFullYear(), birth.getUTCMonth(), birth.getUTCDate());
  if (next < today) next = Date.UTC(now.getUTCFullYear() + 1, birth.getUTCMonth(), birth.getUTCDate());
  return Math.round((next - today) / 86_400_000);
}

export function isBirthdayToday(dob: string, now = new Date()): boolean {
  return daysUntilBirthday(dob, now) === 0;
}

/** Janma-dina guidance, shaped by the completed year of life. */
export function birthdayGuidance(age: number | null): BirthdayGuidance {
  const turning = age === null ? null : age + 1;
  const elder = turning !== null && turning >= 56;

  return {
    specialty:
      "Your Janma-dina is the day the Sun and Moon return close to their birth positions — tradition holds that the prāṇa is most receptive at dawn, which is why blessings, sankalpa and charity taken today carry through the whole year.",
    ritual: elder ? "Āyuṣya Homa & Dīpa Dāna" : "Āyuṣya Sūkta Japa & Abhiṣeka",
    timings:
      "Bathe before sunrise · Sankalpa in Brahma Muhurta (96–48 min before your local sunrise) · Lamp and offering within one hour of sunrise · Avoid Rahu Kalam for the main sankalpa",
    steps: [
      "Bathe early, wear fresh clothes, and take blessings from elders at home.",
      "Light a ghee lamp facing east and make a sankalpa for the coming year.",
      elder
        ? "Offer Āyuṣya Homa or have the Āyuṣya Sūkta recited on your behalf, 12 times."
        : "Chant the Āyuṣya Sūkta or Mahā Mṛtyuñjaya Mantra 27 times.",
      "Offer food, cloth or study material as dāna — one act, done quietly.",
      "Close with Śānti Pāṭha and sit in silence for the number of minutes of your new age.",
    ],
    adminMessage:
      turning === null
        ? "Gurudev Aaryam and the Aaryam Foundation parivār send you warm blessings on your Janma-dina. May the year ahead be steady, healthy and full of light."
        : `Blessings on your ${turning}th Janma-dina from Gurudev Aaryam and the Aaryam Foundation parivār. May this year bring āyuṣ, ārogya and an unwavering mind.`,
  };
}
