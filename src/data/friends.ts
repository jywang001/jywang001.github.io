import type { L } from './site';

// Add friends here. `example: true` entries are placeholders and render with an "example" badge —
// delete them once real ones are in.
export type Friend = { name: string; url: string; desc: L; avatar?: string; color: string; example?: boolean };

export const friends: Friend[] = [
  { name: 'Friend A', url: 'https://example.com', desc: { en: 'Researcher · robots & coffee', zh: '研究者 · 机器人和咖啡' }, color: 'mint', example: true },
  { name: 'Friend B', url: 'https://example.com', desc: { en: 'Writes about agents and systems', zh: '写智能体和系统的博客' }, color: 'sky', example: true },
  { name: 'Friend C', url: 'https://example.com', desc: { en: 'Designer who also codes', zh: '会写代码的设计师' }, color: 'pink', example: true },
  { name: 'Friend D', url: 'https://example.com', desc: { en: 'Competitive programmer', zh: '算法竞赛选手' }, color: 'sun', example: true },
];
