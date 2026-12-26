import { createFrames, streamFrames } from '../src/cli/animation';
import { handleCli, type CliContext } from '../src/cli/handler';

export const onRequest = (context: CliContext) =>
	handleCli(context, { render: () => streamFrames(createFrames()) });
