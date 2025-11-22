import React from 'react';

interface Props {
  onClose: () => void;
}

const InstallGuide: React.FC<Props> = ({ onClose }) => {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 relative">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>

        <div className="text-center mb-6">
           <div className="w-16 h-16 bg-primary-100 dark:bg-primary-900/30 text-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-8 h-8">
                 <path d="M12 2v6" />
                 <path d="m15 5-3-3-3 3" />
                 <rect width="14" height="14" x="5" y="8" rx="2" />
              </svg>
           </div>
           <h3 className="text-xl font-bold text-slate-900 dark:text-white">Install App</h3>
           <p className="text-slate-500 dark:text-slate-400 text-sm mt-2">Add to your home screen for the best experience.</p>
        </div>

        <div className="space-y-4">
           {isIOS ? (
             <>
               <div className="flex items-center gap-4 text-left p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl">
                  <span className="text-2xl font-mono font-bold text-slate-400">1</span>
                  <div className="text-sm text-slate-700 dark:text-slate-300">Tap the <strong>Share</strong> button <span className="inline-block align-middle"><svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" x2="12" y1="2" y2="15"/></svg></span> on the toolbar.</div>
               </div>
               <div className="flex items-center gap-4 text-left p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl">
                  <span className="text-2xl font-mono font-bold text-slate-400">2</span>
                  <div className="text-sm text-slate-700 dark:text-slate-300">Select <strong>Add to Home Screen</strong> from the menu.</div>
               </div>
             </>
           ) : (
             <>
               <div className="flex items-center gap-4 text-left p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl">
                  <span className="text-2xl font-mono font-bold text-slate-400">1</span>
                  <div className="text-sm text-slate-700 dark:text-slate-300">Tap the <strong>Menu</strong> icon (3 dots) in your browser.</div>
               </div>
               <div className="flex items-center gap-4 text-left p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl">
                  <span className="text-2xl font-mono font-bold text-slate-400">2</span>
                  <div className="text-sm text-slate-700 dark:text-slate-300">Tap <strong>Install App</strong> or <strong>Add to Home Screen</strong>.</div>
               </div>
             </>
           )}
        </div>
      </div>
    </div>
  );
};

export default InstallGuide;