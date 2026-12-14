import { useEigenLabStore } from '../store/useEigenLabStore';
export function useCalculationRecord() {
  return useEigenLabStore((state) => state.calculationRecord);
}
