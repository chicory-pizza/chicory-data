import getCanvasRenderingContext from './getCanvasRenderingContext';

// Some browsers (e.g. Safari's advanced tracking and fingerprinting protection,
// Firefox's privacy.resistFingerprinting) tamper HTML5 canvas so it returns
// inaccurate colors when examining each individual pixel
export default function checkCanvasTampering() {
	const canvas = new OffscreenCanvas(1, 1);
	const ctx = getCanvasRenderingContext(canvas, {
		alpha: false,
		willReadFrequently: true,
	});

	ctx.fillStyle = '#add8e6'; // lightblue
	ctx.fillRect(0, 0, 1, 1);

	const pixel = ctx.getImageData(0, 0, 1, 1).data;
	const result = pixel[0] === 173 && pixel[1] === 216 && pixel[2] === 230;

	return !result;
}
