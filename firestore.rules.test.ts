/**
 * Security Rules Verification Specification for DriveIQ CRM
 * Verifies that all Dirty Dozen payloads are rejected by firestore.rules.
 */

export const DIRTY_DOZEN_CASES = [
  { name: 'Unauthenticated read', path: '/users/user_1', op: 'get', auth: null, expected: 'PERMISSION_DENIED' },
  { name: 'Unverified email write', path: '/users/user_1', op: 'create', auth: { uid: 'user_1', email_verified: false }, expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user read', path: '/users/user_2', op: 'get', auth: { uid: 'user_1', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user write', path: '/users/user_2', op: 'create', auth: { uid: 'user_1', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'UID spoofing in body', path: '/users/user_1', op: 'create', data: { uid: 'user_2' }, expected: 'PERMISSION_DENIED' },
  { name: 'Ghost field injection', path: '/users/user_1', op: 'create', data: { isSuperAdmin: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Forged createdAt timestamp', path: '/users/user_1', op: 'create', data: { createdAt: '2020-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { name: 'Invalid activeRole enum', path: '/users/user_1', op: 'create', data: { activeRole: 'Root' }, expected: 'PERMISSION_DENIED' },
  { name: 'Oversized displayName', path: '/users/user_1', op: 'create', data: { displayName: 'x'.repeat(200) }, expected: 'PERMISSION_DENIED' },
  { name: 'Invalid userId path', path: '/users/' + 'a'.repeat(140), op: 'get', expected: 'PERMISSION_DENIED' },
  { name: 'Immutable createdAt mutation', path: '/users/user_1', op: 'update', data: { createdAt: 'request.time' }, expected: 'PERMISSION_DENIED' },
  { name: 'Collection list scraping', path: '/users', op: 'list', auth: { uid: 'user_1', email_verified: true }, expected: 'PERMISSION_DENIED' },
];
