import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const STORAGE_BUCKET = "girlsphotos";

const globalForSupabase = global as unknown as {
  supabaseAdmin?: SupabaseClient;
};

/**
 * Server-side Supabase client using the service-role key. Bypasses RLS;
 * use only on the server (API routes, Server Actions, server components).
 * Never import this into client components or expose its responses raw.
 */
function getSupabaseAdmin(): SupabaseClient {
  if (!globalForSupabase.supabaseAdmin) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      throw new Error(
        "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY env vars."
      );
    }
    globalForSupabase.supabaseAdmin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return globalForSupabase.supabaseAdmin;
}

/**
 * Upload a base64 data URL to the photos bucket and return the public URL.
 * Returns null + error if the upload fails.
 *
 * @param dataUrl  "data:image/jpeg;base64,..." string from client capture/upload
 * @param path     Storage path (e.g., "girls/abc123/founder.jpg"). Overwrites any
 *                 existing object at this path so re-uploads replace cleanly.
 */
export async function uploadPhotoFromDataUrl(
  dataUrl: string,
  path: string
): Promise<{ url: string } | { error: string }> {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!match) {
    return { error: "Unsupported image format." };
  }
  const contentType = match[1];
  const base64 = match[2];
  const bytes = Buffer.from(base64, "base64");

  const supabase = getSupabaseAdmin();
  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, bytes, {
      contentType,
      upsert: true,
    });
  if (uploadError) {
    return { error: uploadError.message };
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl };
}

/**
 * Delete a photo from the bucket by path. Used when admin clears a lead
 * photo. Returns true on success, false on failure (we don't gate UI on it).
 */
export async function deletePhoto(path: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .remove([path]);
  return !error;
}

/**
 * Derive the bucket path from a public URL. Lets us delete by URL when we
 * only stored the URL on the DB row.
 */
export function pathFromPublicUrl(url: string): string | null {
  const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  return url.slice(idx + marker.length);
}

/**
 * Upload a generic binary (any contentType) to the photos bucket.
 * Used for 3D model files (.glb/.obj/.stl/.fbx) that aren't image data
 * URLs. Returns the public URL on success.
 */
export async function uploadBinary(
  bytes: Buffer | Uint8Array,
  path: string,
  contentType: string
): Promise<{ url: string } | { error: string }> {
  const supabase = getSupabaseAdmin();
  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, bytes, {
      contentType,
      upsert: true,
    });
  if (uploadError) {
    return { error: uploadError.message };
  }
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl };
}
