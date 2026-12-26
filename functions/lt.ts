import { handleCli, type CliContext } from '../src/cli/handler';
import { renderTalks } from '../src/cli/talks';

export const onRequest = (context: CliContext) =>
	handleCli(context, { render: () => renderTalks({ color: true }) });
