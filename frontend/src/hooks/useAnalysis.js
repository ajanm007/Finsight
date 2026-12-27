import { useState, useCallback, useRef, useEffect } from 'react';
import { API_BASE, getAccessToken } from '../api/client';

export function useAnalysis() {
  const [status, setStatus] = useState('idle');
  const [toolStates, setToolStates] = useState({});
  const [brief, setBrief] = useState(null);
  const [error, setError] = useState(null);
  const active = useRef(null);

  const closeActive = useCallback(() => {
    const old = active.current;
    active.current = null;
    old?.source?.close();
  }, []);
  useEffect(() => closeActive, [closeActive]);

  const cancelAnalysis = useCallback(() => {
    closeActive();
    setStatus('idle'); setToolStates({}); setBrief(null); setError(null);
  }, [closeActive]);

  const startAnalysis = useCallback((ticker, refresh = false) => {
    closeActive();
    const request = {source:null, hasBrief:false};
    active.current = request;
    setStatus('connecting'); setBrief(null); setError(null); setToolStates({});
    const current = () => active.current === request;
    const finish = () => { if (current()) closeActive(); };
    const fail = message => {
      if (!current()) return;
      setError(message); setStatus('error'); finish();
    };
    (async () => {
      try {
        const token = await getAccessToken();
        if (!current()) return;
        const params = new URLSearchParams();
        if (refresh) params.set('refresh','true');
        if (token) params.set('token',token);
        const query = params.toString();
        const source = new EventSource(`${API_BASE}/stream/${encodeURIComponent(ticker)}${query ? `?${query}` : ''}`);
        request.source = source;
        source.addEventListener('status', e => {
          if (!current()) return;
          try {
            const data = JSON.parse(e.data);
            if (!data.tool) return;
            setStatus('running');
            setToolStates(prev => ({...prev,[data.tool]:{state:data.state,status:data.status,latency_ms:data.latency_ms,error:data.error,result:data.result}}));
          } catch { fail('Invalid status received from the analysis engine.'); }
        });
        source.addEventListener('brief', e => {
          if (!current()) return;
          try {
            const parsed = JSON.parse(e.data);
            if (!parsed.data || parsed.data.ticker?.toUpperCase() !== ticker.toUpperCase()) { fail('Received a brief for a different ticker.'); return; }
            request.hasBrief = true;
            setBrief(parsed.data);
          } catch { fail('Invalid brief received from the analysis engine.'); }
        });
        source.addEventListener('error', e => {
          if (!current()) return;
          try { const data = JSON.parse(e.data); if (data?.message) fail(data.message); } catch { /* Transport error handled below. */ }
        });
        source.addEventListener('done', () => {
          if (!current()) return;
          if (!request.hasBrief) { fail('The analysis finished without returning a brief.'); return; }
          setStatus('done'); finish();
        });
        source.onerror = () => {
          if (!current()) return;
          if (request.hasBrief) { setStatus('done'); finish(); }
          else fail('Connection to analysis stream lost.');
        };
      } catch { fail('Could not start the analysis stream.'); }
    })();
  }, [closeActive]);
  return { status, toolStates, brief, error, startAnalysis, cancelAnalysis };
}
