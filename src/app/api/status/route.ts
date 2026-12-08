import { connection } from "next/server";
import { ok } from "@/lib/http";
import { aiMode } from "@/lib/ai";
import { storageMode } from "@/lib/store";

export async function GET() {
  await connection(); // read the settings on every request, not at build time
  return ok({ ai: aiMode(), storage: storageMode(), onVercel: !!process.env.VERCEL });
}
