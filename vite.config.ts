/// <reference types="vitest/config" />

import {randomBytes} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import babel from '@rolldown/plugin-babel';
import {tanstackRouter} from '@tanstack/router-plugin/vite';
import react, {reactCompilerPreset} from '@vitejs/plugin-react';
import {defineConfig, loadEnv} from 'vite';

// https://vitejs.dev/config/
export default defineConfig(({mode}) => {
	const env = loadEnv(mode, process.cwd(), '');
	const cspNonce =
		mode !== 'production' ? randomBytes(16).toString('hex') : undefined;

	return {
		plugins: [
			tanstackRouter({
				target: 'react',
				autoCodeSplitting: true,
			}),
			react({}),
			babel({presets: [reactCompilerPreset()]}),
		],
		build: {
			assetsInlineLimit: 0,
			chunkSizeWarningLimit: 3000, // level_data is really big
		},
		html: {
			cspNonce,
		},
		server: {
			headers: getServerHeaders({env, cspNonce}),
			https:
				env.SSL_KEY_FILE != null && env.SSL_CRT_FILE != null
					? {
							key: fs.readFileSync(
								path.resolve(import.meta.dirname, env.SSL_KEY_FILE),
							),
							cert: fs.readFileSync(
								path.resolve(import.meta.dirname, env.SSL_CRT_FILE),
							),
						}
					: undefined,
			port: 3000,

			// https://mattjennings.io/blog/how-to-enable-hmr-for-sveltekit-on-gitpod
			ws: process.env.GITPOD_WORKSPACE_URL
				? {
						// removes the protocol and replaces it with the port we're connecting to
						host: process.env.GITPOD_WORKSPACE_URL.replace('https://', '3000-'),
						protocol: 'wss',
						clientPort: 443,
					}
				: {
						// https://github.com/vitejs/vite/issues/19662
						host: env.HOSTNAME,
					},
		},
		test: {
			environment: 'jsdom',
			setupFiles: ['tests/setup-tests.ts'],
			testTimeout: 15000,
		},
	};
});

function getServerHeaders({
	env,
	cspNonce,
}: {
	env: Record<string, string>;
	cspNonce: string | undefined;
}) {
	const inGameScreenshotHost = env.VITE_IN_GAME_SCREENSHOT_URL_PREFIX;
	const sprite = env.VITE_SPRITES_URL_PREFIX;

	// Keep this in sync with /public/_headers
	return {
		'X-Powered-By': 'Picnic',
		'X-Content-Type-Options': 'nosniff',
		'X-Frame-Options': 'deny',
		// 'Strict-Transport-Security': 'max-age=31536000', // irrelevant during dev
		'Cross-Origin-Embedder-Policy': 'require-corp',
		'Cross-Origin-Opener-Policy': 'same-origin',
		'Cross-Origin-Resource-Policy': 'same-origin',
		'Permissions-Policy':
			'accelerometer=(),bluetooth=(),camera=(),display-capture=(),geolocation=(),gyroscope=(),hid=(),magnetometer=(),microphone=(),midi=(),otp-credentials=(),payment=(),publickey-credentials-create=(),publickey-credentials-get=(),serial=(),usb=(),xr-spatial-tracking=()',

		'Content-Security-Policy': [
			"default-src 'self'",

			[
				'script-src',
				"'self'",
				cspNonce != null ? `'nonce-${cspNonce}'` : '',
			].join(' '),

			[
				'connect-src',
				"'self'",

				// https://github.com/w3c/webappsec-csp/issues/7
				// For Vite dev server, only needed on old Safari versions, uncomment if needed
				// 'ws://127.0.0.1:3000',

				process.env.GITPOD_WORKSPACE_URL
					? process.env.GITPOD_WORKSPACE_URL.replace(
							'https://',
							'wss://3000-',
						) + ':3000'
					: '',
			].join(' '),
			[
				'style-src',
				"'self'",
				// cspNonce != null ? `'nonce-${cspNonce}'` : '',

				// For react-select https://github.com/JedWatson/react-select/issues/2030
				// For react-use
				"'unsafe-inline'",
			].join(' '),

			[
				'img-src',
				"'self'",
				// data: Inline images
				'data:',
				// blob: Read images to canvas for terrain editor
				'blob:',
				inGameScreenshotHost ?? '',
				sprite ?? '',
			].join(' '),

			process.env.GITPOD_WORKSPACE_URL ? '' : "frame-ancestors 'none'",
			"base-uri 'none'",
			"object-src 'none'",

			"require-trusted-types-for 'script'",
		].join(';'),

		// Enforce during dev for now
		'Connection-Allowlist':
			'(response-origin "https://github.com/*" "https://*.chicory.pizza/*" "https://docs.google.com/*");redirects=allow',
	};
}
