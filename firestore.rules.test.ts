import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesContent = fs.readFileSync(path.resolve('firestore.rules'), 'utf-8');
const blueprint = JSON.parse(fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf-8'));

test('firestore.rules includes default-deny global safety net', () => {
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('firestore.rules covers every collection declared in firebase-blueprint.json', () => {
  const paths = Object.keys(blueprint.firestore);
  for (const collectionPath of paths) {
    const baseCollection = collectionPath.split('/')[1];
    assert.match(
      rulesContent,
      new RegExp(`match\\s+/${baseCollection}/\\{`),
      `Missing match block for collection /${baseCollection}`,
    );
  }
});

test('Dirty Dozen security invariants are statically enforced in firestore.rules', () => {
  // 1 & 2: No self-admin creation and role immutability on user update
  assert.match(rulesContent, /data\.role in \['guru', 'siswa'\] \|\| \(data\.role == 'admin' && isAdmin\(\)\)/);
  assert.match(rulesContent, /incoming\(\)\.role == existing\(\)\.role/);

  // 3: PII isolation on /users
  assert.match(rulesContent, /match \/users\/\{userId\}[\s\S]*?allow get: if isSignedIn\(\) && isValidId\(userId\) && \(isOwner\(userId\) \|\| isAdmin\(\)\)/);

  // 4: Shadow field prevention via hasOnly on books
  assert.match(rulesContent, /function isValidBook[\s\S]*?data\.keys\(\)\.hasOnly\(/);

  // 5: Owner spoofing blocked on create
  assert.match(rulesContent, /incoming\(\)\.userId == request\.auth\.uid/);

  // 6: Path variable hardening via isValidId regex
  assert.match(rulesContent, /id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);

  // 7 & 8: Parent book ownership check for chapters and learning_media
  assert.match(rulesContent, /ownsParentBook\(incoming\(\)\.bookId\)/);

  // 9: Temporal integrity via request.time
  assert.match(rulesContent, /incoming\(\)\.createdAt == request\.time/);

  // 10: String size bounds enforced on title
  assert.match(rulesContent, /isBoundedString\(data\.title, 1, 240\)/);

  // 11: Terminal state locking for completed book analysis
  assert.match(rulesContent, /existing\(\)\.analysisStatus != 'completed' \|\| incoming\(\)\.analysisStatus == 'completed'/);

  // 12: Email verification gate on admin check
  assert.match(rulesContent, /function isVerified\(\)[\s\S]*?request\.auth\.token\.email_verified == true/);
});
