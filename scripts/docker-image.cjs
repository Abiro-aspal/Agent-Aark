const { spawnSync } = require('node:child_process');

const action = process.argv[2];
const tag = process.env.IMAGE_TAG;
const registry = (process.env.ECR_REGISTRY || process.env.AWS_ECR_REGISTRY || '').replace(/\/+$/, '');

if (action !== 'build' && action !== 'push') {
  console.error('Usage: npm run docker:build|docker:push with IMAGE_TAG set.');
  process.exit(2);
}
if (!tag || tag.toLowerCase() === 'latest' || !/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/.test(tag)) {
  console.error('Set IMAGE_TAG to a valid deployment tag other than "latest".');
  process.exit(2);
}
if (action === 'push' && !registry) {
  console.error('Set ECR_REGISTRY before pushing the image.');
  process.exit(2);
}

const image = `${registry ? `${registry}/` : ''}agent-aark:${tag}`;
const args = action === 'build'
  ? ['build', '-t', image, '-f', 'Dockerfile', '.']
  : ['push', image];
const result = spawnSync('docker', args, { stdio: 'inherit' });

if (result.error) {
  console.error(`Unable to run Docker: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status === null ? 1 : result.status);
