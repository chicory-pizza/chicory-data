function getCanvasRenderingContext(
	canvas: HTMLCanvasElement,
	options?: CanvasRenderingContext2DSettings,
): CanvasRenderingContext2D;

function getCanvasRenderingContext(
	canvas: OffscreenCanvas,
	options?: CanvasRenderingContext2DSettings,
): OffscreenCanvasRenderingContext2D;

function getCanvasRenderingContext<
	T extends HTMLCanvasElement | OffscreenCanvas,
>(
	canvas: T,
	options?: CanvasRenderingContext2DSettings,
): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D {
	const ctx = canvas.getContext('2d', options);

	if (!ctx) {
		throw new Error('Canvas rendering context is missing');
	}

	ctx.imageSmoothingEnabled = false;
	return ctx;
}

export default getCanvasRenderingContext;
