# Security policy

Please report vulnerabilities privately, never in a public issue, pull request or forum post.

## Supported versions

| Version | TYPO3 | Supported |
|---------|-------|-----------|
| 14.3.x (branch `release/v14`) | 14 LTS | yes |
| 13.4.x (branch `release/v13`) | 13 LTS | security fixes only |
| older | – | no |

## Reporting a vulnerability

1. **GitHub (preferred):** open a private report under
   [Security → Report a vulnerability](https://github.com/WapplerSystems/form/security/advisories/new).
   Only the maintainers see it.
2. **TYPO3 Security Team:** this package is a fork of the TYPO3 system extension `form` (`typo3/cms-form`). If the
   problem is in code that the fork shares with upstream, it most likely affects TYPO3 itself – then please write to
   the [TYPO3 Security Team](https://typo3.org/community/teams/security) (security@typo3.org) as well, or only to
   them if you prefer them to coordinate.

Please include the affected version, the steps or a request that shows the problem, and what an attacker gains. A
proof of concept against your own installation is welcome; please do not test against sites you do not operate.

## What happens then

1. We confirm the report and fix it in a private fork.
2. **Before** any fix is published, we contact the TYPO3 Security Team (security@typo3.org) with the report and the
   fix when upstream code is affected, and agree on the release date with them.
3. On that date we release the fixed versions; for upstream code the TYPO3 Security Team publishes a TYPO3-CORE-SA,
   and we publish the GitHub security advisory (with a CVE where it applies). Unless you want otherwise, the advisory
   credits you.

## For maintainers: how the code is checked

The workflow `.github/workflows/security.yml` runs the checks of
[wapplersystems/typo3-security](https://github.com/WapplerSystems/typo3-security) on every push, every pull request
and weekly: `composer audit`, Psalm taint analysis with the sinks of TYPO3 and Doctrine, PHPStan, and Semgrep (PHP,
OWASP Top 10, secrets, GitHub Actions, raw SQL in TYPO3 queries). Locally: `composer install`, then
`composer security`.

A new finding fails the build. It goes into a baseline (`Build/psalm/baseline.xml`, `Build/phpstan/baseline.neon`)
only after review, i.e. when the source is shown not to be user input or the value is escaped on the way – otherwise
it is fixed. A safe line that Semgrep reports gets `// nosemgrep: <rule id>` with the reason above it.

PHPStan runs with an own configuration (`Build/phpstan/phpstan.neon`): it does not report unmatched
`@phpstan-ignore` comments, because code taken over from upstream carries ignores for TYPO3's own PHPStan rules
(e.g. `unserialize.allowedClasses.insecure`), which are not loaded here.
