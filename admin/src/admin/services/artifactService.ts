import { supabase } from "./supabase";
import {
  FISH_AUDIO_LANGUAGES,
  type ArtifactLanguageCode,
} from "../features/artifacts/config";

// ─── Helpers ──────────────────────────────────────────────────────────────────

export const MAX_ARTIFACT_MODEL_SIZE_BYTES = 250_000_000;

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(",");
  const mime = header.match(/:(.*?);/)?.[1] ?? "image/png";
  const bytes = atob(base64);
  const array = new Uint8Array(bytes.length);
  for (let index = 0; index < bytes.length; index += 1) {
    array[index] = bytes.charCodeAt(index);
  }
  return new Blob([array], { type: mime });
}

export async function uploadArtifactImage(
  artifactId: string,
  file: File,
): Promise<string> {
  const extension = file.name.split(".").pop() || "jpg";
  const path = `artifacts/${artifactId}.${extension}`;
  const { error } = await supabase.storage
    .from("artifact-images")
    .upload(path, file, { contentType: file.type, upsert: true });
  if (error) throw new Error(`Image upload failed: ${error.message}`);
  return supabase.storage.from("artifact-images").getPublicUrl(path).data
    .publicUrl;
}

export async function uploadArtifactModel(
  artifactId: string,
  file: File,
): Promise<string> {
  if (!file.name.toLowerCase().endsWith(".glb")) {
    throw new Error("3D models must be uploaded as .glb files.");
  }
  if (file.size > MAX_ARTIFACT_MODEL_SIZE_BYTES) {
    throw new Error("3D models must be 250 MB or smaller.");
  }

  const { data, error } = await supabase.functions.invoke(
    "create-artifact-model-upload",
    { body: { artifactId, fileSize: file.size } },
  );
  if (error) {
    let message = error.message;
    if (error.context instanceof Response) {
      try {
        const payload = await error.context.json();
        message = payload.error || payload.message || message;
      } catch {
        // Keep the original function error.
      }
    }
    throw new Error(`Could not prepare the 3D model upload: ${message}`);
  }
  if (
    typeof data?.uploadUrl !== "string" ||
    typeof data?.publicUrl !== "string"
  ) {
    throw new Error("The R2 upload signer returned an invalid response.");
  }

  const response = await fetch(data.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": "model/gltf-binary" },
    body: file,
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(
      `3D model upload failed (${response.status}): ${detail || response.statusText}`,
    );
  }

  return data.publicUrl;
}

// ─── TTS routing ──────────────────────────────────────────────────────────────

// ─── generateArtifactAudio ────────────────────────────────────────────────────

export async function generateArtifactAudio(
  artifactId: string,
  text: string,
  language: ArtifactLanguageCode,
  voiceName?: string,
  speakingRate?: number,
): Promise<{ success: boolean; audioUrl: string; error?: string }> {
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!artifactId || !uuidPattern.test(artifactId)) {
    throw new Error(
      `Invalid artifact ID: ${String(artifactId)}. Save the artifact before generating audio.`,
    );
  }

  if (!text.trim()) {
    throw new Error("Narration text cannot be empty.");
  }

  if (FISH_AUDIO_LANGUAGES.some((code) => code === language)) {
    const { data, error } = await supabase.functions.invoke(
      "generate-fish-artifact-audio",
      {
        body: {
          artifactId,
          text,
          language,
          speakingRate: speakingRate ?? 1,
        },
      },
    );

    if (error) {
      let message = error.message;

      if (error.context instanceof Response) {
        try {
          const payload = await error.context.json();
          message = payload.error || payload.message || message;
        } catch {
          // Preserve original error.
        }
      }

      throw new Error(`Fish Audio generation failed: ${message}`);
    }

    if (!data?.success || !data?.audioUrl) {
      throw new Error(
        data?.error || "Fish Audio did not return a saved audio URL.",
      );
    }

    return { success: true, audioUrl: data.audioUrl };
  }

  // ── Azure TTS via Supabase Edge Function (en / fil / ja / es / ko) ────────
  const { data, error } = await supabase.functions.invoke(
    "generate-artifact-audio",
    {
      body: {
        artifactId,
        language,
        voiceName: voiceName || undefined,
        speakingRate: speakingRate ?? 1,
      },
    },
  );

  if (error) {
    let message = error.message;

    if (error.context instanceof Response) {
      try {
        const payload = await error.context.json();
        message = payload.error || payload.message || message;
      } catch {
        // Preserve original error.
      }
    }

    throw new Error(`Azure audio generation failed: ${message}`);
  }

  if (!data?.success || !data?.audioUrl) {
    throw new Error(
      data?.error || "The Edge Function did not return an audio URL.",
    );
  }

  return { success: true, audioUrl: data.audioUrl };
}

// ─── upsertArtifactTranslation ────────────────────────────────────────────────

export async function upsertArtifactTranslation(
  artifactId: string,
  language: ArtifactLanguageCode,
  name: string,
  description: string,
  existingId?: string,
  historicalSignificance?: string,
) {
  const payload = {
    name,
    description,
    historical_significance: historicalSignificance ?? null,
  };
  if (existingId) {
    return supabase
      .from("artifact_translations")
      .update(payload)
      .eq("id", existingId);
  }
  return supabase.from("artifact_translations").insert({
    artifact_id: artifactId,
    language_code: language,
    ...payload,
  });
}
