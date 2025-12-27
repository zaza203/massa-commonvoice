
import React, { useState } from 'react';
import { Recording } from '../types';

interface VoiceValidatorProps {
  recordings: Recording[];
}

const VoiceValidator: React.FC<VoiceValidatorProps> = ({ recordings }) => {
  const [index, setIndex] = useState(0);

  const handleVote = (vote: 'up' | 'down') => {
    if (index < recordings.length - 1) {
      setIndex(prev => prev + 1);
    } else {
      alert("C'est tout pour le moment ! Merci de votre aide.");
    }
  };

  if (recordings.length === 0) {
    return (
      <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
        <i className="fas fa-headphones text-4xl text-gray-300 mb-4"></i>
        <h3 className="text-xl font-medium text-gray-600">Aucun enregistrement à valider</h3>
        <p className="text-gray-400 mt-2">Commencez par enregistrer quelques phrases !</p>
      </div>
    );
  }

  const current = recordings[index];

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center mb-8">
        <div className="flex justify-between items-center mb-6">
          <span className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-bold uppercase tracking-wide">
            {current.dialect}
          </span>
          <span className="text-gray-400 text-xs">{new Date(current.timestamp).toLocaleDateString()}</span>
        </div>
        
        <h2 className="text-2xl font-bold text-gray-800 mb-8 leading-relaxed">
          "{current.sentenceText}"
        </h2>

        <div className="flex justify-center mb-8">
          <audio src={current.audioUrl} controls className="w-full max-w-md" />
        </div>

        <div className="flex justify-center gap-8">
          <button 
            onClick={() => handleVote('down')}
            className="w-16 h-16 rounded-full border-2 border-red-200 text-red-500 hover:bg-red-50 transition-all flex items-center justify-center"
          >
            <i className="fas fa-times text-2xl"></i>
          </button>
          <button 
            onClick={() => handleVote('up')}
            className="w-16 h-16 rounded-full border-2 border-green-200 text-green-500 hover:bg-green-50 transition-all flex items-center justify-center"
          >
            <i className="fas fa-check text-2xl"></i>
          </button>
        </div>
        
        <p className="mt-8 text-sm text-gray-500">L'audio correspond-il fidèlement au texte ci-dessus ?</p>
      </div>
    </div>
  );
};

export default VoiceValidator;
