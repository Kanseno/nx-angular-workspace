import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { Rive, ViewModelInstance } from '@rive-app/canvas';
import {
  CardStyle,
  MerchantTheme,
} from '@nx-angular-workspace/loyalty-card-util-theme';
import { LoyaltyCard } from '../loyalty-card/loyalty-card';
import {
  CardAnimationRequest,
  pointerToPercent,
  RiveCardColorName,
  RiveCardData,
  toRiveCardData,
} from './rive-card-data';
import {
  RIVE_CARD_FILE_URL,
  RIVE_RUNTIME_LOADER,
  RIVE_WASM_URL,
  RiveRuntime,
} from './rive-runtime';

const COLOR_NAMES: readonly RiveCardColorName[] = [
  'surface',
  'onSurface',
  'primary',
  'onPrimary',
  'stampEmpty',
];

/** A decoded image handed to the Rive view model; released with `unref()`. */
type RiveImage = Awaited<ReturnType<RiveRuntime['decodeImage']>>;

/**
 * Loyalty card drawn by Rive (`/rive/loyalty-card.riv`), with the HTML card as
 * server render, fallback and screen reader text.
 *
 * In the browser, after the first render, the Rive runtime is imported on demand.
 * Once the file is loaded the canvas fades in over the HTML card, which stays in the
 * DOM visually hidden. If anything fails (runtime, wasm, file, canvas) the HTML card
 * simply stays and `ready` emits `false`.
 */
@Component({
  selector: 'lc-rive-card',
  imports: [LoyaltyCard],
  templateUrl: './rive-card.html',
  styleUrl: './rive-card.scss',
  host: {
    '(pointermove)': 'onPointerMove($event)',
    '(pointerleave)': 'onPointerLeave()',
    '(pointercancel)': 'onPointerLeave()',
  },
})
export class RiveCard {
  readonly theme = input.required<MerchantTheme>();
  /** Stamps earned so far; clamped to `[0, theme.stampsRequired]`. */
  readonly stamps = input.required<number>();
  /** Card direction; defaults to the merchant's `cardStyle`. */
  readonly style = input<CardStyle | undefined>();
  /** Plays a one-shot animation each time a request with a new `id` arrives. */
  readonly animation = input<CardAnimationRequest | null>(null);
  /** `true` once the Rive card shows, `false` if it fell back to the HTML card. */
  readonly ready = output<boolean>();

  protected readonly live = signal(false);

  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly loadRuntime = inject(RIVE_RUNTIME_LOADER);
  private readonly data = computed(() =>
    toRiveCardData(
      this.theme(),
      this.stamps(),
      this.style() ?? this.theme().cardStyle,
    ),
  );
  /** Set once the file is loaded and bound; every write to Rive goes through it. */
  private readonly viewModel = signal<ViewModelInstance | null>(null);

  private runtime: RiveRuntime | null = null;
  private rive: Rive | null = null;
  private destroyed = false;
  private settled = false;
  private reducedMotion = false;
  private lastAnimationId: number | null = null;
  private logoUrl: string | null = null;
  private logo: RiveImage | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private motionQuery: MediaQueryList | null = null;

  constructor() {
    effect(() => {
      const viewModel = this.viewModel();
      const data = this.data();
      const request = this.animation();
      if (!viewModel) {
        return;
      }
      untracked(() => {
        // Data first, so `stampAdded` animates the stamp that was just set.
        this.push(viewModel, data);
        if (request && request.id !== this.lastAnimationId) {
          this.lastAnimationId = request.id;
          viewModel.trigger(request.kind)?.trigger();
        }
      });
    });

    afterNextRender(() => {
      void this.start();
    });

    inject(DestroyRef).onDestroy(() => this.teardown());
  }

  protected onPointerMove(event: PointerEvent): void {
    const viewModel = this.viewModel();
    if (!viewModel || this.reducedMotion) {
      return;
    }
    const { x, y } = pointerToPercent(
      event.clientX,
      event.clientY,
      this.canvas().nativeElement.getBoundingClientRect(),
    );
    this.setPointer(viewModel, x, y, true);
  }

  protected onPointerLeave(): void {
    const viewModel = this.viewModel();
    if (viewModel) {
      this.setPointer(viewModel, 50, 50, false);
    }
  }

  private async start(): Promise<void> {
    try {
      const runtime = await this.loadRuntime();
      if (this.destroyed) {
        return;
      }
      runtime.RuntimeLoader.setWasmUrl(RIVE_WASM_URL);
      // Self-hosted only: never fall back to the CDN.
      runtime.RuntimeLoader.setWasmFallbackUrl(null);
      this.runtime = runtime;
      this.rive = new runtime.Rive({
        src: RIVE_CARD_FILE_URL,
        canvas: this.canvas().nativeElement,
        artboard: 'Card',
        stateMachine: 'Card',
        autoplay: true,
        autoBind: true,
        onLoad: () => this.onLoaded(),
        onLoadError: () => this.fail(),
      });
    } catch {
      this.fail();
    }
  }

  private onLoaded(): void {
    const rive = this.rive;
    const viewModel = rive?.viewModelInstance;
    if (!rive || !viewModel || this.destroyed) {
      this.fail();
      return;
    }
    rive.resizeDrawingSurfaceToCanvas();
    const canvas = this.canvas().nativeElement;
    if (typeof ResizeObserver === 'function') {
      this.resizeObserver = new ResizeObserver(() =>
        this.rive?.resizeDrawingSurfaceToCanvas(),
      );
      this.resizeObserver.observe(canvas);
    }
    this.watchReducedMotion(viewModel);
    this.viewModel.set(viewModel);
    this.live.set(true);
    this.settle(true);
  }

  private push(viewModel: ViewModelInstance, data: RiveCardData): void {
    const name = viewModel.string('name');
    const reward = viewModel.string('reward');
    const stampsRequired = viewModel.number('stampsRequired');
    const stamps = viewModel.number('stamps');
    const style = viewModel.enum('style');
    if (name) name.value = data.name;
    if (reward) reward.value = data.reward;
    if (stampsRequired) stampsRequired.value = data.stampsRequired;
    if (stamps) stamps.value = data.stamps;
    if (style) style.value = data.style;
    for (const colorName of COLOR_NAMES) {
      const argb = data.colors[colorName];
      viewModel
        .color(colorName)
        ?.argb(
          (argb >>> 24) & 0xff,
          (argb >>> 16) & 0xff,
          (argb >>> 8) & 0xff,
          argb & 0xff,
        );
    }
    void this.loadLogo(viewModel, data.logoUrl);
  }

  /** Fetches the merchant's PNG logo and hands it to the view model; keeps the default on failure. */
  private async loadLogo(
    viewModel: ViewModelInstance,
    url: string | null,
  ): Promise<void> {
    const runtime = this.runtime;
    if (!runtime || !url || url === this.logoUrl) {
      return;
    }
    this.logoUrl = url;
    try {
      const response = await fetch(url);
      if (!response.ok) {
        return;
      }
      const image = await runtime.decodeImage(
        new Uint8Array(await response.arrayBuffer()),
      );
      if (this.destroyed || this.logoUrl !== url) {
        image.unref();
        return;
      }
      const property = viewModel.image('logo');
      if (property) {
        property.value = image;
      }
      this.logo?.unref();
      this.logo = image;
    } catch {
      // Keep the logo the file was published with.
    }
  }

  private watchReducedMotion(viewModel: ViewModelInstance): void {
    if (typeof matchMedia !== 'function') {
      return;
    }
    this.motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
    this.applyReducedMotion(viewModel, this.motionQuery.matches);
    this.motionQuery.addEventListener('change', this.onMotionChange);
  }

  private readonly onMotionChange = (event: MediaQueryListEvent): void => {
    const viewModel = this.viewModel();
    if (viewModel) {
      this.applyReducedMotion(viewModel, event.matches);
    }
  };

  private applyReducedMotion(
    viewModel: ViewModelInstance,
    reduce: boolean,
  ): void {
    this.reducedMotion = reduce;
    const property = viewModel.boolean('reducedMotion');
    if (property) property.value = reduce;
    if (reduce) {
      this.setPointer(viewModel, 50, 50, false);
    }
  }

  private setPointer(
    viewModel: ViewModelInstance,
    x: number,
    y: number,
    hovering: boolean,
  ): void {
    const pointerX = viewModel.number('pointerX');
    const pointerY = viewModel.number('pointerY');
    const isHovering = viewModel.boolean('isHovering');
    if (pointerX) pointerX.value = x;
    if (pointerY) pointerY.value = y;
    if (isHovering) isHovering.value = hovering;
  }

  private fail(): void {
    this.teardownRive();
    this.live.set(false);
    this.settle(false);
  }

  private settle(ready: boolean): void {
    if (this.settled || this.destroyed) {
      return;
    }
    this.settled = true;
    this.ready.emit(ready);
  }

  private teardown(): void {
    this.destroyed = true;
    this.teardownRive();
  }

  private teardownRive(): void {
    this.viewModel.set(null);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.motionQuery?.removeEventListener('change', this.onMotionChange);
    this.motionQuery = null;
    this.logo?.unref();
    this.logo = null;
    this.logoUrl = null;
    this.rive?.cleanup();
    this.rive = null;
  }
}
