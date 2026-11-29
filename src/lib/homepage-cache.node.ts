import { Server, type IncomingMessage, type ServerResponse } from 'node:http';

const installed = Symbol.for('wontstopmoving.homepage-accept-vary');

function varyHomepageByAccept(request: IncomingMessage, response: ServerResponse) {
  if (
    (request.url !== '/' && !request.url?.startsWith('/?')) ||
    (request.method !== 'GET' && request.method !== 'HEAD')
  ) return;

  // App Hosting's Next adapter can overwrite next.config Vary headers with RSC
  // variants. Append Accept at the final Node response without changing caching.
  const writeHead = response.writeHead;
  response.writeHead = function (this: ServerResponse, ...args: Parameters<ServerResponse['writeHead']>) {
    const values = String(this.getHeader('Vary') ?? '').split(',').map(value => value.trim()).filter(Boolean);
    if (!values.some(value => value === '*' || value.toLowerCase() === 'accept')) {
      this.setHeader('Vary', [...values, 'Accept'].join(', '));
    }
    return Reflect.apply(writeHead, this, args);
  } as ServerResponse['writeHead'];
}

export function installHomepageAcceptVary() {
  const prototype = Server.prototype as Server & Record<symbol, boolean | undefined>;
  if (prototype[installed]) return;
  prototype[installed] = true;

  const emit = prototype.emit;
  prototype.emit = function (this: Server, event: string | symbol, ...args: unknown[]) {
    if (event === 'request') varyHomepageByAccept(args[0] as IncomingMessage, args[1] as ServerResponse);
    return Reflect.apply(emit, this, [event, ...args]);
  } as Server['emit'];
}
