import { inflateRawSync } from 'node:zlib';

/**
 * Just enough of the zip format to read the FoodData Central download without a dependency or a
 * shell-out. Reads; never writes, and never uses an entry's name as a path: the caller decides
 * where bytes go. No zip64, no encryption (the download needs neither).
 */
export interface ZipEntry {
  /** The name as stored. Untrusted: may contain "../". */
  name: string;
  method: number;
  compressedSize: number;
  size: number;
  localHeaderOffset: number;
}

const END_SIG = 0x06054b50;
const CENTRAL_SIG = 0x02014b50;
const LOCAL_SIG = 0x04034b50;
const END_MIN = 22;
const MAX_COMMENT = 0xffff;
export const DEFAULT_MAX_ENTRY_BYTES = 512 * 1024 * 1024;

export function listZip(zip: Buffer): ZipEntry[] {
  let end = -1;
  for (let i = zip.length - END_MIN; i >= 0 && i >= zip.length - END_MIN - MAX_COMMENT; i--) {
    if (zip.readUInt32LE(i) === END_SIG) {
      end = i;
      break;
    }
  }
  if (end === -1) throw new Error('Not a zip file (no end-of-central-directory record)');
  const count = zip.readUInt16LE(end + 10);
  let p = zip.readUInt32LE(end + 16);
  const entries: ZipEntry[] = [];
  for (let n = 0; n < count; n++) {
    if (p + 46 > zip.length || zip.readUInt32LE(p) !== CENTRAL_SIG) throw new Error('Not a zip file (bad central directory)');
    const nameLen = zip.readUInt16LE(p + 28);
    const extraLen = zip.readUInt16LE(p + 30);
    const commentLen = zip.readUInt16LE(p + 32);
    entries.push({
      name: zip.subarray(p + 46, p + 46 + nameLen).toString('utf8'),
      method: zip.readUInt16LE(p + 10),
      compressedSize: zip.readUInt32LE(p + 20),
      size: zip.readUInt32LE(p + 24),
      localHeaderOffset: zip.readUInt32LE(p + 42),
    });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

export function readZipEntry(zip: Buffer, entry: ZipEntry, maxBytes = DEFAULT_MAX_ENTRY_BYTES): Buffer {
  if (entry.size > maxBytes) throw new Error(`Zip entry too large: ${entry.size} bytes (limit ${maxBytes})`);
  const p = entry.localHeaderOffset;
  if (p + 30 > zip.length || zip.readUInt32LE(p) !== LOCAL_SIG) throw new Error('Not a zip file (bad local header)');
  const start = p + 30 + zip.readUInt16LE(p + 26) + zip.readUInt16LE(p + 28);
  const body = zip.subarray(start, start + entry.compressedSize);
  if (body.length !== entry.compressedSize) throw new Error('Zip entry is cut short');
  if (entry.method === 0) return Buffer.from(body);
  if (entry.method !== 8) throw new Error(`Unsupported zip compression method ${entry.method}`);
  // maxOutputLength makes a lying header fail instead of filling memory.
  const out = inflateRawSync(body, { maxOutputLength: Math.max(entry.size, 1) });
  if (out.length !== entry.size) throw new Error('Zip entry size does not match its header');
  return out;
}
