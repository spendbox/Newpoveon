import { bodyNumbers, cleanName, isActivity, validDob } from "@/lib/numbers";
import { numbersImage } from "@/lib/numbers/image";
import { isPersonalityId, PERSONALITIES } from "@/lib/personality";
import { lagosDay } from "@/lib/plan/engine";

/** /numbers/image?d=YYYY-MM-DD&n=Ada&a=some&p=sunny-lion&f=story|feed[&download=1] */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const today = lagosDay();
  const dob = q.get("d") ?? "";
  if (!validDob(dob, today)) return new Response("Bad date", { status: 400 });
  const a = q.get("a"), p = q.get("p") ?? "";
  const res = await numbersImage({
    n: bodyNumbers(dob, today, isActivity(a) ? a : "some"),
    name: cleanName(q.get("n")),
    personality: isPersonalityId(p) ? PERSONALITIES[p] : null,
    shape: q.get("f") === "feed" || q.get("f") === "square" ? "feed" : "story",
  });
  if (q.get("download")) res.headers.set("content-disposition", `attachment; filename="poveon-my-numbers.png"`);
  return res;
}
