// scripts/legal-version.js + src/plugins/legal-home-box.js: the version files are right, and a wrong one stops the build.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';
import test from 'node:test';

const require = createRequire(import.meta.url);
const {agreeModified} = require('../../scripts/legal-version.js');
const legalHomeBox = require('../../src/plugins/legal-home-box.js');

const yaml = (version, agree, modified = '2026-12-01T00:00:00Z') =>
  `document: terms_of_service\nversion: "${version}"\nlast_modified: "2026-12-20T00:00:00Z"\nagree_version: "${agree}"\nagree_modified: "${modified}"\n`;

test('agree_modified is given only when it belongs to the version', () => {
  assert.equal(agreeModified(yaml('4.0.1', '4.0.0'), 'x'), '2026-12-01T00:00:00Z');
  for (const agree of ['3.0.0', '4.1.0', '4.0.2', '4.0']) assert.throws(() => agreeModified(yaml('4.0.1', agree), 'x'), /agree_version/, agree);
  assert.throws(() => agreeModified(yaml('4.0.1', '4.0.0', 'soon'), 'x'), /agree_modified/);
  assert.throws(() => agreeModified('version: "4.0.1"\nlast_modified: "2026-12-20T00:00:00Z"\n', 'x'), /agree_version/);
});

test('the homepage gets both documents', async () => {
  let data;
  await legalHomeBox({siteDir: path.join(import.meta.dirname, '../..')}).contentLoaded({actions: {setGlobalData: (d) => (data = d)}});
  assert.equal(data.terms.url, '/docs/legal/terms-of-service');
  assert.equal(data.privacy.url, '/docs/legal/privacy-policy');
  for (const doc of Object.values(data)) assert.ok(!Number.isNaN(Date.parse(doc.changed)));
});
