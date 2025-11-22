import React, { useState, useEffect, useRef } from 'react';
import { AppState, ResearchResult, GroundingSource, ResearchPlan } from './types';
import { searchAcademicPapers, generateReviewArticleStream, generateResearchPlan } from './services/geminiService';
import { SearchIcon, BookIcon, ChevronLeftIcon, FileTextIcon, SparklesIcon, MoonIcon, SunIcon, DownloadIcon, ChatBubbleIcon } from './components/Icons';
import MarkdownRenderer from './components/MarkdownRenderer';
import LoadingState from './components/LoadingState';
import SourceCurator from './components/SourceCurator';
import PlanningStep from './components/PlanningStep';
import ResearchChat from './components/ResearchChat';
import InstallGuide from './components/InstallGuide';

function App() {
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [query, setQuery] = useState('');
  
  const [researchPlan, setResearchPlan] = useState<ResearchPlan | null>(null);
  const [researchData, setResearchData] = useState<ResearchResult | null>(null);
  
  const [articleMarkdown, setArticleMarkdown] = useState<string>('');
  const [currentStatus, setCurrentStatus] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDark, setIsDark] = useState(false);
  
  // Install App Prompt
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [showInstallButton, setShowInstallButton] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  
  // View Tab for Completed State (Article vs Chat)
  const [activeTab, setActiveTab] = useState<'article' | 'chat'>('article');
  
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // PWA Install Logic
  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
      setShowInstallButton(true);
    };
    window.addEventListener('beforeinstallprompt', handler);

    // Even if prompt doesn't fire (iOS), we show the button to trigger the guide
    if (!window.matchMedia('(display-mode: standalone)').matches) {
       setShowInstallButton(true);
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = () => {
    if (installPrompt) {
      installPrompt.prompt();
      installPrompt.userChoice.then((choiceResult: any) => {
        if (choiceResult.outcome === 'accepted') {
          setShowInstallButton(false);
        }
        setInstallPrompt(null);
      });
    } else {
      // Fallback for iOS or if prompt unavailable
      setShowInstallGuide(true);
    }
  };

  useEffect(() => {
    if (state === AppState.WRITING && bottomRef.current && activeTab === 'article') {
       // Only auto-scroll if we are not excessively far up? 
       // For now, auto-scroll is good for "streaming" feel
       bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [articleMarkdown, state, activeTab]);

  // 1. Start -> Plan
  const handleTopicSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setState(AppState.PLANNING);
    try {
      const plan = await generateResearchPlan(query);
      setResearchPlan(plan);
    } catch (err) {
      setState(AppState.ERROR);
      setErrorMsg("Failed to create research plan.");
    }
  };

  // 2. Approve Plan -> Search
  const handleApprovePlan = async () => {
    if (!researchPlan) return;
    setState(AppState.SEARCHING);
    try {
      const data = await searchAcademicPapers(researchPlan);
      setResearchData(data);
      setState(AppState.CURATING);
    } catch (err) {
      setState(AppState.ERROR);
      setErrorMsg("Error fetching academic sources. Please try a broader topic.");
    }
  };

  // 3. Curate -> Write
  const handleStartWriting = async () => {
    if (!researchData || !researchPlan) return;
    
    setState(AppState.WRITING);
    setArticleMarkdown('');
    setCurrentStatus('Architect Agent is structuring the article...');

    try {
      const stream = generateReviewArticleStream(query, researchData, researchPlan);
      
      let fullText = "";
      for await (const chunk of stream) {
         if (chunk.trim().startsWith('> **')) {
            setCurrentStatus(chunk.replace(/>/g, '').replace(/\*\*/g, '').trim());
         } else {
            fullText += chunk;
            setArticleMarkdown(fullText);
         }
      }
      
      setState(AppState.COMPLETED);
      setCurrentStatus('Completed');
    } catch (err) {
      setState(AppState.ERROR);
      setErrorMsg("Error generating the review article.");
    }
  };

  const updateSources = (newSources: GroundingSource[]) => {
    if (researchData) {
      setResearchData({ ...researchData, sources: newSources });
    }
  };

  const handleExport = () => {
    const blob = new Blob([articleMarkdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${query.replace(/\s+/g, '_')}_Review.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const resetApp = () => {
    setState(AppState.IDLE);
    setQuery('');
    setResearchData(null);
    setResearchPlan(null);
    setArticleMarkdown('');
    setCurrentStatus('');
    setErrorMsg(null);
    setActiveTab('article');
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 font-sans pb-20 transition-colors duration-300">
      
      {showInstallGuide && <InstallGuide onClose={() => setShowInstallGuide(false)} />}

      {/* Header */}
      <header className="bg-white dark:bg-slate-800/80 backdrop-blur-md shadow-sm border-b border-slate-200 dark:border-slate-700 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={resetApp}>
            <div className="bg-gradient-to-br from-primary-600 to-primary-700 p-2 rounded-lg shadow-md shadow-primary-600/20">
              <BookIcon className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">Scholar<span className="text-primary-600 dark:text-primary-400">AI</span></h1>
          </div>
          
          <div className="flex items-center gap-3">
             {showInstallButton && (
               <button onClick={handleInstallClick} className="hidden md:flex px-3 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-full text-xs font-bold transition-colors items-center gap-1">
                  Install App
               </button>
             )}

             <button onClick={() => setIsDark(!isDark)} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-slate-600 dark:text-slate-400">
               {isDark ? <SunIcon className="w-5 h-5" /> : <MoonIcon className="w-5 h-5" />}
             </button>
             
             {state !== AppState.IDLE && (
                <button onClick={resetApp} className="text-sm text-slate-500 dark:text-slate-400 hover:text-primary-600 transition-colors flex items-center gap-1 font-medium">
                  New Search <SearchIcon className="w-4 h-4" />
                </button>
             )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        
        {/* IDLE STATE */}
        {state === AppState.IDLE && (
          <div className="flex flex-col items-center justify-center min-h-[70vh] animate-fade-in-up">
            <div className="w-full max-w-3xl">
              <div className="text-center mb-10">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 mb-6">
                   <SparklesIcon className="w-8 h-8" />
                </div>
                <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white mb-4 tracking-tight">Advanced Research Agent</h2>
                <p className="text-slate-500 dark:text-slate-400 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed">Autonomous planning, deep multi-hop search, and systematic review writing.</p>
              </div>
              
              <form onSubmit={handleTopicSubmit} className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-primary-500 to-purple-600 rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
                <div className="relative bg-white dark:bg-slate-800 rounded-xl p-2 shadow-2xl border border-slate-100 dark:border-slate-700 flex items-center">
                   <div className="pl-4 text-slate-400">
                      <SearchIcon className="w-6 h-6" />
                   </div>
                   <input
                     type="text"
                     value={query}
                     onChange={(e) => setQuery(e.target.value)}
                     placeholder="What do you want to research today? (e.g. 'CRISPR applications')"
                     className="w-full p-4 text-lg bg-transparent border-none focus:ring-0 outline-none text-slate-900 dark:text-white placeholder:text-slate-400 font-medium"
                   />
                   <button 
                     type="submit"
                     disabled={!query.trim()}
                     className="bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 px-6 rounded-lg transition-all shadow-md flex items-center gap-2 whitespace-nowrap"
                   >
                     Start Research
                   </button>
                </div>
                {/* Quick hints */}
                <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                   <span>Try:</span>
                   <button type="button" onClick={() => setQuery('Impact of AI on Education')} className="hover:text-primary-600 dark:hover:text-primary-400 underline decoration-dotted">AI in Education</button>
                   <button type="button" onClick={() => setQuery('Quantum Computing Advances')} className="hover:text-primary-600 dark:hover:text-primary-400 underline decoration-dotted">Quantum Computing</button>
                   <button type="button" onClick={() => setQuery('Sustainable Urban Planning')} className="hover:text-primary-600 dark:hover:text-primary-400 underline decoration-dotted">Urban Planning</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* PLANNING STATE */}
        {state === AppState.PLANNING && (
           researchPlan ? (
             <PlanningStep 
               plan={researchPlan} 
               onApprove={handleApprovePlan} 
               onRetry={handleTopicSubmit} 
             />
           ) : (
             <LoadingState message="Architect Agent is devising a strategy..." subMessage="Analyzing scope, target audience, and key research questions..." />
           )
        )}

        {/* SEARCHING STATE */}
        {state === AppState.SEARCHING && (
           <LoadingState 
             message="Executing Research Plan..." 
             subMessage="Scanning academic databases for specific angles defined in the plan..." 
           />
        )}

        {/* CURATION STATE */}
        {state === AppState.CURATING && researchData && (
           <SourceCurator 
             sources={researchData.sources} 
             onUpdateSources={updateSources} 
             onProceed={handleStartWriting} 
           />
        )}

        {/* WRITING / COMPLETED STATES */}
        {(state === AppState.WRITING || state === AppState.COMPLETED) && researchData && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
            
            {/* Sidebar (Left) */}
            <div className="lg:col-span-3 space-y-6 order-2 lg:order-1">
              <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 sticky top-24 max-h-[calc(100vh-8rem)] overflow-hidden flex flex-col">
                <h3 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <BookIcon className="w-4 h-4" />
                  Selected Sources
                </h3>
                <div className="space-y-2 overflow-y-auto article-scroll pr-2 flex-1">
                  {researchData.sources.filter(s => s.selected).map((source, idx) => (
                    <a 
                      key={idx} 
                      href={source.uri === '#local-file' ? undefined : source.uri} 
                      target={source.uri === '#local-file' ? undefined : "_blank"}
                      rel="noopener noreferrer"
                      className="block p-3 bg-slate-50 dark:bg-slate-900/30 hover:bg-white dark:hover:bg-slate-700 border border-slate-100 dark:border-slate-700 rounded-lg transition-all group"
                    >
                      <div className={`text-[10px] font-bold mb-1 uppercase ${source.type === 'file' ? 'text-purple-500' : 'text-primary-500'}`}>
                        {source.type === 'file' ? 'PDF FILE' : 'WEB SOURCE'}
                      </div>
                      <div className="text-xs font-medium text-slate-700 dark:text-slate-300 leading-snug group-hover:text-primary-600 transition-colors line-clamp-2 font-sans">
                        {source.title}
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Main Content Area (Center) */}
            <div className="lg:col-span-9 order-1 lg:order-2">
              
              {/* Tabs */}
              {state === AppState.COMPLETED && (
                <div className="flex gap-3 mb-6">
                  <button 
                    onClick={() => setActiveTab('article')}
                    className={`px-5 py-2.5 rounded-lg font-semibold text-sm transition-all flex items-center gap-2 ${activeTab === 'article' ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-lg' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'}`}
                  >
                    <FileTextIcon className="w-4 h-4" /> Read Article
                  </button>
                  <button 
                    onClick={() => setActiveTab('chat')}
                    className={`px-5 py-2.5 rounded-lg font-semibold text-sm transition-all flex items-center gap-2 ${activeTab === 'chat' ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/20' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'}`}
                  >
                    <ChatBubbleIcon className="w-4 h-4" /> Ask the Data
                  </button>
                </div>
              )}

              {activeTab === 'article' ? (
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl shadow-slate-200/50 dark:shadow-black/50 border border-slate-200 dark:border-slate-700 overflow-hidden min-h-[800px]">
                   
                   {/* Article Status Banner */}
                   {state === AppState.WRITING && (
                      <div className="bg-primary-50 dark:bg-primary-900/20 border-b border-primary-100 dark:border-primary-900/50 px-8 py-3 flex items-center gap-3 text-primary-700 dark:text-primary-300 text-sm font-mono sticky top-0 bg-opacity-95 backdrop-blur-sm">
                          <span className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full"></span>
                          {currentStatus || "Writing..."}
                      </div>
                   )}

                   {/* Title Page Area */}
                   <div className="px-8 md:px-16 pt-16 pb-8 border-b border-slate-100 dark:border-slate-700 bg-gradient-to-b from-white to-slate-50/50 dark:from-slate-800 dark:to-slate-800/50">
                      <div className="flex flex-col gap-4">
                         <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-slate-400 uppercase">
                            <span>Research Review</span>
                            <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                            <span>{new Date().toLocaleDateString()}</span>
                         </div>
                         <h1 className="text-4xl md:text-6xl font-serif font-black text-slate-900 dark:text-white leading-[1.1] tracking-tight">
                            {query}
                         </h1>
                         <div className="mt-4 flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center">
                               <BookIcon className="w-5 h-5 text-slate-500" />
                            </div>
                            <div>
                               <div className="text-sm font-bold text-slate-900 dark:text-white">ScholarAI Agent</div>
                               <div className="text-xs text-slate-500">Automated Systematic Review</div>
                            </div>
                         </div>
                      </div>
                   </div>
                   
                   {/* Markdown Content Body */}
                   <div className="px-8 md:px-16 py-12">
                      <article className="prose prose-slate dark:prose-invert max-w-none prose-lg prose-headings:font-serif prose-p:font-serif prose-blockquote:font-serif">
                         <MarkdownRenderer content={articleMarkdown} />
                      </article>
                      <div ref={bottomRef} className="h-20" />
                   </div>

                   {/* Toolbar Footer */}
                   {state === AppState.COMPLETED && (
                     <div className="bg-white dark:bg-slate-800 p-6 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center sticky bottom-0 z-10 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                        <div className="flex gap-3">
                          <button onClick={handleExport} className="px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors text-sm font-bold flex items-center gap-2">
                             <DownloadIcon className="w-4 h-4" /> Download MD
                          </button>
                          <button onClick={() => window.print()} className="hidden md:block px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors text-sm font-bold">
                             Print / Save PDF
                          </button>
                        </div>
                        <button onClick={resetApp} className="px-5 py-2 bg-slate-900 dark:bg-slate-200 text-white dark:text-slate-900 rounded-lg hover:opacity-90 transition-colors text-sm font-bold flex items-center gap-2">
                           <ChevronLeftIcon className="w-4 h-4" /> New Topic
                        </button>
                     </div>
                   )}
                </div>
              ) : (
                /* CHAT TAB */
                <ResearchChat researchData={researchData} />
              )}
            </div>

          </div>
        )}

        {/* ERROR STATE */}
        {state === AppState.ERROR && (
           <div className="flex flex-col items-center justify-center py-24 text-center animate-fade-in">
             <div className="w-16 h-16 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-full flex items-center justify-center mb-4 border border-red-100 dark:border-red-900">
               <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8">
                 <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
               </svg>
             </div>
             <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Research Interrupted</h3>
             <p className="text-slate-500 dark:text-slate-400 mb-8 max-w-md">{errorMsg}</p>
             <button onClick={resetApp} className="px-6 py-2.5 bg-slate-800 dark:bg-slate-700 text-white rounded-lg hover:bg-slate-700 dark:hover:bg-slate-600 transition-colors font-medium shadow-lg">
               Return Home
             </button>
           </div>
        )}

      </main>
    </div>
  );
}

export default App;