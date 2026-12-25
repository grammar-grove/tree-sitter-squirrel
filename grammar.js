/**
 * @file Squirrel grammar for tree-sitter
 * @author Amaan Qureshi <amaanq12@gmail.com>
 * @license MIT
 * @see {@link http://squirrel-lang.org|official website}
 * @see {@link https://github.com/albertodemichelis/squirrel|official repository}
 * @see {@link http://squirrel-lang.org/squirreldoc/reference/index.html|official spec}
 */

// deno-lint-ignore-file ban-ts-comment
/* eslint-disable arrow-parens */
/* eslint-disable camelcase */
/* eslint-disable-next-line spaced-comment */
/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// http://squirrel-lang.org/squirreldoc/reference/language/expressions.html#operators-precedence
const PREC = {
  PAREN: -1,
  ASSIGN: 1,
  TERNARY: 2,
  LOGICAL_OR: 3,
  LOGICAL_AND: 4,
  INCLUSIVE_OR: 5,
  EXCLUSIVE_OR: 6,
  BITWISE_AND: 7,
  EQUALITY: 8,
  COMPARISON: 9,
  INSTANCEOF: 9,
  SHIFT: 10,
  ADDITIVE: 11,
  MULTIPLICATIVE: 12,
  UNARY: 13,
  CALL: 14,
  MEMBER: 15,
};

/**
 * Creates a rule to match one or more of the rules separated by a comma
 *
 * @param {Rule} rule
 *
 * @return {SeqRule}
 */
function commaSep1(rule) {
  return seq(rule, repeat(seq(",", rule)));
}

/**
 * Creates a rule to match any number of values; the Squirrel compiler makes the comma between them optional
 *
 * @param {Rule} rule
 *
 * @return {RepeatRule}
 */
function looseCommaList(rule) {
  return repeat(seq(rule, optional(",")));
}

module.exports = grammar({
  name: "squirrel",

  externals: ($) => [$.verbatim_string, $._value_on_same_line, $._postfix_on_same_line, $._error_sentinel],

  extras: ($) => [$.comment, $.preprocessor_directive, /\s/],

  inline: ($) => [$.expression_statement, $._statements, $._statement, $._comma_expression, $._value],

  supertypes: ($) => [
    $.expression,
    $.primary_expression,
    // $._statement,
  ],

  word: ($) => $.identifier,

  rules: {
    script: ($) => optional($._statements),

    _statements: ($) => repeat1($._statement),

    _statement: ($) =>
      choice(
        $.block,
        $.if_statement,
        $.while_statement,
        $.do_while_statement,
        $.switch_statement,
        $.for_statement,
        $.foreach_statement,
        $.break,
        $.continue,
        $.return,
        $.yield,
        $.local_declaration,
        $.function_declaration,
        $.class_declaration,
        $.try_statement,
        $.throw_statement,
        $.const_declaration,
        $.enum_declaration,
        $.expression_statement,
      ),

    expression_statement: ($) => prec.right(choice(seq($._comma_expression, optional(";")), ";")),

    _comma_expression: ($) => commaSep1($.expression),

    // A table literal cannot start a statement, where `{` opens a block, so it is a value beside `expression`.
    _value: ($) => choice($.expression, $._table_value),
    _table_value: ($) =>
      choice(
        $.table,
        alias($._table_deref, $.deref_expression),
        alias($._table_index, $.index_expression),
        alias($._table_call, $.call_expression),
      ),
    _table_deref: ($) => prec(PREC.MEMBER, seq($._table_value, ".", $.identifier)),
    _table_index: ($) =>
      prec.left(PREC.MEMBER, seq(field("object", $._table_value), "[", field("index", $.expression), "]")),
    _table_call: ($) =>
      prec.right(
        PREC.CALL,
        seq(
          field(
            "function",
            choice(alias($._table_deref, $.deref_expression), alias($._table_index, $.index_expression)),
          ),
          $._call_tail,
        ),
      ),
    // the compiler reads a `{` after a call as slots to set on the result, even across lines
    _call_tail: ($) => prec.right(seq("(", optional($.call_args), ")", optional(field("initializer", $.table)))),

    block: ($) => seq("{", repeat($._statement), "}"),

    if_statement: ($) =>
      prec.right(
        1,
        seq(
          "if",
          field("condition", $.parenthesized_expression),
          field("consequence", $._statement),
          optional($.else_statement),
        ),
      ),
    else_statement: ($) => prec.right(1, seq("else", field("alternative", $._statement))),

    while_statement: ($) => prec.right(seq("while", "(", $._comma_expression, ")", $._statement)),

    do_while_statement: ($) =>
      prec.right(seq("do", $._statement, "while", "(", $._comma_expression, ")", optional(";"))),

    switch_statement: ($) =>
      seq("switch", "(", $._comma_expression, ")", "{", repeat($.case_statement), optional($.default_statement), "}"),
    case_statement: ($) => seq("case", field("case", $.expression), ":", repeat($._statement)),
    default_statement: ($) => seq("default", ":", repeat($._statement)),

    for_statement: ($) =>
      seq(
        "for",
        "(",
        optional(choice(commaSep1(field("initial", $.expression)), field("initial", $.local_declaration))),
        ";",
        optional(commaSep1(field("condition", $.expression))),
        ";",
        optional(commaSep1(field("increment", $.expression))),
        ")",
        $._statement,
      ),

    foreach_statement: ($) =>
      seq(
        "foreach",
        "(",
        optional(seq(field("index", $.identifier), ",")),
        field("value", $.identifier),
        "in",
        field("collection", $._value),
        ")",
        $._statement,
      ),

    break: (_) => prec.right(seq("break", optional(";"))),

    continue: (_) => prec.right(seq("continue", optional(";"))),

    return: ($) =>
      prec.right(
        seq("return", optional(seq($._value_on_same_line, $._value, repeat(seq(",", $._value)))), optional(";")),
      ),

    yield: ($) =>
      prec.right(
        seq("yield", optional(seq($._value_on_same_line, $._value, repeat(seq(",", $._value)))), optional(";")),
      ),

    local_declaration: ($) =>
      choice(prec.left(seq("local", $._initz, optional(";"))), seq("local", $.function_declaration)),
    _initz: ($) => prec.right(seq($.identifier, optional(seq("=", $._value)), optional(seq(",", $._initz)))),

    function_declaration: ($) =>
      seq("function", $.identifier, repeat(seq("::", $.identifier)), optional($.bound_environment), $._function_tail),
    _function_tail: ($) => seq("(", optional($.parameters), ")", optional($.free_variables), $._statement),
    bound_environment: ($) => seq("[", $._value, "]"),
    // Squirrel 2: `function () : (a, b) {}`
    free_variables: ($) => seq(":", "(", commaSep1($.identifier), ")"),
    parameters: ($) => seq(commaSep1($.parameter), optional(",")),
    parameter: ($) => choice(seq($.identifier, optional(seq("=", $._value))), "..."),

    class_declaration: ($) => seq("class", optional("::"), $._class_name, $._class_tail),
    // the last identifier of `a.b.C` is the class's name
    _class_name: ($) =>
      choice(
        field("name", $.identifier),
        seq($._class_path, ".", field("name", $.identifier)),
        seq($._class_path, "[", $.expression, "]"),
      ),
    _class_path: ($) =>
      choice($.identifier, seq($._class_path, ".", $.identifier), seq($._class_path, "[", $.expression, "]")),
    class_expression: ($) => seq("class", $._class_tail),
    _class_tail: ($) =>
      seq(
        optional(seq("extends", field("base", $.expression))),
        optional($.attribute_declaration),
        "{",
        repeat($.member_declaration),
        "}",
      ),
    member_declaration: ($) =>
      prec.right(
        seq(
          optional($.attribute_declaration),
          optional("static"),
          choice(
            seq($.identifier, "=", $._value),
            $.function_declaration,
            seq("[", $.expression, "]", "=", $._value),
            seq("constructor", optional($.bound_environment), $._function_tail),
          ),
          optional(";"),
        ),
      ),

    try_statement: ($) => seq("try", $._statement, $.catch_statement),
    catch_statement: ($) => seq("catch", "(", $.identifier, ")", $._statement),

    throw_statement: ($) => prec.right(seq("throw", $._value, repeat(seq(",", $._value)), optional(";"))),

    const_declaration: ($) => prec.right(seq("const", $.identifier, "=", $.const_value, optional(";"))),
    const_value: ($) =>
      choice(
        seq(optional("-"), choice($.integer, $.float)),
        $.string,
        $.verbatim_string,
        $.char,
        $.bool,
        $.builder_expression,
      ),

    enum_declaration: ($) =>
      prec.right(
        seq(
          "enum",
          $.identifier,
          optional($.attribute_declaration),
          "{",
          looseCommaList(seq($.identifier, optional(seq("=", $.const_value)))),
          "}",
          optional(";"),
        ),
      ),

    attribute_declaration: ($) =>
      seq(
        "</",
        looseCommaList(
          choice(
            seq(field("left", $.identifier), field("operator", "="), field("right", $._value)),
            seq("[", $.expression, "]", "=", $._value),
          ),
        ),
        "/>",
      ),

    expression: ($) =>
      choice(
        // $.table,
        $.delete_expression,
        $.clone_expression,
        $.array,
        $.assignment_expression,
        $.update_expression,
        $.resume_expression,
        $.primary_expression,
      ),

    primary_expression: ($) =>
      prec.right(
        choice(
          $.unary_expression,
          $.binary_expression,
          $.ternary_expression,
          $.anonymous_function,
          $.class_expression,
          $.deref_expression,
          $.index_expression,
          $.call_expression,
          $.lambda_expression,
          $.parenthesized_expression,
          $.integer,
          $.float,
          $.string,
          $.verbatim_string,
          $.char,
          $.bool,
          $.null,
          $.identifier,
          $.global_variable,
          $.builder_expression,
        ),
      ),

    unary_expression: ($) =>
      choice(
        prec.right(
          PREC.UNARY,
          seq(field("operator", choice("-", "~", "!", "typeof", "++", "--")), field("operand", $._value)),
        ),
        prec.left(
          PREC.CALL,
          seq(field("operand", $.expression), $._postfix_on_same_line, field("operator", choice("++", "--"))),
        ),
      ),

    binary_expression: ($) => {
      const table = [
        ["+", PREC.ADDITIVE],
        ["-", PREC.ADDITIVE],
        ["*", PREC.MULTIPLICATIVE],
        ["/", PREC.MULTIPLICATIVE],
        ["%", PREC.MULTIPLICATIVE],
        ["||", PREC.LOGICAL_OR],
        ["&&", PREC.LOGICAL_AND],
        ["in", PREC.COMPARISON],
        ["|", PREC.INCLUSIVE_OR],
        ["^", PREC.EXCLUSIVE_OR],
        ["&", PREC.BITWISE_AND],
        ["==", PREC.EQUALITY],
        ["!=", PREC.EQUALITY],
        ["<=>", PREC.EQUALITY],
        [">", PREC.COMPARISON],
        [">=", PREC.COMPARISON],
        ["<=", PREC.COMPARISON],
        ["<", PREC.COMPARISON],
        ["instanceof", PREC.COMPARISON],
        ["<<", PREC.SHIFT],
        [">>", PREC.SHIFT],
        [">>>", PREC.SHIFT],
      ];

      return choice(
        ...table.map(([operator, precedence]) => {
          return prec.left(
            precedence,
            seq(
              field("left", $.expression),
              // @ts-ignore
              field("operator", operator),
              field("right", $._value),
            ),
          );
        }),
      );
    },

    ternary_expression: ($) =>
      prec.right(
        PREC.TERNARY,
        seq(field("condition", $.expression), "?", field("consequence", $._value), ":", field("alternative", $._value)),
      ),

    assignment_expression: ($) =>
      prec.right(PREC.ASSIGN, seq(field("left", $.expression), field("operator", "="), field("right", $._value))),

    update_expression: ($) =>
      prec.right(
        PREC.ASSIGN,
        seq(
          field("left", $.expression),
          field("operator", choice("<-", "+=", "-=", "*=", "/=", "%=")),
          field("right", $._value),
        ),
      ),

    table: ($) => seq("{", optional($.table_slots), "}"),
    table_slots: ($) => repeat1(seq($.table_slot, optional(","))),
    table_slot: ($) =>
      choice(
        seq($.identifier, "=", $._value),
        seq("[", $.expression, "]", "=", $._value),
        seq(choice($.string, $.verbatim_string), ":", $._value),
        $.function_declaration,
        seq("constructor", $._function_tail),
      ),

    delete_expression: ($) => prec(PREC.UNARY, seq("delete", $.expression)),

    resume_expression: ($) => prec(PREC.UNARY, seq("resume", $.expression)),

    clone_expression: ($) => prec(PREC.UNARY, seq("clone", $._value)),

    deref_expression: ($) => prec(PREC.MEMBER, seq($.expression, ".", $.identifier)),

    index_expression: ($) =>
      prec.left(PREC.MEMBER, seq(field("object", $.expression), "[", field("index", $.expression), "]")),

    call_expression: ($) =>
      prec.right(PREC.CALL, seq(choice(field("function", $.expression), "rawcall"), $._call_tail)),

    call_args: ($) => repeat1(seq($._value, optional(","))),
    anonymous_function: ($) => seq("function", optional($.bound_environment), $._function_tail),

    lambda_expression: ($) =>
      prec.right(seq("@", optional($.bound_environment), "(", optional($.parameters), ")", $._value)),

    parenthesized_expression: ($) => prec(PREC.PAREN, seq("(", $._value, repeat(seq(",", $._value)), ")")),

    array: ($) => seq("[", looseCommaList($._value), "]"),

    identifier: (_) => /[a-zA-Z_][a-zA-Z0-9_]*/,
    global_variable: ($) => seq("::", $.identifier),

    // Electric Imp Builder's inline expression, expanded before the Squirrel compiler sees the file.
    builder_expression: (_) => token(seq("@{", /([^}"'\n]|"[^"\n]*"|'[^'\n]*')*/, "}")),

    // A Builder directive takes a whole line. `@(` stays a lambda.
    preprocessor_directive: (_) =>
      token(
        seq(
          /@(include|set|macro|endmacro|if|elseif|else|endif|while|endwhile|repeat|endrepeat|end|error|warning)/,
          optional(/[ \t(][^\n]*/),
        ),
      ),

    integer: (_) => token(choice(/0/, /[1-9][0-9]*/, /0[xX][0-9A-Fa-f]+/, /0[0-7]+/)),

    float: (_) => token(choice(/[0-9]+\.[0-9]*([eE][+-]?[0-9]+)?/, /[0-9]+[eE][+-]?[0-9]+/)),

    string: ($) => seq('"', repeat(choice($.string_content, $.escape_sequence)), token.immediate('"')),

    // Workaround to https://github.com/tree-sitter/tree-sitter/issues/1156
    // We give names to the token_ constructs containing a regexp
    // so as to obtain a node in the CST.
    string_content: (_) => token.immediate(prec(1, /[^"\\\n]+/)),

    char: ($) => seq("'", choice($.escape_sequence, token.immediate(prec(1, /[^\\'\n]/))), token.immediate("'")),
    escape_sequence: (_) =>
      token.immediate(seq("\\", choice(/[^xuU\n]/, /x[0-9a-fA-F]{1,4}/, /u[0-9a-fA-F]{1,4}/, /U[0-9a-fA-F]{1,8}/))),

    bool: (_) => choice("true", "false"),

    null: (_) => "null",

    comment: (_) =>
      token(
        choice(
          seq("#", /.*/),
          seq("//", /[^\n]*/),
          // Block comments do not nest: the body is any run without `*/`.
          seq("/*", /([^*]|\*+[^*\/])*\*+\//),
        ),
      ),
  },
});

module.exports.PREC = PREC;
