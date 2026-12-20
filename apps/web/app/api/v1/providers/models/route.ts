import { NextResponse } from "next/server";
import { getModelRegistry, getProviderConfigurationStatus } from "@/lib/ai/providers";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(
    {
      providers: getProviderConfigurationStatus(),
      models: getModelRegistry().list(),
    },
    { status: 200 },
  );
}
