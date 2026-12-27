import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateMarkdown } from '../src/utils/markdownExport.js';

function report(confidence = 78, data = {}) {
  return {
    ticker: 'TEST',
    created_at: 1704067200,
    confidence,
    net_signal: 'mildly_bullish',
    brief_data: { brief_text: 'Synthetic summary', total_latency_ms: 42, ...data },
  };
}

test('saved 0–100 confidence is not multiplied by 100', () => {
  assert.match(generateMarkdown(report()), /\*\*Confidence\*\*: 78% \|/);
});

test('zero confidence is distinct from missing confidence', () => {
  assert.match(generateMarkdown(report(0)), /\*\*Confidence\*\*: 0% \|/);
});

test('missing, null, and invalid confidence render as N/A', () => {
  const missing = report();
  delete missing.confidence;
  for (const brief of [missing, report(null), report(NaN), report(Infinity), report(-1), report(101), report('78')]) {
    assert.match(generateMarkdown(brief), /\*\*Confidence\*\*: N\/A \|/);
  }
});

test('current signals preserve both cases, source, status, evidence and conflicts', () => {
  const md = generateMarkdown(report(78, {
    signals: [
      { type: 'bull', title: 'MACD BULLISH', description: 'Positive crossover', status: 'available', source_type: 'yfinance',
        sources: [{ label: 'MACD', value: 0, threshold: 0 }, { label: 'undefined', value: 'bad' }, { label: 'missing', value: null }] },
      { type: 'bear', title: 'EARNINGS MISS', description: 'Negative surprise', status: 'cached', source_type: 'finnhub',
        sources: [{ label: 'Surprise %', value: '-4%' }] },
    ],
    conflicts: ['Technical and fundamental signals disagree'],
  }));
  assert.match(md, /# FinSight Analysis Report — TEST/);
  assert.match(md, /\*\*Date\*\*: 2024-01-01/);
  const [, bull, bear] = md.split(/## Bull Case\n|## Bear Case\n/);
  assert.match(bull, /MACD BULLISH.*Positive crossover.*YFINANCE.*AVAILABLE/);
  assert.match(bull, /MACD: 0 \/ 0/);
  assert.doesNotMatch(bull, /undefined: bad|missing: null/);
  assert.match(bear, /EARNINGS MISS.*Negative surprise.*FINNHUB.*CACHED/);
  assert.match(bear, /Surprise %: -4%/);
  assert.match(bear, /## Signal Conflicts\n⚠ Technical and fundamental signals disagree/);
  assert.match(md, /Latency: 42ms/);
});

test('legacy signals remain supported when canonical list does not exist', () => {
  const md = generateMarkdown(report(78, {
    bull_signals: [{ text: 'Legacy buy', source: 'analyst' }],
    bear_signals: [{ text: 'Legacy sell' }],
  }));
  assert.match(md, /Legacy buy \[ANALYST\]/);
  assert.match(md, /Legacy sell \[AGENT\]/);
});

test('an existing canonical list supersedes stale legacy signals, even when empty', () => {
  const md = generateMarkdown(report(78, {
    signals: [],
    bull_signals: [{ text: 'Legacy buy' }],
    bear_signals: [{ text: 'Legacy sell' }],
  }));
  assert.match(md, /No significant bull signals detected/);
  assert.match(md, /No significant bear signals detected/);
  assert.doesNotMatch(md, /Legacy buy|Legacy sell/);
});
