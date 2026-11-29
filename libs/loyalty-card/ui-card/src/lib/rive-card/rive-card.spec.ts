import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MOCK_MERCHANT_THEMES } from '@nx-angular-workspace/loyalty-card-util-theme/testing';
import { RiveCard } from './rive-card';
import { RIVE_RUNTIME_LOADER, RiveRuntime } from './rive-runtime';

describe('RiveCard', () => {
  let fixture: ComponentFixture<RiveCard>;
  let el: HTMLElement;
  let loader: ReturnType<typeof vi.fn<() => Promise<RiveRuntime>>>;
  let readyEvents: boolean[];

  beforeEach(async () => {
    loader = vi.fn<() => Promise<RiveRuntime>>();
    TestBed.configureTestingModule({
      imports: [RiveCard],
      providers: [{ provide: RIVE_RUNTIME_LOADER, useValue: loader }],
    });
    fixture = TestBed.createComponent(RiveCard);
    el = fixture.nativeElement;
    readyEvents = [];
    fixture.componentInstance.ready.subscribe((ready) =>
      readyEvents.push(ready),
    );
    fixture.componentRef.setInput('theme', MOCK_MERCHANT_THEMES.pizzapero);
    fixture.componentRef.setInput('stamps', 6);
  });

  const card = (): HTMLElement | null => el.querySelector('lc-loyalty-card');

  it('renders the HTML card with its text while Rive is not ready', async () => {
    loader.mockReturnValue(new Promise<RiveRuntime>(() => undefined));
    await fixture.whenStable();

    expect(card()?.textContent).toContain('6 tampons sur 10');
    expect(card()?.classList).not.toContain('visually-hidden');
    expect(readyEvents).toEqual([]);
  });

  it('hides the drawing from assistive technologies', async () => {
    loader.mockReturnValue(new Promise<RiveRuntime>(() => undefined));
    await fixture.whenStable();

    expect(el.querySelector('canvas')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
  });

  it('keeps the HTML card visible and reports false when Rive fails to load', async () => {
    loader.mockRejectedValue(new Error('chunk failed'));
    await fixture.whenStable();
    await Promise.resolve();
    await fixture.whenStable();

    expect(loader).toHaveBeenCalledTimes(1);
    expect(readyEvents).toEqual([false]);
    expect(card()?.classList).not.toContain('visually-hidden');
    expect(card()?.textContent).toContain('6 tampons sur 10');
  });
});
