# AgriConnect AI — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation (`users/{userId}`)**: User profiles contain phone numbers and emails. Only the authenticated owner (`request.auth.uid == userId`) or a verified administrator (`isAdmin()`) may read or write a user document. Users cannot assign themselves the `'admin'` role.
2. **Listing Ownership (`cropListings/{listingId}`)**: Only signed-in users with verified email can create listings where `farmerId == request.auth.uid` (unless an admin/user is seeding explicitly marked `isSample: true` demo items). Only the owning farmer (or admin) can edit or deactivate their listing. Buyers can only trigger the atomic bid-tracking counters (`highestBid`, `bidCount`, `status`) when creating a valid `Bid` in the same batch.
3. **Bid Integrity (`bids/{bidId}`)**: A bid cannot exist without an existing `cropListings/{listingId}` document. Buyers can only create bids with `buyerId == request.auth.uid` (or a farmer can simulate a clearly marked `isSampleBid: true` demo bid on their own listing for single-account testing). Only the target listing's farmer can transition a bid from `'pending'` to `'accepted'` or `'rejected'`.
4. **Transaction Atomicity (`transactions/{transactionId}`)**: Only the owning farmer of the referenced listing (`farmerId == request.auth.uid`) or an admin can create a transaction, and it must atomically correspond to a valid `listingId` and `bidId` updated to `'sold'` and `'accepted'` in the same batch. Duplicate transactions for an already-sold listing are blocked by terminal status locking.
5. **Wallet & Reward Tamper Resistance (`wallets`, `rewards`)**: Users cannot arbitrarily edit `wallets/{userId}.balance` or `rewards/{farmerId}.points`. Every update must reference an atomically created `walletTransactions` or `rewardTransactions` document via `existsAfter` / `getAfter` and strictly bound allowed point increments (`+50` listing bonus, `+150` sale completion, `+100` welcome/profile bonus) and demo wallet increments (`+5000` max demo credit).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Assigned Admin Role**: `POST /users/{uid}` with `{ role: "admin", ... }` by non-admin user -> `PERMISSION_DENIED`.
2. **Cross-User PII Read**: `GET /users/{otherUid}` by another authenticated user -> `PERMISSION_DENIED`.
3. **Blanket User List Scrape**: `LIST /users` by non-admin user -> `PERMISSION_DENIED`.
4. **Ghost Field Shadow Update**: `UPDATE /cropListings/{id}` adding `{ isVerified: true }` -> `PERMISSION_DENIED`.
5. **Cross-Farmer Listing Hijack**: `UPDATE /cropListings/{id}` changing `expectedPrice` by non-owner -> `PERMISSION_DENIED`.
6. **Orphan Bid Injection**: `CREATE /bids/{id}` referencing non-existent `listingId: "missing_999"` -> `PERMISSION_DENIED`.
7. **Buyer Self-Accepting Bid**: `UPDATE /bids/{id}` setting `status: "accepted"` by the buyer instead of the farmer -> `PERMISSION_DENIED`.
8. **Arbitrary Wallet Balance Inflation**: `UPDATE /wallets/{uid}` setting `balance: 9999999` without an atomic bounded `walletTransactions` record -> `PERMISSION_DENIED`.
9. **Arbitrary Reward Points Inflation**: `UPDATE /rewards/{uid}` setting `points: 50000` without an atomic bounded `rewardTransactions` + linked activity record -> `PERMISSION_DENIED`.
10. **Terminal Transaction Mutation**: `UPDATE /transactions/{id}` where existing `status == "completed"` by non-admin -> `PERMISSION_DENIED`.
11. **Oversized ID Poisoning**: `CREATE /cropListings/{1500_char_id}` -> `PERMISSION_DENIED`.
12. **Client-Forged Timestamp**: `CREATE /cropListings/{id}` with backdated `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`.
