import { create } from 'zustand';
import type { CalculationRecord, View } from '../types/calculation';

interface EigenLabState {
  view: View;
  calculationRecord: CalculationRecord | null;
  setView: (view: View) => void;
  setCalculationRecord: (record: CalculationRecord | null) => void;
}

export const useEigenLabStore = create<EigenLabState>((set) => ({
  view: 'dashboard',
  calculationRecord: null,
  setView: (view) => set({ view }),
  setCalculationRecord: (calculationRecord) => set({ calculationRecord }),
}));
