import { NextResponse } from "next/server";
import {
  createElevenLabsProvider,
  getProviderConfigurationStatus,
} from "@/lib/ai/providers";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!getProviderConfigurationStatus().elevenlabsAudio) {
    return NextResponse.json(
      {
        error: {
          code: "ELEVENLABS_NOT_CONFIGURED",
          message: "ELEVENLABS_API_KEY is not configured on the server.",
        },
      },
      { status: 503 },
    );
  }

  try {
    const provider = createElevenLabsProvider();
    const voices = await provider.listVoices();
    return NextResponse.json({ voices }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        error: {
          code: "VOICES_FETCH_FAILED",
          message: err instanceof Error ? err.message : "Failed to fetch voices.",
        },
      },
      { status: 502 },
    );
  }
}
