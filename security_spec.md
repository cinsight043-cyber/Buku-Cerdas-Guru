# BUKUCERDAS AI — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Default Deny**: All unmatched paths are denied (`allow read, write: if false`).
2. **PII Isolation**: `/users/{userId}` contains `email` and `nama` and may only be read or modified by `request.auth.uid == userId` or a verified Admin.
3. **No Self-Assigned Privilege Escalation**: A non-admin user creating their own `/users/{userId}` document may only assign `role` in `['guru', 'siswa']`, never `'admin'`, and cannot mutate `role` on update.
4. **Relational Ownership & Parent Verification**:
   - A `/books/{bookId}` document requires `userId == request.auth.uid` and `createdAt == request.time`.
   - A `/chapters/{chapterId}` document requires its parent `/books/{bookId}` to exist and belong to `request.auth.uid`.
   - A `/learning_media/{mediaId}` document requires its parent `/books/{bookId}` to exist and belong to `request.auth.uid`.
   - A `/quizzes/{quizId}` document requires its parent `/books/{bookId}` to exist and belong to `request.auth.uid`.
   - A `/student_results/{resultId}` document requires `userId == request.auth.uid`, valid bounded `score` (`0..100`), and `completedAt == request.time`.
5. **Terminal State Locking**: Once a book's `analysisStatus` transitions to `'completed'`, non-admin users cannot regress it to `'analyzing'`.
6. **Strict List Scoping**: Every `allow list` rule evaluates `resource.data.userId == request.auth.uid || isAdmin()` so clients cannot scrape other users' documents.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Admin Registration**: Creating `/users/u1` with `{ role: 'admin', ... }` as a non-admin user -> `PERMISSION_DENIED`.
2. **Role Escalation Update**: Updating `/users/u1` changing `role` from `'guru'` to `'admin'` -> `PERMISSION_DENIED`.
3. **PII Cross-User Read**: Reading `/users/u2` while authenticated as `u1` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Creating `/books/b1` with an extra unlisted key `{ isVerified: true }` -> `PERMISSION_DENIED`.
5. **Owner Spoofing**: Creating `/books/b1` with `{ userId: 'victim_uid' }` as `attacker_uid` -> `PERMISSION_DENIED`.
6. **ID Poisoning**: Creating `/books/bad$id!@#` or a 200-char ID -> `PERMISSION_DENIED`.
7. **Orphan Chapter Creation**: Creating `/chapters/c1` referencing a non-existent `bookId` -> `PERMISSION_DENIED`.
8. **Cross-Tenant Chapter Creation**: Creating `/chapters/c1` referencing another user's `bookId` -> `PERMISSION_DENIED`.
9. **Client Timestamp Spoofing**: Creating `/books/b1` with backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
10. **Oversized String Exhaustion**: Creating `/books/b1` with a 5,000-character `title` -> `PERMISSION_DENIED`.
11. **Terminal Status Regression**: Updating `/books/b1` from `analysisStatus: 'completed'` back to `'analyzing'` as non-admin -> `PERMISSION_DENIED`.
12. **Unverified Admin Email Spoof**: Accessing `/app_config/global` write with matching admin email but `email_verified: false` -> `PERMISSION_DENIED`.
