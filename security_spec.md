# Firestore Security Specification

## 1. Data Invariants
- Every document in `/contact_messages/{messageId}` must have a valid ID matching `^[a-zA-Z0-9_\-]+$` (<= 128 chars).
- Every contact message must contain strictly `['name', 'email', 'subject', 'message', 'createdAt']` with no extra shadow fields.
- `name` must be a non-empty string (1–120 chars).
- `email` must be a valid email string (3–254 chars) matching `^[^\s@]+@[^\s@]+\.[^\s@]+$`.
- `subject` must be a non-empty string (1–200 chars).
- `message` must be a non-empty string (1–5000 chars).
- `createdAt` must strictly equal `request.time` (server timestamp).
- Contact messages are PII and must NEVER be readable (`get`/`list`), updatable, or deletable by unauthenticated users or non-admin users. Only the verified portfolio owner (`arushi71107@gmail.com`) may read or delete submissions.
- Contact messages are immutable once created (`allow update: if false`).

## 2. Adversarial Payloads ("Dirty Dozen")
1. Missing `name` field -> `PERMISSION_DENIED`
2. Empty `name` (`""`) -> `PERMISSION_DENIED`
3. Oversized `name` (> 120 chars) -> `PERMISSION_DENIED`
4. Invalid `email` (`"not-an-email"`) -> `PERMISSION_DENIED`
5. Missing `subject` -> `PERMISSION_DENIED`
6. Empty `message` (`""`) -> `PERMISSION_DENIED`
7. Oversized `message` (> 5000 chars) -> `PERMISSION_DENIED`
8. Extra shadow field (`isAdmin: true` or `status: "approved"`) -> `PERMISSION_DENIED`
9. Client-spoofed `createdAt` not matching `request.time` -> `PERMISSION_DENIED`
10. Unauthenticated `get` / `list` on `/contact_messages` (PII leak attempt) -> `PERMISSION_DENIED`
11. Unverified-email admin spoof (`email: "arushi71107@gmail.com"`, `email_verified: false`) -> `PERMISSION_DENIED`
12. Update attempt on existing `/contact_messages/{id}` -> `PERMISSION_DENIED`
