import { logger } from '@nx/devkit';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

export interface Pubspec {
  name: string;
  dependencies: Record<string, unknown>;
  devDependencies: Record<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Reads a pubspec.yaml; returns null (with a warning) when it is unusable. */
export function readPubspec(absPath: string): Pubspec | null {
  let doc: unknown;
  try {
    doc = parse(readFileSync(absPath, 'utf8'));
  } catch (error) {
    logger.warn(`nx-flutter: ignoring ${absPath}: ${String(error)}`);
    return null;
  }
  if (!isRecord(doc) || typeof doc['name'] !== 'string' || !doc['name']) {
    logger.warn(`nx-flutter: ignoring ${absPath}: missing "name"`);
    return null;
  }
  const dependencies = doc['dependencies'];
  const devDependencies = doc['dev_dependencies'];
  return {
    name: doc['name'],
    dependencies: isRecord(dependencies) ? dependencies : {},
    devDependencies: isRecord(devDependencies) ? devDependencies : {},
  };
}
