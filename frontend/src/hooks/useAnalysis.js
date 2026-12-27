import { useState, useEffect } from 'react';
import { API_BASE, getAccessToken } from '../api/client';
import { createAnalysisController, initialAnalysisState } from './analysisController';

export function useAnalysis() {
  const [state, setState] = useState(initialAnalysisState);
  const [controller] = useState(() =>
    createAnalysisController({
      apiBase: API_BASE,
      getToken: getAccessToken,
      openStream: (url) => new EventSource(url),
      publish: setState,
    }),
  );

  useEffect(() => controller.dispose, [controller]);

  return {
    ...state,
    startAnalysis: controller.start,
    cancelAnalysis: controller.cancel,
  };
}
