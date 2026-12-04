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

export class NgxInterpolationVisitor implements AstVisitor {
  private _isSafeAccess: boolean = true;
  private _receiverContext: any;

  // Interpolation
  visitInterpolation(ast: Interpolation, context: any) {
    return ast;
  }

  // PropertyRead
  visitPropertyRead(ast: PropertyRead, context: any) {
    let _context: any = this.visit(ast.receiver, context);

    // A missing root property (implicit receiver without a context) is treated
    // as an absent value instead of crashing on `null[ast.name]`.
    if (_context == null && ast.receiver instanceof ImplicitReceiver) {
      return undefined;
    }

    this._receiverContext = _context;

    return this._isSafeAccess ? _context[ast.name] : null;
  }

  // SafePropertyRead
  visitSafePropertyRead(ast: SafePropertyRead, context: any) {
    let _context: any = this.visit(ast.receiver, context);
    if (_context == null || _context == undefined) {
      this._isSafeAccess = false;
      return null;
    }

    this._receiverContext = _context;

    return _context[ast.name];
  }

  // Binary
  visitBinary(ast: Binary, context: any) {
    const leftValue: any = this.visit(ast.left, context);

    // Evaluate the right side lazily so `&&` and `||` keep their
    // short-circuit behavior.
    if (ast.operation === '&&') {
      return leftValue && this.visit(ast.right, context);
    }

    if (ast.operation === '||') {
      return leftValue || this.visit(ast.right, context);
    }

    if (ast.operation === '??') {
      return leftValue ?? this.visit(ast.right, context);
    }

    const rightValue: any = this.visit(ast.right, context);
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
    let conditionResult: boolean = this.visit(ast.condition, context);
    if (conditionResult) {
      return this.visit(ast.trueExp, context);
    } else {
      return this.visit(ast.falseExp, context);
    }
  }

  // ImplicitReceiver
  visitImplicitReceiver(ast: ImplicitReceiver, context: any) {
    this._isSafeAccess = true;
    return context;
  }

  // KeyedRead
  visitKeyedRead(ast: KeyedRead, context: any) {
    let obj: any = this.visit(ast.receiver, context);

    this._receiverContext = obj;

    let key: any = this.visit(ast.key, context);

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
        result.push(...this.visit(expression.expression, context));
      } else {
        result.push(this.visit(expression, context));
      }
    }

    return result;
  }

  // LiteralMap
  visitLiteralMap(ast: LiteralMap, context: any) {
    let obj: any = {};

    ast.keys.forEach((key, index) => {
      const value = this.visit(ast.values[index], context);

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
    let _context: any = this.visit(ast.receiver, context);
    const receiverContext = this.#callReceiver(ast.receiver, context);

    if (!this._isSafeAccess) {
      return null;
    }

    // `obj?.method()` parses as a Call whose receiver is a safe read. If the
    // method is missing, short-circuit like the other safe accesses instead of
    // failing while trying to build the error message.
    if (
      _context == null &&
      (ast.receiver instanceof SafePropertyRead ||
        ast.receiver instanceof SafeKeyedRead ||
        ast.receiver instanceof SafeCall)
    ) {
      this._isSafeAccess = false;
      return null;
    }

    // Arguments are evaluated after the receiver, and after the optional-chain
    // shortcut above. Isolate their safe-navigation state so a safe miss inside
    // an argument does not cancel the outer call.
    const safeAccess = this._isSafeAccess;
    const args: Array<any> = this.#callArguments(ast.args, context);
    this._isSafeAccess = safeAccess;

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
    let _context: any = this.visit(ast.receiver, context);
    const receiverContext = this.#callReceiver(ast.receiver, context);

    if (!this._isSafeAccess) {
      return null;
    }

    if (_context == null || _context == undefined) {
      this._isSafeAccess = false;
      return null;
    }

    const safeAccess = this._isSafeAccess;
    const args: Array<any> = this.#callArguments(ast.args, context);
    this._isSafeAccess = safeAccess;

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
    let obj: any = this.visit(ast.receiver, context);

    if (obj == null) {
      this._isSafeAccess = false;
      return null;
    }

    this._receiverContext = obj;

    // Skip the key entirely when the receiver short-circuits, matching `?.`
    // semantics. Also restore the receiver context after evaluating the key.
    const safeAccess = this._isSafeAccess;
    let key: any = this.visit(ast.key, context);
    this._isSafeAccess = safeAccess;
    this._receiverContext = obj;

    const value = obj[key];

    if (value == null) {
      this._isSafeAccess = false;
      return null;
    }

    return value;
  }

  // PrefixNot
  visitPrefixNot(ast: PrefixNot, context: any) {
    const value = this.visit(ast.expression, context);
    return !value;
  }

  // visit
  visit(ast: AST, context?: any) {
    return ast.visit(this, context);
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
        values.push(...this.visit(arg.expression, context));
      } else {
        values.push(this.visit(arg, context));
      }
    }

    return values;
  }

  // typeof expression
  visitTypeofExpression(ast: TypeofExpression, context: any) {
    const value = this.visit(ast.expression, context);
    return typeof value;
  }

  // void expression
  visitVoidExpression(ast: VoidExpression, context: any) {
    this.visit(ast.expression, context);
    return undefined;
  }

  // Parenthesized expression
  visitParenthesizedExpression(ast: ParenthesizedExpression, context: any) {
    return this.visit(ast.expression, context);
  }

  // NonNullAssert
  visitNonNullAssert(ast: NonNullAssert, context: any) {
    const value: any = this.visit(ast.expression, context);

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
    return this.visit(ast.ast, context);
  }

  visitUnary(ast: Unary, context: any) {
    const value = this.visit(ast.expr, context);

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

    return (...args: Array<any>) => {
      const childContext: any = Object.create(
        context == null ? null : Object(context)
      );

      ast.parameters.forEach((parameter, index) => {
        childContext[parameter.name] = args[index];
      });

      // The function may be invoked after the interpolation that created it
      // has finished, so make sure no safe-navigation state leaks in.
      visitor._isSafeAccess = true;

      return visitor.visit(ast.body, childContext);
    };
  }

  // Regular expression literal
  visitRegularExpressionLiteral(ast: RegularExpressionLiteral) {
    return new RegExp(ast.body, ast.flags ?? undefined);
  }

  // Spread element (arrays, maps and call arguments expand it themselves).
  visitSpreadElement(ast: SpreadElement, context: any) {
    return this.visit(ast.expression, context);
  }

  visitThisReceiver(ast: ThisReceiver, context: any) {
    return this.visitImplicitReceiver(ast, context);
  }

  // Chain
  visitChain(ast: Chain, context: any) {
    let result: any;

    for (const expression of ast.expressions) {
      result = this.visit(expression, context);
    }

    return result;
  }
}
