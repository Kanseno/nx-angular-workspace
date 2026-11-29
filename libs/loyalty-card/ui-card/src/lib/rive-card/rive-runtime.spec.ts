import { riveRuntimeFromModule, RiveRuntime } from './rive-runtime';

describe('riveRuntimeFromModule', () => {
  const runtime = { RuntimeLoader: {} } as unknown as RiveRuntime;

  it('returns the module itself when it has named exports', () => {
    expect(riveRuntimeFromModule(runtime)).toBe(runtime);
  });

  it('unwraps a bundled CommonJS module exposed as default', () => {
    expect(riveRuntimeFromModule({ default: runtime })).toBe(runtime);
  });
});
