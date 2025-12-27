
import { createClient } from '@supabase/supabase-js';
import { Recording } from '../types';

// Replace with your actual project details
const SUPABASE_URL = 'https://ifmsdtzhhjpjjvhsavhi.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_CB8OwJLnn2MelVieS7_kRA_2lWzBUus';

// Check if we have credentials, otherwise fallback to local only
const isSupabaseConfigured = SUPABASE_URL;
const supabase = isSupabaseConfigured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

export const uploadRecording = async (recording: Recording, blob: Blob) => {
  if (!supabase) {
    console.warn("Supabase not configured, saving to local state only.");
    return { success: true, url: recording.audioUrl };
  }

  try {
    // New structure: session-id/phrase-id/timestamp.wav
    const fileName = `${recording.sessionId}/${recording.sentenceId}/${recording.timestamp}.wav`;

    // 1. Upload to Storage
    const { error: uploadError } = await supabase.storage
      .from('recordings')
      .upload(fileName, blob, {
        contentType: 'audio/wav',
        upsert: true
      });

    if (uploadError) throw uploadError;

    // 2. Save Metadata to DB
    const { error: dbError } = await supabase
      .from('voice_recordings')
      .insert([{
        id: recording.id,
        session_id: recording.sessionId,
        phrase_id: recording.sentenceId,
        phrase_text: recording.sentenceText,
        audio_path: fileName,
        created_at: new Date(recording.timestamp).toISOString()
      }]);

    if (dbError) throw dbError;

    return { success: true, path: fileName };
  } catch (error) {
    console.error("Supabase error:", error);
    return { success: false, error };
  }
};
