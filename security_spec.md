# Security Specification - NexPro MES

## Data Invariants
1. A Production Order must always reference a valid Product.
2. A Stock Transaction must reference either a Material or a Product.
3. Unit quantities and Stock values must never be negative.
4. Users must be authenticated and have a verified email to perform write operations.

## The "Dirty Dozen" Payloads (Target: DENIED)

1. **Anonymous Write**: Attempting to create a material without being signed in.
2. **Unverified Email Write**: Attempting to create an order with a signed-in but unverified account.
3. **Invalid ID Poisoning**: Creating a material with an ID like `../../secrets`.
4. **Massive Payload**: Sending a material name with 1MB of text.
5. **ID Spoofing**: Signed-in User A trying to create a transaction where `ownerId` is User B.
6. **State Skip**: Updating an order status directly from `pending` to `delivered` without intermediate steps (if logic enforced).
7. **Phantom Field**: Adding `isAdmin: true` to a user profile update.
8. **Negative Stock**: Creating a material with `currentStock: -100`.
9. **Orphaned Order**: Creating an order item with a non-existent `productId`.
10. **Admin Escalation**: Attempting to write to `/admins/` collection.
11. **PII Leak**: Unauthorized user trying to `get` another user's private info.
12. **Recursive Query**: Attempting a list query that bypasses filters.

## Test Cases (Logic Verifications)
- [ ] `isSignedIn()` rejects null auth.
- [ ] `isValidMaterial()` checks all fields and sizes.
- [ ] `material` update uses `affectedKeys().hasOnly()` or strict schema.
- [ ] `list` operations enforce `resource.data` checks.
