'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

export type PinKategori =
  | 'berkas'
  | 'rekap_pu'
  | 'rekap_pg'
  | 'rekap_permohonan'
  | 'rekap_kecamatan'
  | 'rekap_desa'
  | 'riwayat'
  | 'aturan_status'
  | 'alias_petugas';

type PinStoreMap = Partial<Record<PinKategori, string[]>>;

const STORAGE_KEY = 'simon_spp_pins_v1';
const SYNC_EVENT = 'simon-spp-pins-updated';

function bacaStorePin(): PinStoreMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as PinStoreMap;
    }
  } catch {
    // Abaikan jika storage tidak tersedia atau rusak
  }
  return {};
}

function tulisStorePin(store: PinStoreMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Abaikan quota error
  }
  window.dispatchEvent(new Event(SYNC_EVENT));
}

export function ambilDaftarPin(kategori: PinKategori): string[] {
  const store = bacaStorePin();
  const list = store[kategori];
  return Array.isArray(list) ? list.filter((x) => typeof x === 'string' && x.length > 0) : [];
}

export function togglePinItem(kategori: PinKategori, itemId: string): boolean {
  const store = bacaStorePin();
  const curr = Array.isArray(store[kategori]) ? [...store[kategori]!] : [];
  const idx = curr.indexOf(itemId);
  let sekarangPinned = false;
  if (idx >= 0) {
    curr.splice(idx, 1);
    sekarangPinned = false;
  } else {
    // Item yang baru di-pin langsung ditaruh paling atas (#1)
    curr.unshift(itemId);
    sekarangPinned = true;
  }
  store[kategori] = curr;
  tulisStorePin(store);
  return sekarangPinned;
}

export function hapusSemuaPinKategori(kategori: PinKategori): void {
  const store = bacaStorePin();
  store[kategori] = [];
  tulisStorePin(store);
}

/**
 * Mengurutkan daftar agar item yang di-pin selalu berada di posisi paling atas
 * sesuai urutan pin (pin terbaru di paling atas), sambil mempertahankan urutan
 * asli untuk item yang tidak di-pin.
 */
export function urutkanDenganPin<T>(
  items: T[],
  getKey: (item: T) => string,
  pinnedIds: string[]
): T[] {
  if (!pinnedIds.length || items.length <= 1) return items;
  const rankMap = new Map<string, number>();
  pinnedIds.forEach((id, i) => rankMap.set(id, i));

  const pinned: T[] = [];
  const biasa: T[] = [];
  for (const item of items) {
    if (rankMap.has(getKey(item))) {
      pinned.push(item);
    } else {
      biasa.push(item);
    }
  }
  if (pinned.length === 0) return items;

  pinned.sort((a, b) => (rankMap.get(getKey(a)) ?? 0) - (rankMap.get(getKey(b)) ?? 0));
  return [...pinned, ...biasa];
}

export function usePinDaftar(kategori: PinKategori) {
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setPinnedIds(ambilDaftarPin(kategori));
    sync();
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [kategori]);

  const pinnedSet = useMemo(() => new Set(pinnedIds), [pinnedIds]);

  const isPinned = useCallback((id: string) => pinnedSet.has(id), [pinnedSet]);

  const togglePin = useCallback(
    (id: string) => {
      const nextState = togglePinItem(kategori, id);
      setPinnedIds(ambilDaftarPin(kategori));
      return nextState;
    },
    [kategori]
  );

  const clearPins = useCallback(() => {
    hapusSemuaPinKategori(kategori);
    setPinnedIds([]);
  }, [kategori]);

  return {
    pinnedIds,
    pinnedSet,
    isPinned,
    togglePin,
    clearPins,
  };
}
