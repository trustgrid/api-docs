import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { parse } from 'yaml';

const spec = await readFile('index.yaml', 'utf8');
const api = parse(spec);
const swaggerPath = 'Legacy Swagger/swagger-2.0';
const swagger = await readFile(`${swaggerPath}.yml`, 'utf8');
const swaggerJson = `${JSON.stringify(parse(swagger), null, 2)}\n`;
const legacyLinks = {};
const methods = new Set(['get', 'put', 'post', 'delete', 'patch', 'head', 'options', 'trace']);
const addLegacyTag = tag => {
  // Anton removes punctuation and spaces; Redoc's new routes spell out `>`.
  const oldSlug = tag.replace(/[^A-Za-z0-9_.-]+/g, '');
  const route = `/${tag.toLowerCase().replaceAll('>', ' greater ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  const key = `#tag/${oldSlug}`;
  legacyLinks[key] = route;
  return { key, route };
};
for (const { name } of api.tags) addLegacyTag(name);
for (const [path, item] of Object.entries(api.paths)) {
  for (const [method, operation] of Object.entries(item)) {
    if (!methods.has(method)) continue;
    for (const tag of operation.tags ?? []) {
      const { key, route } = addLegacyTag(tag);
      if (operation.operationId) {
        legacyLinks[`${key}/operation/${operation.operationId}`] = `${route}/${operation.operationId.toLowerCase()}`;
      } else {
        const pointer = path.replaceAll('~', '~0').replaceAll('/', '~1');
        legacyLinks[`${key}/paths/${pointer}/${method}`] = `${route}/paths/${pointer.toLowerCase()}/${method}`;
      }
    }
  }
}

await rm('dist', { recursive: true, force: true });
await Promise.all(['dist/_spec/Legacy Swagger', 'dist/_bundle/Legacy Swagger'].map(dir => mkdir(dir, { recursive: true })));

await Promise.all([
  copyFile('site/index.html', 'dist/index.html'),
  copyFile('site/legacy-links.js', 'dist/legacy-links.js'),
  copyFile('node_modules/redoc/bundles/redoc.standalone.js', 'dist/redoc.js'),
  copyFile('node_modules/redoc/LICENSE', 'dist/redoc-LICENSE.txt'),
  copyFile('site/trustgrid.svg', 'dist/trustgrid.svg'),
]);

// index.yaml is already a single document with internal references only.
await Promise.all([
  writeFile('dist/_spec/index.yaml', spec),
  writeFile('dist/_bundle/index.yaml', spec),
  writeFile('dist/_bundle/index.json', `${JSON.stringify(api, null, 2)}\n`),
  writeFile(`dist/_spec/${swaggerPath}.yml`, swagger),
  writeFile(`dist/_bundle/${swaggerPath}.yml`, swagger),
  writeFile(`dist/_bundle/${swaggerPath}.yaml`, swagger),
  writeFile(`dist/_bundle/${swaggerPath}.json`, swaggerJson),
  writeFile('dist/legacy-links.json', `${JSON.stringify(legacyLinks, null, 2)}\n`),
  writeFile('dist/_headers', `/_spec/index.yaml
  Content-Type: application/yaml
/_bundle/index.yaml
  Content-Type: application/yaml
/_bundle/index.json
  Content-Type: application/json
/_spec/Legacy%20Swagger/swagger-2.0.yml
  Content-Type: application/yaml
/_bundle/Legacy%20Swagger/swagger-2.0.yml
  Content-Type: application/yaml
/_bundle/Legacy%20Swagger/swagger-2.0.yaml
  Content-Type: application/yaml
/_bundle/Legacy%20Swagger/swagger-2.0.json
  Content-Type: application/json
`),
]);
