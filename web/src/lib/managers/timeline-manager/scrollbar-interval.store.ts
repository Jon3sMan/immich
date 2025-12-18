import { PersistedLocalStorage } from '$lib/utils/persisted';

export type ScrollbarIntervalMode = 'AUTO' | 'MONTH' | 'DAY' | 'HOUR';

type AlbumIntervalMap = Record<string, ScrollbarIntervalMode>;

const storage = new PersistedLocalStorage<AlbumIntervalMap>('album-scrollbar-interval', {});

export function getAlbumScrollbarInterval(albumId: string | undefined): ScrollbarIntervalMode {
  if (!albumId) return 'AUTO';
  return storage.current[albumId] ?? 'AUTO';
}

export function setAlbumScrollbarInterval(albumId: string, mode: ScrollbarIntervalMode) {
  const current = { ...storage.current };
  current[albumId] = mode;
  storage.current = current;
}
