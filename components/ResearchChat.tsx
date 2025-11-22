import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, ResearchResult } from '../types';
import { chatWithSources } from '../services/geminiService';
import { SendIcon, UserIcon, SparklesIcon, ChatBubbleIcon } from './Icons';
import MarkdownRenderer from './MarkdownRenderer';

interface Props {
  researchData: ResearchResult;
}

const ResearchChat: React.FC<Props> = ({ researchData }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: 'I have analyzed all the sources provided. Ask me specific questions about the data, methodologies, or findings.', timestamp: Date.now() }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg: ChatMessage = { role: 'user', text: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      // Temporary placeholder for streaming response
      setMessages(prev => [...prev, { role: 'model', text: '', timestamp: Date.now() }]);
      
      const stream = chatWithSources(userMsg.text, messages, researchData);
      
      let fullResponse = "";
      for await (const chunk of stream) {
         fullResponse += chunk;
         setMessages(prev => {
            const newArr = [...prev];
            newArr[newArr.length - 1].text = fullResponse;
            return newArr;
         });
      }
    } catch (err) {
      setMessages(prev => [...prev, { role: 'model', text: "Sorry, I encountered an error reading the sources.", timestamp: Date.now() }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[800px] bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 flex items-center gap-3">
         <div className="bg-purple-100 dark:bg-purple-900/30 p-2 rounded-lg">
            <ChatBubbleIcon className="w-5 h-5 text-purple-600 dark:text-purple-400" />
         </div>
         <div>
            <h3 className="font-bold text-slate-800 dark:text-white">Chat with Sources</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Ask questions based on the {researchData.sources.length} gathered documents</p>
         </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50 dark:bg-slate-900/20" ref={scrollRef}>
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
             <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center ${msg.role === 'user' ? 'bg-slate-200 dark:bg-slate-700' : 'bg-purple-100 dark:bg-purple-900/30'}`}>
                {msg.role === 'user' ? <UserIcon className="w-4 h-4 text-slate-600" /> : <SparklesIcon className="w-4 h-4 text-purple-600" />}
             </div>
             <div className={`max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed shadow-sm ${
                msg.role === 'user' 
                ? 'bg-slate-800 text-white dark:bg-slate-700 rounded-tr-none' 
                : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-100 dark:border-slate-700 rounded-tl-none'
             }`}>
                {msg.role === 'model' ? <MarkdownRenderer content={msg.text} /> : msg.text}
             </div>
          </div>
        ))}
        {loading && (
           <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center animate-pulse">
                 <SparklesIcon className="w-4 h-4 text-purple-600" />
              </div>
              <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl rounded-tl-none shadow-sm border border-slate-100 dark:border-slate-700">
                 <div className="flex gap-1">
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-75"></div>
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-150"></div>
                 </div>
              </div>
           </div>
        )}
      </div>

      {/* Input */}
      <div className="p-4 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700">
        <form onSubmit={handleSend} className="relative">
           <input 
             type="text" 
             value={input}
             onChange={(e) => setInput(e.target.value)}
             placeholder="Ask a specific question about the data..."
             className="w-full pl-4 pr-12 py-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none transition-all dark:text-white"
           />
           <button 
             type="submit" 
             disabled={!input.trim() || loading}
             className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-colors"
           >
             <SendIcon className="w-4 h-4" />
           </button>
        </form>
      </div>
    </div>
  );
};

export default ResearchChat;