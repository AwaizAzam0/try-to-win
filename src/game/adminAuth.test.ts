import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ADMIN_ROUTE_SLUG,
  AdminLoginLimiter,
  buildGameUrlFromAdmin,
  derivePbkdf2Hex,
  isAdminLocation,
  timingSafeEqualHex,
  verifyAdminCredentials,
} from './adminAuth';

test('isAdminLocation matches GitHub Pages subpath, root path, trailing slash, hash, and query variants', () => {
  assert.equal(
    isAdminLocation({ pathname: `/try-to-win/${ADMIN_ROUTE_SLUG}`, search: '', hash: '' }),
    true
  );
  assert.equal(
    isAdminLocation({ pathname: `/try-to-win/${ADMIN_ROUTE_SLUG}/`, search: '', hash: '' }),
    true
  );
  assert.equal(
    isAdminLocation({ pathname: `/try-to-win/${ADMIN_ROUTE_SLUG}/index.html`, search: '', hash: '' }),
    true
  );
  assert.equal(
    isAdminLocation({ pathname: `/try-to-win/${ADMIN_ROUTE_SLUG}.html`, search: '', hash: '' }),
    true
  );
  assert.equal(
    isAdminLocation({ pathname: `/${ADMIN_ROUTE_SLUG}`, search: '', hash: '' }),
    true
  );
  assert.equal(
    isAdminLocation({ pathname: '/', search: '', hash: `#/${ADMIN_ROUTE_SLUG}` }),
    true
  );
  assert.equal(
    isAdminLocation({ pathname: '/try-to-win/', search: `?page=${ADMIN_ROUTE_SLUG}`, hash: '' }),
    true
  );
  assert.equal(
    isAdminLocation({ pathname: '/try-to-win/overview', search: '', hash: '' }),
    false
  );
  assert.equal(
    isAdminLocation({ pathname: '/try-to-win/', search: '', hash: '' }),
    false
  );
});

test('buildGameUrlFromAdmin restores clean GitHub Pages or root game URL', () => {
  assert.equal(
    buildGameUrlFromAdmin({ pathname: `/try-to-win/${ADMIN_ROUTE_SLUG}`, search: '', hash: '' }),
    '/try-to-win/'
  );
  assert.equal(
    buildGameUrlFromAdmin({ pathname: `/try-to-win/${ADMIN_ROUTE_SLUG}/index.html`, search: '', hash: '' }),
    '/try-to-win/'
  );
  assert.equal(
    buildGameUrlFromAdmin({ pathname: `/${ADMIN_ROUTE_SLUG}`, search: '', hash: '' }),
    '/'
  );
  assert.equal(
    buildGameUrlFromAdmin({ pathname: '/try-to-win/', search: `?page=${ADMIN_ROUTE_SLUG}&level=5`, hash: '' }),
    '/try-to-win/?level=5'
  );
});

test('timingSafeEqualHex, derivePbkdf2Hex, and verifyAdminCredentials enforce strict digest checks', async () => {
  assert.equal(timingSafeEqualHex('abcd', 'abcd'), true);
  assert.equal(timingSafeEqualHex('abcd', 'abce'), false);
  assert.equal(timingSafeEqualHex('abcd', 'abc'), false);
  assert.equal(timingSafeEqualHex('', ''), false);

  const hashA = await derivePbkdf2Hex('sample-pass', '00112233445566778899aabbccddeeff', 1000);
  const hashB = await derivePbkdf2Hex('sample-pass', '00112233445566778899aabbccddeeff', 1000);
  const hashC = await derivePbkdf2Hex('other-pass', '00112233445566778899aabbccddeeff', 1000);
  assert.equal(hashA, hashB);
  assert.notEqual(hashA, hashC);
  assert.equal(hashA.length, 64);

  assert.equal(await verifyAdminCredentials('', ''), false);
  assert.equal(await verifyAdminCredentials('wrong-user', 'wrong-pass'), false);
});

test('AdminLoginLimiter enforces cooldown after repeated failures and resets on success', () => {
  const limiter = new AdminLoginLimiter(3, 10_000);
  assert.equal(limiter.isLocked(1000), false);
  limiter.recordFailure(1000);
  limiter.recordFailure(2000);
  assert.equal(limiter.isLocked(2000), false);
  limiter.recordFailure(3000);
  assert.equal(limiter.isLocked(3000), true);
  assert.equal(limiter.getRemainingLockSeconds(3000), 10);
  assert.equal(limiter.getRemainingLockSeconds(9500), 4);
  assert.equal(limiter.isLocked(13_000), false);
  limiter.recordFailure(14_000);
  limiter.recordSuccess();
  assert.equal(limiter.isLocked(14_000), false);
});
