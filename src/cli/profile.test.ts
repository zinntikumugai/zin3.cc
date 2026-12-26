import { describe, expect, it } from 'vitest';
import { sections } from '../data/sections';
import { talks } from '../data/talks';
import { renderProfile } from './profile';
import { displayWidth, stripAnsi } from './text';

const linesOf = (text: string) => text.replace(/\n$/, '').split('\n');

describe('renderProfile', () => {
	it('80桁・20行以内で、改行で終わる', () => {
		const text = renderProfile({ color: false });
		expect(text.endsWith('\n')).toBe(true);
		expect(linesOf(text).length).toBeLessThanOrEqual(20);
		for (const line of linesOf(text)) expect(displayWidth(line)).toBeLessThanOrEqual(80);
	});

	it('選んだリンクの handle と最新の LT を表示する', () => {
		// 実データのタイトルは省略されうるため、短いタイトルに固定する。
		const latest = { ...talks[0], title: '最新のLT' };
		const text = renderProfile({ color: false, talks: [latest, ...talks.slice(1)] });
		const items = sections.flatMap((s) => s.items);
		for (const name of ['X', 'Bluesky', 'Blog', 'GitHub', 'keyoxide']) {
			const { handle } = items.find((i) => i.name === name)!;
			expect(linesOf(text).some((l) => l.includes(name) && l.includes(handle))).toBe(true);
		}
		expect(text).toContain(`${latest.title} (${latest.date})`);
		expect(text).toContain('zin3@zin3.cc');
		expect(text).toContain('https://zin3.cc');
		expect(text).toContain('curl -L zin3.cc/lt');
	});

	it('color: false は ESC を含まず、色付きと同じ配置になる', () => {
		const plain = renderProfile({ color: false });
		const colored = renderProfile({ color: true });
		expect(plain).not.toContain('\x1b');
		expect(colored).toContain('\x1b[');
		expect(stripAnsi(colored)).toBe(plain);
	});

	it('長い LT タイトルは省略し、日付を残す', () => {
		const long = { ...talks[0], title: '長'.repeat(60), date: '2030.01.02' };
		const text = renderProfile({ color: false, talks: [long] });
		const line = linesOf(text).find((l) => l.includes('長'))!;
		expect(line).toContain('… (2030.01.02)');
		expect(displayWidth(line)).toBeLessThanOrEqual(80);
	});

	it('表示対象のデータが無ければ例外にする', () => {
		expect(() => renderProfile({ color: false, sections: [] })).toThrow('X');
		expect(() => renderProfile({ color: false, talks: [] })).toThrow('LT');
	});
});
