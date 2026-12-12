# Security Summary

**Reviewed Files**: 14
**Issues Resolved**: 4

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Outbound Webhook Destination Validation | `app/api/contact/route.ts` | 124 | Outbound webhook forwarding only checked that the URL started with `https://`, without blocking private/local network hosts, redirects, or hanging connections. | Medium | Fixed | Added `isSafeWebhookUrl` in `lib/security.ts` to block localhost, link-local metadata, private IP ranges, and embedded credentials, plus `redirect: 'error'` and a 5-second request timeout. |
| Dynamic Store Link Protocol Guard | `components/LiveRouteClient.tsx` | 357 | Destination store URLs loaded from Firestore were placed directly into `<a href>` attributes without a frontend protocol and host allowlist check. | Medium | Fixed | Added `sanitizeExternalUrl` in `lib/security.ts` enforcing `https:` and allowlisted Apple App Store / Google Play hosts on every outbound link and before saving to Firestore. |
| GitHub Secret Scanning & Vercel Config | `lib/firebase.ts` | 10 | Firebase web client configuration was read exclusively from `firebase-applet-config.json`, making it harder to move values into Vercel environment variables for GitHub repositories. | Low | Needs Follow-Up | Updated `lib/firebase.ts` to read `NEXT_PUBLIC_FIREBASE_*` environment variables first (documented in `.env.example`) with automatic preview fallback. Before pushing to GitHub, move the Firebase keys into Vercel Environment Variables and add HTTP Referrer restrictions in Google Cloud Console. |
| Request Bounds & CSV Formula Safety | `app/api/contact/route.ts` & `components/AnalyticsWorkspaceClient.tsx` | 53 | Contact API requests lacked an explicit JSON content-type/size guard and control-character stripping, and CSV analytics exports need formula-prefix protection. | Low | Fixed | Enforced `application/json`, a 16 KB body size limit, control-character stripping via `sanitizeTextInput`, cryptographic ticket IDs, and `sanitizeCsvCell` formula neutralization. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Safe UI Rendering | `components/` | All React views use standard JSX text bindings with zero raw HTML injection (`dangerouslySetInnerHTML`, `innerHTML`, `eval`). |
| Server-Only Secrets | `.env.example`, `app/api/contact/route.ts` | Private keys (`GEMINI_API_KEY`, `CONTACT_WEBHOOK_URL`) remain server-only via `process.env` and are never prefixed with `NEXT_PUBLIC_`. |
| Database Access Control | `firestore.rules` | Firestore rules enforce verified Google sign-in, strict owner scoping (`ownerId == request.auth.uid`), field allowlists, and atomic click counter updates. |
| HTTP Security Headers | `next.config.ts` | Responses include `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, and `Cross-Origin-Opener-Policy`. |
| Dependency Audit | `bun.lock` | Ran `bun audit`; flagged items are transitive build/CLI tooling dependencies (`firebase-tools`, `eslint`) not exposed in user-facing runtime routes. |

## PoC Verification

### 1. Outbound Webhook Private-Network Block

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated Outbound Webhook URL |
| Impact | Medium |
| Affected File | `app/api/contact/route.ts:124` & `lib/security.ts:86` |
| Test Scenario | Setting `CONTACT_WEBHOOK_URL="https://169.254.169.254/latest/meta-data/"` or `"https://localhost/internal"` and submitting a valid POST request to `/api/contact`. |

#### How It Was Fixed
Added `isSafeWebhookUrl` to parse the URL, enforce `https:`, strip credentials, reject `localhost`, `.local`, `.internal`, cloud metadata hosts, IPv6 local addresses, and RFC1918/link-local IPv4 ranges, and block HTTP redirects during `fetch`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Validated POST payload reaches webhook forwarding block in `app/api/contact/route.ts:123` | `webhookUrl` is read from `process.env.CONTACT_WEBHOOK_URL` |
| 2 | Passes into `isSafeWebhookUrl(webhookUrl)` in `lib/security.ts:86` | `isPrivateIpv4('169.254.169.254')` / `host === 'localhost'` returns `false` |
| 3 | Final result | **Handled Safely** — Outbound `fetch` is skipped and `forwarded` stays `false` |

#### Conclusion
**Fix Verified** - Private, local, and cloud metadata destinations can no longer be reached by the webhook relay.

### 2. Unsafe External Link Scheme Prevention

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Dynamic Link Protocol |
| Impact | Medium |
| Affected File | `components/LiveRouteClient.tsx:357` & `lib/security.ts:15` |
| Test Scenario | A link record containing `iosUrl: "javascript:alert(1)"` or `androidUrl: "data:text/html,<script>alert(1)</script>"`. |

#### How It Was Fixed
Every outbound Apple App Store and Google Play URL is parsed and validated by `sanitizeExternalUrl` (requiring `https:` and matching allowlisted store hosts) both before saving in `lib/linksService.ts` and before rendering `<a href>` in `components/LiveRouteClient.tsx`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Link record reaches store button renderer in `components/LiveRouteClient.tsx:357` | `sanitizeExternalUrl(linkRecord.iosUrl, APPLE_STORE_HOSTS)` is called |
| 2 | `new URL()` parses protocol as `javascript:` in `lib/security.ts:27` | `parsed.protocol !== 'https:'` returns `null` |
| 3 | Final result | **Handled Safely** — Anchor tag is not rendered and script execution is impossible |

#### Conclusion
**Fix Verified** - Unsafe URL schemes are blocked before save and before rendering in the browser.
