// scripts/legal-version.js + src/plugins/legal-home-box.js: the version files are right, and a wrong one stops the build.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const require = createRequire(import.meta.url);
const {agreeModified, stamped} = require('../../scripts/legal-version.js');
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

test('the version lines of the Terms come from the yaml, in Pacific time', () => {
  const text = '**Last Updated:** x\n\n**Last material or urgent change:** x\n\nWords.\n';
  assert.equal(
    stamped('terms', yaml('4.0.1', '4.0.0', '2026-12-28T07:29:13Z'), text),
    '**Last Updated:** version 4.0.1 (December 19, 2026)\n\n**Last material or urgent change:** version 4.0.0 (December 27, 2026)\n\nWords.\n',
  );
  assert.throws(() => stamped('terms', yaml('4.0.1', '4.0.0'), 'Words.'), /no line/);
});

test('no change of the Terms has a start date typed into it: Section 19.8 says when a change applies', () => {
  const terms = fs.readFileSync(path.join(import.meta.dirname, '../../site/docs/legal/terms-of-service.md'), 'utf8');
  assert.doesNotMatch(terms, /Effective (January|February|March|April|May|June|July|August|September|October|November|December) \d/);
  assert.doesNotMatch(terms, /applies until that date/);
  assert.match(terms, /thirty \(30\) days after the date of the version that made it/);
});
