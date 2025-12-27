
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import { Recording, SessionRecording, TabMode } from '../types';
import {
  fetchWords,
  fetchSentences,
  uploadWordRecording,
  uploadSentenceRecording,
  FrenchWord,
  FrenchSentence
} from '../services/supabaseDataService';

interface RecorderProps {
  onSave: (recording: Recording) => void;
}

const generateSessionId = () => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 9);
  return `session_${timestamp}_${random}`;
};

const shuffleArray = <T,>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

const MAX_RECORDINGS_PER_ITEM = 5;

const Recorder: React.FC<RecorderProps> = ({ onSave }) => {
  const [mode, setMode] = useState<TabMode>('words');
  const [words, setWords] = useState<FrenchWord[]>([]);
  const [sentences, setSentences] = useState<FrenchSentence[]>([]);
  const [wordIndex, setWordIndex] = useState(0);
  const [sentenceIndex, setSentenceIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionId] = useState(generateSessionId());
  const [sessionRecordings, setSessionRecordings] = useState<Map<number, SessionRecording>>(new Map());
  const [currentItemRecordings, setCurrentItemRecordings] = useState<{ id: string; audioUrl: string; blob: Blob }[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const wordsLoadedRef = useRef(false);
  const sentencesLoadedRef = useRef(false);

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-10, 10]);
  const opacity = useTransform(x, [-200, -150, 0, 150, 200], [0, 1, 1, 1, 0]);

  const currentIndex = mode === 'words' ? wordIndex : sentenceIndex;

  const loadData = useCallback(async () => {
    if (mode === 'words' && !wordsLoadedRef.current) {
      setLoading(true);
      const data = await fetchWords();
      setWords(shuffleArray(data));
      wordsLoadedRef.current = true;
      setLoading(false);
    } else if (mode === 'sentences' && !sentencesLoadedRef.current) {
      setLoading(true);
      const data = await fetchSentences();
      setSentences(shuffleArray(data));
      sentencesLoadedRef.current = true;
      setLoading(false);
    } else {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    loadData();
  }, [mode, loadData]);

  // Load recordings for current item
  useEffect(() => {
    // Clear current recording when switching items or tabs
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioUrl(null);
    setAudioBlob(null);

    const currentItems = mode === 'words' ? words : sentences;
    const currentIdx = mode === 'words' ? wordIndex : sentenceIndex;

    if (currentItems[currentIdx]) {
      const itemId = currentItems[currentIdx].id;
      const sessionRec = sessionRecordings.get(itemId);
      if (sessionRec) {
        setCurrentItemRecordings(
          sessionRec.recordings.map(r => ({
            id: r.id,
            audioUrl: r.audioUrl,
            blob: r.blob!
          }))
        );
      } else {
        setCurrentItemRecordings([]);
      }
    }
  }, [currentIndex, mode, wordIndex, sentenceIndex]);

  useEffect(() => {
    const handleBeforeUnload = async (e: BeforeUnloadEvent) => {
      if (audioBlob) {
        e.preventDefault();
        e.returnValue = '';
        await submitCurrentRecording();
      }
    };

    const handleVisibilityChange = async () => {
      if (document.visibilityState === 'hidden' && audioBlob) {
        await submitCurrentRecording();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [audioBlob]);

  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert("Votre navigateur ne supporte pas l'enregistrement audio. Veuillez utiliser Chrome, Firefox ou Safari.");
        return;
      }

      // Stop any existing recording first
      if (mediaRecorderRef.current && isRecording) {
        stopRecording();
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 48000,
          echoCancellation: true,
          noiseSuppression: true
        }
      });

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });

      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);

        // Clean up stream
        stream.getTracks().forEach(t => t.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Recording error:", err);
      alert("Erreur d'accès au microphone: " + err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (mediaRecorderRef.current.stream) {
        mediaRecorderRef.current.stream.getTracks().forEach(t => t.stop());
      }
      mediaRecorderRef.current = null;
    }
  };

  const submitCurrentRecording = async () => {
    if (!audioBlob) return;

    const currentItems = mode === 'words' ? words : sentences;
    const currentIdx = mode === 'words' ? wordIndex : sentenceIndex;
    const currentItem = currentItems[currentIdx];
    if (!currentItem) return;

    const itemId = currentItem.id;
    const itemText = mode === 'words' ? (currentItem as FrenchWord).Mot : (currentItem as FrenchSentence).sentence;

    // Check if max recordings reached
    const existingSession = sessionRecordings.get(itemId);
    if (existingSession && existingSession.recordings.length >= MAX_RECORDINGS_PER_ITEM) {
      alert(`Maximum ${MAX_RECORDINGS_PER_ITEM} enregistrements atteint pour cet élément.`);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
      setAudioBlob(null);
      return;
    }

    const recordingId = `${sessionId}_${itemId}_${Date.now()}`;
    const timestamp = Date.now();

    const recording: Recording = {
      id: recordingId,
      itemId,
      itemText,
      audioUrl: audioUrl || '',
      sessionId,
      timestamp,
      type: mode === 'words' ? 'word' : 'sentence'
    };

    const newRecording = {
      id: recordingId,
      audioUrl: audioUrl || '',
      blob: audioBlob,
      timestamp,
      uploaded: false
    };

    if (existingSession) {
      existingSession.recordings.push(newRecording);
      setSessionRecordings(new Map(sessionRecordings.set(itemId, existingSession)));
    } else {
      setSessionRecordings(new Map(sessionRecordings.set(itemId, {
        itemId,
        recordings: [newRecording]
      })));
    }

    if (mode === 'words') {
      uploadWordRecording(itemId, itemText, sessionId, audioBlob).then(() => {
        const session = sessionRecordings.get(itemId);
        if (session) {
          const rec = session.recordings.find(r => r.id === recordingId);
          if (rec) rec.uploaded = true;
        }
      });
    } else {
      uploadSentenceRecording(itemId, itemText, sessionId, audioBlob).then(() => {
        const session = sessionRecordings.get(itemId);
        if (session) {
          const rec = session.recordings.find(r => r.id === recordingId);
          if (rec) rec.uploaded = true;
        }
      });
    }

    onSave(recording);

    // Don't revoke URL yet - it's being used in the session recordings
    // Just clear the current recording state
    setAudioUrl(null);
    setAudioBlob(null);
  };

  const handleNext = async () => {
    if (audioBlob) {
      await submitCurrentRecording();
    }

    x.set(0);
    const currentItems = mode === 'words' ? words : sentences;
    const currentIdx = mode === 'words' ? wordIndex : sentenceIndex;

    if (currentIdx < currentItems.length - 1) {
      if (mode === 'words') {
        setWordIndex(currentIdx + 1);
      } else {
        setSentenceIndex(currentIdx + 1);
      }
    }
  };

  const handlePrevious = async () => {
    if (audioBlob) {
      await submitCurrentRecording();
    }

    x.set(0);
    const currentIdx = mode === 'words' ? wordIndex : sentenceIndex;

    if (currentIdx > 0) {
      if (mode === 'words') {
        setWordIndex(currentIdx - 1);
      } else {
        setSentenceIndex(currentIdx - 1);
      }
    }
  };

  const handleDragEnd = async (_: any, info: PanInfo) => {
    if (info.offset.x < -100) {
      await handleNext();
    } else if (info.offset.x > 100) {
      await handlePrevious();
    } else {
      x.set(0);
    }
  };

  const currentItems = mode === 'words' ? words : sentences;
  const currentIdx = mode === 'words' ? wordIndex : sentenceIndex;
  const currentItem = currentItems[currentIdx];
  const displayText = currentItem ? (mode === 'words' ? (currentItem as FrenchWord).Mot : (currentItem as FrenchSentence).sentence) : '';
  const definition = mode === 'words' && currentItem ? (currentItem as FrenchWord).Définitions : '';

  const canAddMoreRecordings = currentItemRecordings.length < MAX_RECORDINGS_PER_ITEM;

  return (
    <div className="max-w-xl mx-auto p-4">
      {/* Tab Navigation */}
      <div className="flex gap-4 mb-6 bg-white rounded-lg p-2 shadow-sm">
        <button
          onClick={() => setMode('words')}
          disabled={loading}
          className={`flex-1 py-3 px-6 rounded-lg font-semibold transition-all ${
            mode === 'words'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          } disabled:opacity-50`}
        >
          <i className="fas fa-font mr-2"></i>
          Mots
        </button>
        <button
          onClick={() => setMode('sentences')}
          disabled={loading}
          className={`flex-1 py-3 px-6 rounded-lg font-semibold transition-all ${
            mode === 'sentences'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          } disabled:opacity-50`}
        >
          <i className="fas fa-align-left mr-2"></i>
          Phrases
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-indigo-600"></div>
          <p className="mt-4 text-gray-500 font-medium">Chargement...</p>
        </div>
      ) : (
        <>
          <div className="mb-6 flex justify-between items-center px-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
              Français → Massa
            </span>
            <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
              {currentIdx + 1} / {currentItems.length}
            </span>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex justify-between items-center px-10 pointer-events-none opacity-20 z-0">
              <i className="fas fa-arrow-right text-6xl text-gray-400"></i>
              <i className="fas fa-arrow-left text-6xl text-gray-400"></i>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`${mode}-${currentIdx}`}
                style={{ x, rotate, opacity }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                onDragEnd={handleDragEnd}
                className="bg-white rounded-3xl shadow-xl border border-gray-100 p-10 min-h-[320px] flex flex-col items-center justify-center text-center cursor-grab active:cursor-grabbing mb-6 relative z-10"
              >
                <h2 className="text-3xl sm:text-4xl font-bold text-gray-800 leading-tight mb-4">
                  {displayText}
                </h2>
                {definition && (
                  <p className="text-sm text-gray-500 mb-6 italic">{definition}</p>
                )}

                {currentItemRecordings.length > 0 && (
                  <div className="w-full mb-4">
                    <p className="text-xs text-gray-500 mb-2">
                      Enregistrements: {currentItemRecordings.length}/{MAX_RECORDINGS_PER_ITEM}
                    </p>
                    <div className="space-y-2">
                      {currentItemRecordings.map((rec, idx) => (
                        <div key={rec.id} className="flex items-center gap-2 bg-green-50 p-2 rounded-lg border border-green-200">
                          <span className="text-xs font-bold text-green-600">#{idx + 1}</span>
                          <audio src={rec.audioUrl} controls className="h-8 flex-1" preload="auto" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {audioUrl && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="flex items-center gap-3 bg-blue-50 p-3 rounded-2xl border border-blue-200 w-full"
                  >
                    <span className="text-xs font-bold text-blue-600">Nouveau:</span>
                    <audio src={audioUrl} controls className="h-8 flex-1" preload="auto" />
                    <button
                      onClick={() => {
                        if (audioUrl) URL.revokeObjectURL(audioUrl);
                        setAudioUrl(null);
                        setAudioBlob(null);
                      }}
                      className="text-red-400 hover:text-red-600"
                    >
                      <i className="fas fa-times-circle"></i>
                    </button>
                  </motion.div>
                )}

                {audioUrl && (
                  <button
                    onClick={submitCurrentRecording}
                    className="mt-4 px-6 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-full transition-all"
                  >
                    <i className="fas fa-save mr-2"></i>
                    Enregistrer cet audio
                  </button>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex justify-center gap-4 mb-6">
            <button
              onClick={handlePrevious}
              disabled={currentIdx === 0}
              className="px-6 py-3 bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-400 text-gray-700 font-semibold rounded-full transition-all"
            >
              <i className="fas fa-arrow-left mr-2"></i>
              Précédent
            </button>
            <button
              onClick={handleNext}
              disabled={currentIdx >= currentItems.length - 1}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 disabled:text-gray-500 text-white font-semibold rounded-full transition-all"
            >
              Suivant
              <i className="fas fa-arrow-right ml-2"></i>
            </button>
          </div>

          <div className="flex flex-col items-center gap-6">
            <button
              onMouseDown={startRecording}
              onMouseUp={stopRecording}
              onTouchStart={startRecording}
              onTouchEnd={stopRecording}
              disabled={!canAddMoreRecordings}
              className={`w-24 h-24 rounded-full flex items-center justify-center transition-all shadow-2xl ${
                isRecording
                  ? 'bg-red-500 recording-pulse text-white scale-110'
                  : canAddMoreRecordings
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white hover:scale-105'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              <i className="fas fa-microphone text-4xl"></i>
            </button>

            <div className="text-center">
              {!canAddMoreRecordings ? (
                <p className="text-red-500 text-sm font-bold">
                  Maximum {MAX_RECORDINGS_PER_ITEM} enregistrements atteint
                </p>
              ) : (
                <>
                  <p className="text-gray-400 text-sm font-medium">
                    {isRecording ? "Enregistrement..." : "Maintenez pour enregistrer"}
                  </p>
                  {audioUrl && (
                    <p className="text-indigo-500 text-xs font-bold mt-2">
                      Cliquez "Enregistrer cet audio" pour sauvegarder
                    </p>
                  )}
                  <p className="text-gray-400 text-xs mt-1">
                    Glissez ← pour suivant, → pour précédent
                  </p>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Recorder;
