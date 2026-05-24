import "server-only";

import { createClient } from "@supabase/supabase-js";

function getSupabase() {
  const supabaseUrl =
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY"
    );
  }

  return createClient(supabaseUrl, supabaseKey);
}

function safeFileName(name) {
  return String(name || "file")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function uploadFileToSupabaseStorage({
  file,
  workspaceId,
  type,
}) {
  const supabase = getSupabase();

  const bucket =
    process.env.SUPABASE_STORAGE_BUCKET ||
    "memory-assets";

  const originalName =
    file?.name || `${type || "memory"}-asset`;

  const objectPath = `${workspaceId}/${Date.now()}-${safeFileName(
    originalName
  )}`;

  const arrayBuffer = await file.arrayBuffer();

  const { error } = await supabase.storage
    .from(bucket)
    .upload(objectPath, arrayBuffer, {
      contentType:
        file.type || "application/octet-stream",
      upsert: false,
    });

  if (error) {
    throw new Error(error.message);
  }

  const {
    data: { publicUrl },
  } = supabase.storage
    .from(bucket)
    .getPublicUrl(objectPath);

  return {
    bucket,
    path: objectPath,
    fileUrl: publicUrl,
    fileName: originalName,
    mimeType:
      file.type || "application/octet-stream",
  };
}