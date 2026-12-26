// LT実績一覧の描画。
import { talks } from '../data/talks';
import { paint } from './text';

export function renderTalks({ color }: { color: boolean }): string {
	const items = talks.map(
		(t) =>
			`${paint(t.date, '36', color)}  ${paint(t.title, '1', color)}\n` +
			`  ${t.event}\n` +
			`  ${t.url}\n`
	);
	return [`${paint('zin3 LT実績', '1;36', color)}\n`, ...items].join('\n');
}
