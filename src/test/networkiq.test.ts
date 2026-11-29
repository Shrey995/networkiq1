import { describe,it,expect } from 'vitest';
import { parseArchive,parseDataset,validateFilename,normalizeDate,extractTopics,ARCHIVE_LIMITS } from '@/lib/archive-parser';
import { safeExternalUrl } from '@/lib/networkiq';
import { zipSync,strToU8 } from 'fflate';
describe('Private archive processing rules',()=>{
  it('preserves source evidence without inventing missing person fields',()=>{const r=parseDataset('First Name,Last Name,Company,Position,Connected On\nAda,Lovelace,Analytical,Engineer,01 Jan 2025','Connections.csv').records[0];expect(r?.name).toBe('Ada Lovelace');expect(r?.location).toBe('');expect(r?.source_file).toBe('Connections.csv');});
  it('detects available datasets without requiring missing files',()=>{const result=parseArchive(zipSync({'Connections.csv':strToU8('First Name,Last Name\nAda,Lovelace')}),'archive.zip');expect(result.files.map(f=>f.dataset)).toEqual(['connections']);expect(result.records).toHaveLength(1);});
  it('rejects ZIP path traversal',()=>{expect(()=>validateFilename('../secrets.csv')).toThrow('Unsafe');});
  it('enforces a concrete 25 MB upload limit',()=>{expect(ARCHIVE_LIMITS.upload).toBe(26214400);expect(()=>parseArchive(new Uint8Array(26214401),'archive.zip')).toThrow('25 MB');});
  it('does not invent dates when no valid date was exported',()=>{expect(normalizeDate('')).toBeNull();expect(normalizeDate('not a date')).toBeNull();});
  it('derives topics only when present in archived content',()=>{expect(extractTopics('Discussing RAG and vector databases')).toEqual(['RAG','Vector Databases']);expect(extractTopics('Hello there')).toEqual([]);});
  it('blocks unsafe external profile URLs',()=>{expect(safeExternalUrl('javascript:alert(1)')).toBeUndefined();expect(safeExternalUrl('https://linkedin.com/in/ada')).toBe('https://linkedin.com/in/ada');});
});