import { handleCli, type CliContext } from '../src/cli/handler';
import { renderQr } from '../src/cli/qr';

export const onRequest = (context: CliContext) => handleCli(context, { render: renderQr });
