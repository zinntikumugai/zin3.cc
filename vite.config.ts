/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
	plugins: [react()],
	build: {
		outDir: 'dist'
	},
	test: {
		globals: true,
		projects: [
			{
				extends: true,
				test: {
					name: 'web',
					include: ['src/**/*.test.{ts,tsx}'],
					exclude: ['src/cli/**'],
					environment: 'jsdom',
					setupFiles: ['./src/test/setup.ts'],
					css: true
				}
			},
			{
				// Pages Functions で動くコード。DOM の無い環境でテストする。
				extends: true,
				test: {
					name: 'cli',
					include: ['src/cli/**/*.test.ts'],
					environment: 'node'
				}
			}
		]
	}
});
