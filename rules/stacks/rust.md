---
paths:
  - "**/*.rs"
  - "**/Cargo.toml"
---
# Rust

These rules hold for the Rust code that a change adds or edits. They add to the rule `coding`. The sources are the Rust API Guidelines, the Rust Book and the default lints of Clippy.

## Checks

- Before you report the work done, run `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test`.

## Errors

- Return a `Result` and use `?`. Never use `unwrap()` or `expect()` in library code. In a test or in `main`, `expect("<why it cannot fail>")` is fine.
- Never `panic!` for a failure that a caller can handle.
- A library defines its own error type. An application can use `anyhow`.

## Types and ownership

- Take `&str` and `&[T]` in a parameter, not `&String` or `&Vec<T>`.
- Borrow before you clone. Add `.clone()` only for a reason that you can state.
- Use an `enum` for a closed set of cases, and a newtype for a domain value, so that an illegal state cannot exist.
- Derive `Debug` for each public type.

## Unsafe

- Avoid `unsafe`. Each `unsafe` block has a `// SAFETY:` comment that states why it is sound.

## Tests

- Put a unit test in `#[cfg(test)] mod tests` in the same file. Put an integration test in `tests/`.
