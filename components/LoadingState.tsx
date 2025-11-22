import React from 'react';
import { SparklesIcon } from './Icons';

interface Props {
  message: string;
  subMessage?: string;
}

const LoadingState: React.FC<Props> = ({ message, subMessage }) => {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
      <div className="relative w-20 h-20 mb-6">
        <div className="absolute inset-0 bg-primary-100 rounded-full animate-ping opacity-75"></div>
        <div className="relative flex items-center justify-center w-20 h-20 bg-white border-2 border-primary-200 rounded-full shadow-sm">
           <SparklesIcon className="w-8 h-8 text-primary-500 animate-pulse" />
        </div>
      </div>
      <h3 className="text-2xl font-bold text-slate-800 mb-2">{message}</h3>
      {subMessage && <p className="text-slate-500 max-w-md">{subMessage}</p>}
    </div>
  );
};

export default LoadingState;