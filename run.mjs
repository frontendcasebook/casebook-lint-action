import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';

const env = process.env;
const output = (n) => env.GITHUB_OUTPUT && appendFileSync(env.GITHUB_OUTPUT, `findings=${n}\n`);

if (Number(process.versions.node.split('.')[0]) < 20) {
  console.log(`::error::casebook-lint needs Node 20.19 or later, and this runner has ${process.version}. Add actions/setup-node before this step.`);
  process.exit(2);
}

const lintable = /\.([cm]?jsx?|css)$/;
const paths = (env.INPUT_PATHS ?? '').split(/[\s,]+/).filter(Boolean).map((p) => p.replace(/^\.\//, '').replace(/\/+$/, '') || '.');
const inside = (f) => !paths.length || paths.some((p) => p === '.' || f === p || f.startsWith(`${p}/`));

async function changedFiles() {
  const pr = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8')).pull_request;
  if (!pr) return null;
  const files = [];
  for (let page = 1; ; page++) {
    const res = await fetch(`${env.GITHUB_API_URL}/repos/${env.GITHUB_REPOSITORY}/pulls/${pr.number}/files?per_page=100&page=${page}`, {
      headers: { authorization: `Bearer ${env.INPUT_TOKEN}`, accept: 'application/vnd.github+json' },
    });
    if (!res.ok) throw new Error(`Listing the pull request's files failed with ${res.status}. The token needs pull-requests: read.`);
    const batch = await res.json();
    files.push(...batch.filter((f) => f.status !== 'removed').map((f) => f.filename));
    if (batch.length < 100) return files;
  }
}

const changed = env.INPUT_CHANGED_ONLY === 'false' ? null : await changedFiles();
const targets = changed ? changed.filter((f) => lintable.test(f) && inside(f) && existsSync(f)) : paths.length ? paths : ['.'];
if (!targets.length) {
  console.log('No changed JavaScript, JSX or CSS files to check.');
  output(0);
  process.exit(0);
}

const run = spawnSync(process.execPath, [env.CASEBOOK_LINT_BIN, '--format', 'github', ...targets], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 64 * 1024 * 1024 });
process.stdout.write(run.stdout ?? '');
const findings = (run.stdout?.match(/^::warning /gm) ?? []).length;
output(findings);
if (run.status !== 0 && run.status !== 1) process.exit(run.status ?? 2);
process.exit(findings && env.INPUT_FAIL_ON_FINDINGS !== 'false' ? 1 : 0);
