import { cpSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

// Seuls les artefacts compilés entrent dans le carnet, sans lien vers le workspace pnpm.
const source = resolve(process.argv[2] ?? '../../dice-roller/frontend', 'projects');
const names = [
  'dice-contracts',
  'dice-application',
  'dice-animation',
  'dice-angular',
  'dice-adapter-http',
  'dice-ui',
];
const manifests = new Map(
  names.map((name) => {
    const pkg = JSON.parse(readFileSync(resolve(source, name, 'dist/package.json'), 'utf8'));
    return [pkg.name, pkg];
  }),
);
for (const name of names) {
  const pkg = manifests.get('@thomas-schaller/' + name);
  for (const [dependency, version] of Object.entries(pkg.dependencies ?? {})) {
    if (version === 'workspace:*') pkg.dependencies[dependency] = manifests.get(dependency).version;
  }
  const destination = resolve('vendor', name);
  mkdirSync(destination, { recursive: true });
  cpSync(resolve(source, name, 'dist'), destination, { recursive: true });
  writeFileSync(resolve(destination, 'package.json'), JSON.stringify(pkg, null, 2));
}
