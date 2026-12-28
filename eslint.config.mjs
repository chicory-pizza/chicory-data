import js from '@eslint/js';
import eslintReact from '@eslint-react/eslint-plugin';
import tanstackRouter from '@tanstack/eslint-plugin-router';
import vitest from '@vitest/eslint-plugin';
import {defineConfig} from 'eslint/config';
import {importX} from 'eslint-plugin-import-x';
import jsxA11yX from 'eslint-plugin-jsx-a11y-x';
import reactHooks from 'eslint-plugin-react-hooks';
// import {reactRefresh} from 'eslint-plugin-react-refresh';
import testingLibrary from 'eslint-plugin-testing-library';
import tseslint from 'typescript-eslint';

export default defineConfig(
	js.configs.recommended,
	tseslint.configs.strictTypeChecked,

	importX.flatConfigs.typescript,
	eslintReact.configs['strict-type-checked'],
	reactHooks.configs.flat.recommended,
	// https://github.com/ArnaudBarre/eslint-plugin-react-refresh/issues/102#issuecomment-3881982814
	// reactRefresh.configs.vite({
	// 	extraHOCs: [
	// 		'createFileRoute',
	// 		'createLazyFileRoute',
	// 		'createRootRoute',
	// 		'createRootRouteWithContext',
	// 		'createLink',
	// 		'createRoute',
	// 		'createLazyRoute',
	// 	],
	// }),
	jsxA11yX.configs.strict,
	tanstackRouter.configs['flat/react-recommended-type-checked'],
	{
		rules: {
			'no-var': 'error',
			'@typescript-eslint/no-unused-vars': [
				'warn',
				{
					// args: 'none',
					ignoreRestSiblings: true,
				},
			],
			'prefer-const': 'warn',

			'@eslint-react/immutability': 'error',

			'@typescript-eslint/no-misused-promises': [
				'error',
				{
					checksVoidReturn: false,
				},
			],
			// False results on object index access
			// https://typescript-eslint.io/rules/no-unnecessary-condition/#possibly-undefined-indexed-access
			'@typescript-eslint/no-unnecessary-condition': 'off',

			// `importX.flatConfigs.recommended` without slow rules
			// https://typescript-eslint.io/troubleshooting/typed-linting/performance/#eslint-plugin-import
			'import-x/export': 'error',
			'import-x/no-named-as-default': 'warn',
			'import-x/no-duplicates': 'warn',

			// 'import/enforce-node-protocol-usage': ['error', 'always'],
			'import-x/order': [
				'warn',
				{
					'newlines-between': 'always',
					alphabetize: {
						order: 'asc',
						caseInsensitive: true,
					},
					named: true,
				},
			],
		},
		languageOptions: {
			parserOptions: {
				projectService: true,
				tsconfigRootDir: import.meta.dirname,
			},
		},
	},
	{
		files: ['tests/**'],
		extends: [testingLibrary.configs['flat/react'], vitest.configs.recommended],
		rules: {
			// Normally TypeScript will already error on this
			// but `@types/jest` will continue haunting us
			'vitest/prefer-importing-vitest-globals': 'error',
		},
	},
	{
		ignores: ['dist/', 'coverage/'],
	},
);
