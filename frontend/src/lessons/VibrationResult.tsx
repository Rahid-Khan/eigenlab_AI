import { useEffect, useState } from 'react';
import { postJson } from '../services/api';
import { vibrationSample } from './vibrationSample';

type VibrationResult = {
  observations: number[][];
  scores: number[][];
  reconstruction: number[][];
  covariance: number[][];
  eigenvalues: number[];
  components: number[][];
  retained_percent: number;
  mse: number;
  rmse: number;
  checks: Record<string, number | boolean>;
  pipeline: { storage: { original_values: number; total_stored_values: number } };
};

export const displayNumber = (value: number) => Number(value.toPrecision(5)).toString();

export function useVibrationResult(k: number) {
  const [success, setSuccess] = useState<{ k: number; data: VibrationResult }>();
  const [failure, setFailure] = useState<{ k: number; message: string }>();
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    postJson<VibrationResult>('/api/pca/working', {
      text: vibrationSample,
      k,
      feature_names: ['Sensor 1', 'Sensor 2'],
      units: 'mm/s',
    }, controller.signal).then((data) => {
      if (!controller.signal.aborted) setSuccess({ k, data });
    }).catch((error: Error) => {
      if (!controller.signal.aborted) setFailure({ k, message: error.message });
    });
    return () => controller.abort();
  }, [k, retry]);

  return {
    result: success?.k === k && failure?.k !== k ? success.data : undefined,
    error: failure?.k === k ? failure.message : '',
    retry: () => { setFailure(undefined); setSuccess(undefined); setRetry((value) => value + 1); },
  };
}

export function VibrationMetrics({ result, k }: { result: VibrationResult; k: number }) {
  return (
    <dl className="lesson-metrics example-metrics">
      <div><dt>Features per window</dt><dd>2 → {k}</dd></div>
      <div><dt>Variance retained</dt><dd>{Number(result.retained_percent.toFixed(2))}%</dd></div>
      <div><dt>Reconstruction MSE (mm/s)²</dt><dd>{k === 2 ? '≈ 0' : displayNumber(result.mse)}</dd></div>
      <div><dt>Values stored with model</dt><dd>{result.pipeline.storage.total_stored_values} vs {result.pipeline.storage.original_values}</dd></div>
    </dl>
  );
}

export function VibrationRows({ result }: { result: VibrationResult }) {
  return (
    <div className="table-wrap">
      <table className="vibration-table">
        <thead><tr><th scope="col">Window</th><th scope="col">Sensor readings</th><th scope="col">PCA scores</th><th scope="col">Reconstruction</th></tr></thead>
        <tbody>{result.observations.map((reading, i) => (
          <tr key={i}>
            <th scope="row">{i + 1}</th>
            <td>{reading.map(displayNumber).join(', ')}</td>
            <td>{result.scores[i].map(displayNumber).join(', ')}</td>
            <td>{result.reconstruction[i].map(displayNumber).join(', ')}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
