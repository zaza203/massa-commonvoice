
import React from 'react';
import { Recording } from '../types';

interface DashboardProps {
  recordings: Recording[];
}

const Dashboard: React.FC<DashboardProps> = ({ recordings }) => {
  const totalDurationSeconds = recordings.length * 3.5; // Estimated avg
  
  const dialectCounts = recordings.reduce((acc, curr) => {
    acc[curr.dialect] = (acc[curr.dialect] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const exportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(recordings, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "dialect_dataset.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-gray-500 text-sm font-medium mb-1">Total Enregistrements</p>
          <p className="text-3xl font-bold text-indigo-600">{recordings.length}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-gray-500 text-sm font-medium mb-1">Heures Collectées</p>
          <p className="text-3xl font-bold text-indigo-600">{(totalDurationSeconds / 3600).toFixed(2)}h</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-gray-500 text-sm font-medium mb-1">Dialectes Représentés</p>
          <p className="text-3xl font-bold text-indigo-600">{Object.keys(dialectCounts).length}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-8">
        <div className="p-6 border-b border-gray-50 flex justify-between items-center">
          <h3 className="font-bold text-gray-800">Répartition par Dialecte</h3>
          <button 
            onClick={exportData}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-all flex items-center gap-2"
          >
            <i className="fas fa-download"></i> Exporter Dataset
          </button>
        </div>
        <div className="p-6">
          {Object.keys(dialectCounts).length > 0 ? (
            <div className="space-y-4">
              {Object.entries(dialectCounts).map(([name, count]) => (
                <div key={name}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-gray-700">{name}</span>
                    <span className="text-gray-500">{count} phrases</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div 
                      className="bg-indigo-500 h-2 rounded-full" 
                      // Fixed arithmetic operation error by explicitly casting count to number and adding a safety check for recordings.length
                      style={{ width: `${((count as number) / (recordings.length || 1)) * 100}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-400 py-10">Aucune donnée à afficher pour le moment.</p>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50">
          <h3 className="font-bold text-gray-800">Dernières Contributions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-gray-400 text-xs uppercase tracking-wider border-b border-gray-50">
                <th className="px-6 py-4 font-medium">Phrase</th>
                <th className="px-6 py-4 font-medium">Dialecte</th>
                <th className="px-6 py-4 font-medium">Date</th>
                <th className="px-6 py-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {recordings.slice(-5).reverse().map((rec) => (
                <tr key={rec.id} className="text-sm">
                  <td className="px-6 py-4 font-medium text-gray-800 max-w-xs truncate">{rec.sentenceText}</td>
                  <td className="px-6 py-4 text-gray-500">{rec.dialect}</td>
                  <td className="px-6 py-4 text-gray-400">{new Date(rec.timestamp).toLocaleDateString()}</td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-indigo-600 hover:text-indigo-800">
                      <i className="fas fa-play"></i>
                    </button>
                  </td>
                </tr>
              ))}
              {recordings.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-gray-400">Aucun enregistrement récent.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
