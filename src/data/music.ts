import type { L } from './site';

// Track order follows the original folders; reorder freely.
// `year` is taken from the file dates — fix it if a release date differs.
// `realm` gives a track its own look while it plays (colours, background particles, tab icon).
// The mapping is intentionally not written anywhere on the page.
export type Realm = 'breeze' | 'jade' | 'thunder' | 'bazaar' | 'tide' | 'ember' | 'frost' | 'sky';
// `dur` is the length in seconds (ffprobe -show_entries format=duration). It is written here so the
// page never has to download audio just to show track lengths. Add it when you add a track.
export type Track = { id: string; title: string; file: string; dur?: number; realm?: Realm };
export type Album = {
  id: string;
  title: string;
  kicker: L; // e.g. "1st album"
  year: number;
  cover: 'journey' | 'world' | 'summer';
  note?: L; // optional liner note, leave empty until you write one
  tracks: Track[];
};

export const albums: Album[] = [
  {
    id: 'summer',
    title: 'Summer Night',
    kicker: { en: 'Single', zh: '单曲' },
    year: 2025,
    cover: 'summer',
    tracks: [{ id: 'summer-night', title: 'Summer Night', file: '/music/summer-night.m4a', dur: 176 }],
  },
  {
    id: 'journey',
    title: 'THE JOURNEY',
    kicker: { en: '1st album', zh: '第一张专辑' },
    year: 2026,
    cover: 'journey',
    tracks: [
      { id: 'groove', title: '3:30 PM Groove', file: '/music/330pm-groove.m4a', dur: 176 },
      { id: 'ripple', title: 'Ripple', file: '/music/ripple.m4a', dur: 200 },
      { id: 'sunny', title: 'Sunny Day Sketch', file: '/music/sunny-day-sketch.m4a', dur: 158 },
      { id: 'dusk', title: 'DUSK', file: '/music/dusk.m4a', dur: 174 },
      { id: 'nocturne', title: 'Nocturne in Stillness', file: '/music/nocturne-in-stillness.m4a', dur: 190 },
    ],
  },
  {
    id: 'world',
    title: 'THE WORLD',
    kicker: { en: '2nd album', zh: '第二张专辑' },
    year: 2026,
    cover: 'world',
    // Seven nations, then Celestia: Mondstadt, Liyue, Inazuma, Sumeru, Fontaine, Natlan, Snezhnaya, Celestia.
    tracks: [
      { id: 'bard', title: "The Bard's Caprice", file: '/music/bards-caprice.m4a', dur: 175, realm: 'breeze' },
      { id: 'pavilion', title: 'Pavilion in the Mist', file: '/music/pavilion-in-the-mist.m4a', dur: 187, realm: 'jade' },
      { id: 'narukami', title: 'Eternal Night of Narukami', file: '/music/eternal-night-of-narukami.m4a', dur: 223, realm: 'thunder' },
      { id: 'bazaar', title: 'The Golden Bazaar', file: '/music/golden-bazaar.m4a', dur: 195, realm: 'bazaar' },
      { id: 'rondeau', title: 'Rondeau avant le Final', file: '/music/rondeau-avant-le-final.m4a', dur: 214, realm: 'tide' },
      { id: 'fiesta', title: 'Fiesta de Palomas', file: '/music/fiesta-de-palomas.m4a', dur: 211, realm: 'ember' },
      { id: 'valse', title: 'Valse de Neige', file: '/music/valse-de-neige.m4a', dur: 193, realm: 'frost' },
      { id: 'ardens', title: 'Ardens Caelum', file: '/music/ardens-caelum.m4a', dur: 182, realm: 'sky' },
    ],
  },
];

export const allTracks = albums.flatMap((a) => a.tracks.map((t) => ({ ...t, album: a.title, albumId: a.id, cover: a.cover })));
