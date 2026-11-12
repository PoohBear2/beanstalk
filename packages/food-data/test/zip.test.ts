import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { listZip, readZipEntry } from '../src/zip.ts';

/** A minimal zip writer for the tests: one local header + data per entry, a central directory, an end record. */
function makeZip(entries: { name: string; data: Buffer; method?: 0 | 8 | 12 }[]): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const e of entries) {
    const method = e.method ?? 8;
    const body = method === 8 ? deflateRawSync(e.data) : e.data;
    const name = Buffer.from(e.name, 'utf8');
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(method, 8);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(e.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(method, 10);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(e.data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, name, body);
    centrals.push(central, name);
    offset += 30 + name.length + body.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

const json = Buffer.from('{"SurveyFoods":[]}');

describe('zip', () => {
  it('lists entries and reads a deflated one', () => {
    const zip = makeZip([{ name: 'readme.txt', data: Buffer.from('hi'), method: 0 }, { name: 'surveyDownload.json', data: json }]);
    const entries = listZip(zip);
    expect(entries.map((e) => e.name)).toEqual(['readme.txt', 'surveyDownload.json']);
    expect(readZipEntry(zip, entries[1]!).toString()).toBe('{"SurveyFoods":[]}');
    expect(readZipEntry(zip, entries[0]!).toString()).toBe('hi');
  });
  it('reports the name as stored, so the caller can refuse to use it as a path', () => {
    const zip = makeZip([{ name: '../../evil.json', data: json }]);
    expect(listZip(zip)[0]!.name).toBe('../../evil.json');
  });
  it('refuses an entry larger than the cap', () => {
    const zip = makeZip([{ name: 'big.json', data: Buffer.alloc(5000, 0x20) }]);
    expect(() => readZipEntry(zip, listZip(zip)[0]!, 1000)).toThrow(/too large/i);
  });
  it('refuses an entry that inflates past its declared size', () => {
    const zip = makeZip([{ name: 'a.json', data: Buffer.alloc(5000, 0x20) }]);
    const entry = { ...listZip(zip)[0]!, size: 10 };
    expect(() => readZipEntry(zip, entry)).toThrow();
  });
  it('refuses compression methods other than stored and deflate', () => {
    const zip = makeZip([{ name: 'a.json', data: json, method: 12 }]);
    expect(() => readZipEntry(zip, listZip(zip)[0]!)).toThrow(/method/i);
  });
  it('refuses something that is not a zip', () => {
    expect(() => listZip(Buffer.from('<html>blocked</html>'))).toThrow(/not a zip/i);
    expect(() => listZip(Buffer.alloc(0))).toThrow(/not a zip/i);
  });
});
