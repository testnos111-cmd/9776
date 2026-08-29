# CookieRun 1.47 compatibility patch

This patch keeps the existing server behavior for the newer client while adding protocol compatibility for the 1.47 client.

## Changes

- Added dual packet-key detection:
  - current: `abf!wkwkdwhgdk!slsters@#$`
  - legacy 1.47: `dev!Wkwkdwhgdk!sisters@#$`
- Encrypted responses automatically use the same key detected from the incoming request.
- Request parsing accepts the normal `data` form field plus `requestData`, `payload`, query `data`, and raw text bodies.
- Added support for common 1.47 `.ds` endpoint names, including:
  - `/check/webServerCheck.ds`
  - `/check/cryptoCheck.ds`
  - `/member/initMember.ds`
  - `/member/defaultUserInfo.ds`
  - `/member/defaultMemberInfo.ds`
  - `/member/weeklyRank.ds`
  - `/member/logout.ds`
  - `/member/agreeAgreement.ds`
  - `/game/beforePlay.ds`
  - `/game/afterPlay.ds`
  - legacy reward/shop/mail/push endpoint names
- Added aliases between old and newer endpoint spellings where the operation is equivalent.
- Added conservative prefix matching for truncated endpoint names. An abbreviated path is only auto-routed when it uniquely identifies a known endpoint, avoiding arbitrary misrouting.
- Increased body limits to 2 MiB and accepted plain-text/binary-compatible request bodies.

## Important limitation

The compatibility layer does not guess an ambiguous path such as `/c` when multiple `.ds` endpoints share that prefix. This is intentional; blindly guessing could send a request to the wrong game operation.

The static `download/default/version.json` is intentionally unchanged in this patch because the 10.01 server may rely on its current values. The 1.47 runtime version check is handled at the `.ds` protocol layer first.

## Verification performed

- TypeScript source was syntax-transpiled successfully for the modified files.
- The packet cipher was round-trip tested for both current and legacy keys.
- Legacy/current key auto-detection was verified from encrypted sample packets.

A full `tsc --noEmit` build could not be completed in the sandbox because dependency installation remained incomplete/time-limited; the source files themselves were syntax checked with the installed TypeScript compiler.
