import { NextResponse } from "next/server";
import { resolveProviderCredential } from "@/lib/ai/api-keys";
import { createElevenLabsProvider } from "@/lib/ai/providers";
import { isSupabasePublicConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  let userId: string | null = null;
  if (isSupabasePublicConfigured()) {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  }

  const cred = await resolveProviderCredential("elevenlabs", userId);
  if (!cred) {
    return NextResponse.json(
      {
        error: {
          code: "ELEVENLABS_NOT_CONFIGURED",
          message:
            "No ElevenLabs API key configured. Add your key in Dashboard → API Keys or set ELEVENLABS_API_KEY on the server.",
        },
      },
      { status: 503 },
    );
  }

  try {
    const provider = createElevenLabsProvider({ apiKey: cred.apiKey });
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
