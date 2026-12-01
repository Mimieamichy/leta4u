import { createSupabaseBrowserClient } from "./client";

const JOURNAL_BUCKET = "journal";
const SIGNED_URL_TTL_SECONDS = 3600; // 1 hour

export function buildJournalObjectPath(
  journalId: string,
  userId: string,
  fileId: string,
  extension: string
): string {
  const cleanExt = extension.replace(/^\./, "").toLowerCase();
  return `${journalId}/${userId}/${fileId}.${cleanExt}`;
}

export async function uploadToJournalBucket(params: {
  journalId: string;
  userId: string;
  fileId: string;
  extension: string;
  blob: Blob;
  mime: string;
}): Promise<{ path: string }> {
  const supabase = createSupabaseBrowserClient();
  const path = buildJournalObjectPath(
    params.journalId,
    params.userId,
    params.fileId,
    params.extension
  );

  const { error } = await supabase.storage
    .from(JOURNAL_BUCKET)
    .upload(path, params.blob, {
      contentType: params.mime,
      upsert: false,
    });

  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }

  return { path };
}

export async function getSignedJournalMediaUrl(
  path: string
): Promise<string> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.storage
    .from(JOURNAL_BUCKET)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? "Could not generate signed media URL.");
  }

  return data.signedUrl;
}

/**
 * Deletes storage objects FIRST and confirms success before deleting the
 * database entry row, reporting partial failures instead of hiding them.
 */
export async function deleteEntryWithStorageFirst(params: {
  entryId: string;
  attachmentPaths: string[];
}): Promise<{ ok: boolean; error?: string }> {
  const supabase = createSupabaseBrowserClient();

  if (params.attachmentPaths.length > 0) {
    const { error: storageError } = await supabase.storage
      .from(JOURNAL_BUCKET)
      .remove(params.attachmentPaths);

    if (storageError) {
      return {
        ok: false,
        error: `Could not delete stored files (${storageError.message}). The database entry was kept.`,
      };
    }
  }

  const { error: dbError } = await supabase
    .from("entries")
    .delete()
    .eq("id", params.entryId);

  if (dbError) {
    return {
      ok: false,
      error: `Files were removed, but deleting the entry failed: ${dbError.message}`,
    };
  }

  return { ok: true };
}
