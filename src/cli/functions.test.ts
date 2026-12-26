import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { onRequest as index } from '../../functions/index';
import { onRequest as lt } from '../../functions/lt';
import { onRequest as plain } from '../../functions/plain';
import { onRequest as qr } from '../../functions/qr';
import { renderProfile } from './profile';
import { renderQr } from './qr';
import { renderTalks } from './talks';

const context = (path: string, userAgent: string) => ({
	request: new Request(`https://zin3.cc${path}`, { headers: { 'User-Agent': userAgent } }),
	env: { ASSETS: { fetch: async () => new Response('<html>') } }
});

describe('Pages Functions', () => {
	it('/ は curl にアニメーションを流し、プロフィールで終わる', async () => {
		const text = await (await index(context('/', 'curl/8'))).text();
		expect(text).toContain('\x1b[K');
		expect(text.replaceAll('\x1b[K', '').endsWith(renderProfile({ color: true }))).toBe(true);
	});

	it('/lt は curl に LT 実績を返す', async () => {
		const res = await lt(context('/lt', 'curl/8'));
		expect(await res.text()).toBe(renderTalks({ color: true }));
	});

	it('/plain はブラウザにも装飾なしのプロフィールを返す', async () => {
		const res = await plain(context('/plain', 'Mozilla/5.0'));
		expect(await res.text()).toBe(renderProfile({ color: false }));
	});

	it('/qr は curl に QR コード、ブラウザに SPA を返す', async () => {
		expect(await (await qr(context('/qr', 'curl/8'))).text()).toBe(renderQr());
		expect(await (await qr(context('/qr', 'Mozilla/5.0'))).text()).toBe('<html>');
	});

	it('/ と /lt はブラウザに SPA を返す', async () => {
		expect(await (await index(context('/', 'Mozilla/5.0'))).text()).toBe('<html>');
		expect(await (await lt(context('/lt', 'Mozilla/5.0'))).text()).toBe('<html>');
	});

	it('_routes.json は4パスだけを対象にする', () => {
		const routes = JSON.parse(readFileSync('public/_routes.json', 'utf8'));
		expect(routes).toEqual({ version: 1, include: ['/', '/lt', '/plain', '/qr'], exclude: [] });
	});
});
