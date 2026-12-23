---
paths:
  - "**/*.{ts,tsx,sql}"
---

# Security

Types and lint cannot see these. Check them in each change.

- For each id from the client, check in the flow that this caller can use it. A role check alone is not enough.
- Copy the fields that a user can edit one by one. Never spread a request body into an entity.
- Return only the fields that the caller can see. Never return a raw entity.
- Pass each value to SQL as a parameter.
- Never log a token, a password, a full request body or personal data.
- When an access check or a validation fails, deny. Never fall back to a default.
