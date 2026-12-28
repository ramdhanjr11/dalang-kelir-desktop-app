---
paths:
  - "tests/**"
  - "src/**/*.test.{ts,tsx}"
---

# Test rules

Commands and kinds of tests are in `docs/en/testing.md`.

- Test visible behaviour, not the inside of a function.
- A bug fix starts with a failing test.
- Tests never call a real AI, GitHub, SSH or Drive. Use fake adapters.
- Never use real keys or personal data as examples.
- Never skip, delete or loosen a test to make it pass.
