# Bitveda Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: Every unmatched path is denied read and write access.
2. **PII Isolation**: `/users/{userId}` and `/rateAlerts/{alertId}` never allow blanket signed-in reads or public list queries. Users may read only their own `/users/{userId}`; only admins may list users or read `/rateAlerts`.
3. **Admin Authorization**: Admin checks require `request.auth.token.email_verified == true && request.auth.token.email == 'vikramsurat9@gmail.com'` or membership in `/admins/$(request.auth.uid)`. Never rely on unverified email strings or client claims.
4. **Order Integrity**: A user can only create `/orders/{orderId}` with `userId == request.auth.uid`, `status == 'Awaiting Deposit'`, `creditedToWallet == false`, and `createdAt == request.time`. Only admins can transition order status or mark `creditedToWallet == true`.
5. **Wallet Ledger Integrity**: Only admins can create `type == 'credit'` transactions, and the referenced `/orders/{orderId}` must have `creditedToWallet == true` in the same atomic batch (`getAfter`). Users may only create `type == 'withdrawal'` with `userId == request.auth.uid`, `status == 'Pending'`, and `amountInr >= 100`.
6. **Immutable Identifiers & Timestamps**: `id`, `userId`, `uid`, `type`, `amountInr`, `referralCode`, and `createdAt` cannot be modified after creation. `updatedAt` must always equal `request.time`.
7. **Strict Schema Enforcement**: Every `create` verifies `keys().hasAll(...)` and `keys().hasOnly(...)`; every `update` runs `isValid[Entity](incoming())` and `affectedKeys().hasOnly(...)`.
8. **Path ID & Size Hardening**: Every single-doc path variable checks `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `size() <= 128`). Every string field checks `.size()`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)
1. **Shadow Role Escalation on User Create**: `{ uid: "u1", fullName: "Bob", mobile: "9876543210", email: "b@x.com", referralCode: "BVBOB123", isAdmin: true, createdAt: NOW, updatedAt: NOW }`
2. **Email Spoofing Attack (Unverified Admin Email)**: Token `{ email: "vikramsurat9@gmail.com", email_verified: false }` trying to update `/settings/deposit`.
3. **Cross-User PII Read**: Authenticated user `u2` attempting `get /users/u1`.
4. **Client Self-Settlement of Order**: User `u1` creating `/orders/BV-100` with `status: "Settled", creditedToWallet: true`.
5. **Cross-User Order Spoofing**: User `u1` creating `/orders/BV-101` with `userId: "u2"`.
6. **Fake Wallet Credit by User**: User `u1` creating `/walletTransactions/CR-999` with `type: "credit", amountInr: 999999, status: "Credited"`.
7. **Shadow Field Injection on Withdrawal**: User `u1` creating `/walletTransactions/WD-100` with extra ghost field `approvedBy: "self"`.
8. **Invalid Withdrawal Amount (Sub-minimum)**: User `u1` creating withdrawal with `amountInr: 10`.
9. **Withdrawal Amount Tampering on Update**: User `u1` updating existing `/walletTransactions/WD-100` to raise `amountInr` or flip `status: "Paid"`.
10. **Non-Admin Payment Option Rate Manipulation**: Regular user updating `/paymentOptions/opt-bank-imps` rate to `500`.
11. **ID Poisoning Attack**: Creating `/orders/` with a 200-char ID or containing spaces/slashes.
12. **Client Timestamp Forgery**: Creating `/orders/BV-102` with a forged past timestamp (`createdAt != request.time`).
