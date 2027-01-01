import { existsSync } from 'node:fs';
import data from './projects.json';
import { parseProjects } from './project-schema';

export const projects = parseProjects(data);

for (const { slug, image } of projects) {
  if (!existsSync(`public${image}`)) throw new Error(`Missing artwork for ${slug}: ${image}`);
}
