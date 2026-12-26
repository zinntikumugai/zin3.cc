// 端末向けテキストの幅計算と ANSI 装飾。

// eslint-disable-next-line no-control-regex
const ANSI = /\x1b\[[0-9;]*[A-Za-z]/g;
const ZERO_WIDTH = /[\p{Mn}\p{Me}\u200b-\u200d\ufe0f]/u;
/** East Asian Width が W / F の主な範囲と絵文字。曖昧幅は1桁として扱う。 */
const WIDE =
	/[\u1100-\u115f\u2e80-\u303e\u3041-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff01-\uff60\uffe0-\uffe6\u{20000}-\u{3fffd}\p{Emoji_Presentation}]/u;

export function stripAnsi(text: string): string {
	return text.replace(ANSI, '');
}

/** 端末上の表示桁数。 */
export function displayWidth(text: string): number {
	let width = 0;
	for (const char of stripAnsi(text)) {
		if (ZERO_WIDTH.test(char)) continue;
		width += WIDE.test(char) ? 2 : 1;
	}
	return width;
}

export function padEnd(text: string, width: number): string {
	return text + ' '.repeat(Math.max(0, width - displayWidth(text)));
}

/** 表示幅に収まらない場合、末尾を … に置き換える（装飾前の文字列用）。 */
export function truncate(text: string, width: number): string {
	if (displayWidth(text) <= width) return text;
	let result = '';
	for (const char of text) {
		if (displayWidth(result + char) > width - 1) break;
		result += char;
	}
	return `${result}…`;
}

/** SGR コードで装飾し、直後にリセットする。 */
export function paint(text: string, code: string, enabled: boolean): string {
	return enabled ? `\x1b[${code}m${text}\x1b[0m` : text;
}
