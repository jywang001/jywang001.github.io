import type { L } from './site';

// Add friends here. Avatars are copied from each friend's own site (avatar or site icon) into /images/friends/.
// `example: true` entries are placeholders and render with an "example" badge —
// delete them once real ones are in.
export type Friend = { name: string; url: string; desc: L; avatar?: string; color: string; example?: boolean };

export const friends: Friend[] = [
  { name: '刘智琦 · Fomalhaut', url: 'https://fomalhaut647.com/', avatar: '/images/friends/fomalhaut.jpg', desc: { en: 'Co-founder of 知更 · AIIC member', zh: '知更联合创始人之一 · AIIC 成员' }, color: 'sky' },
  { name: '石宇宸 · Cris', url: 'https://rocksyc.com/', avatar: '/images/friends/rocksyc.svg', desc: { en: 'Co-founder of 知更 · AIIC member', zh: '知更联合创始人之一 · AIIC 成员' }, color: 'mint' },
];
