import {
  AstVisitor,
  AST,

  // Discovered
  ASTWithSource,
  Interpolation,
  PropertyRead,
  Binary,
  LiteralPrimitive,
  LiteralArray,
  Conditional,
  ImplicitReceiver,
  KeyedRead,
  LiteralMap,
  SafePropertyRead,
  Call,
  SafeCall,
  SafeKeyedRead,
  PrefixNot,
  NonNullAssert,

  ParenthesizedExpression,

  // Undiscovered
  Chain,
  ThisReceiver,
  Unary,
  BindingPipe,
  TypeofExpression,
  VoidExpression,
  TemplateLiteral,
  TemplateLiteralElement,
  TaggedTemplateLiteral,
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
    let key: any = this.visit(ast.key, context);

    this._receiverContext = obj;

    return obj[key];
  }

  // LiteralArray
  visitLiteralArray(ast: LiteralArray, context: any) {
    return ast.expressions.map((expression: AST) =>
      this.visit(expression, context)
    );
  }

  // LiteralMap
  visitLiteralMap(ast: LiteralMap, context: any) {
    let obj: any = {};
    ast.values.forEach((value: AST, index: number) => {
      const key = ast.keys[index].key;
      obj[key] = this.visit(value, context);
    });

    return obj;
  }

  // LiteralPrimitive
  visitLiteralPrimitive(ast: LiteralPrimitive, context: any) {
    return ast.value;
  }

  // Call
  visitCall(ast: Call, context: any) {
    const args: Array<any> = ast.args.map((arg: AST) =>
      this.visit(arg, context)
    );
    let _context: any = this.visit(ast.receiver, context);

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

    if (typeof _context !== 'function') {
      const receiverName =
        ast.receiver instanceof PropertyRead ||
        ast.receiver instanceof SafePropertyRead
          ? ast.receiver.name
          : 'expression';

      throw new TypeError(`_ctx.${receiverName} is not a function`);
    }

    return _context.apply(this.#callReceiver(ast.receiver, context), args);
  }

  // SafeCall
  visitSafeCall(ast: SafeCall, context: any) {
    const args: Array<any> = ast.args.map((arg: AST) =>
      this.visit(arg, context)
    );
    let _context: any = this.visit(ast.receiver, context);

    if (_context == null || _context == undefined) {
      this._isSafeAccess = false;
      return null;
    }
    if (typeof _context !== 'function') {
      const receiverName =
        ast.receiver instanceof PropertyRead ||
        ast.receiver instanceof SafePropertyRead
          ? ast.receiver.name
          : 'expression';

      throw new TypeError(`_ctx.${receiverName} is not a function`);
    }

    return _context.apply(this.#callReceiver(ast.receiver, context), args);
  }

  // SafeKeyedRead
  visitSafeKeyedRead(ast: SafeKeyedRead, context: any) {
    let obj: any = this.visit(ast.receiver, context);
    let key: any = this.visit(ast.key, context);

    this._receiverContext = obj;

    if (obj == null || obj[key] == null) {
      this._isSafeAccess = false;
      return null;
    }

    return this._isSafeAccess ? obj[key] : null;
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
