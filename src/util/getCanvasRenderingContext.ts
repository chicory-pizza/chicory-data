function getCanvasRenderingContext(
	canvas: HTMLCanvasElement,
	alpha: boolean,
): CanvasRenderingContext2D;

function getCanvasRenderingContext(
	canvas: OffscreenCanvas,
	alpha: boolean,
): OffscreenCanvasRenderingContext2D;

function getCanvasRenderingContext<
	T extends HTMLCanvasElement | OffscreenCanvas,
>(
	canvas: T,
	alpha: boolean,
): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D {
	const ctx = canvas.getContext('2d', {
		alpha,
	});

	if (!ctx) {
		throw new Error('Canvas rendering context is missing');
	}

	ctx.imageSmoothingEnabled = false;
	return ctx;
}

export default getCanvasRenderingContext;
