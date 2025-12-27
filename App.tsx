
import React, { useState, useEffect } from 'react';
import { Recording } from './types';
import Recorder from './components/Recorder';

const App: React.FC = () => {
  const [recordings, setRecordings] = useState<Recording[]>([]);

  // Local storage persistence
  useEffect(() => {
    const saved = localStorage.getItem('dialect_voice_data');
    if (saved) {
      try {
        setRecordings(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load saved recordings", e);
      }
    }
  }, []);

  const saveRecording = (recording: Recording) => {
    const updated = [...recordings, recording];
    setRecordings(updated);
    localStorage.setItem('dialect_voice_data', JSON.stringify(updated));
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Simple Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-indigo-600 to-purple-600 w-10 h-10 rounded-xl flex items-center justify-center shadow-md">
                <i className="fas fa-microphone text-white text-lg"></i>
              </div>
              <div>
                <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                  Français → Massa
                </h1>
                <p className="text-xs text-gray-500">Plateforme d'enregistrement audio</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-xs text-gray-400 font-medium">Enregistrements</p>
                <p className="text-lg font-bold text-indigo-600">{recordings.length}</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow py-10 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-extrabold text-gray-900 mb-4 tracking-tight">
              Enregistrez des phrases en Massa
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Lisez les phrases en français et enregistrez-les en langue Massa pour créer un dataset de formation vocale.
            </p>
          </div>
          <Recorder onSave={saveRecording} />
        </div>
      </main>

      <footer className="bg-white border-t border-gray-200 py-6 text-center text-gray-500 text-sm">
        <div className="max-w-7xl mx-auto px-4">
          <p>© 2025 Français-Massa Voice Dataset. Propulsé par Supabase.</p>
        </div>
      </footer>
    </div>
  );
};

export default App;
