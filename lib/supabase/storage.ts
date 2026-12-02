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
  const kind = params.mime.startsWith("audio/") ? "voice" : "photo";
  const formData = new FormData();
  formData.append("journalId", params.journalId);
  formData.append("kind", kind);
  formData.append(
    "file",
    new File([params.blob], `upload.${params.extension.replace(/^\./, "")}`, {
      type: params.mime,
    })
  );

  const res = await fetch("/api/upload", {
    method: "POST",
    credentials: "same-origin",
    body: formData,
  });

  const data = (await res.json()) as { path?: string; error?: string };
  if (!res.ok || !data.path) {
    throw new Error(data.error ?? "Upload failed.");
  }

  return { path: data.path };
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
