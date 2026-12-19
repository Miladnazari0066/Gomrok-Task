import assert from 'node:assert/strict';
import test from 'node:test';
import { parseBackupForRestore } from './backup';
import { CustomsLetter } from '../types';

const currentLetter: CustomsLetter = {
  id: 'existing',
  title: 'نامه جاری',
  imageUrl: 'data:image/png;base64,abc',
  createdAt: 1,
};

test('rejects a backup belonging to a different company', () => {
  assert.throws(
    () =>
      parseBackupForRestore(
        { app: 'CustomsTerminal', companyId: 'company-a', data: { docs: [] } },
        'company-b',
        []
      ),
    /شرکت دیگری/
  );
});

test('accepts a legacy backup without company scope and keeps current customs letters', () => {
  const restore = parseBackupForRestore(
    { app: 'CustomsTerminal', data: { docs: [], batches: [], exits: [] } },
    'company-a',
    [currentLetter]
  );

  assert.equal(restore.hasCompanyScope, false);
  assert.equal(restore.includesLetters, false);
  assert.deepEqual(restore.letters, [currentLetter]);
});

test('uses customs letters included in the backup', () => {
  const backupLetter = { ...currentLetter, id: 'backup' };
  const restore = parseBackupForRestore(
    {
      app: 'CustomsTerminal',
      companyId: 'company-a',
      data: { docs: [], customsLetters: [backupLetter] },
    },
    'company-a',
    [currentLetter]
  );

  assert.equal(restore.includesLetters, true);
  assert.deepEqual(restore.letters, [backupLetter]);
});
