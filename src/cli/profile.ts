// neofetch 風プロフィールの描画。
import { sections as allSections, type Section } from '../data/sections';
import { SITE_URL } from '../data/site';
import { talks as allTalks, type Talk } from '../data/talks';
import { displayWidth, padEnd, paint, truncate } from './text';

const LOGO = [
	'███████╗██████╗',
	'╚══███╔╝╚════██╗',
	'  ███╔╝  █████╔╝',
	' ███╔╝   ╚═══██╗',
	'███████╗██████╔╝',
	'╚══════╝╚═════╝'
];
export const LOGO_WIDTH = Math.max(...LOGO.map(displayWidth));

const MAX_WIDTH = 80;
const INFO_COLUMN = LOGO_WIDTH + 3;
const LABEL_WIDTH = 9;
const LINK_NAMES = ['X', 'Bluesky', 'Blog', 'GitHub', 'keyoxide'];

const LOGO_COLOR = '1;36';
const TITLE_COLOR = '1';
const LABEL_COLOR = '36';

interface ProfileOptions {
	color: boolean;
	sections?: Section[];
	talks?: Talk[];
}

function findHandle(sections: Section[], name: string): string {
	const item = sections.flatMap((s) => s.items).find((i) => i.name === name);
	if (!item) throw new Error(`プロフィールの項目がありません: ${name}`);
	return item.handle;
}

function latestTalk(talks: Talk[]): string {
	const talk = talks[0];
	if (!talk) throw new Error('プロフィールの項目がありません: LT');
	const date = ` (${talk.date})`;
	const room = MAX_WIDTH - INFO_COLUMN - LABEL_WIDTH - displayWidth(date);
	return truncate(talk.title, room) + date;
}

export function renderProfile({
	color,
	sections = allSections,
	talks = allTalks
}: ProfileOptions): string {
	const title = 'zin3@zin3.cc';
	const field = (label: string, value: string) =>
		paint(padEnd(label, LABEL_WIDTH), LABEL_COLOR, color) + value;

	const info = [
		paint(title, TITLE_COLOR, color),
		'-'.repeat(title.length),
		...LINK_NAMES.map((name) => field(name, findHandle(sections, name))),
		field('LT', latestTalk(talks)),
		'',
		field('Web', SITE_URL),
		field('More', 'curl -L zin3.cc/lt')
	];

	return info
		.map((text, i) => {
			if (!text) return '\n';
			const logo = padEnd(LOGO[i] ?? '', INFO_COLUMN);
			return `${LOGO[i] ? paint(logo, LOGO_COLOR, color) : logo}${text}\n`;
		})
		.join('');
}

/** ロゴだけを左から columns 桁ぶん描いた、height 行のフレーム。 */
export function renderLogoFrame(columns: number, height: number): string {
	return Array.from({ length: height }, (_, i) => {
		const part = (LOGO[i] ?? '').slice(0, columns);
		return `${part && paint(part, LOGO_COLOR, true)}\n`;
	}).join('');
}
