import { bodyNumbers, cleanName, isSteps, validDob } from "@/lib/numbers";
import { numbersImage } from "@/lib/numbers/image";
import { lagosDay } from "@/lib/plan/engine";

/** /numbers/image?d=YYYY-MM-DD&s=some&z=7&h=170&n=Ada&f=story|feed[&download=1] */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const today = lagosDay();
  const dob = q.get("d") ?? "";
  if (!validDob(dob, today)) return new Response("Bad date", { status: 400 });
  const s = q.get("s"), z = Number(q.get("z")), h = Number(q.get("h"));
  const res = await numbersImage({
    n: bodyNumbers({ dob, steps: isSteps(s) ? s : "some", sleep: z >= 4 && z <= 10 ? z : 7, heightCm: Number.isFinite(h) ? h : null }, today),
    name: cleanName(q.get("n")),
    shape: q.get("f") === "story" || !q.get("f") ? "story" : "feed",
  });
  if (q.get("download")) res.headers.set("content-disposition", `attachment; filename="poveon-my-numbers.png"`);
  return res;
}
