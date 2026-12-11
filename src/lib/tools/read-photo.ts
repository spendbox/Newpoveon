/**
 * What the photo reader returns for each kind of photo. Shared by the API route and the screens.
 */
import { z } from "zod";

export const BpReading = z.object({
  found: z.boolean().describe("true only if a blood pressure monitor display is clearly readable"),
  systolic: z.number().int().nullable().describe("top number (SYS), mmHg"),
  diastolic: z.number().int().nullable().describe("bottom number (DIA), mmHg"),
  pulse: z.number().int().nullable().describe("pulse / heart rate, beats per minute"),
});

export const PlateReading = z.object({
  found: z.boolean().describe("true only if the photo shows a meal"),
  foods: z.array(z.object({
    name: z.string().describe("short local name, e.g. 'jollof rice', 'efo riro', 'fried plantain'"),
    group: z.enum(["veg", "protein", "starch", "fat", "drink", "fruit"]),
    share: z.number().describe("rough share of the plate, 0 to 1"),
  })),
});

export const LabReading = z.object({
  found: z.boolean().describe("true only if the photo shows lab results"),
  results: z.array(z.object({
    test: z.enum(["fbs", "rbs", "hba1c", "chol", "ldl", "hdl", "tg", "creat", "egfr", "uric", "hb", "alt", "psa", "tsh", "other"]),
    label: z.string().describe("the test name as printed"),
    value: z.number(),
    unit: z.string().describe("unit as printed, e.g. mg/dL, mmol/L, %"),
  })),
});

export const READERS = {
  bp: { schema: BpReading, prompt: "This is a photo of a home blood pressure monitor. Read the systolic (SYS, top), diastolic (DIA, bottom) and pulse numbers from the display. If any number is unclear, return null for it. If it isn't a blood pressure monitor, set found to false." },
  plate: { schema: PlateReading, prompt: "This is a photo of a meal, likely Nigerian or West African. List each food you can see with its food group and roughly what share of the plate it takes. Use common local names. If it isn't food, set found to false and return an empty list." },
  lab: { schema: LabReading, prompt: "This is a photo of a laboratory result sheet. Extract each numeric result with the test it matches (fbs = fasting blood sugar, rbs = random blood sugar, hba1c, chol = total cholesterol, ldl, hdl, tg = triglycerides, creat = creatinine, egfr, uric = uric acid, hb = haemoglobin, alt, psa, tsh; anything else is 'other'), the value and the unit exactly as printed. Do not guess numbers you can't read. If it isn't a lab result, set found to false." },
} as const;

export type PhotoKind = keyof typeof READERS;
export type BpReadingT = z.infer<typeof BpReading>;
export type PlateReadingT = z.infer<typeof PlateReading>;
export type LabReadingT = z.infer<typeof LabReading>;
