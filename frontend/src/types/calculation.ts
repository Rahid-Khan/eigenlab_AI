export type View = 'dashboard' | 'eigen' | 'pca' | 'transform' | 'learn' | 'presentation' | 'demos' | 'history' | 'examples' | 'reports' | 'settings';
export interface CalculationRecord {
  id: string;
  calculation_type: string;
  created_at: string;
  input: Record<string, unknown>;
  result: Record<string, unknown>;
  verification: Record<string, unknown>;
  explanation: string[];
  outputs: string[];
}
