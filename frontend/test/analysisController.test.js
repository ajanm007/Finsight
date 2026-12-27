import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnalysisController, initialAnalysisState } from '../src/hooks/analysisController.js';

class FakeStream {
  constructor(url) {
    this.url = url;
    this.listeners = new Map();
    this.closed = false;
    this.onerror = null;
  }

  addEventListener(name, listener) {
    this.listeners.set(name, listener);
  }

  close() {
    this.closed = true;
  }

  // Intentionally deliver after close too, simulating an already queued event.
  emit(name, data) {
    this.listeners.get(name)?.({ data: JSON.stringify(data) });
  }
}

function setup(getToken = async () => 'fixture-token') {
  const streams = [];
  const states = [];
  const controller = createAnalysisController({
    apiBase: 'https://example.invalid',
    getToken,
    openStream: (url) => {
      const stream = new FakeStream(url);
      streams.push(stream);
      return stream;
    },
    publish: (state) => states.push(state),
  });
  return { controller, streams, states, latest: () => states.at(-1) };
}

test('queued AAPL events after starting MSFT cannot affect the new analysis', async () => {
  const { controller, streams, states, latest } = setup();
  await controller.start('AAPL');
  const old = streams[0];
  old.emit('status', { tool: 'fetch_price_data', state: 'running' });

  await controller.start('MSFT');
  const current = streams[1];
  assert.equal(old.closed, true);
  current.emit('status', { tool: 'compute_technicals', state: 'done', result: { rsi: 53 } });
  const before = latest();
  const count = states.length;

  old.emit('brief', { data: { ticker: 'AAPL', current_price: 99 } });
  old.emit('status', { tool: 'fetch_price_data', state: 'done', result: { close: 99 } });
  old.emit('error', { message: 'Old error' });
  old.emit('done', {});
  old.onerror();

  assert.equal(latest(), before);
  assert.equal(states.length, count);
  assert.equal(current.closed, false);

  current.emit('brief', { data: { ticker: 'MSFT', current_price: 200 } });
  current.emit('done', {});
  assert.equal(latest().brief.ticker, 'MSFT');
  assert.equal(latest().brief.current_price, 200);
  assert.deepEqual(Object.keys(latest().toolStates), ['compute_technicals']);
  assert.equal(latest().status, 'done');
  assert.equal(current.closed, true);
});

test('superseding before the first token lookup completes never opens the stale stream', async () => {
  let resolveOld;
  let call = 0;
  const { controller, streams, latest } = setup(() =>
    ++call === 1
      ? new Promise((resolve) => {
          resolveOld = resolve;
        })
      : Promise.resolve('new-token'),
  );
  const old = controller.start('AAPL');
  await controller.start('MSFT');
  resolveOld('old-token');
  await old;
  assert.equal(streams.length, 1);
  assert.match(streams[0].url, /\/stream\/MSFT\?token=new-token$/);
  assert.equal(latest().status, 'connecting');
});

test('sign-out cancellation clears view and ignores queued events', async () => {
  const { controller, streams, states, latest } = setup();
  await controller.start('MSFT');
  const stream = streams[0];
  stream.emit('brief', { data: { ticker: 'MSFT' } });
  controller.cancel();
  const count = states.length;
  stream.emit('brief', { data: { ticker: 'MSFT' } });
  stream.emit('done', {});
  assert.equal(states.length, count);
  assert.deepEqual(latest(), initialAnalysisState());
  assert.equal(stream.closed, true);
});

test('dispose before token lookup completes prevents a stream after unmount', async () => {
  let resolveToken;
  const { controller, streams, states } = setup(
    () =>
      new Promise((resolve) => {
        resolveToken = resolve;
      }),
  );
  const pending = controller.start('AAPL');
  const count = states.length;
  controller.dispose();
  resolveToken('token');
  await pending;
  assert.equal(streams.length, 0);
  assert.equal(states.length, count);
});

test('wrong-ticker brief on active stream fails without publishing wrong data', async () => {
  const { controller, streams, latest } = setup();
  await controller.start('MSFT');
  streams[0].emit('brief', { data: { ticker: 'AAPL' } });
  assert.equal(latest().status, 'error');
  assert.equal(latest().brief, null);
  assert.equal(streams[0].closed, true);
});

test('retry defaults to cache; explicit refresh alone sets refresh=true', async () => {
  const { controller, streams } = setup();
  await controller.start('MSFT');
  await controller.start('MSFT', true);
  assert.equal(new URL(streams[0].url).searchParams.has('refresh'), false);
  assert.equal(new URL(streams[1].url).searchParams.get('refresh'), 'true');
});

test('end without brief reports an error and closes the stream', async () => {
  const { controller, streams, latest } = setup();
  await controller.start('MSFT');
  streams[0].emit('done', {});
  assert.equal(latest().status, 'error');
  assert.match(latest().error, /without returning a brief/);
  assert.equal(streams[0].closed, true);
});
