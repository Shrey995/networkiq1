import { describe, expect, it } from 'vitest';
import { formatAnswerCitations } from '@/lib/answer-citations';

const first = '62226870-dcd2-4bf6-a3ed-c04fe9c8ab6a';
const second = '25d6f23c-f112-403d-9f9a-c3686f667638';
const sources = [first, second].map(id => ({ id, title: 'Archive evidence', type: 'document', file: 'archive.csv' }));

describe('Answer evidence references', () => {
  it('maps citations to the same source numbers even when repeated out of order', () => {
    expect(formatAnswerCitations(`[${second}] [${first}] [${second}]`, sources)).toBe(`[2](#archive-source-${second}) [1](#archive-source-${first}) [2](#archive-source-${second})`);
  });
  it('does not make unverifiable citations into source links', () => {
    expect(formatAnswerCitations(`[${first}]`, [])).toBe('[Source unavailable]');
  });
  it('recognizes source-prefixed and uppercase IDs without changing evidence text', () => {
    expect(formatAnswerCitations(`Observed: software architecture [source ${first.toUpperCase()}]`, sources)).toBe(`Observed: software architecture [1](#archive-source-${first})`);
  });
});