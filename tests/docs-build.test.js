import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { before, describe, it } from 'node:test';
import { parse } from 'yaml';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

describe('static reference compatibility', () => {
  before(() => {
    execFileSync(process.execPath, ['scripts/build-docs.js'], { cwd: root });
  });

  it('publishes the archived Swagger 2.0 spec as parseable JSON and unchanged YAML', async () => {
    const source = await read('Legacy%20Swagger/swagger-2.0.yml');
    const bundle = 'dist/_bundle/Legacy%20Swagger/swagger-2.0';
    const json = JSON.parse(await read(`${bundle}.json`));
    assert.equal(json.swagger, '2.0');
    assert.deepEqual(json, parse(source));
    assert.equal(await read(`${bundle}.yaml`), source);
    assert.equal(await read(`${bundle}.yml`), source);
    assert.equal(await read('dist/_spec/Legacy%20Swagger/swagger-2.0.yml'), source);
  });

  it('navigates the firmware campaign bookmark to its POST operation without an operationId', async () => {
    const { restoreLegacyBookmark } = await import('../dist/legacy-links.js');
    const location = new URL('https://apidocs.trustgrid.io/?from=bookmark#tag/UpgradeManager/paths/~1upgrade-manager~1api~1v1~1upgrades/post');
    const history = { replaceState: (_state, _title, path) => { location.href = new URL(path, location); } };
    await restoreLegacyBookmark(location, history, async url => {
      assert.equal(url, '/legacy-links.json');
      return new Response(await read('dist/legacy-links.json'));
    });
    assert.equal(location.pathname, '/upgrade-manager/paths/~1upgrade-manager~1api~1v1~1upgrades/post');
    assert.equal(location.search, '?from=bookmark');
    assert.equal(location.hash, '');
  });
});
