import React, { useRef, useState } from 'react';
import { GroundingSource } from '../types';
import { CheckCircleIcon, TrashIcon, UploadIcon, FileTextIcon, ExternalLinkIcon } from './Icons';
import { extractPdfText } from '../services/geminiService';

interface Props {
  sources: GroundingSource[];
  onUpdateSources: (sources: GroundingSource[]) => void;
  onProceed: () => void;
}

const SourceCurator: React.FC<Props> = ({ sources, onUpdateSources, onProceed }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const toggleSource = (id: string) => {
    const updated = sources.map(s => s.id === id ? { ...s, selected: !s.selected } : s);
    onUpdateSources(updated);
  };

  const removeSource = (id: string) => {
    const updated = sources.filter(s => s.id !== id);
    onUpdateSources(updated);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setUploading(true);
      try {
        const text = await extractPdfText(file);
        const newSource: GroundingSource = {
          id: `file-${Date.now()}`,
          title: file.name,
          uri: '#local-file',
          domain: 'PDF Upload',
          type: 'file',
          selected: true,
          content: text
        };
        onUpdateSources([newSource, ...sources]);
      } catch (err) {
        alert("Failed to read PDF. Please ensure it is a valid text-based PDF.");
      } finally {
        setUploading(false);
      }
    }
  };

  const selectedCount = sources.filter(s => s.selected).length;

  return (
    <div className="max-w-4xl mx-auto px-4 animate-fade-in py-10">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-3">Curate Your Sources</h2>
        <p className="text-slate-500 dark:text-slate-400">Review the gathered material or upload your own PDFs before we begin writing.</p>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden mb-8">
        <div className="p-6 border-b border-slate-100 dark:border-slate-700 flex flex-col md:flex-row justify-between items-center gap-4">
           <div className="font-semibold text-slate-700 dark:text-slate-200">
             {selectedCount} Selected / {sources.length} Total
           </div>
           <div className="flex gap-3">
              <input 
                type="file" 
                accept=".pdf" 
                className="hidden" 
                ref={fileInputRef}
                onChange={handleFileUpload}
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg text-sm font-medium transition-colors"
              >
                {uploading ? 'Reading PDF...' : <><UploadIcon className="w-4 h-4" /> Upload PDF</>}
              </button>
           </div>
        </div>

        <div className="max-h-[500px] overflow-y-auto p-2 space-y-2 bg-slate-50 dark:bg-slate-900/50">
          {sources.map((source) => (
            <div 
              key={source.id} 
              className={`p-4 rounded-xl border transition-all flex items-start gap-4 group ${source.selected ? 'bg-white dark:bg-slate-800 border-primary-200 dark:border-primary-900 shadow-sm' : 'bg-slate-100 dark:bg-slate-900/30 border-transparent opacity-60'}`}
            >
              <button 
                onClick={() => toggleSource(source.id)}
                className={`mt-1 w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${source.selected ? 'bg-primary-600 border-primary-600 text-white' : 'border-slate-300 dark:border-slate-600 hover:border-primary-500'}`}
              >
                {source.selected && <CheckCircleIcon className="w-3.5 h-3.5" />}
              </button>

              <div className="flex-1">
                 <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs font-bold uppercase tracking-wider ${source.type === 'file' ? 'text-purple-600' : 'text-blue-600'}`}>
                      {source.type === 'file' ? 'PDF Upload' : source.domain}
                    </span>
                 </div>
                 <h4 className="font-medium text-slate-800 dark:text-slate-200 text-sm md:text-base leading-snug mb-1">{source.title}</h4>
                 {source.uri && source.uri !== '#local-file' && (
                   <a href={source.uri} target="_blank" rel="noreferrer" className="text-xs text-slate-400 hover:text-primary-500 flex items-center gap-1 w-fit">
                     {source.uri} <ExternalLinkIcon className="w-3 h-3" />
                   </a>
                 )}
              </div>

              <button onClick={() => removeSource(source.id)} className="text-slate-300 hover:text-red-500 dark:text-slate-600 dark:hover:text-red-400 transition-colors p-2">
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          ))}
          {sources.length === 0 && (
            <div className="text-center py-10 text-slate-400">
              No sources found. Try uploading a PDF.
            </div>
          )}
        </div>
      </div>

      <button 
        onClick={onProceed}
        disabled={selectedCount === 0}
        className="w-full py-4 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-lg shadow-primary-600/20 transition-all text-lg flex items-center justify-center gap-2"
      >
        <FileTextIcon className="w-5 h-5" /> Generate Review Article ({selectedCount} Sources)
      </button>
    </div>
  );
};

export default SourceCurator;