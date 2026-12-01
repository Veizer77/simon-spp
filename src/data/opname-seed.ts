import opnamePayloadJson from './opname-payload.json';
import { KODE_NON_PETUGAS } from './constants';
import type { OpnamePayload } from '@/types/simon';

export const OPNAME_PAYLOAD: OpnamePayload = opnamePayloadJson as OpnamePayload;

export const MASTER_PERMOHONAN: string[] = OPNAME_PAYLOAD.masters.PERMOHONAN;
export const MASTER_NAMA_PU: string[] = OPNAME_PAYLOAD.masters.NAMA_PU;
export const MASTER_NAMA_PG: string[] = OPNAME_PAYLOAD.masters.NAMA_PG;
export const MASTER_POSISI: string[] = OPNAME_PAYLOAD.masters.POSISI.filter(
  (p) => !/^ALIH\s*MEDIA\b/i.test(p.trim())
);
export const MASTER_KECAMATAN: string[] = OPNAME_PAYLOAD.masters.KECAMATAN;

export const DEFAULT_PETUGAS_DIKENAL: string[] = MASTER_POSISI.filter(
  (p) => !KODE_NON_PETUGAS.has(p.toUpperCase())
);
