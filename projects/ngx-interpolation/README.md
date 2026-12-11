# Ngx-Interpolation

[![Generic badge](https://img.shields.io/badge/npm%20package-v6.0.0-3FB911.svg)](https://www.npmjs.com/package/ngx-interpolation)

Ngx-Interpolation is an Angular lightweight library to interpret string interpolation expressions.

Ngx-Interpolation uses Angular string interpolation parser to parse your expressions.

# Table of content

- [Angular versions](#versions)
- [Supported Interpolation Expressions](#support)
- [Behavior notes](#behavior-notes)
- [Security](#security)
  - [Use a limited context](#limited-context)
  - [Callable methods and functions](#callable-methods)
- [Installation](#installation)
- [How to use](#how-to-use)
  - [Import NgxInterpolation class](#import)
  - [Interpolation Expressions](#interpolation-expression)
    - [Literal Primitive](#literalprimitive)
    - [Literal Array](#literalarray)
    - [Literal Map](#literalmap)
    - [Binary](#binary)
    - [Conditional](#conditional)
    - [Prefix Not](#prefixnot)
    - [Property Read](#propertyread)
    - [Keyed Read](#keyedread)
    - [Non Null Assert](#nonnullassert)
    - [Call Function](#call)
    - [Safe Property Read](#safepropertyread)
    - [Safe Keyed Read](#safekeyedread)
    - [Safe Call Function](#safecall)
    - [Typeof](#typeof)
    - [Unary](#unary)
    - [Void](#void)
    - [Parenthesized](#parenthesized)
    - [This](#this)
    - [Spread](#spread)
    - [Arrow Function](#arrowfunction)
    - [Assignment and Update](#assignment)
    - [Regular Expression](#regularexpression)
  - [Custom encapsulation delimiters](#delimiters)

# [Angular versions](#versions)

:warning: Make sure you are using the right ngx-interpolation version depending on Angular version.

| ngx-interpolation                                                 | Angular version |
| ----------------------------------------------------------------- | --------------- |
| [v1.0.4](https://www.npmjs.com/package/ngx-interpolation/v/1.0.4) | v15.x           |
| [v2.0.5](https://www.npmjs.com/package/ngx-interpolation/v/2.0.5) | v16.x           |
| [v2.0.7](https://www.npmjs.com/package/ngx-interpolation/v/2.0.7) | v17.x           |
| [v2.0.9](https://www.npmjs.com/package/ngx-interpolation/v/2.0.9) | v18.x           |
| [v3.0.1](https://www.npmjs.com/package/ngx-interpolation/v/3.0.1) | v19.x           |
| [v4.0.0](https://www.npmjs.com/package/ngx-interpolation/v/4.0.0) | v20.x           |
| [v5.0.0](https://www.npmjs.com/package/ngx-interpolation/v/5.0.0) | v21.2.x+        |
| v6.0.0                                                            | v22.3.x+        |

# [Supported Interpolation Expressions](#support)

| Expression name           | Expression syntax                      |
| ------------------------- | -------------------------------------- |
| Literal Primitive         | `string`, `number` or `boolean` values |
| Literal Array             | `[1, 'Hello', ['bye'], true]`          |
| Literal Map               | `({key: 'value'})`                     |
| Binary                    | `1 + 1 * 2`                            |
| Conditional               | `(expression) ? true : false`          |
| Prefix Not                | The exclamation logic mark: `!`        |
| Property Read             | `prop`                                 |
| Keyed Read                | `obj['key']`                           |
| Call (Method or Function) | `callFunction()`                       |
| Safe Property Read        | `obj?.prop`                            |
| Safe Keyed Read           | `obj?.['prop']`                        |
| Safe Call                 | `callFunction?.()`                     |
| Non-Null Assert           | `prop!`                                |
| Typeof                    | `typeof foo`                           |
| Unary                     | `+value` or `-value`                   |
| Void                      | `void expression`                      |
| Parenthesized             | `(expression)`                         |
| This                      | `this.prop`                            |
| Spread                    | `[...items]` or `({...object})`        |
| Arrow Function            | `(value) => value * 2`                 |
| Assignment                | `value = 1` (inside arrow functions)   |
| Update                    | `value++`, `++value` (arrow functions) |
| Regular Expression        | `/ab+/gi`                              |

> Pipes are not supported. Expressions such as `{{ value | uppercase }}` throw a `Pipe 'uppercase' is not supported by ngx-interpolation.` error. Format the value before passing it in the context.

> Template literals and tagged template literals are not supported.

> Angular 22.3 or newer is required. Arrow functions, spread elements, regular expression literals, assignments and update operators are parsed by the Angular 22 expression parser.

# [Behavior notes](#behavior-notes)

- Missing properties and safe-navigation misses render an empty string.
- A missing root property also renders an empty string when no context is supplied.
- `&&` and `||` short-circuit, so the right side is not evaluated when the result is already known.
- `??` short-circuits as well and only falls back for `null` and `undefined`.
- Optional chaining follows JavaScript semantics: a miss produces `undefined` (not `null`) and only guards the link that uses `?.`. For example, `obj?.a.b` still throws when `obj` exists but `a` is missing. Parentheses end the chain.
- The Angular 22 `$safeNavigationMigration(...)` helper is supported and restores the legacy `null` result for optional chaining.
- Optional chaining short-circuits before evaluating call arguments and keyed expressions.
- When a method is called, `this` is bound to the object that owns the method.
- Arrow functions capture the surrounding interpolation context, so outer properties remain available in the body. Writes to context properties are visible after the arrow returns.
- Assignments and `++`/`--` are accepted inside arrow function bodies, matching Angular 22. Elsewhere the Angular parser rejects them.
- Spread elements expand arrays, objects and call arguments.
- Pipes and template literals are unsupported (see the notes above).

# [Security](#security)

Expression strings are code and must be trusted. Trusted means authored or reviewed by your application, not merely syntactically valid.

`ngx-interpolation` uses Angular's expression parser to build an AST, then evaluates that AST against the context you supply. Angular's parser is not a sandbox, and this library does not add one: there is no expression allowlist or isolated evaluation context. Supported expressions can read properties, call methods and functions, and access inherited properties. When an expression calls a function, the evaluator invokes it with the supplied arguments and the resolved `this` receiver. Assignments inside arrow functions can also modify the supplied context.

Do not evaluate expression strings controlled by untrusted users, including strings assembled from untrusted input. A user who controls the expression string can invoke functions reachable from the context, including functions inherited through its prototype chain. Unsupported constructs such as pipes and template literals are rejected for compatibility, not as a security boundary.

The caller is responsible for ensuring that the expression string and context are trusted and appropriate for the application.

```typescript
const interpolation: NgxInterpolation = new NgxInterpolation();

// Trusted: the expression is fixed in application code.
interpolation.interpolate('Hello {{ user.name }}', { user });

// Untrusted: an end user controls the expression string.
const expression = request.body.expression; // e.g. "{{ deleteAccount() }}"
interpolation.interpolate(expression, { deleteAccount });
```

Pass untrusted values through the context instead of using them as expressions:

```typescript
const name = request.body.name; // untrusted value, not an expression
interpolation.interpolate('Hello {{ name }}', { name });
```

## [Use a limited context](#limited-context)

The second argument to `interpolate()` accepts any object. Prefer a dedicated object that contains only the values and operations the expression needs:

```typescript
// Discouraged: exposes the entire component instance.
interpolation.interpolate(expression, this);

// Recommended: expose only what the expression needs.
interpolation.interpolate(expression, {
  user: this.user,
  company: this.company,
});
```

Passing `this` exposes every runtime property and method of the component, including injected services and references to other objects. TypeScript `private` and `protected` members are not runtime access controls, so they are reachable too. This is especially risky when an expression can be written or influenced by an external user.

An explicit context limits the expression's reach and makes its dependencies visible. It also avoids coupling expression strings to internal component members, so those members can change without unexpectedly changing what an expression can access.

A plain object is not automatically safe: any method or reference to a sensitive object included in it remains reachable and callable. Treat the context as an allowlist of the data and operations the expression is permitted to use. This is the principle of least privilege applied to expression evaluation.

## [Callable methods and functions](#callable-methods)

If an expression resolves to a function, the evaluator invokes it. This includes root functions, methods on nested objects, keyed members, and functions returned by another call:

```typescript
interpolation.interpolate('{{ format(user) }}', context);
interpolation.interpolate('{{ user.getDisplayName() }}', context);
interpolation.interpolate("{{ user['getDisplayName']() }}", context);
interpolation.interpolate('{{ createFormatter()("John") }}', context);
```

Methods invoked through an object receive that object as `this`; root functions receive the context. Calls must resolve to a function; otherwise the evaluator throws a `TypeError` (safe calls short-circuit nullish values). Inherited methods are callable too, so arrays, strings, class instances, and other objects expose their prototype methods. Property reads also execute getters, even without parentheses.

The evaluator does not filter which reachable members are callable. If a function or method is reachable, the expression author can call it. Limiting the context does not guarantee safety on its own: if the selected values contain sensitive objects or callable methods, those operations remain reachable.

```typescript
const context = {
  account: {
    close: () => accountService.close(),
  },
};

// The exposed method is part of the expression API.
interpolation.interpolate('{{ account.close() }}', context);
```

Expose only the methods and functions the expression is intended to use. Avoid service objects, mutating domain objects, and broad helper objects; if an expression only needs values, prefer a context without callable members.

# [Installation](#installation)

Install Ngx-Interpolation library from the npm command :

```
npm install ngx-interpolation
```

> Angular 22 requires Node.js `^22.22.3`, `^24.15.0` or `>=26.0.0`.

# [How to use](#how-to-use)

## [Import NgxInterpolation class](#import)

```typescript
import { NgxInterpolation } from "ngx-interpolation";
```

## [Interpolation Expressions](#interpolation-expressions)

- ### [Literal Primitive](#literalprimitive)

Literal Primitive expressions are the string, number and boolean values.

Examples :

```typescript
let interpolation: NgxInterpolation = new NgxInterpolation();

interpolation.interpolate("{{'Hello world !'}}"); // => Hello world !
interpolation.interpolate("{{100}}"); // => 100
interpolation.interpolate("{{true}}"); // => true
```

- ### [Literal Array](#literalarray)

Literal Array expression is simply an array.

Examples :

```typescript
let interpolation: NgxInterpolation = new NgxInterpolation();

interpolation.interpolate("{{[1, 2.6, 3]}}"); // => 1,2.6,3
interpolation.interpolate("{{[true, 12, 'Alohaaa !', ['Morocco', 1.5]]}}"); // => true,12,Alohaaa !,Morocco,1.5
```

- ### [Literal Map](#literalmap)

Literal Map expression is the object defined in the string interpolation expression.

Examples :

```typescript
let interpolation: NgxInterpolation = new NgxInterpolation();

interpolation.interpolate("{{({key: 100})}}"); // => [object Object]
interpolation.interpolate("{{({key: 100}).key}}"); // => 100
```

- ### [Binary](#binary)

Binary expressions support the JavaScript arithmetic (`+`, `-`, `*`, `/`, `%`, `**`), comparison (`==`, `!=`, `===`, `!==`, `<`, `>`, `<=`, `>=`, `in`, `instanceof`), logical (`&&`, `||`) and nullish coalescing (`??`) operators.

Assignments (`=`, `+=`, `-=`, `*=`, `/=`, `%=`, `**=`, `&&=`, `||=`, `??=`) and update operators (`++`, `--`) are supported inside arrow function bodies. Angular rejects them in a binding or interpolation outside an arrow function.

The following are not supported:

- Operators such as `new`
- Chaining expressions with `;` or `,`
- Bitwise operators
- Destructuring assignments

Examples :

```typescript
let interpolation: NgxInterpolation = new NgxInterpolation();

interpolation.interpolate("{{1 + 2 * 3}}"); // => 7
interpolation.interpolate("{{(1 + 2) * 3}}"); // => 9
interpolation.interpolate("{{3 + 4 + '5'}}"); // => 75
interpolation.interpolate("{{2 ** 3 ** 2}}"); // => 512
interpolation.interpolate("{{null ?? 'fallback'}}"); // => fallback
```

- ### [Conditional](#conditional)

Conditional expression is the ternary condition syntax.

Examples :

```typescript
let interpolation: NgxInterpolation = new NgxInterpolation();
let context: any = {
  firstName: "John",
  lastName: "Debik",
};

interpolation.interpolate("{{(firstName === 'John') ? true : false}}", context); // => true
interpolation.interpolate("{{(lastName === 'Doe') ? true : false}}", context); // => false
```

- ### [Prefix Not](#prefixnot)

The exclamation logic mark.

Examples :

```typescript
let interpolation: NgxInterpolation = new NgxInterpolation();

interpolation.interpolate("{{!true}}", context); // => false
interpolation.interpolate("{{!!true}}", context); // => true
```

- ### [Property Read](#propertyread)

Property Read expression is the property defined in a context given at the second parameter of the interpolate() method.

Examples :

```typescript
let interpolation: NgxInterpolation = new NgxInterpolation();
let context: any = {
  firstName: "John",
  lastName: "Doe",
  wife: {
    fullName: "Maria Doe",
  },
};

interpolation.interpolate("Husband: {{firstName}} {{lastName}}", context); // => Husband: John Doe
interpolation.interpolate("Husband: {{firstName + lastName}}", context); // => Husband: JohnDoe
interpolation.interpolate("{{firstName}} is the husband of {{wife.fullName}}", context); // => John is the husband of Maria Doe
```

- ### [Keyed Read](#keyedread)

Keyed Read expression is when you read a property from an object via the square brackets.

Examples :

```typescript
let interpolation: NgxInterpolation = new NgxInterpolation();
let context: any = {
  firstName: "John",
  lastName: "Doe",
  wife: {
    fullName: "Maria Doe",
  },
};

interpolation.interpolate("{{firstName}} is the husband of {{wife['fullName']}}", context); // => John is the husband of Maria Doe
```

- ### [Non Null Assert](#nonnullassert)

the non-null assertion operator (!) is used to indicate that a variable is guaranteed to be non-null or not undefined.

Examples :

```typescript
let interpolation: NgxInterpolation = new NgxInterpolation();
let context: any = {
  firstName: "John",
};

interpolation.interpolate("{{firstName!}}", context); // => John
```

- ### [Call Function](#call)

Function Call expression

```typescript
let interpolation: NgxInterpolation = new NgxInterpolation();
let context: any = {
  firstName: "John",
  lastName: "Doe",
  getFullName: function () {
    return `${this.firstName} ${this.lastName}`;
  },
  country: (country) => {
    return country;
  },
};

interpolation.interpolate("Hello! my name is {{getFullName()}}, I'm from {{country('Morocco')}}", context); // => Hello! my name is John Doe, I'm from Morocco
```

```typescript
let interpolation: NgxInterpolation = new NgxInterpolation();
let context: any = {
  methodCall01: () => {
    return () => {
      return 10;
    };
  },
  methodCall02: () => {
    return () => {
      return (number) => {
        return number;
      };
    };
  },
};

interpolation.interpolate("{{methodCall01()()}}", context); // => 10
interpolation.interpolate("{{methodCall01()() + methodCall02()()(20)}}", context); // => 30
```

- ### [Safe Property Read](#safepropertyread)

Safe Property Read expression

Examples :

```typescript
let interpolation: NgxInterpolation = new NgxInterpolation();
let context: any = {
  prop1: {
    prop2: {
      prop3: {
        prop4: "Alohaaa !",
      },
    },
  },
  prop5: {
    prop6: {
      prop08: "Alohaaa !",
    },
  },
};

interpolation.interpolate("{{prop1?.prop2?.prop3?.prop4}}", context); // => Alohaaa !
interpolation.interpolate("{{prop5?.prop6?.prop7?.prop8}}", context); // => <RETURNS AN EMPTY STRING>
// The final link is not optional, so this throws when prop7 is missing:
// interpolation.interpolate("{{prop5?.prop6?.prop7.prop8}}", context);
```

- ### [Safe Keyed Read](#safekeyedread)

Safe Keyed Read expression

Examples :

```typescript
let interpolation: NgxInterpolation = new NgxInterpolation();
let context: any = {
  prop1: {
    prop2: {
      prop3: "Salamo Alikoum!",
    },
  },
  prop5: {
    prop6: {
      prop00008: "Alohaaa !",
    },
  },
};

interpolation.interpolate("{{prop1?.prop2?.['prop3']}}", context); // => Salamo Alikoum!
interpolation.interpolate("{{prop5?.prop6?.['prop7']?.prop8}}", context); // => <RETURNS AN EMPTY STRING>
// The final link is not optional, so this throws when prop7 is missing:
// interpolation.interpolate("{{prop5?.prop6?.['prop7'].prop8}}", context);
```

- ### [Safe Function Call](#safecall)

Safe Method Call expression

Examples :

```typescript
let interpolation: NgxInterpolation = new NgxInterpolation();
let context: any = {
  prop1: {
    method: function (param) {
      return param;
    },
  },
  prop2: null,
};

interpolation.interpolate("{{prop1?.method('John Doe')}}", context); // => John Doe
interpolation.interpolate("{{prop2?.method('John Doe')}}", context); // => <RETURNS AN EMPTY STRING>
```

- ### [Typeof](#typeof)

The `typeof` operator expression.

Examples :

```typescript
const interpolation: NgxInterpolation = new NgxInterpolation();

interpolation.interpolate("{{typeof 'John Doe'}}"); // => string
```

- ### [Unary](#unary)

Unary plus and minus operators, with JavaScript type coercion.

```typescript
const interpolation: NgxInterpolation = new NgxInterpolation();

interpolation.interpolate('{{-5}}'); // => -5
interpolation.interpolate('{{+"5" + 1}}'); // => 6
```

- ### [Void](#void)

The `void` operator evaluates its operand and renders an empty string.

```typescript
const interpolation: NgxInterpolation = new NgxInterpolation();

interpolation.interpolate('{{void 0}}'); // => <RETURNS AN EMPTY STRING>
```

- ### [Parenthesized](#parenthesized)

Parenthesized expressions are evaluated as a single expression.

```typescript
const interpolation: NgxInterpolation = new NgxInterpolation();

interpolation.interpolate('{{(1 + 2) * 3}}'); // => 9
```

- ### [This](#this)

Context properties can also be read explicitly through `this`.

```typescript
const interpolation: NgxInterpolation = new NgxInterpolation();
const context: any = {
  firstName: "John",
};

interpolation.interpolate('{{this.firstName}}', context); // => John
```

- ### [Spread](#spread)

Spread elements expand arrays, object literals and call arguments.

```typescript
const interpolation: NgxInterpolation = new NgxInterpolation();
const context: any = {
  first: [1, 2],
  second: [3, 4],
  base: { a: 1 },
  sum: (...values: number[]) => values.reduce((total, value) => total + value, 0),
};

interpolation.interpolate('{{[...first, ...second]}}', context); // => 1,2,3,4
interpolation.interpolate('{{({...base, b: 2}).b}}', context); // => 2
interpolation.interpolate('{{sum(...first)}}', context); // => 3
```

- ### [Arrow Function](#arrowfunction)

Arrow functions can be used directly in an expression and can access the surrounding context.

```typescript
const interpolation: NgxInterpolation = new NgxInterpolation();

interpolation.interpolate('{{(x => x * 2)(21)}}'); // => 42
interpolation.interpolate('{{items.map(item => item * 2).join(",")}}', {
  items: [1, 2, 3],
}); // => 2,4,6
```

- ### [Assignment and Update](#assignment)

Angular 22 allows assignments and `++`/`--` inside arrow function bodies. The assignment returns the assigned value, prefix updates return the new value and postfix updates return the previous value.

```typescript
const interpolation: NgxInterpolation = new NgxInterpolation();
const context: any = { count: 1 };

interpolation.interpolate('{{(() => count++)()}}', context); // => 1
interpolation.interpolate('{{(() => count += 5)()}}', context); // => 7
interpolation.interpolate('{{((value) => value = 5)(2)}}'); // => 5
```

- ### [Regular Expression](#regularexpression)

Regular expression literals are evaluated as native `RegExp` objects.

```typescript
const interpolation: NgxInterpolation = new NgxInterpolation();

interpolation.interpolate('{{/ab+/i.test("ABBB")}}'); // => true
interpolation.interpolate('{{/ab+/gi}}'); // => /ab+/gi
```

## [Custom encapsulation delimiters](#delimiters)

There is an optional parameter in the interpolate() method to set your preferred encapsulation delimiters. The `NgxInterpolationConfig` type is exported for typing the configuration.

Examples :

```typescript
let interpolation: NgxInterpolation = new NgxInterpolation();
let context: any = {
  firstName: "John",
  lastName: "Doe",
};
let interpolationConfig = {
  start: "%",
  end: "%",
};

interpolation.interpolate("%firstName% %lastName%", context, interpolationConfig); // => John Doe
```

# License

Licensed under the [MIT License](LICENSE).
