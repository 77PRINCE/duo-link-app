# Duo Link — Security Specification (Phase 0 TDD)

## 1. Data Invariants & Relationship Mapping
- **Master Source of Truth**: `/links/{slug}` owns all routing configuration and is keyed by the immutable `slug` ID.
- **Subcollection Master Gate**: `/links/{slug}/clicks/{clickId}` belongs to `/links/{slug}`. Access to any click event requires verifying the parent `/links/{slug}` document exists and belongs to `request.auth.uid`.
- **No PII Storage**: Neither `/links/{slug}` nor `/links/{slug}/clicks/{clickId}` stores emails, phone numbers, IP addresses, or home addresses.
- **Temporal Integrity**: `createdAt` must equal `request.time` on creation and is immutable thereafter. `updatedAt` must equal `request.time` on create and update.
- **Verified Identity**: All authenticated writes require `request.auth != null && request.auth.token.email_verified == true`.
- **Atomicity**: Creating a `/links/{slug}/clicks/{clickId}` event must atomically update the parent `/links/{slug}` click counter and `updatedAt == request.time` in the same Firestore batch (`getAfter`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Identity Spoofing on Create**: Creating `/links/my-app` with `ownerId: "victim-uid"` instead of `request.auth.uid`.
2. **Unverified Email Write**: Creating `/links/my-app` when `request.auth.token.email_verified == false`.
3. **Shadow Field Injection (Create)**: Creating `/links/my-app` with an unexpected field `isAdmin: true`.
4. **Shadow Field Injection (Update)**: Updating `/links/my-app` with `isVerified: true` alongside `appName`.
5. **Slug Mismatch / Path Poisoning**: Creating `/links/evil..slug$$$` or setting `data.slug != slug`.
6. **Oversized String Resource Poisoning**: Creating `/links/my-app` with a 2,000-character `appName` or `iosUrl`.
7. **Invalid Store Domain Injection**: Setting `iosUrl: "https://evil.example.com/phish"` or `androidUrl: "javascript:alert(1)"`.
8. **Immutable Field Tampering**: Updating `ownerId`, `slug`, or `createdAt` on an existing `/links/my-app`.
9. **Client Timestamp Forgery**: Creating or updating a link with a backdated `createdAt` or `updatedAt != request.time`.
10. **Click Counter Inflation on Create**: Creating `/links/my-app` with `iosClicks: 999999` (must initialize at `0`).
11. **Unauthorized List Scraping**: Listing `/links` without scoping `where('ownerId', '==', request.auth.uid)` or reading another user's draft link.
12. **Orphaned or Non-Atomic Click Write**: Creating `/links/nonexistent/clicks/c1` or writing a click event without atomically incrementing the parent link counter in the same batch.
