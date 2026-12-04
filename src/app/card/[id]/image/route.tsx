import { cardImage } from "@/lib/cards/image";
import { liveLibrary } from "@/lib/cards/overrides";
import { cardById } from "@/lib/cards/pick";

export const runtime = "nodejs";

/** The card as a PNG to share or save. `?download=1` saves it as a file. Never includes anything personal. */
export async function GET(req: Request, { params }: RouteContext<"/card/[id]/image">) {
  const c = cardById((await params).id, await liveLibrary());
  if (!c) return new Response("Not found", { status: 404 });
  const img = await cardImage(c, "post");
  const headers = new Headers(img.headers);
  headers.set("cache-control", "public, max-age=300, s-maxage=300");
  if (new URL(req.url).searchParams.get("download")) headers.set("content-disposition", `attachment; filename="poveon-${c.id}.png"`);
  return new Response(img.body, { headers });
}
