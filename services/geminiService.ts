import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { ResearchResult, GroundingSource, ResearchPlan } from "../types";
import * as pdfjsLib from 'pdfjs-dist';

// Set worker source for PDF.js (Required for CDN usage)
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@4.0.379/build/pdf.worker.min.mjs`;

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to extract sources from grounding metadata and sanitize titles
const extractSources = (response: GenerateContentResponse): GroundingSource[] => {
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const sources: GroundingSource[] = [];

  chunks.forEach((chunk, idx) => {
    if (chunk.web?.uri && chunk.web?.title) {
      let title = chunk.web.title;
      
      // --- SANITIZER ---
      // 1. Remove generic search engine titles
      const badTitles = ["Google Search", "Vertex AI", "VertexAISearch", "Search", "Cloud.Google"];
      const isBadTitle = badTitles.some(bt => title.toLowerCase().includes(bt.toLowerCase()) || title.includes("http"));

      if (isBadTitle) {
         // 2. Attempt to generate a readable title from the URL
         try {
            const urlObj = new URL(chunk.web.uri);
            const pathSegments = urlObj.pathname.split('/').filter(s => s.length > 2);
            if (pathSegments.length > 0) {
                // Get the last meaningful segment and clean it up
                let slug = pathSegments[pathSegments.length - 1];
                // Replace hyphens/underscores with spaces and title case
                title = slug.replace(/[-_]/g, ' ').replace(/\.html|\.pdf/g, '');
                // Capitalize first letter
                title = title.charAt(0).toUpperCase() + title.slice(1);
            } else {
                title = urlObj.hostname;
            }
         } catch (e) {
            title = "Academic Source";
         }
      }

      sources.push({
        id: `web-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 9)}`,
        title: title,
        uri: chunk.web.uri,
        domain: new URL(chunk.web.uri).hostname.replace('www.', ''),
        type: 'web',
        selected: true
      });
    }
  });

  // Deduplicate based on URI
  return sources.filter((v, i, a) => a.findIndex(t => (t.uri === v.uri)) === i);
};

/**
 * Reads text from a PDF file using PDF.js
 */
export const extractPdfText = async (file: File): Promise<string> => {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const doc = await loadingTask.promise;
  
  let fullText = "";
  
  // Limit to first 50 pages to avoid browser crash on huge docs
  const maxPages = Math.min(doc.numPages, 50);
  
  for (let i = 1; i <= maxPages; i++) {
    const page = await doc.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items.map((item: any) => item.str).join(' ');
    fullText += `[Page ${i}] ${pageText}\n`;
  }
  
  return fullText;
};

/**
 * Step 0: The Architect Agent (Planning)
 */
export const generateResearchPlan = async (topic: string): Promise<ResearchPlan> => {
  const prompt = `
    Act as a Senior Research Architect. I need to write a massive 10,000-word systematic review on: "${topic}".
    
    Before we start searching, create a rigorous Research Strategy.
    1. Identify the ideal Target Audience (e.g., Clinicians, Policymakers, Engineers).
    2. Formulate 3-4 Key Research Questions we must answer.
    3. Create 8-10 SPECIFIC, diverse, and deep search queries to uncover hidden academic gems (include specific domains like 'statistics', 'counter-arguments', 'case studies').
    
    Return JSON only:
    {
      "topic": "${topic}",
      "targetAudience": "string",
      "keyQuestions": ["string", "string"],
      "searchQueries": ["string", "string", ...]
    }
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: prompt,
    config: { responseMimeType: "application/json" }
  });

  return JSON.parse(response.text || "{}") as ResearchPlan;
};

/**
 * Step 1: Deep Search Strategy (Executed based on Plan)
 */
export const searchAcademicPapers = async (plan: ResearchPlan): Promise<ResearchResult> => {
  try {
    // Use the architect's specific queries plus some fail-safes
    const queries = [
      ...plan.searchQueries,
      `Systematic reviews and meta-analyses of "${plan.topic}" 2022-2025`,
      `PhD theses and dissertations on "${plan.topic}"`,
    ];

    // Execute up to 10 parallel searches to maximize source gathering
    const promises = queries.slice(0, 10).map(q => 
      ai.models.generateContent({
        model: "gemini-2.5-flash", 
        contents: `Find authoritative academic sources (PDFs, Journals) for: ${q}. Return a list of citations with URLs. Do not summarize.`,
        config: {
          tools: [{ googleSearch: {} }],
        },
      })
    );

    const responses = await Promise.all(promises);

    let allSources: GroundingSource[] = [];
    let combinedSummary = "";

    responses.forEach((res, index) => {
      const extracted = extractSources(res);
      allSources = [...allSources, ...extracted];
      if (res.text) {
          combinedSummary += `\n\n--- Search Context (Query: ${queries[index]}) ---\n${res.text.substring(0, 1500)}`;
      }
    });

    // Deduplicate based on URI
    allSources = allSources.filter((v, i, a) => a.findIndex(t => (t.uri === v.uri)) === i);

    if (allSources.length === 0) {
      throw new Error("No sufficient academic sources found. The topic might be too niche.");
    }

    return { summary: combinedSummary, sources: allSources };
  } catch (error) {
    console.error("Search Error:", error);
    throw error;
  }
};

/**
 * Step 2: Context-Aware Iterative Writer
 * Fixes: "Disorganized/Uneven Writing" by chaining context between sections.
 */
export const generateReviewArticleStream = async function* (topic: string, researchData: ResearchResult, plan: ResearchPlan) {
    const activeSources = researchData.sources.filter(s => s.selected);
    const webSources = activeSources.filter(s => s.type === 'web');
    const pdfSources = activeSources.filter(s => s.type === 'file');

    let pdfContext = "";
    if (pdfSources.length > 0) {
      pdfContext = "\n**User Uploaded Documents:**\n" + pdfSources.map(s => `--- Doc: ${s.title} ---\n${s.content?.substring(0, 2000)}...`).join('\n');
    }

    // 1. Generate the Outline
    yield `\n\n> **The Architect is designing the structure based on plan...**\n\n`;
    
    const outlinePrompt = `
      Act as a Lead Editor. Create a Table of Contents for a systematic review on: "${topic}".
      
      Target Audience: ${plan.targetAudience}
      Key Questions to Answer: ${plan.keyQuestions.join('; ')}
      
      Context Available:
      ${researchData.summary.substring(0, 4000)}

      Requirements:
      - 10-12 Detailed Sections.
      - Must include: Introduction, Methodology, [3-4 Thematic Analysis Sections], Critical Appraisal, Ethical Considerations, Future Directions, Conclusion.
      - Return JSON array of strings: ["1. Introduction", "2. ..."]
    `;

    const outlineResponse = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: outlinePrompt,
      config: { responseMimeType: "application/json" }
    });

    let sections: string[] = [];
    try {
      sections = JSON.parse(outlineResponse.text || "[]");
    } catch (e) {
      sections = ["1. Introduction", "2. Historical Context", "3. Key Themes", "4. Critical Analysis", "5. Ethics", "6. Conclusion"];
    }
    sections.push("References");

    // 2. Iterate and Write (WITH CONTEXT CHAINING)
    const fullContext = researchData.summary + pdfContext;
    const formattedSourcesList = `
      ${webSources.map((s, i) => `[Ref${i + 1}] Title: ${s.title} | URL: ${s.uri}`).join('\n')}
      ${pdfSources.map((s, i) => `[FileRef${i + 1}] Title: ${s.title} (Local PDF)`).join('\n')}
    `;

    // This variable stores the summary of the PREVIOUS section to ensure flow
    let previousSectionContext = "This is the start of the article.";

    for (const section of sections) {
      if (section === "References") continue;

      yield `\n\n> **Writing Section: ${section}...**\n\n`;

      const sectionPrompt = `
        You are writing Section "${section}" of a review article on "${topic}".
        
        ***CRITICAL INSTRUCTION FOR FLOW***:
        Connect this section logically to the previous part. 
        Previous Context: "${previousSectionContext.substring(0, 500)}..."
        Don't repeat yourself, but build upon the previous arguments.

        Instructions:
        1. Length: 800+ words. Deep academic analysis.
        2. Tone: Critical, Objective, APA Style.
        3. **CITATIONS**: You MUST cite sources from the list below using (Author, Year) format.
        4. **Visuals**: Use \`\`\`mermaid\`\`\` code for flowcharts if complex concepts are discussed.
        
        Sources:
        ${formattedSourcesList}

        Background Data:
        ${fullContext.substring(0, 12000)}
        
        Output Markdown content for this section only.
      `;

      const sectionStream = await ai.models.generateContentStream({
        model: "gemini-3-pro-preview",
        contents: sectionPrompt
      });

      let sectionTextBuffer = "";
      for await (const chunk of sectionStream) {
        sectionTextBuffer += chunk.text;
        yield chunk.text;
      }
      
      // Update context for the next loop
      previousSectionContext = sectionTextBuffer.slice(-1000); // Keep last 1000 chars as context
      yield "\n\n"; 
    }

    // 3. References
    yield `\n\n> **Compiling Bibliography...**\n\n`;
    const refPrompt = `
      Format these sources into a perfect APA 7th Edition References list.
      Sort alphabetically.
      
      Sources:
      ${formattedSourcesList}
      
      Output header "## References" followed by list.
    `;

    const refStream = await ai.models.generateContentStream({
      model: "gemini-3-pro-preview",
      contents: refPrompt
    });

    for await (const chunk of refStream) {
      yield chunk.text;
    }
};

/**
 * Chat with Sources (RAG)
 */
export const chatWithSources = async function* (
  query: string, 
  history: {role: string, text: string}[],
  researchData: ResearchResult
) {
  const activeSources = researchData.sources.filter(s => s.selected);
  const context = `
    SOURCES:
    ${activeSources.map((s, i) => `[${i+1}] ${s.title} (${s.uri}):\n${s.content ? s.content.substring(0, 500) : "See web link"}`).join('\n\n')}
    
    SEARCH SUMMARY:
    ${researchData.summary.substring(0, 5000)}
  `;

  const prompt = `
    You are a Research Assistant helping a user analyze their gathered sources.
    
    User Question: "${query}"
    
    Context from Sources:
    ${context}
    
    Answer based ONLY on the provided sources. Cite the source number [x] when using info.
  `;

  const stream = await ai.models.generateContentStream({
    model: "gemini-3-pro-preview",
    contents: prompt
  });

  for await (const chunk of stream) {
    yield chunk.text;
  }
};