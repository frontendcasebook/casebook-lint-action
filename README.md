# Frontend Casebook Lint

A GitHub Action that checks the JavaScript, JSX and CSS a pull request changes for faults [The Frontend Casebook](https://frontendcasebook.com/) documents. Each finding appears on the changed line, with a link to the case that shows the bug and its fix.

![A casebook-lint warning on line 2 of a changed JSX file: a token stored in localStorage, with the link to the Frontend Casebook case on single-page app sessions](docs/annotation.png)

A finding on [this repository's first pull request](https://github.com/frontendcasebook/casebook-lint-action/pull/1/files), which ran the action on its own test files.

It runs [`casebook-lint`](https://www.npmjs.com/package/@frontendcasebook/eslint-plugin) from `@frontendcasebook/eslint-plugin`: ESLint and Stylelint rules for tokens kept in `localStorage`, HTML built from data, list items keyed by index, images without dimensions, `postMessage` listeners that skip the origin check, effects that fetch without cleanup, non-passive touch listeners, unmemoized context values, `outline: none` with no focus style, and `100vh` on mobile. Your own ESLint and Stylelint setup is not used or changed.

## Usage

```yaml
name: Casebook lint
on: pull_request
permissions:
  contents: read
  pull-requests: read
jobs:
  casebook-lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: '24'
      - uses: frontendcasebook/casebook-lint-action@v1
```

On a pull request it checks only the files the pull request adds or changes. On any other event it checks the whole repository, or the `paths` you give.

## Inputs

| Input | Default | What it does |
| --- | --- | --- |
| `paths` | the whole repository | Folders or files to check, separated by spaces or commas. On a pull request, only changed files inside them are checked. |
| `changed-only` | `true` | On a pull request, check only the files it changes. Set to `false` to check every file under `paths`. |
| `fail-on-findings` | `true` | Fail the step when there is a finding. Set to `false` to only annotate. |
| `version` | `0.1` | The version of `@frontendcasebook/eslint-plugin` to run. |
| `token` | the job's token | Used only to list the pull request's files. Needs `pull-requests: read`. |

## Outputs

| Output | What it holds |
| --- | --- |
| `findings` | The number of findings. |

## What it reads and sends

The action installs `@frontendcasebook/eslint-plugin`, ESLint and Stylelint from the npm registry into the runner's temporary folder. On a pull request it calls the GitHub API once per 100 changed files to list them. Your code stays on the runner. It is not sent to The Frontend Casebook or anywhere else. Findings are written as workflow annotations, which also works on pull requests from forks.

It needs Node 20.19 or later on the runner; `actions/setup-node` as above is the simplest way.

## Licence and security

MIT, see [LICENSE](LICENSE). The rules and the cases they link are described on [frontendcasebook.com/open-source/](https://frontendcasebook.com/open-source/). Report a vulnerability privately: see [SECURITY.md](SECURITY.md).
