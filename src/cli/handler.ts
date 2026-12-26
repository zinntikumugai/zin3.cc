// curl にはテキスト、それ以外には SPA を返す。

/** Pages Functions の context のうち、使用する部分だけの型。 */
export interface CliContext {
	request: Request;
	env: { ASSETS: { fetch(request: Request): Promise<Response> } };
}

interface CliOptions {
	render: () => string | ReadableStream<Uint8Array>;
	/** true なら User-Agent と Accept を見ずにテキストを返す。 */
	always?: boolean;
}

const VARY = 'User-Agent, Accept';

const TEXT_HEADERS = {
	'Content-Type': 'text/plain; charset=utf-8',
	'Cache-Control': 'no-store, no-transform',
	Vary: VARY,
	'X-Content-Type-Options': 'nosniff'
};

function isCurl({ headers }: Request): boolean {
	return (
		/^curl\//i.test(headers.get('User-Agent') ?? '') &&
		!/text\/html/i.test(headers.get('Accept') ?? '')
	);
}

/** Functions の対象パスには _redirects が効かないため、index.html を明示的に返す。 */
async function serveSpa({ request, env }: CliContext): Promise<Response> {
	const asset = await env.ASSETS.fetch(new Request(new URL('/', request.url), request));
	const response = new Response(asset.body, asset);
	response.headers.append('Vary', VARY);
	return response;
}

export async function handleCli(
	context: CliContext,
	{ render, always = false }: CliOptions
): Promise<Response> {
	const { request } = context;
	const readable = request.method === 'GET' || request.method === 'HEAD';
	if (!readable || !(always || isCurl(request))) return serveSpa(context);

	if (request.method === 'HEAD') return new Response(null, { headers: TEXT_HEADERS });

	try {
		return new Response(render(), { headers: TEXT_HEADERS });
	} catch (error) {
		console.error('ターミナル表示の描画に失敗しました', error);
		return serveSpa(context);
	}
}
