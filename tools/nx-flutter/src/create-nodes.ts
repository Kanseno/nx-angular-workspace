import type {
  CreateNodes,
  CreateNodesResult,
  ProjectConfiguration,
  TargetConfiguration,
} from '@nx/devkit';
import { existsSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { readPubspec } from './pubspec';

const BIN = '"$NX_WORKSPACE_ROOT"/tools/nx-flutter/bin';
const CACHED_INPUTS = [
  'default',
  '^default',
  '{workspaceRoot}/.fvmrc',
  '{workspaceRoot}/tools/nx-flutter/bin/*',
];
const IGNORED_SEGMENTS = new Set([
  'build',
  '.dart_tool',
  '.symlinks',
  'node_modules',
  '.fvm',
]);

/** True when `root` should become a Dart project (not the workspace root, not generated/nested). */
export function isDartProjectRoot(
  root: string,
  allPubspecRoots: readonly string[],
): boolean {
  if (root === '.' || root === '') return false;
  const segments = root.split('/');
  if (segments.some((segment) => IGNORED_SEGMENTS.has(segment))) return false;
  return !allPubspecRoots.some(
    (other) => other !== '.' && other !== '' && root.startsWith(`${other}/`),
  );
}

function command(
  tool: 'flutter' | 'dart',
  args: string,
  extra: Partial<TargetConfiguration> = {},
): TargetConfiguration {
  return {
    executor: 'nx:run-commands',
    options: { command: `${BIN}/${tool} ${args}`, cwd: '{projectRoot}' },
    ...extra,
  };
}

function cached(
  tool: 'flutter' | 'dart',
  args: string,
  outputs?: string[],
): TargetConfiguration {
  return command(tool, args, {
    cache: true,
    inputs: CACHED_INPUTS,
    dependsOn: ['pub-get'],
    ...(outputs ? { outputs } : {}),
  });
}

function inferProject(
  workspaceRoot: string,
  root: string,
  name: string,
): ProjectConfiguration {
  const has = (path: string) => existsSync(join(workspaceRoot, root, path));
  const hasAndroid = has('android');
  const hasIos = has('ios');
  const isApp = hasAndroid || hasIos || has('lib/main.dart');

  const targets: Record<string, TargetConfiguration> = {
    'pub-get': command('flutter', 'pub get', { cache: false }),
    lint: cached('flutter', 'analyze'),
    format: cached('dart', 'format --output=none --set-exit-if-changed .'),
  };
  if (has('test')) targets['test'] = cached('flutter', 'test');
  if (hasAndroid) {
    targets['build'] = cached('flutter', 'build apk --release', [
      '{projectRoot}/build/app/outputs',
    ]);
  }
  if (hasIos) {
    targets['build-ios'] = cached(
      'flutter',
      'build ios --release --no-codesign',
      ['{projectRoot}/build/ios'],
    );
  }
  if (isApp) {
    const run = () =>
      command('flutter', 'run', {
        cache: false,
        continuous: true,
        dependsOn: ['pub-get'],
      });
    targets['run'] = run();
    targets['serve'] = run();
  }

  return {
    root,
    ...(has('project.json') ? {} : { name }),
    projectType: isApp ? 'application' : 'library',
    targets,
  };
}

export const createNodes: CreateNodes = [
  '**/pubspec.yaml',
  (files, _options, context) => {
    const roots = files.map((file) => posix.normalize(dirname(file)));
    return files.map((file, index): [string, CreateNodesResult] => {
      const root = roots[index] ?? '.';
      if (!isDartProjectRoot(root, roots)) return [file, {}];
      const pubspec = readPubspec(join(context.workspaceRoot, file));
      if (!pubspec) return [file, {}];
      return [
        file,
        {
          projects: {
            [root]: inferProject(context.workspaceRoot, root, pubspec.name),
          },
        },
      ];
    });
  },
];
