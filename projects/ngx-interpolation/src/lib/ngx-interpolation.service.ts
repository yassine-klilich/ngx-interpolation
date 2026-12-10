import { Injectable } from '@angular/core';
import {
  Parser,
  Lexer,
  Interpolation,
  AST,
  ParseError,
  ParseErrorLevel,
  ParseLocation,
  ParseSourceFile,
  ParseSourceSpan,
  ParseSpan,
  AbsoluteSourceSpan,
} from '@angular/compiler';
import { NgxInterpolationVisitor } from './ngx-interpolation.visitor';

/**
 * Delimiters used to mark interpolated expressions.
 *
 * Angular no longer exposes an interpolation config on its expression parser,
 * so ngx-interpolation handles custom delimiters itself.
 */
export interface NgxInterpolationConfig {
  start: string;
  end: string;
}

interface InterpolationPiece {
  text: string;
  start: number;
  end: number;
}

const DEFAULT_START = '{{';
const DEFAULT_END = '}}';

@Injectable({
  providedIn: 'root',
})
export class NgxInterpolation {
  private _parser: Parser;

  constructor() {
    this._parser = new Parser(new Lexer());
  }

  /**
   * String interpolation
   * @param input The string input to be interpolated.
   * @param context Context to witch variables in the string input are resolved against.
   * @param interpolationConfig Overrides the default encapsulation start and end delimiters (`{{` and `}}`).
   * @returns Interpolated string value.
   * @throws Array of error when expression is invalid.
   */
  interpolate(
    input: string,
    context?: any,
    interpolationConfig?: NgxInterpolationConfig | undefined | null
  ): string {
    const config = interpolationConfig ?? {
      start: DEFAULT_START,
      end: DEFAULT_END,
    };

    const interpolation =
      config.start === DEFAULT_START && config.end === DEFAULT_END
        ? this.#parseDefault(input)
        : this.#parseCustom(input, config);

    if (!interpolation) return input;

    return this.#resolve(interpolation, context);
  }

  #parseDefault(input: string): Interpolation | null {
    const sourceFile = new ParseSourceFile(input, 'ngx-interpolation');
    const sourceSpan = new ParseSourceSpan(
      new ParseLocation(sourceFile, 0, 0, 0),
      new ParseLocation(sourceFile, input.length, 0, input.length)
    );
    const astWithSource = this._parser.parseInterpolation(
      input,
      sourceSpan,
      0,
      null
    );

    if (!astWithSource) return null;

    if (astWithSource.errors.length) {
      throw astWithSource.errors;
    }

    return astWithSource.ast as Interpolation;
  }

  #parseCustom(
    input: string,
    config: NgxInterpolationConfig
  ): Interpolation | null {
    if (!config.start || !config.end) {
      throw new TypeError(
        'Interpolation delimiters must be non-empty strings.'
      );
    }

    const { strings, expressions } = this.#splitCustom(input, config);

    if (expressions.length === 0) return null;

    const sourceFile = new ParseSourceFile(input, 'ngx-interpolation');
    const errors: Array<ParseError> = [];
    const asts: Array<AST> = [];

    for (const expression of expressions) {
      const sourceSpan = this.#spanFor(
        sourceFile,
        input,
        expression.start,
        expression.end
      );

      if (expression.text.trim().length === 0) {
        errors.push(
          new ParseError(
            sourceSpan,
            'Blank expressions are not allowed in interpolated strings',
            ParseErrorLevel.ERROR
          )
        );
        continue;
      }

      const parsed = this._parser.parseBinding(
        expression.text,
        sourceSpan,
        expression.start
      );

      if (parsed.errors.length) {
        errors.push(...parsed.errors);
      } else {
        asts.push(parsed.ast);
      }
    }

    if (errors.length) {
      throw errors;
    }

    return new Interpolation(
      new ParseSpan(0, input.length),
      new AbsoluteSourceSpan(0, input.length),
      strings,
      asts
    );
  }

  #splitCustom(
    input: string,
    config: NgxInterpolationConfig
  ): { strings: Array<string>; expressions: Array<InterpolationPiece> } {
    const strings: Array<string> = [];
    const expressions: Array<InterpolationPiece> = [];
    let cursor = 0;

    while (cursor < input.length) {
      const start = input.indexOf(config.start, cursor);

      if (start === -1) {
        strings.push(input.slice(cursor));
        break;
      }

      strings.push(input.slice(cursor, start));

      const expressionStart = start + config.start.length;
      const end = this.#findInterpolationEnd(input, config.end, expressionStart);

      if (end === -1) {
        // An unclosed interpolation is literal text.
        strings[strings.length - 1] += input.slice(start);
        break;
      }

      expressions.push({
        text: input.slice(expressionStart, end),
        start: expressionStart,
        end,
      });

      cursor = end + config.end.length;
    }

    if (strings.length === expressions.length) {
      strings.push('');
    }

    return { strings, expressions };
  }

  // Find the end delimiter while ignoring delimiters inside quotes and
  // comments, matching Angular's interpolation scanning behavior.
  #findInterpolationEnd(input: string, end: string, start: number): number {
    let quote: string | null = null;
    let escaped = false;

    for (let i = start; i < input.length; i++) {
      const char = input[i];

      if (quote !== null) {
        if (escaped) {
          escaped = false;
        } else if (char === '\\') {
          escaped = true;
        } else if (char === quote) {
          quote = null;
        }
        continue;
      }

      if (char === "'" || char === '"' || char === '`') {
        quote = char;
        continue;
      }

      if (char === '/' && input[i + 1] === '/') {
        const newline = input.indexOf('\n', i + 2);
        i = newline === -1 ? input.length : newline;
        continue;
      }

      if (char === '/' && input[i + 1] === '*') {
        const close = input.indexOf('*/', i + 2);
        i = close === -1 ? input.length : close + 1;
        continue;
      }

      if (input.startsWith(end, i)) {
        return i;
      }
    }

    return -1;
  }

  #spanFor(
    file: ParseSourceFile,
    input: string,
    start: number,
    end: number
  ): ParseSourceSpan {
    return new ParseSourceSpan(
      this.#locationAt(file, input, start),
      this.#locationAt(file, input, end)
    );
  }

  #locationAt(
    file: ParseSourceFile,
    input: string,
    offset: number
  ): ParseLocation {
    const before = input.slice(0, offset);
    const line = (before.match(/\n/g) ?? []).length;
    const lastNewline = before.lastIndexOf('\n');
    const col = offset - lastNewline - 1;

    return new ParseLocation(file, offset, line, col);
  }

  #resolve(interpolation: Interpolation, context: any): string {
    const strings: Array<string> = interpolation.strings;
    const expressions: Array<AST> = interpolation.expressions;
    const parts: Array<any> = new Array();
    const visitor = new NgxInterpolationVisitor();

    for (let i = 0; i < strings.length; i++) {
      const str = strings[i];

      if (!this.#isNullOrUndefined(str) && str !== '') {
        parts.push(str);
      }

      const expression = expressions[i];
      if (expression) {
        parts.push(visitor.visit(expression, context));
      }
    }

    return parts.join('');
  }

  #isNullOrUndefined(value: any): boolean {
    return value === null || value === undefined || value === 'undefined';
  }
}
