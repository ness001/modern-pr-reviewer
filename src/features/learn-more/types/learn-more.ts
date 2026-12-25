export interface PageRepoContext {
  host: 'github' | 'ado' | 'gitlab' | 'bitbucket' | 'web';
  repoUrl: string;
  branch: string;
  pageUrl: string;
  pageTitle: string;
}

export interface ConceptItem {
  term: string;
  summary: string;
  category?: string;
}

export interface ExplainSelectionRequest {
  selection: string;
  surroundingContext?: string;
  question: string;
  repoUrl: string;
  branch: string;
  pageUrl: string;
  pageTitle: string;
}

export interface ExtractConceptsRequest {
  pageText: string;
  repoUrl: string;
  branch: string;
  pageUrl: string;
  pageTitle: string;
}
