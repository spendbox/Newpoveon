import { cardImage } from "@/lib/cards/image";
import { liveLibrary } from "@/lib/cards/overrides";
import { cardById } from "@/lib/cards/pick";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A Poveon daily card";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const c = cardById((await params).id, await liveLibrary());
  return cardImage(c ?? { kind: "habit", topic: "daily", title: "Small steps, picked for you", body: "Daily health cards from Poveon.", why: "" }, "og");
}
