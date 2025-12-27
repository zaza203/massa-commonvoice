
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ifmsdtzhhjpjjvhsavhi.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_CB8OwJLnn2MelVieS7_kRA_2lWzBUus';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export interface FrenchWord {
  id: number;
  Mot: string;
  Définitions: string;
}

export interface FrenchSentence {
  id: number;
  sentence: string;
}

export const fetchWords = async (): Promise<FrenchWord[]> => {
  const { data, error } = await supabase
    .from('common_french_words')
    .select('*')
    .order('id', { ascending: true });

  if (error) {
    console.error('Error fetching words:', error);
    return [];
  }

  return data || [];
};

export const fetchSentences = async (): Promise<FrenchSentence[]> => {
  const { data, error } = await supabase
    .from('common_french_sentences')
    .select('*')
    .order('id', { ascending: true });

  if (error) {
    console.error('Error fetching sentences:', error);
    return [];
  }

  return data || [];
};

export const uploadWordRecording = async (
  wordId: number,
  word: string,
  sessionId: string,
  blob: Blob
) => {
  try {
    const timestamp = Date.now();
    const fileName = `words/${sessionId}/${wordId}/${timestamp}.wav`;

    // 1. Upload to Storage
    const { error: uploadError } = await supabase.storage
      .from('recordings')
      .upload(fileName, blob, {
        contentType: 'audio/wav',
        upsert: true
      });

    if (uploadError) throw uploadError;

    // 2. Save Metadata to words_contrib table
    const { error: dbError } = await supabase
      .from('words_contrib')
      .insert([{
        session_id: sessionId,
        word_id: wordId,
        word_text: word,
        audio_url: fileName,
        created_at: new Date(timestamp).toISOString()
      }]);

    if (dbError) throw dbError;

    return { success: true, path: fileName };
  } catch (error) {
    console.error("Upload error:", error);
    return { success: false, error };
  }
};

export const uploadSentenceRecording = async (
  sentenceId: number,
  sentence: string,
  sessionId: string,
  blob: Blob
) => {
  try {
    const timestamp = Date.now();
    const fileName = `sentences/${sessionId}/${sentenceId}/${timestamp}.wav`;

    // 1. Upload to Storage
    const { error: uploadError } = await supabase.storage
      .from('recordings')
      .upload(fileName, blob, {
        contentType: 'audio/wav',
        upsert: true
      });

    if (uploadError) throw uploadError;

    // 2. Save Metadata to sentence_contrib table
    const { error: dbError } = await supabase
      .from('sentence_contrib')
      .insert([{
        session_id: sessionId,
        sentence_id: sentenceId,
        sentence_text: sentence,
        audio_url: fileName,
        created_at: new Date(timestamp).toISOString()
      }]);

    if (dbError) throw dbError;

    return { success: true, path: fileName };
  } catch (error) {
    console.error("Upload error:", error);
    return { success: false, error };
  }
};
