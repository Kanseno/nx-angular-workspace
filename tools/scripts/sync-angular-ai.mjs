// Re-télécharge les guidelines IA officielles d'Angular dans docs/ai/.
import { writeFile } from 'node:fs/promises';

const files = {
  'docs/ai/angular-best-practices.md':
    'https://angular.dev/assets/context/best-practices.md',
  'docs/ai/angular-guidelines.md':
    'https://angular.dev/assets/context/AGENTS.md',
};
const today = new Date().toISOString().slice(0, 10);

for (const [dest, url] of Object.entries(files)) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const header = `<!-- Source officielle : ${url} (récupéré le ${today}). Ne pas modifier à la main : re-télécharger avec \`npm run ai:sync-angular\`. -->\n\n`;
  await writeFile(dest, header + (await res.text()));
  console.log(`✔ ${dest}`);
}
