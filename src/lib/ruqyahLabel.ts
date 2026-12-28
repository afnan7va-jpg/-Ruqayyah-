import { RuqyahItem } from '../data/ruqyahData';

/**
 * Returns a concise, recognizable label for where the user paused in a Ruqyah session.
 * - Quran: extracts the verse reference in brackets (e.g. "البقرة: 102"), falling back to title.
 * - Sunnah: extracts the first few words of the supplication so it is immediately recognizable.
 */
export function getRuqyahShortLabel(item: RuqyahItem): string {
  if (item.section === 'quran') {
    const match = item.text.match(/\[([^\]]+)\]/);
    if (match && match[1]) {
      return match[1].trim();
    }
    return item.title.replace(/^من\s+/, '').trim();
  }

  const cleaned = item.text
    .replace(/[«»"“”()[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const words = cleaned.split(' ').slice(0, 5).join(' ');
  return cleaned.split(' ').length > 5 ? `${words}…` : words;
}
