const trustedTypes =
	typeof window.trustedTypes !== 'undefined'
		? window.trustedTypes
		: {
				createPolicy<Options extends TrustedTypePolicyOptions>(
					_policyName: string,
					policyOptions: Options,
				): Options {
					return policyOptions;
				},
			};

export const sameOrigin = trustedTypes.createPolicy('same-origin', {
	createScriptURL(input) {
		if (new URL(input).origin !== location.origin) {
			throw new Error(
				`Attempting to load script ${input} from different origin`,
			);
		}

		return input;
	},
});

export const tanstackDevtools = trustedTypes.createPolicy('tanstack-devtools', {
	createHTML: (html) => {
		if (import.meta.env.PROD) {
			throw new Error('Devtools should not be running in production');
		}

		return html;
	},
});
