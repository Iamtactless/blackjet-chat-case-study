// Node 22+ no longer exposes buffer.SlowBuffer. Some transitive deps (e.g. buffer-equal-constant-time via jwa/jsonwebtoken)
// still reference it, so we alias it to Buffer to avoid runtime crashes.

const bufferModule = require('buffer') as typeof import('buffer') & {
  SlowBuffer?: typeof import('buffer').Buffer;
};

if (!bufferModule.SlowBuffer) {
  bufferModule.SlowBuffer = bufferModule.Buffer;
}
