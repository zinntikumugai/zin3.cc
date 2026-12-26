import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFrames, streamFrames } from './animation';
import { renderProfile } from './profile';

const ESC = '\x1b';
const lineCount = (text: string) => text.split('\n').length - 1;

describe('createFrames', () => {
	const frames = createFrames();

	it('20フレームで、行数が等しく改行で終わる', () => {
		expect(frames).toHaveLength(20);
		for (const frame of frames) {
			expect(lineCount(frame)).toBe(lineCount(frames[0]));
			expect(frame.endsWith('\n')).toBe(true);
		}
	});

	it('2フレーム目以降は、先頭でフレームの行数だけカーソルを戻す', () => {
		const up = `${ESC}[${lineCount(frames[0])}A`;
		expect(frames[0]).not.toContain(up);
		for (const frame of frames.slice(1)) expect(frame.startsWith(up)).toBe(true);
	});

	it('各行で行末までを消去する', () => {
		for (const line of frames[5].split('\n').slice(0, -1)) {
			expect(line.endsWith(`${ESC}[K`)).toBe(true);
		}
	});

	it('途中のフレームが変化し、最後は色付きプロフィールになる', () => {
		expect(new Set(frames).size).toBeGreaterThan(10);
		const last = frames
			.at(-1)!
			.replace(`${ESC}[${lineCount(frames[0])}A`, '')
			.replaceAll(`${ESC}[K`, '');
		expect(last).toBe(renderProfile({ color: true }));
	});

	it('カーソルを隠さず、代替画面も使わない', () => {
		expect(frames.join('')).not.toContain(`${ESC}[?`);
	});
});

describe('streamFrames', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	it('最初は即時、以降は間隔を空けて送り、最後に閉じる', async () => {
		const reader = streamFrames(['a\n', 'b\n'], 100).getReader();
		const decode = (v?: Uint8Array) => new TextDecoder().decode(v);
		expect(decode((await reader.read()).value)).toBe('a\n');

		let second: string | undefined;
		const pending = reader.read().then((r) => (second = decode(r.value)));
		await vi.advanceTimersByTimeAsync(99);
		expect(second).toBeUndefined();
		await vi.advanceTimersByTimeAsync(1);
		await pending;
		expect(second).toBe('b\n');
		expect((await reader.read()).done).toBe(true);
	});

	it('切断されたらタイマーを止める', async () => {
		const reader = streamFrames(['a\n', 'b\n', 'c\n'], 100).getReader();
		await reader.read();
		await vi.advanceTimersByTimeAsync(0);
		expect(vi.getTimerCount()).toBe(1);
		await reader.cancel();
		expect(vi.getTimerCount()).toBe(0);
	});
});
