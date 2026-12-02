import { AwsClient } from "npm:aws4fetch@1.0.20";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MAX_MODEL_SIZE_BYTES = 250_000_000;
const MODEL_CONTENT_TYPE = "model/gltf-binary";
const UPLOAD_URL_TTL_SECONDS = 1800;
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
  const accountId = Deno.env.get("R2_ACCOUNT_ID");
  const accessKeyId = Deno.env.get("R2_ACCESS_KEY_ID");
  const secretAccessKey = Deno.env.get("R2_SECRET_ACCESS_KEY");
  const bucketName = Deno.env.get("R2_BUCKET_NAME");
  const publicBaseUrl = Deno.env.get("R2_PUBLIC_BASE_URL")?.replace(/\/+$/, "");

  if (
    !supabaseUrl ||
    !anonKey ||
    !serviceRoleKey ||
    !accountId ||
    !accessKeyId ||
    !secretAccessKey ||
    !bucketName ||
    !publicBaseUrl
  ) {
    console.error("R2 artifact upload signer is missing required secrets.");
    return jsonResponse({ error: "3D model storage is not configured." }, 500);
  }

  try {
    if (new URL(publicBaseUrl).protocol !== "https:") {
      return jsonResponse({ error: "R2_PUBLIC_BASE_URL must use HTTPS." }, 500);
    }
  } catch {
    return jsonResponse({ error: "R2_PUBLIC_BASE_URL is invalid." }, 500);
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
    console.error("Could not verify the model upload user's role:", roleError);
    return jsonResponse(
      { error: "Could not verify administrator access." },
      500,
    );
  }
  if (userRecord?.role !== "admin") {
    return jsonResponse({ error: "Administrator access is required." }, 403);
  }

  let body: { artifactId?: unknown; fileSize?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Request body must be valid JSON." }, 400);
  }

  const { artifactId, fileSize } = body;
  if (typeof artifactId !== "string" || !uuidPattern.test(artifactId)) {
    return jsonResponse({ error: "A valid artifact ID is required." }, 400);
  }
  if (
    typeof fileSize !== "number" ||
    !Number.isInteger(fileSize) ||
    fileSize < 1 ||
    fileSize > MAX_MODEL_SIZE_BYTES
  ) {
    return jsonResponse(
      { error: "The GLB file must be between 1 byte and 250 MB." },
      400,
    );
  }

  const { data: artifact, error: artifactError } = await adminClient
    .from("artifacts")
    .select("id")
    .eq("id", artifactId)
    .maybeSingle();

  if (artifactError) {
    console.error(
      "Could not verify the artifact for model upload:",
      artifactError,
    );
    return jsonResponse({ error: "Could not verify the artifact." }, 500);
  }
  if (!artifact) {
    return jsonResponse({ error: "Artifact not found." }, 404);
  }

  try {
    const key = `models/${artifactId}.glb`;
    const encodedKey = key.split("/").map(encodeURIComponent).join("/");
    const uploadTarget = new URL(
      `https://${accountId}.r2.cloudflarestorage.com/${encodeURIComponent(bucketName)}/${encodedKey}`,
    );
    uploadTarget.searchParams.set(
      "X-Amz-Expires",
      String(UPLOAD_URL_TTL_SECONDS),
    );

    const signer = new AwsClient({
      service: "s3",
      region: "auto",
      accessKeyId,
      secretAccessKey,
    });
    const signedRequest = await signer.sign(
      new Request(uploadTarget, {
        method: "PUT",
        headers: { "Content-Type": MODEL_CONTENT_TYPE },
      }),
      { aws: { signQuery: true, allHeaders: true } },
    );

    return jsonResponse({
      uploadUrl: signedRequest.url,
      publicUrl: `${publicBaseUrl}/${encodedKey}`,
    });
  } catch (error) {
    console.error(
      "Could not create an R2 model upload URL:",
      error instanceof Error ? error.message : "Unknown signing error.",
    );
    return jsonResponse(
      { error: "Could not prepare the 3D model upload." },
      500,
    );
  }
});
