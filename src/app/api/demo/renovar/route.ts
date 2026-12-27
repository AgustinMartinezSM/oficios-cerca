import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { isDemo } from "@/lib/demo";
import { renewDemo } from "../../../../../prisma/demo";

export const dynamic = "force-dynamic";

/** La llama Vercel una vez por día. Es pública sin riesgo: si alguien está usando la demo, no hace nada. */
export async function GET() {
  if (!isDemo()) return new NextResponse(null, { status: 404 });
  return NextResponse.json({ renovada: await renewDemo(db, { entering: false }) });
}
