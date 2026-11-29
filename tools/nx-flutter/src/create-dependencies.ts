import {
  DependencyType,
  type CreateDependencies,
  type RawProjectGraphDependency,
} from '@nx/devkit';
import { existsSync } from 'node:fs';
import { join, posix } from 'node:path';
import { readPubspec } from './pubspec';

function pathOf(spec: unknown): string | null {
  if (typeof spec !== 'object' || spec === null) return null;
  const path: unknown = (spec as Record<string, unknown>)['path'];
  return typeof path === 'string' ? path : null;
}

/** Static dependencies from `path:` entries between Dart projects. */
export const createDependencies: CreateDependencies = (_options, context) => {
  const hasPubspec = (root: string) =>
    existsSync(join(context.workspaceRoot, root, 'pubspec.yaml'));

  const dartProjectByRoot = new Map<string, string>();
  for (const [name, project] of Object.entries(context.projects)) {
    if (hasPubspec(project.root)) dartProjectByRoot.set(project.root, name);
  }

  const dependencies: RawProjectGraphDependency[] = [];
  for (const [root, source] of dartProjectByRoot) {
    const sourceFile = posix.join(root, 'pubspec.yaml');
    const pubspec = readPubspec(join(context.workspaceRoot, sourceFile));
    if (!pubspec) continue;
    const specs = [
      ...Object.values(pubspec.dependencies),
      ...Object.values(pubspec.devDependencies),
    ];
    for (const spec of specs) {
      const path = pathOf(spec);
      if (path === null) continue;
      const targetRoot = posix
        .normalize(posix.join(root, path))
        .replace(/\/+$/, '');
      const target = dartProjectByRoot.get(targetRoot);
      if (!target || target === source) continue;
      dependencies.push({
        source,
        target,
        sourceFile,
        type: DependencyType.static,
      });
    }
  }
  return dependencies;
};
