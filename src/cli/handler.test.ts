import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleCli } from './handler';

const CURL = { 'User-Agent': 'curl/8.5.0', Accept: '*/*' };
const BROWSER = { 'User-Agent': 'Mozilla/5.0', Accept: 'text/html,*/*' };

function setup(path: string, init: RequestInit) {
	const fetch = vi.fn<(request: Request) => Promise<Response>>(
		async () => new Response('<html>', { headers: { 'Content-Type': 'text/html', ETag: '"x"' } })
	);
	const request = new Request(`https://zin3.cc${path}`, init);
	return { fetch, context: { request, env: { ASSETS: { fetch } } } };
}

const render = () => 'hello\n';

afterEach(() => {
	vi.restoreAllMocks();
});

describe('handleCli', () => {
	it('curl にはテキストを返す', async () => {
		const { context, fetch } = setup('/', { headers: CURL });
		const res = await handleCli(context, { render });
		expect(res.status).toBe(200);
		expect(await res.text()).toBe('hello\n');
		expect(res.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
		expect(res.headers.get('Cache-Control')).toBe('no-store, no-transform');
		expect(res.headers.get('Vary')).toBe('User-Agent, Accept');
		expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
		expect(fetch).not.toHaveBeenCalled();
	});

	it('UA の大文字小文字は区別しない', async () => {
		const { context } = setup('/', { headers: { ...CURL, 'User-Agent': 'CURL/8' } });
		expect(await (await handleCli(context, { render })).text()).toBe('hello\n');
	});

	it.each([
		['ブラウザ', BROWSER],
		['text/html を求める curl', { ...CURL, Accept: 'text/html' }],
		['curl を途中に含む UA', { ...CURL, 'User-Agent': 'x curl/8' }],
		['UA なし', { Accept: '*/*' }]
	])('%s には / のアセットを返す', async (_name, headers) => {
		const { context, fetch } = setup('/lt?a=1', { headers });
		const res = await handleCli(context, { render });
		expect(await res.text()).toBe('<html>');
		expect(res.headers.get('Vary')).toBe('User-Agent, Accept');
		expect(res.headers.get('ETag')).toBe('"x"');
		const sent = fetch.mock.calls[0][0];
		expect(new URL(sent.url).pathname).toBe('/');
		expect(sent.headers.get('Accept')).toBe(headers.Accept);
	});

	it('always ならブラウザにもテキストを返す', async () => {
		const { context } = setup('/plain', { headers: BROWSER });
		const res = await handleCli(context, { render, always: true });
		expect(await res.text()).toBe('hello\n');
	});

	it('HEAD は同じヘッダーで本文なし', async () => {
		const { context } = setup('/', { method: 'HEAD', headers: CURL });
		const res = await handleCli(context, { render });
		expect(res.body).toBeNull();
		expect(res.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
	});

	it('GET / HEAD 以外は always でもアセット側へ渡す', async () => {
		const { context, fetch } = setup('/plain', { method: 'POST', headers: CURL, body: 'x' });
		await handleCli(context, { render, always: true });
		expect(fetch.mock.calls[0][0].method).toBe('POST');
	});

	it('描画に失敗したら記録してアセットを返す', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const { context } = setup('/', { headers: CURL });
		const error = new Error('broken');
		const res = await handleCli(context, {
			render: () => {
				throw error;
			}
		});
		expect(await res.text()).toBe('<html>');
		expect(log).toHaveBeenCalledWith(expect.any(String), error);
	});
});
