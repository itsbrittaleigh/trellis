import { supabase } from './supabase'

export async function uploadWorkspaceMedia(
  workspaceId: string,
  pageId: string,
  file: File,
): Promise<string> {
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
  const path = `${workspaceId}/${pageId}/${safeName}`

  const { error: uploadErr } = await supabase.storage
    .from('workspace-media')
    .upload(path, file, { upsert: false })
  if (uploadErr) throw uploadErr

  const { data, error: signErr } = await supabase.storage
    .from('workspace-media')
    .createSignedUrl(path, 60 * 60 * 24 * 7)
  if (signErr || !data?.signedUrl) {
    throw signErr ?? new Error('Failed to create signed media URL')
  }
  return data.signedUrl
}
