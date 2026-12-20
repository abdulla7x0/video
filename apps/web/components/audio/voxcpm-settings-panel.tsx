"use client";

import { useState } from "react";
import { Info, ShieldAlert, Sparkles, Upload, Volume2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type VoxCpmVoiceMode = "design" | "clone";

export interface VoxCpmStudioSettings {
  deploymentMode: "platform_hosted" | "user_owned";
  modelVersion: string;
  voiceMode: VoxCpmVoiceMode;
  voiceDescription: string;
  deliveryInstruction: string;
  speakingRate: number;
  languageCode: string;
  referenceFileName: string | null;
  cloningConsentConfirmed: boolean;
}

export const DEFAULT_VOXCPM_SETTINGS: VoxCpmStudioSettings = {
  deploymentMode: "platform_hosted",
  modelVersion: "openbmb/VoxCPM2",
  voiceMode: "design",
  voiceDescription: "Warm, calm documentary narrator with clear pacing and subtle gravitas",
  deliveryInstruction: "Natural storytelling cadence, crisp pauses before key reveals",
  speakingRate: 1.0,
  languageCode: "en",
  referenceFileName: null,
  cloningConsentConfirmed: false,
};

const VOXCPM_LANGUAGE_OPTIONS = [
  { code: "en", label: "English" },
  { code: "ar", label: "Arabic" },
  { code: "hi", label: "Hindi" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "zh", label: "Chinese" },
  { code: "ja", label: "Japanese" },
  { code: "ko", label: "Korean" },
  { code: "pt", label: "Portuguese" },
  { code: "tr", label: "Turkish" },
  { code: "ur", label: "Urdu" },
  { code: "fa", label: "Persian" },
  { code: "id", label: "Indonesian" },
] as const;

interface Props {
  value: VoxCpmStudioSettings;
  onChange: (next: VoxCpmStudioSettings) => void;
  apiFormat?: "standard_json" | "openai_compatible" | "gradio_api";
  onPreviewNotice: (message: string) => void;
}

export function VoxCpmSettingsPanel({
  value,
  onChange,
  apiFormat = "standard_json",
  onPreviewNotice,
}: Props) {
  const [cloneError, setCloneError] = useState<string | null>(null);
  const supportsDesignAndClone = apiFormat !== "openai_compatible";

  const handlePreview = () => {
    if (value.voiceMode === "clone" && !value.cloningConsentConfirmed) {
      setCloneError("Confirm voice ownership or authorization before previewing a cloned voice.");
      return;
    }
    setCloneError(null);
    onPreviewNotice(
      value.deploymentMode === "platform_hosted"
        ? "Voice preview requires the dedicated VoxCPM2 GPU worker to be online (never run inside Next.js)."
        : "Voice preview requires your connected VoxCPM2 HTTPS endpoint to be online and verified in /connections.",
    );
  };

  return (
    <div className="space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-3 text-[11px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          VoxCPM2 Voice Profile
        </span>
        <Badge variant="outline" className="text-[10px]">
          {supportsDesignAndClone ? "48 kHz" : "24 kHz (OpenAI-compat)"}
        </Badge>
      </div>

      <p className="text-muted-foreground">
        {value.deploymentMode === "platform_hosted"
          ? "Platform-hosted GPU worker (metered credits — not unlimited-free). Voice profile stays locked across every scene."
          : "Your own VoxCPM2 HTTPS endpoint (billed by your GPU host). Voice profile stays locked across every scene."}
      </p>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="font-medium text-foreground">Language</label>
          <select
            value={value.languageCode}
            onChange={(e) => onChange({ ...value, languageCode: e.target.value })}
            className="h-8 w-full rounded-lg border border-border bg-background px-2 text-[11px] text-foreground"
          >
            {VOXCPM_LANGUAGE_OPTIONS.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="font-medium text-foreground">Speaking pace ({value.speakingRate.toFixed(1)}x)</label>
          <input
            type="range"
            min={0.7}
            max={1.4}
            step={0.1}
            value={value.speakingRate}
            onChange={(e) => onChange({ ...value, speakingRate: Number(e.target.value) })}
            className="mt-1.5 w-full accent-primary"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="font-medium text-foreground">Model version</label>
        <Input
          value={value.modelVersion}
          onChange={(e) => onChange({ ...value, modelVersion: e.target.value })}
          placeholder="openbmb/VoxCPM2"
          className="h-8 text-[11px] font-mono"
        />
      </div>

      {supportsDesignAndClone ? (
        <>
          <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-border bg-background p-1">
            <button
              type="button"
              onClick={() => onChange({ ...value, voiceMode: "design" })}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                value.voiceMode === "design"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Voice Design
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...value, voiceMode: "clone" })}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                value.voiceMode === "clone"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Voice Clone
            </button>
          </div>

          {value.voiceMode === "design" ? (
            <div className="space-y-1">
              <label className="font-medium text-foreground">Voice description</label>
              <textarea
                rows={2}
                value={value.voiceDescription}
                onChange={(e) => onChange({ ...value, voiceDescription: e.target.value })}
                placeholder="Describe pitch, tone, warmth, accent, and style..."
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-[11px] text-foreground placeholder:text-muted-foreground"
              />
            </div>
          ) : (
            <div className="space-y-2 rounded-lg border border-warning/35 bg-warning/10 p-2.5">
              <div className="flex items-start gap-1.5 text-warning">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <p className="text-[10px] leading-relaxed">
                  Only upload reference audio you own or have explicit permission to clone. Impersonation without authorization is prohibited.
                </p>
              </div>
              <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-background px-2 py-2 text-[11px] text-foreground hover:border-primary/50">
                <Upload className="h-3.5 w-3.5 text-primary" />
                <span>{value.referenceFileName ?? "Select reference WAV/MP3 (not uploaded yet)"}</span>
                <input
                  type="file"
                  accept="audio/wav,audio/mpeg,audio/mp3,audio/flac"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    onChange({
                      ...value,
                      referenceFileName: file ? file.name : null,
                      cloningConsentConfirmed: false,
                    });
                  }}
                />
              </label>
              <label className="flex cursor-pointer items-start gap-2 text-[10px] text-foreground">
                <input
                  type="checkbox"
                  checked={value.cloningConsentConfirmed}
                  onChange={(e) => {
                    setCloneError(null);
                    onChange({ ...value, cloningConsentConfirmed: e.target.checked });
                  }}
                  className="mt-0.5 accent-primary"
                />
                <span>
                  I confirm I own this voice or have explicit authorization to clone it.
                </span>
              </label>
              {cloneError ? <p className="text-[10px] text-danger">{cloneError}</p> : null}
            </div>
          )}
        </>
      ) : (
        <div className="flex items-start gap-1.5 rounded-lg border border-border bg-background p-2 text-[10px] text-muted-foreground">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
          <span>
            OpenAI-compatible endpoints do not expose voice design descriptions or reference-audio cloning.
          </span>
        </div>
      )}

      <div className="space-y-1">
        <label className="font-medium text-foreground">Emotion / delivery instruction</label>
        <Input
          value={value.deliveryInstruction}
          onChange={(e) => onChange({ ...value, deliveryInstruction: e.target.value })}
          placeholder="e.g. Serious documentary tone with brief pauses"
          className="h-8 text-[11px]"
        />
      </div>

      <Button type="button" variant="outline" size="sm" className="w-full" onClick={handlePreview}>
        <Volume2 className="mr-1.5 h-3.5 w-3.5" />
        Preview voice (requires GPU worker)
      </Button>
    </div>
  );
}
