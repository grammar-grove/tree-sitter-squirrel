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

- The compiler rejects two statements with no newline or `;` between them, such as `a b`; the grammar parses them as two
  statements. Valid files get the same tree either way, and reporting the error would reject input that parses today.
- Electric Imp Builder directives are read one line at a time: their conditions and macro arguments are not parsed,
  and both branches of `@if` are parsed as code.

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
