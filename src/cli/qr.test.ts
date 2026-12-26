import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { QR_ROWS, renderQr } from './qr';
import { displayWidth, stripAnsi } from './text';

/** public/qr.png（1bit パレット、フィルタなし）の画素を読み、暗い画素かを返す関数にする。 */
function readQrPng() {
	const png = readFileSync('public/qr.png');
	const chunks = new Map<string, Buffer>();
	for (let at = 8; at < png.length;) {
		const length = png.readUInt32BE(at);
		const type = png.toString('latin1', at + 4, at + 8);
		const data = png.subarray(at + 8, at + 8 + length);
		chunks.set(type, Buffer.concat([chunks.get(type) ?? Buffer.alloc(0), data]));
		at += 12 + length;
	}
	const header = chunks.get('IHDR')!;
	// 想定外の形式に差し替えられたら、誤読せずここで失敗させる。
	expect([header[8], header[9], header[12]]).toEqual([1, 3, 0]);
	const size = header.readUInt32BE(0);
	const stride = Math.ceil(size / 8) + 1;
	const raw = inflateSync(chunks.get('IDAT')!);
	for (let y = 0; y < size; y++) expect(raw[y * stride]).toBe(0);
	const palette = chunks.get('PLTE')!;
	const isDark = (x: number, y: number) => {
		const index = (raw[y * stride + 1 + (x >> 3)] >> (7 - (x & 7))) & 1;
		return palette[index * 3] < 128;
	};
	return { size, isDark };
}

const lines = () => stripAnsi(renderQr()).trimEnd().split('\n');

describe('QR_ROWS', () => {
	it('public/qr.png と同じマス目を持つ', () => {
		const { size, isDark } = readQrPng();
		const margin = 24;
		const module = (size - margin * 2) / QR_ROWS.length;
		const center = (i: number) => margin + i * module + module / 2;
		const expected = QR_ROWS.map((_, y) =>
			QR_ROWS.map((_, x) => (isDark(center(x), center(y)) ? '#' : '.')).join('')
		);
		expect(module).toBe(8);
		expect(QR_ROWS).toEqual(expected);
	});
});

describe('renderQr', () => {
	it('半ブロックを戻すと、余白4マス付きの QR になる', () => {
		const rows = stripAnsi(renderQr())
			.split('\n')
			.filter((line) => /[▀▄█]/.test(line) || /^ {29}$/.test(line))
			.flatMap((line) => [
				[...line].map((c) => ('▀█'.includes(c) ? '#' : '.')).join(''),
				[...line].map((c) => ('▄█'.includes(c) ? '#' : '.')).join('')
			]);
		const blank = '.'.repeat(29);
		const body = QR_ROWS.map((row) => `....${row}....`);
		expect(rows).toEqual([...Array(4).fill(blank), ...body, ...Array(5).fill(blank)]);
	});

	it('端末の配色によらず白地に黒で描き、行ごとに色を戻す', () => {
		const qrLines = renderQr().split('\n').slice(0, 15);
		// eslint-disable-next-line no-control-regex
		for (const line of qrLines) expect(line).toMatch(/^\x1b\[38;5;16;48;5;231m.*\x1b\[0m$/);
	});

	it('80桁・23行以内に収まり、リンク先を添えて改行で終わる', () => {
		expect(lines().length).toBeLessThanOrEqual(23);
		for (const line of lines()) expect(displayWidth(line)).toBeLessThanOrEqual(80);
		expect(lines().at(-1)).toContain('https://zin3.cc');
		expect(renderQr().endsWith('\n')).toBe(true);
	});
});
