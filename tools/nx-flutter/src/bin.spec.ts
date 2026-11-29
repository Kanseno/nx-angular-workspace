import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  mkdtempSync,
  mkdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const binDir = resolve(import.meta.dirname, '../bin');

function writeExecutable(path: string, body: string): void {
  writeFileSync(path, `#!/usr/bin/env bash\n${body}\n`);
  chmodSync(path, 0o755);
}

describe('flutter / dart wrapper', () => {
  let workspace: string;
  let fakeBin: string;

  beforeEach(() => {
    workspace = mkdtempSync(join(tmpdir(), 'nx-flutter-bin-'));
    fakeBin = join(workspace, 'fake-bin');
    mkdirSync(fakeBin);
    mkdirSync(join(workspace, 'apps/mobile'), { recursive: true });
    writeFileSync(join(workspace, '.fvmrc'), '{\n  "flutter": "3.50.1"\n}\n');
  });

  afterEach(() => rmSync(workspace, { recursive: true, force: true }));

  function fakeFlutter(version: string): void {
    for (const tool of ['flutter', 'dart']) {
      writeExecutable(
        join(fakeBin, tool),
        `if [ "$1" = "--version" ] && [ "$2" = "--machine" ]; then echo '{"frameworkVersion":"${version}"}'; exit 0; fi\necho "${tool.toUpperCase()}ARGS:$*"`,
      );
    }
  }

  function run(
    tool: 'flutter' | 'dart',
    args: string[],
    env: Record<string, string> = {},
  ) {
    return spawnSync(join(binDir, tool), args, {
      cwd: join(workspace, 'apps/mobile'),
      encoding: 'utf8',
      env: {
        PATH: `${fakeBin}:/usr/bin:/bin`,
        HOME: workspace,
        NX_FLUTTER_NO_FVM: '1',
        ...env,
      },
    });
  }

  it('passes args through when version matches', () => {
    fakeFlutter('3.50.1');
    const result = run('flutter', ['analyze', '--fatal-infos']);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('FLUTTERARGS:analyze --fatal-infos');
  });

  it('runs dart through the same check', () => {
    fakeFlutter('3.50.1');
    const result = run('dart', ['format', '.']);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('DARTARGS:format .');
  });

  it('fails on version mismatch', () => {
    fakeFlutter('3.49.0');
    const result = run('flutter', ['test']);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('expected Flutter 3.50.1, found 3.49.0');
    expect(result.stdout).not.toContain('FLUTTERARGS');
  });

  it('fails when no .fvmrc is found', () => {
    fakeFlutter('3.50.1');
    rmSync(join(workspace, '.fvmrc'));
    const result = run('flutter', ['test']);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('.fvmrc');
  });

  it('uses fvm when available', () => {
    fakeFlutter('3.50.1');
    writeExecutable(join(fakeBin, 'fvm'), 'echo "FVM:$*"');
    const result = run('flutter', ['test'], { NX_FLUTTER_NO_FVM: '' });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('FVM:flutter test');
  });
});
