import { NextResponse } from "next/server";
import { getServerEnvReadiness } from "@/lib/env";

export const dynamic = "force-dynamic";

export function GET() {
  const readiness = getServerEnvReadiness();

  return NextResponse.json(
    {
      status: "ok",
      service: "ai-video-studio-web",
      phase: 1,
      environment: readiness.nodeEnv,
      integrations: readiness.groups,
    },
    { status: 200 },
  );
}
