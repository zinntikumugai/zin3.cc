import { describe, expect, it } from 'vitest';
import { displayWidth, padEnd, paint, stripAnsi, truncate } from './text';

describe('displayWidth', () => {
	it.each([
		['zin3', 4],
		['じんさん', 8],
		['ﾌﾞﾗｳｻﾞ', 6],
		['～Rancher～', 11],
		['███╗', 4],
		['\x1b[36mzin3\x1b[0m', 4],
		['か\u3099', 2]
	])('%j は %i 桁', (text, width) => {
		expect(displayWidth(text)).toBe(width);
	});
});

describe('padEnd', () => {
	it('表示幅を基準に空白で埋める', () => {
		expect(padEnd('じん', 6)).toBe('じん  ');
	});

	it('指定幅以上ならそのまま返す', () => {
		expect(padEnd('じんさん', 6)).toBe('じんさん');
	});
});

describe('truncate', () => {
	it('収まる文字列は変えない', () => {
		expect(truncate('じんさん', 8)).toBe('じんさん');
	});

	it('超える場合は末尾を … にし、全角文字を途中で切らない', () => {
		expect(truncate('じんさん', 7)).toBe('じんさ…');
		expect(truncate('じんさん', 6)).toBe('じん…');
	});
});

describe('paint / stripAnsi', () => {
	it('有効なら装飾してリセットし、除去すると元に戻る', () => {
		expect(paint('zin3', '36', true)).toBe('\x1b[36mzin3\x1b[0m');
		expect(stripAnsi(paint('zin3', '1;36', true))).toBe('zin3');
	});

	it('無効なら何も付けない', () => {
		expect(paint('zin3', '36', false)).toBe('zin3');
	});

	it('カーソル移動と行末消去も除去する', () => {
		expect(stripAnsi('\x1b[12Azin3\x1b[K')).toBe('zin3');
	});
});
