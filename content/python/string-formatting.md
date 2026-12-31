---
title: String Formatting
tags: [python]
date: 2026-10-26
aliases: [f-string, format spec]
description: How f-string format specs control width, padding, sign and precision, plus a few string traps around digits and joins.
---

An f-string like `f"{price:>8.2f}"` puts a value in a string and formats it with a small spec after the colon. Once you can read the spec, most formatting is a one-liner.

## Reading a format spec

The full shape is `[[fill]align][sign][#][0][width][,_][.precision][type]`. Each part is optional.

| Part | Meaning | Example | Result |
|---|---|---|---|
| align | `<` left, `>` right, `^` centre | `f"{'hi':>5}"` | `'   hi'` |
| fill | character used for padding | `f"{1:0<5}"` | `'10000'` |
| `0` + width | zero-pad to width, sign included | `f"{-5:05d}"` | `'-0005'` |
| `.precision` | digits after the point | `f"{3.14159:.2f}"` | `'3.14'` |
| `,` | thousands separator | `f"{1234567:,}"` | `'1,234,567'` |
| `#` + type | prefix for hex, octal, binary | `f"{255:#x}"` | `'0xff'` |

Watch the fill direction. `f"{1:0<5}"` left-aligns the `1`, so the zeros go on the right.

Width and precision can come from variables: `f"{x:{w}.{p}f}"`.

## Handy extras

- `f"{x!r}"` uses `repr(x)`, so strings show their quotes.
- `f"{x=}"` prints the name too: with `x = 3` you get `x=3`. Great for quick debugging.
- `"-42".zfill(5)` gives `'-0042'`, keeping the sign in front.
- The older `%` style still works: `"%05.1f" % 3.14159` gives `'003.1'`.

## Rounding when you format

`.0f` rounds halves to the nearest even digit: `f"{2.5:.0f}"` is `'2'` and `f"{3.5:.0f}"` is `'4'`. The built-in `round` does the same. Floats also can't store most decimals exactly, so `round(2.675, 2)` gives `2.67`. Why that happens, and how `Decimal` fixes it for money, is on [[Numerics]].

## String traps

### `isdigit` is not "0 to 9"

`"٧".isdigit()` is `True` (an Arabic-Indic seven), and `int("٧")` is `7`. The regex `\d` matches it too. For plain ASCII digits, check `s.isascii() and s.isdigit()`.

### Comparing version strings

`"1.10" > "1.9"` is `False`, because strings compare character by character and `"1" < "9"`. Compare tuples of ints instead: `(1, 10) > (1, 9)` is `True`.

### Building strings in a loop

`"".join(parts)` is O(n). Repeated `s += piece` can be O(n²), since each step may copy the whole string. Strings are immutable, so `s[0] = "x"` raises `TypeError`. Substring search algorithms are on [[Rabin-Karp]].

## Sources

- [Format specification mini-language](https://docs.python.org/3/library/string.html#format-specification-mini-language)
- [Built-in round](https://docs.python.org/3/library/functions.html#round)
- [str methods](https://docs.python.org/3/library/stdtypes.html#string-methods)
