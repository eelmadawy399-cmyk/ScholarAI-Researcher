import React, { useEffect, useRef } from 'react';
import mermaid from 'mermaid';

interface Props {
  content: string;
}

// Initialize mermaid
mermaid.initialize({
  startOnLoad: false,
  theme: 'default',
  securityLevel: 'loose',
  fontFamily: 'Inter',
});

const MarkdownRenderer: React.FC<Props> = ({ content }) => {
  const mermaidRef = useRef<HTMLDivElement>(null);

  // Split content to find mermaid blocks to render them separately
  // Regex splits by ```mermaid ... ``` blocks
  const parts = content.split(/(```mermaid[\s\S]*?```)/g);

  useEffect(() => {
    // Rerender mermaid diagrams when content changes
    if (mermaidRef.current) {
        mermaid.run({
            nodes: mermaidRef.current.querySelectorAll('.mermaid')
        }).catch(e => console.error("Mermaid error", e));
    }
  }, [content]);

  return (
    <div ref={mermaidRef} className="font-serif max-w-none text-slate-800 dark:text-slate-200">
      {parts.map((part, index) => {
        if (part.startsWith('```mermaid')) {
          // Extract code
          const code = part.replace('```mermaid', '').replace('```', '').trim();
          return (
            <div key={index} className="my-8 p-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-center overflow-x-auto shadow-sm">
              <pre className="mermaid bg-transparent">
                {code}
              </pre>
              <div className="hidden text-xs text-center mt-2 text-slate-400 italic">Figure {index + 1}</div>
            </div>
          );
        }
        
        // Use the Enhanced Text Renderer for standard markdown
        return <TextRenderer key={index} content={part} />;
      })}
    </div>
  );
};

// Helper to parse bold text (**bold**)
const parseInline = (text: string) => {
    // Simple parser for bold and italic
    // 1. Bold: **text**
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={index} className="font-bold text-slate-900 dark:text-white">{part.slice(2, -2)}</strong>;
        }
        // 2. Italic: *text* (Basic check, might conflict with lists if not careful, but fine for inline)
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return <em key={index} className="italic text-slate-800 dark:text-slate-200">{part.slice(1, -1)}</em>;
        }
        return part;
    });
};

// Renders a Table
const TableRenderer: React.FC<{ rows: string[] }> = ({ rows }) => {
  if (rows.length < 2) return null;

  // Parse headers
  const headers = rows[0].split('|').filter(c => c.trim()).map(c => c.trim());
  
  // Parse body (Skip row 1 which is usually separator |---|---|)
  const bodyRows = rows.slice(2).map(row => 
    row.split('|').filter(c => c.trim() !== '').map(c => parseInline(c.trim())) 
  );

  return (
    <div className="my-8 overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm">
      <table className="w-full text-left text-sm md:text-base font-serif">
        <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white">
          <tr>
            {headers.map((h, i) => (
              <th key={i} className="px-6 py-4 font-bold whitespace-nowrap bg-slate-100/50 dark:bg-slate-800">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-800">
          {bodyRows.map((row, idx) => (
            <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
              {row.map((cell, cIdx) => (
                <td key={cIdx} className="px-6 py-4 text-slate-700 dark:text-slate-300 align-top leading-relaxed">
                    {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// Main Block Renderer
const TextRenderer: React.FC<{ content: string }> = ({ content }) => {
    const blocks: React.ReactNode[] = [];
    const lines = content.split('\n');
    
    let i = 0;
    while (i < lines.length) {
        const line = lines[i];
        const trimmed = line.trim();

        // 1. CODE BLOCKS (```lang)
        if (trimmed.startsWith('```')) {
            let codeContent = '';
            const lang = trimmed.replace('```', '').trim();
            i++; // skip opening
            while (i < lines.length && !lines[i].trim().startsWith('```')) {
                codeContent += lines[i] + '\n';
                i++;
            }
            blocks.push(
                <div key={`code-${i}`} className="my-8 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm">
                     <div className="bg-slate-100 dark:bg-slate-900 px-4 py-2 text-xs font-mono font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-700 flex justify-between">
                        <span>{lang || 'CODE'}</span>
                        <span className="text-slate-400">RAW</span>
                     </div>
                     <pre className="bg-slate-50 dark:bg-[#0d1117] p-5 overflow-x-auto text-sm font-mono text-slate-800 dark:text-slate-200 leading-normal">
                        <code>{codeContent}</code>
                     </pre>
                </div>
            );
            i++; // skip closing
            continue;
        }

        // 2. TABLES (| Header |)
        if (trimmed.startsWith('|')) {
            const tableRows: string[] = [];
            while (i < lines.length && lines[i].trim().startsWith('|')) {
                tableRows.push(lines[i]);
                i++;
            }
            blocks.push(<TableRenderer key={`table-${i}`} rows={tableRows} />);
            continue;
        }

        // 3. HEADINGS (H1-H4)
        if (trimmed.startsWith('# ')) {
            blocks.push(<h1 key={i} className="text-3xl md:text-4xl font-serif font-black text-slate-900 dark:text-white mt-12 mb-6 leading-tight">{trimmed.substring(2)}</h1>);
            i++; continue;
        }
        if (trimmed.startsWith('## ')) {
            blocks.push(<h2 key={i} className="text-2xl md:text-3xl font-serif font-bold text-slate-800 dark:text-slate-100 mt-10 mb-5 pb-2 border-b border-slate-200 dark:border-slate-700">{trimmed.substring(3)}</h2>);
            i++; continue;
        }
        if (trimmed.startsWith('### ')) {
            blocks.push(<h3 key={i} className="text-xl font-serif font-bold text-primary-700 dark:text-primary-400 mt-8 mb-3">{trimmed.substring(4)}</h3>);
            i++; continue;
        }

        // 4. LISTS
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            blocks.push(
                <div key={i} className="flex items-start gap-3 mb-3 ml-1 text-lg leading-loose text-slate-700 dark:text-slate-300 font-serif">
                    <span className="text-primary-500 mt-3 w-1.5 h-1.5 rounded-full bg-primary-600 flex-shrink-0"></span>
                    <span>{parseInline(trimmed.substring(2))}</span>
                </div>
            );
            i++; continue;
        }
        if (/^\d+\.\s/.test(trimmed)) {
             const match = trimmed.match(/^(\d+)\.\s(.*)/);
             if (match) {
                 blocks.push(
                    <div key={i} className="flex items-start gap-3 mb-3 ml-1 text-lg leading-loose text-slate-700 dark:text-slate-300 font-serif">
                        <span className="font-mono font-bold text-slate-400 dark:text-slate-500 mt-1">{match[1]}.</span>
                        <span>{parseInline(match[2])}</span>
                    </div>
                 );
             }
             i++; continue;
        }

        // 5. BLOCKQUOTES
        if (trimmed.startsWith('> ')) {
            blocks.push(
                <blockquote key={i} className="border-l-4 border-primary-500 pl-6 py-2 my-8 bg-slate-50 dark:bg-slate-800/30 rounded-r-lg italic text-slate-600 dark:text-slate-400 text-lg font-serif">
                    {parseInline(trimmed.substring(2))}
                </blockquote>
            );
            i++; continue;
        }

        // 6. PARAGRAPHS
        if (trimmed) {
            blocks.push(<p key={i} className="mb-6 text-lg leading-loose text-slate-700 dark:text-slate-300 font-serif antialiased text-justify">{parseInline(trimmed)}</p>);
        } else {
            // Render empty lines as spacers
            blocks.push(<div key={i} className="h-2"></div>);
        }
        i++;
    }
    return <>{blocks}</>;
}

export default MarkdownRenderer;