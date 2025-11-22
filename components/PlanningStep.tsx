import React from 'react';
import { ResearchPlan } from '../types';
import { BeakerIcon, CheckCircleIcon, RefreshIcon } from './Icons';

interface Props {
  plan: ResearchPlan;
  onApprove: () => void;
  onRetry: () => void;
}

const PlanningStep: React.FC<Props> = ({ plan, onApprove, onRetry }) => {
  return (
    <div className="max-w-4xl mx-auto animate-fade-in py-8 px-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="bg-gradient-to-r from-primary-600 to-primary-800 p-8 text-white">
           <div className="flex items-center gap-3 mb-4">
             <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
                <BeakerIcon className="w-6 h-6 text-white" />
             </div>
             <h2 className="text-2xl font-bold">Research Strategy</h2>
           </div>
           <p className="text-primary-100 text-lg">
             The Architect Agent has analyzed your topic and proposed this strategy.
           </p>
        </div>

        <div className="p-8 space-y-8">
          
          {/* Audience & Goals */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="bg-slate-50 dark:bg-slate-900/50 p-5 rounded-xl border border-slate-100 dark:border-slate-700">
                <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Target Audience</h3>
                <p className="text-slate-900 dark:text-white font-semibold">{plan.targetAudience}</p>
             </div>
             <div className="bg-slate-50 dark:bg-slate-900/50 p-5 rounded-xl border border-slate-100 dark:border-slate-700">
                <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Topic Scope</h3>
                <p className="text-slate-900 dark:text-white font-semibold">{plan.topic}</p>
             </div>
          </div>

          {/* Key Questions */}
          <div>
             <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-4">Key Questions to Answer</h3>
             <ul className="space-y-3">
                {plan.keyQuestions.map((q, i) => (
                   <li key={i} className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 flex items-center justify-center text-xs font-bold mt-0.5">{i+1}</span>
                      <span className="text-slate-700 dark:text-slate-300">{q}</span>
                   </li>
                ))}
             </ul>
          </div>

          {/* Search Angles */}
          <div>
             <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-4">Planned Search Angles</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {plan.searchQueries.map((q, i) => (
                   <div key={i} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/30 px-3 py-2 rounded-lg border border-slate-100 dark:border-slate-700">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                      {q}
                   </div>
                ))}
             </div>
          </div>

        </div>

        {/* Actions */}
        <div className="p-6 bg-slate-50 dark:bg-slate-900/30 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center">
           <button 
             onClick={onRetry}
             className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 font-medium flex items-center gap-2 px-4 py-2"
           >
             <RefreshIcon className="w-4 h-4" /> Generate New Plan
           </button>
           <button 
             onClick={onApprove}
             className="bg-primary-600 hover:bg-primary-700 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-primary-600/20 flex items-center gap-2 transition-all transform hover:scale-105"
           >
             <CheckCircleIcon className="w-5 h-5" /> Approve & Start Search
           </button>
        </div>
      </div>
    </div>
  );
};

export default PlanningStep;