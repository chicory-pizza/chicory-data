import '@testing-library/jest-dom/vitest';
import {
	// eslint-disable-next-line testing-library/no-manual-cleanup
	cleanup as cleanupTestingLibrary,
	configure as configureTestingLibrary,
} from '@testing-library/react';
import {afterEach, vi} from 'vitest';

import '../src/util/shimRequestIdleCallback';

vi.mock(import('../src/CustomMantine'));
vi.mock(import('../src/util/ConsoleNoJest'));
vi.mock(import('../src/util/transformImageImport'));
vi.mock(import('../src/levelEditor/util/loadLevelData'));

Element.prototype.scrollIntoView = vi.fn();

// https://mantine.dev/guides/vitest/#configuration
if (!window.matchMedia) {
	window.matchMedia = (query) => {
		return {
			matches: false,
			media: query,
			onchange: null,
			// eslint-disable-next-line @typescript-eslint/no-deprecated
			addListener: vi.fn(),
			// eslint-disable-next-line @typescript-eslint/no-deprecated
			removeListener: vi.fn(),
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
			dispatchEvent: vi.fn(),
		};
	};
}

if (!window.IntersectionObserver) {
	window.IntersectionObserver = class IntersectionObserver {
		root = null;
		rootMargin = '0px 0px 0px 0px';
		scrollMargin = '0px 0px 0px 0px';
		thresholds = [0];

		disconnect = vi.fn();
		observe = vi.fn();
		takeRecords() {
			return [];
		}
		unobserve = vi.fn();
	};
}

if (!document.fonts) {
	Object.defineProperty(document, 'fonts', {
		writable: true,
		value: {
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
		},
	});
}

if (!window.OffscreenCanvas) {
	// @ts-expect-error polyfill until jsdom has it
	window.OffscreenCanvas = class OffscreenCanvas {
		#canvas = document.createElement('canvas');
		width = 0;
		height = 0;

		constructor(width: number, height: number) {
			this.#canvas.width = width;
			this.#canvas.height = height;

			return this;
		}

		convertToBlob(options?: ImageEncodeOptions): Promise<Blob> {
			return new Promise((resolve, reject) => {
				this.#canvas.toBlob(
					(blob) => {
						if (blob) {
							resolve(blob);
						} else {
							reject(new Error('Cannot create blob'));
						}
					},
					options?.type,
					options?.quality,
				);
			});
		}

		getContext(contextId: OffscreenRenderingContextId, options?: unknown) {
			if (contextId !== '2d') {
				throw new Error(`${contextId} not implemented in tests`);
			}

			return this.#canvas.getContext('2d', options);
		}

		// window.createImageBitmap() is not implemented in jsdom
		transferToImageBitmap = vi.fn();

		oncontextlost = vi.fn();
		oncontextrestored = vi.fn();
		addEventListener = vi.fn();
		removeEventListener = vi.fn();
		dispatchEvent = vi.fn();
	};
}

configureTestingLibrary({reactStrictMode: true});

// https://testing-library.com/docs/react-testing-library/setup#auto-cleanup-in-vitest
afterEach(() => {
	cleanupTestingLibrary();
});
