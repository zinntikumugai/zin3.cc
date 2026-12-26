import { handleCli, type CliContext } from '../src/cli/handler';
import { renderProfile } from '../src/cli/profile';

export const onRequest = (context: CliContext) =>
	handleCli(context, { render: () => renderProfile({ color: false }), always: true });
