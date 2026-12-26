import { describe, expect, it } from 'vitest';
import { talks } from '../data/talks';
import { renderTalks } from './talks';
import { stripAnsi } from './text';

describe('renderTalks', () => {
	it('全件の日付・タイトル・イベント名・URL を順に含む', () => {
		const text = stripAnsi(renderTalks({ color: true }));
		let from = 0;
		for (const t of talks) {
			for (const value of [t.date, t.title, t.event, t.url]) {
				const at = text.indexOf(value, from);
				expect(at, value).toBeGreaterThanOrEqual(from);
				from = at + value.length;
			}
		}
		expect(text.endsWith('\n')).toBe(true);
	});

	it('color で装飾の有無を切り替える', () => {
		expect(renderTalks({ color: true })).toContain('\x1b[');
		expect(renderTalks({ color: false })).not.toContain('\x1b');
	});
});
