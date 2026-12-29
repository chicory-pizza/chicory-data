import {Button, Group, Modal, Stack} from '@mantine/core';
import {fileOpen, fileSave} from 'browser-fs-access';
import {deflate} from 'pako';
import {useState} from 'react';
import tinycolor from 'tinycolor2';
import {z} from 'zod/mini';

import CanvasTamperedAlert from '../../common/CanvasTamperedAlert';
import ErrorBoundary from '../../common/ErrorBoundary';
import MessageBox from '../../common/MessageBox';
import ColorGrid from '../../palette/ColorGrid';
import type {PaletteType} from '../../palette/types/PaletteType';
import getCanvasRenderingContext from '../../util/getCanvasRenderingContext';
import GeoPreview from '../common/GeoPreview';
import {useCurrentCoordinatesNonNullable} from '../CurrentCoordinatesContext';
import {
	EXPORT_TERRAIN_PIXEL_COLORS,
	GEO_HEIGHT,
	GEO_WIDTH,
	PIXEL_COLORS_EXPLANATIONS,
} from '../GeoConstants';
import type {LevelType} from '../types/LevelType';
import decodeGeoString from '../util/decodeGeoString';
import drawGeoToCanvas from '../util/drawGeoToCanvas';
import {useWorldDataNonNullable} from '../WorldDataContext';

function prepareCanvas() {
	return new OffscreenCanvas(GEO_WIDTH, GEO_HEIGHT);
}

function generateColorsToGameBytes() {
	const bytes: Array<{
		byte: number;
		r: number;
		g: number;
		b: number;
	}> = [];

	EXPORT_TERRAIN_PIXEL_COLORS.forEach((color, byte) => {
		const colorObj = tinycolor(color);
		const rgb = colorObj.toRgb();

		// Browser canvas has annoyingly imprecise color :(
		// Fuzz the numbers a bit and hope for the best
		for (let r = -2; r <= 2; r += 1) {
			for (let g = -2; g <= 2; g += 1) {
				for (let b = -2; b <= 2; b += 1) {
					bytes.push({
						byte,
						r: rgb.r + r,
						g: rgb.g + g,
						b: rgb.b + b,
					});
				}
			}
		}
	});

	return bytes;
}

type Props = Readonly<{
	isOpen: boolean;
	level: LevelType;
	onModalRequestClose: () => void;
}>;

export default function LevelTerrainEditorModal(props: Props) {
	const [currentCoordinates] = useCurrentCoordinatesNonNullable();
	const {dispatch} = useWorldDataNonNullable();

	const [errorMessage, setErrorMessage] = useState<string | null>(null);

	// Palettes
	const palettes: ReadonlyArray<PaletteType> = PIXEL_COLORS_EXPLANATIONS.map(
		(explanation) => {
			return {
				description: explanation.description,
				colors: explanation.colors.map((colorIndex) => {
					const colorObj = tinycolor(
						EXPORT_TERRAIN_PIXEL_COLORS.get(colorIndex),
					);
					const rgb = colorObj.toRgb();

					return [rgb.r, rgb.g, rgb.b];
				}),
			};
		},
	);

	async function openFile() {
		const blob = await fileOpen({
			extensions: ['.png'],
			description: 'PNG image',
		});

		setErrorMessage(null);

		if (blob.type === 'image/jpeg') {
			setErrorMessage(
				"Please don't use JPEG, it is likely to lose precise color info",
			);
			return;
		}

		const img = new Image();
		img.onload = () => {
			try {
				if (img.width !== GEO_WIDTH || img.height !== GEO_HEIGHT) {
					throw new Error(
						`Incorrect image resolution, it should be ${[GEO_WIDTH, GEO_HEIGHT].join('×')}`,
					);
				}

				const colorToBytes = generateColorsToGameBytes();

				const canvas = prepareCanvas();
				const ctx = getCanvasRenderingContext(canvas, {
					alpha: false,
					willReadFrequently: true,
				});
				ctx.clearRect(0, 0, canvas.width, canvas.height);
				ctx.drawImage(img, 0, 0);

				const pixels = [];
				for (let y = 0; y < img.height; y += 1) {
					for (let x = 0; x < img.width; x += 1) {
						const pixel = ctx.getImageData(x, y, 1, 1).data;

						if (pixel[3] !== 255) {
							throw new Error(
								'Transparency is unsupported, please make sure the image is fully opaque',
							);
						}

						const colorInfo = colorToBytes.find((info) => {
							return (
								info.r === pixel[0] &&
								info.g === pixel[1] &&
								info.b === pixel[2]
							);
						});

						if (colorInfo == null) {
							throw new Error(
								`Unsupported color found (R: ${pixel[0].toString()} G: ${pixel[1].toString()} B: ${pixel[2].toString()}) at pixel (X: ${(x + 1).toString()}, Y: ${(y + 1).toString()})`,
							);
						}

						pixels.push(colorInfo.byte);
					}
				}

				URL.revokeObjectURL(img.src);

				const encoded = new Uint8Array(pixels);

				dispatch({
					type: 'setLevelProperty',
					coordinates: currentCoordinates,
					key: 'geo',
					value: z.util.uint8ArrayToBase64(deflate(encoded)),
				});
				props.onModalRequestClose();
			} catch (ex) {
				if (ex instanceof Error) {
					setErrorMessage(ex.message);
				}

				throw ex;
			}
		};
		img.onerror = () => {
			setErrorMessage('There was a problem loading the image.');
		};
		img.src = URL.createObjectURL(blob);
	}

	async function saveFile() {
		setErrorMessage(null);

		const canvas = prepareCanvas();
		const ctx = getCanvasRenderingContext(canvas, {alpha: false});
		drawGeoToCanvas({
			colors: EXPORT_TERRAIN_PIXEL_COLORS,
			ctx,
			geo: decodeGeoString(props.level.geo),
			scale: 1,
			geoPaintBuffer: null,
		});

		let blob: Blob;
		try {
			blob = await canvas.convertToBlob();
		} catch (error) {
			console.error(error);
			setErrorMessage('There was a problem saving the level terrain image.');
			return;
		}

		try {
			await fileSave(blob, {
				fileName: `Level Geometry (${[currentCoordinates[0], currentCoordinates[1], currentCoordinates[2]].join('_')})`,
				extensions: ['.png'],
				description: 'PNG image',
			});
		} catch (error) {
			const isAborted =
				error instanceof DOMException && error.name === 'AbortError';
			if (!isAborted) {
				console.error(error);
				setErrorMessage('There was a problem saving the level terrain image.');
			}
		}
	}

	return (
		<Modal
			onClose={props.onModalRequestClose}
			opened={props.isOpen}
			size="auto"
			title="Edit level terrain"
		>
			<ErrorBoundary>
				<Stack>
					<CanvasTamperedAlert startCheck={props.isOpen} />

					{errorMessage != null ? (
						<MessageBox message={errorMessage} type="ERROR" />
					) : null}

					<Group align="flex-start">
						<Stack gap="xs">
							<p>Save this current terrain and use your image editor:</p>

							<Group gap="xs">
								<GeoPreview
									colors={EXPORT_TERRAIN_PIXEL_COLORS}
									geoPaintBuffer={null}
									level={props.level}
									mapMouseMoveCoordinates={null}
									scale={1}
									useDevicePixelRatio={false}
								/>

								<Button onClick={saveFile} variant="default">
									Save
								</Button>
							</Group>

							<p>
								Or to start from scratch, create a {GEO_WIDTH}×{GEO_HEIGHT}{' '}
								resolution PNG image.
							</p>

							<p>Use these colors for terrain:</p>

							<ColorGrid palettes={palettes} />
						</Stack>

						<Stack gap="xs">
							<p>Then load your image:</p>

							<div>
								<Button onClick={openFile} variant="default">
									Load image
								</Button>
							</div>
						</Stack>
					</Group>
				</Stack>
			</ErrorBoundary>
		</Modal>
	);
}
