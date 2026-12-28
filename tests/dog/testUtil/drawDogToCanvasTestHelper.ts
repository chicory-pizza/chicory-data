import path from 'node:path';

import {loadImage} from '@napi-rs/canvas';

import drawDogToCanvas, {SIZE} from '../../../src/dog/drawDogToCanvas';
import type {ChosenHat} from '../../../src/dog/drawDogToCanvas';
import DOG_ANIMATIONS from '../../../src/dog/types/DogAnimations';
import {DOG_CLOTHES_LIST} from '../../../src/dog/types/DogClothesList';
import {DOG_EXPRESSION_LIST} from '../../../src/dog/types/DogExpressionList';
import {DOG_HAIR_LIST} from '../../../src/dog/types/DogHairList';
import {DOG_HAT_LIST} from '../../../src/dog/types/DogHatList';

const DOG_MODULE_DIRNAME = path.resolve(
	import.meta.dirname,
	'../../../src/dog/',
);

export default async function drawDogToCanvasTestHelper(options: {
	clothes: string;
	clothesColor: string;
	earColor?: string;
	customClothesImage?: CanvasImageSource | null;
	expression?: string;
	hair: string;
	hats: ReadonlyArray<
		Omit<ChosenHat, 'customImage'> & {
			customImage: CanvasImageSource | null;
		}
	>;
	headSkinImage?: CanvasImageSource | null;
	showBody?: boolean;
	skinColor: string;
	skinOutlineColor?: string;
}): Promise<Buffer> {
	// Clothes
	const clothesInfo = DOG_CLOTHES_LIST.find((clothes) => {
		return options.clothes === clothes.internalName;
	});

	if (!clothesInfo) {
		throw new Error('Invalid clothes ' + options.clothes);
	}

	// Hat
	const hats = await Promise.all(
		options.hats.map(async (chosenHat) => {
			// Hat
			const hatInfo = DOG_HAT_LIST.find((hat) => {
				return chosenHat.name === hat.internalName;
			});

			if (!hatInfo) {
				throw new Error('Invalid hat ' + chosenHat.name);
			}

			return {
				color: chosenHat.color,
				hatInfo: hatInfo,

				// Images
				hatShowHairExtra:
					hatInfo.showHairExtraImagePath != null
						? await loadImage(hatInfo.showHairExtraImagePath)
						: null,
				hat:
					hatInfo.internalName === 'Custom Hat' && chosenHat.customImage != null
						? chosenHat.customImage
						: hatInfo.imageWithPaddingPath != null
							? await loadImage(hatInfo.imageWithPaddingPath)
							: null,
				hatLayer2:
					hatInfo.layer2ImagePath != null
						? await loadImage(hatInfo.layer2ImagePath)
						: null,
			};
		}),
	);

	// Hair
	const hairInfo = DOG_HAIR_LIST.find((hair) => {
		return options.hair === hair.internalName;
	});

	if (!hairInfo) {
		throw new Error('Invalid hair ' + options.hair);
	}

	// Expression
	const expression = options.expression;
	let expressionInfo;
	if (expression != null) {
		expressionInfo = DOG_EXPRESSION_LIST.find((expression) => {
			return options.expression === expression.value;
		});

		if (!expressionInfo) {
			throw new Error('Invalid expression ' + expression);
		}
	}

	// Animation
	const animation = 'idle'; // only this for now
	const animationInfo = DOG_ANIMATIONS.get(animation);
	if (animationInfo == null) {
		throw new Error('Invalid animation ' + animation);
	}

	const idle2 = animationInfo.idle2[0];
	const idle1 = animationInfo.idle1[0];
	const ear = animationInfo.ear[0];

	// Start drawing!
	const canvas = document.createElement('canvas');
	canvas.width = SIZE;
	canvas.height = SIZE;

	drawDogToCanvas(
		canvas,
		{
			// @ts-expect-error node-canvas Image does not pass CanvasImageSource
			idle2: await loadImage(idle2),
			// @ts-expect-error node-canvas Image does not pass CanvasImageSource
			clothes:
				clothesInfo.internalName === 'Custom Tee' &&
				options.customClothesImage != null
					? options.customClothesImage
					: await loadImage(clothesInfo.imageWithPaddingPath),
			// @ts-expect-error node-canvas Image does not pass CanvasImageSource
			idle1: await loadImage(idle1),
			// @ts-expect-error node-canvas Image does not pass CanvasImageSource
			clothesLayer2:
				clothesInfo.layer2ImagePath != null
					? await loadImage(clothesInfo.layer2ImagePath)
					: null,

			// @ts-expect-error node-canvas Image does not pass CanvasImageSource
			head: await loadImage(
				expressionInfo != null
					? (expressionInfo.imageHQ ?? expressionInfo.image)
					: path.resolve(DOG_MODULE_DIRNAME, 'images/sprDog_head_0.png'),
			),
			// @ts-expect-error node-canvas Image does not pass CanvasImageSource
			headSkin: options.headSkinImage,
			// @ts-expect-error node-canvas Image does not pass CanvasImageSource
			hair: await loadImage(hairInfo.imageWithPaddingPath),

			// @ts-expect-error node-canvas Image does not pass CanvasImageSource
			ear: await loadImage(ear),
		},
		{
			clothesColor: options.clothesColor,
			earColor: options.earColor ?? options.skinColor,
			skinColor: options.skinColor,
			skinOutlineColor: options.skinOutlineColor,
		},
		{
			animationCacheKey: animation + '_0_',
			clothesAnimationTranslateX: animationInfo.bodyAnim[0].x,
			clothesAnimationTranslateY: animationInfo.bodyAnim[0].y,
			expressionCacheKey: options.expression ?? 'head',
			headAnimationTranslateX: animationInfo.headAnim[0].x,
			headAnimationTranslateY: animationInfo.headAnim[0].y,
			clothesInfo,
			hairInfo,
			hats,
			showBody: options.showBody ?? true,
		},
	);

	const img = canvas.toDataURL();
	const data = img.replace(/^data:image\/\w+;base64,/, '');
	const buffer = Buffer.from(data, 'base64');

	return buffer;
}
