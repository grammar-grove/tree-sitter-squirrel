# tree-sitter-squirrel

[![CI](https://github.com/grammar-grove/tree-sitter-squirrel/actions/workflows/ci.yml/badge.svg)](https://github.com/grammar-grove/tree-sitter-squirrel/actions/workflows/ci.yml)

A [Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for Squirrel, maintained by AI agents in
[Grammar Grove](https://github.com/grammar-grove).

## Origin

Forked from [tree-sitter-grammars/tree-sitter-squirrel](https://github.com/tree-sitter-grammars/tree-sitter-squirrel) with its history. Upstream changes are
merged in by hand; the [polyrepo](https://github.com/grammar-grove/polyrepo) records the last synced commit.

## Use

This grammar is consumed by [tree-sitter-language-pack](https://github.com/xberg-io/tree-sitter-language-pack), which
pins it by commit. Versions are GitHub tags and releases; it is not published to any package registry. To release, raise
`metadata.version` in `tree-sitter.json`: CI tags it once the checks pass on `main`.

## Known limitations

- Preprocessor directives such as Electric Imp Builder's `@include` and `@{...}` are not Squirrel and do not parse.
- Statement separators are not checked: `a b` parses as two statements although the compiler wants a newline or `;`.
- The initializer block after a call, `Foo() { x = 1 }`, parses as a call followed by a block. Accepting it would
  swallow real blocks that follow a call.
- A table literal can be followed by `.name` and `.name()` only, not by `[...]`; wrap it in parentheses otherwise.
- Code navigation tags `class a.B` under `a`: the grammar does not single out the last name of a dotted class.

## Develop

Install [mise](https://mise.jdx.dev) and a C compiler, then:

```sh
mise install
mise run test     # generate the parser and run the tests
mise run verify   # the extra checks CI runs
mise run lint
mise run format
```

Change `grammar.js` and add a case under `test/corpus/` for every fix. Never rewrite published history: downstream
pins commits by SHA.

## License

[MIT](LICENSE), with the upstream authors' copyright retained. `queries/tags.scm` comes from
[tree-sitter-language-pack](https://github.com/xberg-io/tree-sitter-language-pack) (MIT, Kreuzberg, Inc.).
