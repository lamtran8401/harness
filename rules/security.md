---
paths:
  - "**/*.{ts,tsx,sql}"
---

# Security

A check can see the plain form of these. It cannot see the form that hides behind another name or in another file, so read for it in each change.

- When an access check or a validation fails, deny. Never fall back to a default.
- Never log personal data, a token, a password or a full request body, whatever the variable is called.
- Pass each value to SQL as a parameter, also when another function builds the query.
