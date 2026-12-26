// ロゴのアニメーション。各フレームは直前のフレームを上書きする。
import { LOGO_WIDTH, renderLogoFrame, renderProfile } from './profile';

const FRAME_COUNT = 20;
const FRAME_INTERVAL_MS = 100;

/** ロゴを左から表示し、最後に色付きプロフィールを出すフレーム列。 */
export function createFrames(): string[] {
	const profile = renderProfile({ color: true });
	const height = profile.split('\n').length - 1;

	return Array.from({ length: FRAME_COUNT }, (_, i) => {
		const isLast = i === FRAME_COUNT - 1;
		const columns = Math.ceil(((i + 1) / (FRAME_COUNT - 1)) * LOGO_WIDTH);
		const body = isLast ? profile : renderLogoFrame(columns, height);
		const cursorUp = i === 0 ? '' : `\x1b[${height}A`;
		return cursorUp + body.replaceAll('\n', '\x1b[K\n');
	});
}

/** フレームを一定間隔で送る。切断時は待機中のタイマーを止める。 */
export function streamFrames(
	frames: string[],
	intervalMs = FRAME_INTERVAL_MS
): ReadableStream<Uint8Array> {
	const encoder = new TextEncoder();
	let index = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;

	return new ReadableStream({
		pull(controller) {
			const send = () => {
				controller.enqueue(encoder.encode(frames[index++]));
				if (index >= frames.length) controller.close();
			};
			if (index === 0) return send();
			return new Promise<void>((resolve) => {
				timer = setTimeout(() => {
					send();
					resolve();
				}, intervalMs);
			});
		},
		cancel() {
			clearTimeout(timer);
		}
	});
}
