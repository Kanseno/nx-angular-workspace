import type { CreateNodesResult } from '@nx/devkit';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createNodes } from './index';

const CACHED_INPUTS = [
  'default',
  '^default',
  '{workspaceRoot}/.fvmrc',
  '{workspaceRoot}/tools/nx-flutter/bin/*',
];

describe('createNodes', () => {
  let workspaceRoot: string;

  beforeEach(() => {
    workspaceRoot = mkdtempSync(join(tmpdir(), 'nx-flutter-nodes-'));
  });

  afterEach(() => rmSync(workspaceRoot, { recursive: true, force: true }));

  function file(path: string, content = ''): string {
    const abs = join(workspaceRoot, path);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content);
    return path;
  }

  function dir(path: string): void {
    mkdirSync(join(workspaceRoot, path), { recursive: true });
  }

  async function infer(
    files: string[],
  ): Promise<Record<string, CreateNodesResult>> {
    const [pattern, fn] = createNodes;
    expect(pattern).toBe('**/pubspec.yaml');
    const results = await fn(files, undefined, {
      workspaceRoot,
      nxJsonConfiguration: {},
    });
    return Object.fromEntries(results);
  }

  function projectOf(result: CreateNodesResult | undefined, root: string) {
    const project = result?.projects?.[root];
    if (!project) throw new Error(`no project inferred for ${root}`);
    return project;
  }

  it('infers an application with all targets', async () => {
    const pubspec = file('apps/mobile/pubspec.yaml', 'name: mobile\n');
    dir('apps/mobile/android');
    dir('apps/mobile/ios');
    dir('apps/mobile/test');
    file('apps/mobile/lib/main.dart');

    const results = await infer([pubspec]);
    const project = projectOf(results[pubspec], 'apps/mobile');
    const targets = project.targets ?? {};

    expect(project.name).toBe('mobile');
    expect(project.projectType).toBe('application');
    expect(Object.keys(targets).sort()).toEqual(
      [
        'pub-get',
        'lint',
        'format',
        'test',
        'build',
        'build-ios',
        'run',
        'serve',
      ].sort(),
    );
    expect(targets['build']?.options?.command).toBe(
      '"$NX_WORKSPACE_ROOT"/tools/nx-flutter/bin/flutter build apk --release',
    );
    expect(targets['build']?.outputs).toEqual([
      '{projectRoot}/build/app/outputs',
    ]);
    expect(targets['build-ios']?.options?.command).toBe(
      '"$NX_WORKSPACE_ROOT"/tools/nx-flutter/bin/flutter build ios --release --no-codesign',
    );
    expect(targets['build-ios']?.outputs).toEqual(['{projectRoot}/build/ios']);
    expect(targets['lint']?.options?.command).toBe(
      '"$NX_WORKSPACE_ROOT"/tools/nx-flutter/bin/flutter analyze',
    );
    expect(targets['format']?.options?.command).toBe(
      '"$NX_WORKSPACE_ROOT"/tools/nx-flutter/bin/dart format --output=none --set-exit-if-changed .',
    );
    expect(targets['test']?.options?.command).toBe(
      '"$NX_WORKSPACE_ROOT"/tools/nx-flutter/bin/flutter test',
    );
    expect(targets['pub-get']?.options?.command).toBe(
      '"$NX_WORKSPACE_ROOT"/tools/nx-flutter/bin/flutter pub get',
    );
    expect(targets['run']?.options?.command).toBe(
      '"$NX_WORKSPACE_ROOT"/tools/nx-flutter/bin/flutter run',
    );
    expect(targets['lint']?.options?.cwd).toBe('{projectRoot}');

    for (const name of ['lint', 'format', 'test', 'build', 'build-ios']) {
      expect(targets[name]?.cache, name).toBe(true);
      expect(targets[name]?.inputs, name).toEqual(CACHED_INPUTS);
      expect(targets[name]?.dependsOn, name).toEqual(['pub-get']);
    }
    expect(targets['pub-get']?.cache).toBe(false);
    expect(targets['pub-get']?.dependsOn).toBeUndefined();
    for (const name of ['run', 'serve']) {
      expect(targets[name]?.cache, name).toBe(false);
      expect(targets[name]?.continuous, name).toBe(true);
      expect(targets[name]?.dependsOn, name).toEqual(['pub-get']);
    }
  });

  it('infers a library without platform targets', async () => {
    const pubspec = file(
      'libs/api/client-dart/pubspec.yaml',
      'name: client_dart\n',
    );
    file('libs/api/client-dart/lib/client_dart.dart');
    dir('libs/api/client-dart/test');

    const results = await infer([pubspec]);
    const project = projectOf(results[pubspec], 'libs/api/client-dart');

    expect(project.projectType).toBe('library');
    expect(Object.keys(project.targets ?? {}).sort()).toEqual(
      ['pub-get', 'lint', 'format', 'test'].sort(),
    );
  });

  it('omits test target without test dir', async () => {
    const pubspec = file('apps/mobile/pubspec.yaml', 'name: mobile\n');
    dir('apps/mobile/android');

    const results = await infer([pubspec]);
    const targets = projectOf(results[pubspec], 'apps/mobile').targets ?? {};

    expect(targets['test']).toBeUndefined();
    expect(targets['build']).toBeDefined();
    expect(targets['build-ios']).toBeUndefined();
  });

  it('ignores nested and root pubspecs', async () => {
    const files = [
      file('pubspec.yaml', 'name: workspace\n'),
      file('apps/mobile/pubspec.yaml', 'name: mobile\n'),
      file('apps/mobile/ios/.symlinks/plugins/foo/pubspec.yaml', 'name: foo\n'),
      file('apps/mobile/build/x/pubspec.yaml', 'name: x\n'),
      file('apps/mobile/example/pubspec.yaml', 'name: example\n'),
      file('node_modules/pkg/pubspec.yaml', 'name: pkg\n'),
      file('apps/other/.dart_tool/y/pubspec.yaml', 'name: y\n'),
    ];
    dir('apps/mobile/ios');

    const results = await infer(files);
    const roots = Object.values(results).flatMap((r) =>
      Object.keys(r.projects ?? {}),
    );

    expect(roots).toEqual(['apps/mobile']);
  });

  it('skips invalid pubspec', async () => {
    const broken = file('apps/broken/pubspec.yaml', ': : :\n  - [');
    const nameless = file('apps/nameless/pubspec.yaml', 'version: 1.0.0\n');
    const ok = file('apps/ok/pubspec.yaml', 'name: ok\n');

    const results = await infer([broken, nameless, ok]);

    expect(results[broken]?.projects ?? {}).toEqual({});
    expect(results[nameless]?.projects ?? {}).toEqual({});
    expect(projectOf(results[ok], 'apps/ok').name).toBe('ok');
  });

  it('uses project.json name when present', async () => {
    const pubspec = file('apps/mobile/pubspec.yaml', 'name: mobile_app\n');
    file('apps/mobile/project.json', '{ "name": "mobile" }');

    const results = await infer([pubspec]);
    const project = projectOf(results[pubspec], 'apps/mobile');

    expect(project).not.toHaveProperty('name');
  });
});
