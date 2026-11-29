import {
  DependencyType,
  type CreateDependenciesContext,
  type ProjectConfiguration,
} from '@nx/devkit';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDependencies } from './index';

describe('createDependencies', () => {
  let workspaceRoot: string;

  beforeEach(() => {
    workspaceRoot = mkdtempSync(join(tmpdir(), 'nx-flutter-deps-'));
  });

  afterEach(() => rmSync(workspaceRoot, { recursive: true, force: true }));

  function file(path: string, content: string): void {
    const abs = join(workspaceRoot, path);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content);
  }

  function context(
    projects: Record<string, string>,
  ): CreateDependenciesContext {
    const configs: Record<string, ProjectConfiguration> = {};
    for (const [name, root] of Object.entries(projects)) {
      configs[name] = { name, root };
    }
    return {
      workspaceRoot,
      projects: configs,
      externalNodes: {},
      nxJsonConfiguration: {},
      fileMap: { projectFileMap: {}, nonProjectFiles: [] },
      filesToProcess: { projectFileMap: {}, nonProjectFiles: [] },
    };
  }

  it('adds static dependency for path deps', async () => {
    file(
      'apps/mobile/pubspec.yaml',
      [
        'name: mobile',
        'dependencies:',
        '  client:',
        '    path: ../../libs/api/client-dart',
        'dev_dependencies:',
        '  testkit:',
        '    path: ../../libs/shared/testkit/',
      ].join('\n'),
    );
    file('libs/api/client-dart/pubspec.yaml', 'name: client\n');
    file('libs/shared/testkit/pubspec.yaml', 'name: testkit\n');

    const deps = await createDependencies(
      undefined,
      context({
        mobile: 'apps/mobile',
        'client-dart': 'libs/api/client-dart',
        testkit: 'libs/shared/testkit',
      }),
    );

    expect(deps).toEqual(
      expect.arrayContaining([
        {
          source: 'mobile',
          target: 'client-dart',
          sourceFile: 'apps/mobile/pubspec.yaml',
          type: DependencyType.static,
        },
        {
          source: 'mobile',
          target: 'testkit',
          sourceFile: 'apps/mobile/pubspec.yaml',
          type: DependencyType.static,
        },
      ]),
    );
    expect(deps).toHaveLength(2);
  });

  it('resolves and filters path dependencies', async () => {
    file(
      'apps/mobile/pubspec.yaml',
      [
        'name: mobile',
        'dependencies:',
        '  flutter:',
        '    sdk: flutter',
        '  http: ^1.2.0',
        '  client:',
        '    path: ./../../libs/api/client-dart',
        '  tooling:',
        '    path: ../../tools/nx-flutter',
        '  outside:',
        '    path: ../../../outside',
        '  self:',
        '    path: .',
        '  remote:',
        '    git: https://example.com/remote.git',
      ].join('\n'),
    );
    file('libs/api/client-dart/pubspec.yaml', 'name: client\n');

    const deps = await createDependencies(
      undefined,
      context({
        mobile: 'apps/mobile',
        'client-dart': 'libs/api/client-dart',
        'nx-flutter': 'tools/nx-flutter',
        shell: 'apps/shell',
      }),
    );

    expect(deps).toEqual([
      {
        source: 'mobile',
        target: 'client-dart',
        sourceFile: 'apps/mobile/pubspec.yaml',
        type: DependencyType.static,
      },
    ]);
  });

  it('ignores projects without a pubspec', async () => {
    file('apps/shell/project.json', '{}');

    const deps = await createDependencies(
      undefined,
      context({ shell: 'apps/shell' }),
    );

    expect(deps).toEqual([]);
  });
});
