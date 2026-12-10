import {
  AST,
  ASTWithSource,
  AstVisitor,
  ArrowFunction,
  Binary,
  BindingPipe,
  Call,
  Chain,
  Conditional,
  EmptyExpr,
  ImplicitReceiver,
  Interpolation,
  KeyedRead,
  LiteralArray,
  LiteralMap,
  LiteralPrimitive,
  NonNullAssert,
  ParenthesizedExpression,
  PrefixNot,
  PropertyRead,
  RegularExpressionLiteral,
  SafeCall,
  SafeKeyedRead,
  SafePropertyRead,
  SpreadElement,
  TaggedTemplateLiteral,
  TemplateLiteral,
  TemplateLiteralElement,
  ThisReceiver,
  TypeofExpression,
  Unary,
  VoidExpression,
} from '@angular/compiler';

/**
 * Internal marker used while evaluating an optional chain.
 *
 * Standard JavaScript optional chaining short-circuits the rest of the chain
 * without producing a value. A symbol distinguishes that state from a real
 * `undefined` property value, so `foo?.bar.baz` still throws when `foo` exists
 * but `bar` is missing, while `foo?.bar` simply evaluates to `undefined`.
 */
const SAFE_NAVIGATION_MISS = Symbol('ngx-interpolation.safe-navigation-miss');

const ARROW_ROOT_CONTEXT = Symbol('ngx-interpolation.arrow-root-context');

const ASSIGNMENT_OPERATIONS = new Set<Binary['operation']>([
  '=',
  '+=',
  '-=',
  '*=',
  '/=',
  '%=',
  '**=',
  '&&=',
  '||=',
  '??=',
]);

interface WriteTarget {
  get(): any;
  set(value: any): void;
}

export class NgxInterpolationVisitor implements AstVisitor {
  private _receiverContext: any;
  private _legacySafeNavigation = 0;

  // Interpolation
  visitInterpolation(ast: Interpolation, context: any) {
    return ast;
  }

  // PropertyRead
  visitPropertyRead(ast: PropertyRead, context: any) {
    const receiver = this.#evaluate(ast.receiver, context);

    if (receiver === SAFE_NAVIGATION_MISS) {
      return SAFE_NAVIGATION_MISS;
    }

    // A missing root property (implicit receiver without a context) is treated
    // as an absent value instead of crashing on `null[ast.name]`.
    if (receiver == null && ast.receiver instanceof ImplicitReceiver) {
      return undefined;
    }

    this._receiverContext = receiver;

    return receiver[ast.name];
  }

  // SafePropertyRead
  visitSafePropertyRead(ast: SafePropertyRead, context: any) {
    const receiver = this.#evaluate(ast.receiver, context);

    if (receiver === SAFE_NAVIGATION_MISS) {
      return SAFE_NAVIGATION_MISS;
    }

    if (receiver == null) {
      return SAFE_NAVIGATION_MISS;
    }

    this._receiverContext = receiver;

    return receiver[ast.name];
  }

  // Binary
  visitBinary(ast: Binary, context: any) {
    if (ASSIGNMENT_OPERATIONS.has(ast.operation)) {
      return this.#visitAssignment(ast, context);
    }

    const leftValue = this.#normalize(
      this.#evaluate(ast.left, context)
    );

    // Evaluate the right side lazily so `&&` and `||` keep their
    // short-circuit behavior.
    if (ast.operation === '&&') {
      return leftValue && this.#normalize(this.#evaluate(ast.right, context));
    }

    if (ast.operation === '||') {
      return leftValue || this.#normalize(this.#evaluate(ast.right, context));
    }

    if (ast.operation === '??') {
      return leftValue ?? this.#normalize(this.#evaluate(ast.right, context));
    }

    const rightValue = this.#normalize(
      this.#evaluate(ast.right, context)
    );
    let result: any;

    switch (ast.operation) {
      case '+':
        result = leftValue + rightValue;
        break;
      case '-':
        result = leftValue - rightValue;
        break;
      case '*':
        result = leftValue * rightValue;
        break;
      case '/':
        result = leftValue / rightValue;
        break;
      case '%':
        result = leftValue % rightValue;
        break;
      case '**':
        result = leftValue ** rightValue;
        break;
      case 'in':
        result = leftValue in rightValue;
        break;
      case 'instanceof':
        result = leftValue instanceof rightValue;
        break;
      case '==':
        result = leftValue == rightValue;
        break;
      case '!=':
        result = leftValue != rightValue;
        break;
      case '===':
        result = leftValue === rightValue;
        break;
      case '!==':
        result = leftValue !== rightValue;
        break;
      case '<':
        result = leftValue < rightValue;
        break;
      case '>':
        result = leftValue > rightValue;
        break;
      case '<=':
        result = leftValue <= rightValue;
        break;
      case '>=':
        result = leftValue >= rightValue;
        break;
      default:
        throw new Error(`Unsupported operation ${ast.operation}`);
    }

    return result;
  }

  // Conditional
  visitConditional(ast: Conditional, context: any) {
    const conditionResult = this.#normalize(
      this.#evaluate(ast.condition, context)
    );

    return conditionResult
      ? this.#normalize(this.#evaluate(ast.trueExp, context))
      : this.#normalize(this.#evaluate(ast.falseExp, context));
  }

  // ImplicitReceiver
  visitImplicitReceiver(ast: ImplicitReceiver, context: any) {
    return context;
  }

  // KeyedRead
  visitKeyedRead(ast: KeyedRead, context: any) {
    const obj = this.#evaluate(ast.receiver, context);

    if (obj === SAFE_NAVIGATION_MISS) {
      return SAFE_NAVIGATION_MISS;
    }

    this._receiverContext = obj;

    const key = this.#normalize(this.#evaluate(ast.key, context));

    // Evaluating the key can contain calls that change the receiver context;
    // restore it so a following call still binds to the keyed object.
    this._receiverContext = obj;

    return obj[key];
  }

  // LiteralArray
  visitLiteralArray(ast: LiteralArray, context: any) {
    const result: Array<any> = [];

    for (const expression of ast.expressions) {
      if (expression instanceof SpreadElement) {
        result.push(
          ...this.#normalize(this.#evaluate(expression.expression, context))
        );
      } else {
        result.push(this.#normalize(this.#evaluate(expression, context)));
      }
    }

    return result;
  }

  // LiteralMap
  visitLiteralMap(ast: LiteralMap, context: any) {
    const obj: any = {};

    ast.keys.forEach((key, index) => {
      const value = this.#normalize(
        this.#evaluate(ast.values[index], context)
      );

      if (key.kind === 'spread') {
        Object.assign(obj, value);
      } else {
        obj[key.key] = value;
      }
    });

    return obj;
  }

  // LiteralPrimitive
  visitLiteralPrimitive(ast: LiteralPrimitive, context: any) {
    return ast.value;
  }

  // Call
  visitCall(ast: Call, context: any) {
    // Angular 22 adds this compiler-only helper to preserve the legacy
    // null-returning behavior while applications migrate their templates.
    if (this.#isSafeNavigationMigration(ast)) {
      this._legacySafeNavigation++;

      try {
        return this.#normalize(this.#evaluate(ast.args[0], context));
      } finally {
        this._legacySafeNavigation--;
      }
    }

    const _context = this.#evaluate(ast.receiver, context);
    const receiverContext = this.#callReceiver(ast.receiver, context);

    if (_context === SAFE_NAVIGATION_MISS) {
      return SAFE_NAVIGATION_MISS;
    }

    // Arguments are evaluated after the receiver. Isolate their receiver
    // context so a nested call cannot change the `this` of this call.
    const previousReceiverContext = this._receiverContext;
    const args: Array<any> = this.#callArguments(ast.args, context);
    this._receiverContext = previousReceiverContext;

    if (typeof _context !== 'function') {
      const receiverName =
        ast.receiver instanceof PropertyRead ||
        ast.receiver instanceof SafePropertyRead
          ? ast.receiver.name
          : 'expression';

      throw new TypeError(`_ctx.${receiverName} is not a function`);
    }

    return _context.apply(receiverContext, args);
  }

  // SafeCall
  visitSafeCall(ast: SafeCall, context: any) {
    const _context = this.#evaluate(ast.receiver, context);
    const receiverContext = this.#callReceiver(ast.receiver, context);

    if (_context === SAFE_NAVIGATION_MISS) {
      return SAFE_NAVIGATION_MISS;
    }

    if (_context == null) {
      return SAFE_NAVIGATION_MISS;
    }

    const previousReceiverContext = this._receiverContext;
    const args: Array<any> = this.#callArguments(ast.args, context);
    this._receiverContext = previousReceiverContext;

    if (typeof _context !== 'function') {
      const receiverName =
        ast.receiver instanceof PropertyRead ||
        ast.receiver instanceof SafePropertyRead
          ? ast.receiver.name
          : 'expression';

      throw new TypeError(`_ctx.${receiverName} is not a function`);
    }

    return _context.apply(receiverContext, args);
  }

  // SafeKeyedRead
  visitSafeKeyedRead(ast: SafeKeyedRead, context: any) {
    const obj = this.#evaluate(ast.receiver, context);

    if (obj === SAFE_NAVIGATION_MISS) {
      return SAFE_NAVIGATION_MISS;
    }

    if (obj == null) {
      return SAFE_NAVIGATION_MISS;
    }

    this._receiverContext = obj;

    // Skip the key entirely when the receiver short-circuits, matching `?.`
    // semantics. Also restore the receiver context after evaluating the key.
    const key = this.#normalize(this.#evaluate(ast.key, context));
    this._receiverContext = obj;

    return obj[key];
  }

  // PrefixNot
  visitPrefixNot(ast: PrefixNot, context: any) {
    const value = this.#normalize(this.#evaluate(ast.expression, context));
    return !value;
  }

  // visit
  visit(ast: AST, context?: any) {
    return this.#normalize(this.#evaluate(ast, context));
  }

  // Resolve the `this` value for a method call: the object that owns the
  // method, falling back to the interpolation context for other receivers.
  #callReceiver(receiver: AST, context: any): any {
    if (
      receiver instanceof PropertyRead ||
      receiver instanceof SafePropertyRead ||
      receiver instanceof KeyedRead ||
      receiver instanceof SafeKeyedRead
    ) {
      return this._receiverContext;
    }

    return context;
  }

  // Evaluate call arguments, expanding any spread arguments.
  #callArguments(args: Array<AST>, context: any): Array<any> {
    const values: Array<any> = [];

    for (const arg of args) {
      if (arg instanceof SpreadElement) {
        values.push(
          ...this.#normalize(this.#evaluate(arg.expression, context))
        );
      } else {
        values.push(this.#normalize(this.#evaluate(arg, context)));
      }
    }

    return values;
  }

  // typeof expression
  visitTypeofExpression(ast: TypeofExpression, context: any) {
    const value = this.#evaluate(ast.expression, context);
    return typeof this.#normalize(value);
  }

  // void expression
  visitVoidExpression(ast: VoidExpression, context: any) {
    this.#evaluate(ast.expression, context);
    return undefined;
  }

  // Parenthesized expression. Parentheses break an optional chain, so a
  // short-circuit is converted to a real `undefined` here.
  visitParenthesizedExpression(ast: ParenthesizedExpression, context: any) {
    return this.#normalize(this.#evaluate(ast.expression, context));
  }

  // NonNullAssert
  visitNonNullAssert(ast: NonNullAssert, context: any) {
    const value: any = this.#normalize(
      this.#evaluate(ast.expression, context)
    );

    if (value == null) {
      let name: string = '{}';
      if (
        ast.expression instanceof SafePropertyRead ||
        ast.expression instanceof PropertyRead
      ) {
        name = ast.expression.name;
      }

      throw new TypeError(`Property '${name}' does not exist`);
    }

    return value;
  }

  // Pipe
  visitPipe(ast: BindingPipe, context: any): never {
    throw new Error(
      `Pipe '${ast.name}' is not supported by ngx-interpolation.`
    );
  }

  // ASTWithSource
  visitASTWithSource(ast: ASTWithSource, context: any) {
    return this.#evaluate(ast.ast, context);
  }

  visitUnary(ast: Unary, context: any) {
    if (ast.operator === '++' || ast.operator === '--') {
      return this.#visitUpdate(ast, context);
    }

    const value = this.#normalize(this.#evaluate(ast.expr, context));

    switch (ast.operator) {
      case '+':
        return +value;
      case '-':
        return -value;
      default:
        throw new Error(`Unsupported unary operation ${ast.operator}`);
    }
  }

  visitTemplateLiteral(ast: TemplateLiteral, context: any): never {
    throw new Error('Template literals are not supported.');
  }

  visitTemplateLiteralElement(
    ast: TemplateLiteralElement,
    context: any
  ): never {
    throw new Error('Template literals are not supported.');
  }

  visitTaggedTemplateLiteral(
    ast: TaggedTemplateLiteral,
    context: any
  ): never {
    throw new Error('Tagged template literals are not supported.');
  }

  // Arrow function. The returned function evaluates the arrow body against a
  // child context containing the call arguments, while still resolving any
  // other identifier from the surrounding interpolation context.
  visitArrowFunction(ast: ArrowFunction, context: any) {
    const visitor = this;
    const parent = context == null ? null : Object(context);
    const rootContext =
      parent != null && ARROW_ROOT_CONTEXT in parent
        ? parent[ARROW_ROOT_CONTEXT]
        : parent;
    const childContext: any = Object.create(parent);
    const parameterNames = new Set(
      ast.parameters.map((parameter) => parameter.name)
    );

    // `this` inside an arrow always refers to the surrounding interpolation
    // context, even when the arrow declares parameters with the same names.
    Object.defineProperty(childContext, ARROW_ROOT_CONTEXT, {
      value: rootContext,
      enumerable: false,
    });

    // Writes to a parameter stay local, while writes to another member of the
    // surrounding context update that context, like a JavaScript closure.
    const scopedContext = new Proxy(childContext, {
      set(target, property, value) {
        if (
          typeof property === 'string' &&
          !parameterNames.has(property) &&
          parent != null
        ) {
          parent[property] = value;
        } else {
          target[property] = value;
        }

        return true;
      },
    });

    return (...args: Array<any>) => {
      ast.parameters.forEach((parameter, index) => {
        Object.defineProperty(childContext, parameter.name, {
          value: args[index],
          writable: true,
          enumerable: true,
          configurable: true,
        });
      });

      // The function may be invoked after the interpolation that created it
      // has finished, so evaluate the body without leaking evaluator state.
      return visitor.visit(ast.body, scopedContext);
    };
  }

  // Regular expression literal
  visitRegularExpressionLiteral(ast: RegularExpressionLiteral) {
    return new RegExp(ast.body, ast.flags ?? undefined);
  }

  // Spread element (arrays, maps and call arguments expand it themselves).
  visitSpreadElement(ast: SpreadElement, context: any) {
    return this.#normalize(this.#evaluate(ast.expression, context));
  }

  visitThisReceiver(ast: ThisReceiver, context: any) {
    if (
      context != null &&
      (typeof context === 'object' || typeof context === 'function') &&
      ARROW_ROOT_CONTEXT in context
    ) {
      return context[ARROW_ROOT_CONTEXT];
    }

    return context;
  }

  // Chain
  visitChain(ast: Chain, context: any) {
    let result: any;

    for (const expression of ast.expressions) {
      result = this.#normalize(this.#evaluate(expression, context));
    }

    return result;
  }

  // Empty expression, used by the parser when an expression cannot be built.
  visitEmptyExpr(ast: EmptyExpr, context: any) {
    return undefined;
  }

  #evaluate(ast: AST, context: any): any {
    return ast.visit(this, context);
  }

  #normalize(value: any): any {
    if (value !== SAFE_NAVIGATION_MISS) {
      return value;
    }

    return this._legacySafeNavigation > 0 ? null : undefined;
  }

  #isSafeNavigationMigration(ast: Call): boolean {
    return (
      ast.args.length === 1 &&
      ast.receiver instanceof PropertyRead &&
      ast.receiver.receiver instanceof ImplicitReceiver &&
      ast.receiver.name === '$safeNavigationMigration'
    );
  }

  #visitAssignment(ast: Binary, context: any): any {
    const target = this.#resolveWriteTarget(ast.left, context);

    if (ast.operation === '=') {
      const value = this.#normalize(this.#evaluate(ast.right, context));
      target.set(value);
      return value;
    }

    const current = target.get();

    if (ast.operation === '&&=') {
      if (!current) return current;
    } else if (ast.operation === '||=') {
      if (current) return current;
    } else if (ast.operation === '??=') {
      if (current != null) return current;
    }

    const right = this.#normalize(this.#evaluate(ast.right, context));
    let result: any;

    switch (ast.operation) {
      case '+=':
        result = current + right;
        break;
      case '-=':
        result = current - right;
        break;
      case '*=':
        result = current * right;
        break;
      case '/=':
        result = current / right;
        break;
      case '%=':
        result = current % right;
        break;
      case '**=':
        result = current ** right;
        break;
      case '&&=':
      case '||=':
      case '??=':
        result = right;
        break;
      default:
        throw new Error(`Unsupported assignment operation ${ast.operation}`);
    }

    target.set(result);
    return result;
  }

  #visitUpdate(ast: Unary, context: any): any {
    const target = this.#resolveWriteTarget(ast.expr, context);
    const previous = Number(target.get());
    const next = previous + (ast.operator === '++' ? 1 : -1);

    target.set(next);

    return ast.isPrefix ? next : previous;
  }

  // Resolve an assignment target once so computed keys and receivers are not
  // evaluated twice. Parentheses and non-null assertions around a write target
  // are transparent.
  #resolveWriteTarget(target: AST, context: any): WriteTarget {
    let expression = target;

    while (
      expression instanceof ParenthesizedExpression ||
      expression instanceof NonNullAssert
    ) {
      expression = expression.expression;
    }

    if (expression instanceof PropertyRead) {
      const obj = this.#normalize(
        this.#evaluate(expression.receiver, context)
      );
      const name = expression.name;

      return {
        get: () => obj[name],
        set: (value: any) => {
          obj[name] = value;
        },
      };
    }

    if (expression instanceof KeyedRead) {
      const obj = this.#normalize(
        this.#evaluate(expression.receiver, context)
      );
      const key = this.#normalize(this.#evaluate(expression.key, context));

      return {
        get: () => obj[key],
        set: (value: any) => {
          obj[key] = value;
        },
      };
    }

    throw new Error('Unsupported assignment target');
  }
}
