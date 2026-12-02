import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const localLanguages = new Set(["ceb", "ilo", "hil"]);
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const authorization = request.headers.get("Authorization");
  if (!authorization) {
    return jsonResponse({ error: "Authentication is required." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const fishApiKey = Deno.env.get("FISH_AUDIO_API_KEY");

  if (!supabaseUrl || !anonKey || !serviceRoleKey || !fishApiKey) {
    console.error("Fish Audio function is missing required server secrets.");
    return jsonResponse({ error: "Audio service is not configured." }, 500);
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const {
    data: { user },
    error: authError,
  } = await authClient.auth.getUser();

  if (authError || !user) {
    return jsonResponse({ error: "A valid user session is required." }, 401);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userRecord, error: roleError } = await adminClient
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (roleError) {
    console.error("Could not verify the audio request user's role:", roleError);
    return jsonResponse({ error: "Could not verify administrator access." }, 500);
  }

  if (userRecord?.role !== "admin") {
    return jsonResponse({ error: "Administrator access is required." }, 403);
  }

  let body: {
    artifactId?: unknown;
    language?: unknown;
    text?: unknown;
    speakingRate?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Request body must be valid JSON." }, 400);
  }

  const { artifactId, language, text, speakingRate } = body;
  if (typeof artifactId !== "string" || !uuidPattern.test(artifactId)) {
    return jsonResponse({ error: "A valid artifact ID is required." }, 400);
  }
  if (typeof language !== "string" || !localLanguages.has(language)) {
    return jsonResponse({ error: "Unsupported Fish Audio language." }, 400);
  }
  if (typeof text !== "string" || !text.trim()) {
    return jsonResponse({ error: "Narration text cannot be empty." }, 400);
  }

  const rate = speakingRate ?? 1;
  if (
    typeof rate !== "number" ||
    !Number.isFinite(rate) ||
    rate < 0.5 ||
    rate > 2
  ) {
    return jsonResponse(
      { error: "Speaking rate must be between 0.5 and 2.0." },
      400,
    );
  }

  try {
    const { data: translation, error: translationError } = await adminClient
      .from("artifact_translations")
      .select("id")
      .eq("artifact_id", artifactId)
      .eq("language_code", language)
      .maybeSingle();

    if (translationError) {
      throw new Error(
        `Could not read the artifact translation: ${translationError.message}`,
      );
    }

    let artifactName: string | null = null;
    if (!translation) {
      const { data: artifact, error: artifactError } = await adminClient
        .from("artifacts")
        .select("name")
        .eq("id", artifactId)
        .maybeSingle();

      if (artifactError || !artifact) {
        throw new Error(
          artifactError?.message || "The requested artifact does not exist.",
        );
      }

      artifactName = artifact.name;
    }

    const fishResponse = await fetch("https://api.fish.audio/v1/tts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${fishApiKey}`,
        "Content-Type": "application/json",
        model: "s2.1-pro",
      },
      body: JSON.stringify({
        text,
        format: "mp3",
        prosody: { speed: rate },
      }),
    });

    if (!fishResponse.ok) {
      const errorBody = await fishResponse.text();
      let message = fishResponse.statusText;
      try {
        const payload = JSON.parse(errorBody);
        message = payload.message || payload.error || message;
      } catch {
        if (errorBody) message = errorBody;
      }
      console.error("Fish Audio request failed:", fishResponse.status, message);
      return jsonResponse(
        { error: `Fish Audio request failed: ${message}` },
        502,
      );
    }

    const audio = new Uint8Array(await fishResponse.arrayBuffer());
    if (!audio.length) {
      return jsonResponse(
        { error: "Fish Audio returned an empty audio file." },
        502,
      );
    }

    const audioPath = `artifacts/${artifactId}/${language}.mp3`;
    const { error: uploadError } = await adminClient.storage
      .from("artifacts-audio")
      .upload(audioPath, audio, {
        contentType: "audio/mpeg",
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`Audio upload failed: ${uploadError.message}`);
    }

    const { data: publicUrlData } = adminClient.storage
      .from("artifacts-audio")
      .getPublicUrl(audioPath);

    if (translation) {
      const { error: updateError } = await adminClient
        .from("artifact_translations")
        .update({ audio_url: publicUrlData.publicUrl })
        .eq("id", translation.id);
      if (updateError) {
        throw new Error(
          `Could not save the audio URL: ${updateError.message}`,
        );
      }
    } else {
      if (!artifactName) {
        throw new Error("The requested artifact does not have a name.");
      }

      const { error: insertError } = await adminClient
        .from("artifact_translations")
        .insert({
          artifact_id: artifactId,
          language_code: language,
          name: artifactName,
          description: text,
          audio_url: publicUrlData.publicUrl,
        });

      if (insertError) {
        throw new Error(
          `Could not save the audio URL: ${insertError.message}`,
        );
      }
    }

    return jsonResponse({ success: true, audioUrl: publicUrlData.publicUrl });
  } catch (error) {
    console.error("Fish Audio generation failed:", error);
    return jsonResponse(
      {
        error:
          error instanceof Error ? error.message : "Audio generation failed.",
      },
      500,
    );
  }
});
