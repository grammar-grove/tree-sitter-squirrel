; Scopes

[
  (script)
  (class_declaration)
  (enum_declaration)
  (function_declaration)
  (attribute_declaration)

  (array)
  (block)
  (table)
  (anonymous_function)
  (class_expression)
  (lambda_expression)
  (parenthesized_expression)

  (if_statement)
  (else_statement)
  (while_statement)
  (do_while_statement)
  (switch_statement)
  (for_statement)
  (foreach_statement)
  (try_statement)
  (catch_statement)
] @local.scope


; References

[
  (identifier)
  (global_variable)
] @local.reference

; Definitions

(const_declaration
  . (identifier) @local.definition)

(enum_declaration
  . (identifier) @local.definition)

(member_declaration
  (identifier) @local.definition
  . "=")

(table_slot
  . (identifier) @local.definition
  . ["=" ":"])

((function_declaration
  . (identifier) @local.definition)
  (#not-has-ancestor? @local.definition member_declaration))

(member_declaration
  (function_declaration
    . (identifier) @local.definition))

(class_declaration
  . (identifier) @local.definition)

(local_declaration
  (identifier) @local.definition
  . "=")

(parameter
  . (identifier) @local.definition)
