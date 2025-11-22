export interface GroundingSource {
  id: string;
  title: string;
  uri: string;
  domain?: string;
  content?: string; // For PDFs or detailed context
  type: 'web' | 'file';
  selected: boolean;
}

export interface ResearchResult {
  summary: string;
  sources: GroundingSource[];
}

export interface ResearchPlan {
  topic: string;
  targetAudience: string;
  keyQuestions: string[];
  searchQueries: string[]; // The specific angles the agent decided on
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export enum AppState {
  IDLE,
  PLANNING, // New: The Architect Phase
  SEARCHING,
  CURATING,
  WRITING,
  COMPLETED,
  ERROR
}

export interface GeneratedArticle {
  title: string;
  content: string; 
}