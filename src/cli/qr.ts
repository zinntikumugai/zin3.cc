// public/qr.png と同じ QR コードの描画。
import { SITE_URL } from '../data/site';
import { paint } from './text';

/** QR のマス目（# が黒）。qr.png を差し替えたら更新する（ずれはテストで検出する）。 */
export const QR_ROWS = [
	'#######.#.#...#######',
	'#.....#..###..#.....#',
	'#.###.#.#.###.#.###.#',
	'#.###.#.##..#.#.###.#',
	'#.###.#.#####.#.###.#',
	'#.....#....#..#.....#',
	'#######.#.#.#.#######',
	'.........##.#........',
	'####..#.#.#..#..###.#',
	'.#.#....###..########',
	'.#...####.#..#...#.##',
	'##.#........#..#.#.#.',
	'...#.#######.##.##..#',
	'........#####...#....',
	'#######..##..##.#....',
	'#.....#..###.#.####..',
	'#.###.#..#.#....#.#.#',
	'#.###.#.#.######.....',
	'#.###.#.###.##.#..#..',
	'#.....#.#########...#',
	'#######.#..####.###..'
];

/** 読み取りに必要な周囲の余白（マス数）。 */
const QUIET_ZONE = 4;
/** 端末のテーマに左右されない、黒文字・白背景。 */
const BLACK_ON_WHITE = '38;5;16;48;5;231';

/** 縦2マスを半ブロック1文字にまとめて描く。 */
export function renderQr(): string {
	const size = QR_ROWS.length + QUIET_ZONE * 2;
	const isDark = (x: number, y: number) => QR_ROWS[y - QUIET_ZONE]?.[x - QUIET_ZONE] === '#';

	let text = '';
	for (let y = 0; y < size; y += 2) {
		const line = Array.from({ length: size }, (_, x) => {
			const upper = isDark(x, y);
			const lower = isDark(x, y + 1);
			if (upper && lower) return '█';
			return upper ? '▀' : lower ? '▄' : ' ';
		}).join('');
		text += `${paint(line, BLACK_ON_WHITE, true)}\n`;
	}
	return `${text}\n${SITE_URL}\n`;
}
