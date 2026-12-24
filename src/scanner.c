#include "tree_sitter/parser.h"

#include <wctype.h>

enum TokenType {
    VERBATIM_STRING,
    VALUE_ON_SAME_LINE,
    POSTFIX_ON_SAME_LINE,
    ERROR_SENTINEL,
};

void *tree_sitter_squirrel_external_scanner_create() { return NULL; }

void tree_sitter_squirrel_external_scanner_destroy(void *payload) {}

unsigned tree_sitter_squirrel_external_scanner_serialize(void *payload, char *buffer) { return 0; }

void tree_sitter_squirrel_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {}

static void advance(TSLexer *lexer) { lexer->advance(lexer, false); }

static bool scan_verbatim_string(TSLexer *lexer) {
    advance(lexer);
    if (lexer->lookahead != '"') {
        return false;
    }
    advance(lexer);

    while (!lexer->eof(lexer)) {
        if (lexer->lookahead != '"') {
            advance(lexer);
            continue;
        }
        advance(lexer);
        // two quotes are one literal quote
        if (lexer->lookahead != '"') {
            lexer->mark_end(lexer);
            return true;
        }
        advance(lexer);
    }
    return false;
}

// Skips blanks and block comments without leaving the line. False when a `/` that opens no block comment was consumed;
// `slash` then tells a line comment from a division.
static bool skip_inline(TSLexer *lexer, int32_t *slash) {
    for (;;) {
        while (lexer->lookahead != '\n' && iswspace(lexer->lookahead)) {
            advance(lexer);
        }
        if (lexer->lookahead != '/') {
            return true;
        }
        advance(lexer);
        if (lexer->lookahead != '*') {
            *slash = lexer->lookahead;
            return false;
        }
        advance(lexer);
        int32_t previous = 0;
        while (!lexer->eof(lexer) && !(previous == '*' && lexer->lookahead == '/')) {
            // a comment spanning lines ends the line
            if (lexer->lookahead == '\n') {
                *slash = '/';
                return false;
            }
            previous = lexer->lookahead;
            advance(lexer);
        }
        if (!lexer->eof(lexer)) {
            advance(lexer);
        }
    }
}

// `return` and `yield` take a value, and `++`/`--` is postfix, only when it starts on the same line.
static bool scan_same_line(TSLexer *lexer, const bool *valid_symbols) {
    lexer->mark_end(lexer);
    int32_t slash = 0;
    if (!skip_inline(lexer, &slash)) {
        return false;
    }
    if (valid_symbols[POSTFIX_ON_SAME_LINE]) {
        int32_t sign = lexer->lookahead;
        if (sign != '+' && sign != '-') {
            return false;
        }
        advance(lexer);
        lexer->result_symbol = POSTFIX_ON_SAME_LINE;
        return lexer->lookahead == sign;
    }
    lexer->result_symbol = VALUE_ON_SAME_LINE;
    return !lexer->eof(lexer) && lexer->lookahead != '\n' && lexer->lookahead != ';' && lexer->lookahead != '}' &&
           lexer->lookahead != '#';
}

bool tree_sitter_squirrel_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
    bool recovering = valid_symbols[ERROR_SENTINEL];

    if (!recovering && (valid_symbols[VALUE_ON_SAME_LINE] || valid_symbols[POSTFIX_ON_SAME_LINE])) {
        while (lexer->lookahead != '\n' && iswspace(lexer->lookahead)) {
            lexer->advance(lexer, true);
        }
        // a verbatim string where only `++`/`--` could follow is left to the branch below
        if (lexer->lookahead != '\n' && (lexer->lookahead != '@' || valid_symbols[VALUE_ON_SAME_LINE])) {
            return scan_same_line(lexer, valid_symbols);
        }
    }

    while (iswspace(lexer->lookahead)) {
        lexer->advance(lexer, true);
    }

    if (valid_symbols[VERBATIM_STRING] && lexer->lookahead == '@') {
        lexer->result_symbol = VERBATIM_STRING;
        return scan_verbatim_string(lexer);
    }

    return false;
}
