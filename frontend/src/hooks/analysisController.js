// Transport/state controller shared by the React hook and deterministic Node tests.
// Each analysis owns its stream and state. Closing a stream is not sufficient:
// a queued event or a pending token lookup can still resolve after supersession.
export function initialAnalysisState() {
  return { status: 'idle', toolStates: {}, brief: null, error: null };
}

export function createAnalysisController({ apiBase, getToken, openStream, publish }) {
  let active = null;

  function closeActive() {
    const old = active;
    active = null;
    old?.source?.close();
  }

  function cancel() {
    closeActive();
    publish(initialAnalysisState());
  }

  function start(ticker, refresh = false) {
    closeActive();
    const request = {
      source: null,
      state: { ...initialAnalysisState(), status: 'connecting' },
    };
    active = request;
    publish(request.state);

    const current = () => active === request;

    function update(patch) {
      if (!current()) return;
      request.state = { ...request.state, ...patch };
      publish(request.state);
    }

    function finish() {
      if (current()) closeActive();
    }

    function fail(message) {
      if (!current()) return;
      update({ status: 'error', error: message });
      finish();
    }

    async function connect() {
      try {
        const token = await getToken();
        if (!current()) return;

        const params = new URLSearchParams();
        if (refresh) params.set('refresh', 'true');
        if (token) params.set('token', token);
        const query = params.toString();
        const url = `${apiBase}/stream/${encodeURIComponent(ticker)}${query ? `?${query}` : ''}`;
        const source = openStream(url);
        request.source = source;

        source.addEventListener('status', (event) => {
          if (!current()) return;
          try {
            const data = JSON.parse(event.data);
            if (!data.tool) return;
            update({
              status: 'running',
              toolStates: {
                ...request.state.toolStates,
                [data.tool]: {
                  state: data.state,
                  status: data.status,
                  latency_ms: data.latency_ms,
                  error: data.error,
                  result: data.result,
                },
              },
            });
          } catch {
            fail('Invalid status received from the analysis engine.');
          }
        });

        source.addEventListener('brief', (event) => {
          if (!current()) return;
          try {
            const parsed = JSON.parse(event.data);
            if (!parsed.data || parsed.data.ticker?.toUpperCase() !== ticker.toUpperCase()) {
              fail('Received a brief for a different ticker.');
              return;
            }
            update({ brief: parsed.data });
          } catch {
            fail('Invalid brief received from the analysis engine.');
          }
        });

        source.addEventListener('error', (event) => {
          if (!current()) return;
          try {
            const data = JSON.parse(event.data);
            if (data?.message) fail(data.message);
          } catch {
            // A transport error is handled by onerror below.
          }
        });

        source.addEventListener('done', () => {
          if (!current()) return;
          if (!request.state.brief) {
            fail('The analysis finished without returning a brief.');
            return;
          }
          update({ status: 'done' });
          finish();
        });

        source.onerror = () => {
          if (!current()) return;
          if (request.state.brief) {
            update({ status: 'done' });
            finish();
          } else {
            fail('Connection to analysis stream lost.');
          }
        };
      } catch {
        fail('Could not start the analysis stream.');
      }
    }

    return connect();
  }

  return { start, cancel, dispose: closeActive };
}
