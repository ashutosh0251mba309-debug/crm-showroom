# Security Specification — DriveIQ CRM

## 1. Data Invariants
1. Every document under `/users/{userId}` must have `uid == request.auth.uid` and `userId == request.auth.uid`.
2. Unverified accounts (`request.auth.token.email_verified != true`) are denied all read and write access.
3. Document IDs (`userId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
4. `createdAt` and `updatedAt` must equal `request.time` on creation; `createdAt` and `uid` are immutable after creation; `updatedAt` must equal `request.time` on update.
5. `activeRole` is strictly constrained to `['Sales Executive', 'Showroom Manager', 'Customer Relations', 'Admin']`.
6. No blanket `list` access is permitted on `/users`: users may only `get` their own `/users/{userId}` document.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated `get` on `/users/user_1`.
2. Unverified email (`email_verified: false`) `create` on `/users/user_1`.
3. Cross-user `get` on `/users/user_2` while authenticated as `user_1`.
4. Cross-user `create` on `/users/user_2` while authenticated as `user_1`.
5. Identity spoofing: `create` on `/users/user_1` with `uid: "user_2"`.
6. Shadow/ghost field injection: `create` on `/users/user_1` with extra key `isSuperAdmin: true`.
7. Client-forged `createdAt` timestamp not equal to `request.time`.
8. Invalid `activeRole: "SuperUser"` outside enum allowlist.
9. Oversized `displayName` (> 120 chars) resource exhaustion payload.
10. Invalid path ID poisoning (`userId` > 128 chars or containing invalid symbols).
11. Immutable field mutation: `update` attempting to modify `createdAt` or `uid`.
12. Collection scraping: `list` query on `/users`.
