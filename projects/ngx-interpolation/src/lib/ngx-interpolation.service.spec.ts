import { TestBed } from '@angular/core/testing';
import {
  AbsoluteSourceSpan,
  Chain,
  EmptyExpr,
  Lexer,
  LiteralPrimitive,
  ParseLocation,
  ParseSourceFile,
  ParseSourceSpan,
  ParseSpan,
  Parser,
} from '@angular/compiler';

import { NgxInterpolation } from './ngx-interpolation.service';
import { NgxInterpolationVisitor } from './ngx-interpolation.visitor';

describe('NgxInterpolation', () => {
  let service: NgxInterpolation;
  let context: any = {
    methodCall01: () => {
      return () => {
        return 10;
      };
    },
    methodCall02: () => {
      return () => {
        return (number: any) => {
          return number;
        };
      };
    },
    prop1: {
      prop2: {
        prop3: {
          prop4: 'Alohaaa !',
        },
      },
    },
    prop01: {
      prop02: {
        prop04: 'Alohaaa !',
      },
    },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NgxInterpolation);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should return Hello', () => {
    expect(service.interpolate('Hello', context)).toBe('Hello');
  });

  it('should return 10', () => {
    let context: any = {
      methodCall01: () => {
        return () => {
          return 10;
        };
      },
      methodCall02: () => {
        return () => {
          return (number: any) => {
            return number;
          };
        };
      },
    };

    expect(service.interpolate('{{methodCall01()()}}', context)).toBe('10');
  });

  it('should return 20', () => {
    let context: any = {
      methodCall01: () => {
        return () => {
          return 10;
        };
      },
      methodCall02: () => {
        return () => {
          return (number: any) => {
            return number;
          };
        };
      },
    };

    expect(service.interpolate('{{methodCall02()()(20)}}', context)).toBe('20');
  });

  it('should return 30', () => {
    let context: any = {
      methodCall01: () => {
        return () => {
          return 10;
        };
      },
      methodCall02: () => {
        return () => {
          return (number: any) => {
            return number;
          };
        };
      },
    };

    expect(
      service.interpolate(
        '{{methodCall01()() + methodCall02()()(20)}}',
        context
      )
    ).toBe('30');
  });

  it('should return Alohaaa !', () => {
    let context: any = {
      prop1: {
        prop2: {
          prop3: {
            prop4: 'Alohaaa !',
          },
        },
      },
    };

    expect(service.interpolate('{{prop1?.prop2?.prop3?.prop4}}', context)).toBe(
      'Alohaaa !'
    );
  });

  it('should return empty string', () => {
    let context: any = {
      prop1: {
        prop2: {
          prop4: 'Alohaaa !',
        },
      },
    };

    expect(service.interpolate('{{prop1?.prop2?.prop3?.prop4}}', context)).toBe(
      ''
    );
  });

  it("should throw >> Cannot read property 'prop4' of undefined << error", () => {
    let context: any = {
      prop1: {
        prop2: {
          prop4: 'Alohaaa !',
        },
      },
    };

    expect(() => {
      service.interpolate('{{prop1?.prop2?.prop3.prop4}}', context);
    }).toThrowError("Cannot read properties of undefined (reading 'prop4')");
  });

  it('should return John Doe', () => {
    let context = {
      prop1: {
        method: function (param: any) {
          return param;
        },
      },
      prop2: null,
    };

    expect(service.interpolate("{{prop1?.method('John Doe')}}", context)).toBe(
      'John Doe'
    );
  });

  it('should return empty string', () => {
    let context = {
      prop1: {
        method: function (param: any) {
          return param;
        },
      },
      prop2: null,
    };

    expect(service.interpolate("{{prop2?.method('John Doe')}}", context)).toBe(
      ''
    );
  });

  it("should throw >> Cannot read properties of null (reading 'method') << error", () => {
    let context = {
      prop1: {
        method: function (param: any) {
          return param;
        },
      },
      prop2: null,
    };

    expect(() => {
      service.interpolate("{{prop2.method('John Doe')}}", context);
    }).toThrowError("Cannot read properties of null (reading 'method')");
  });

  it('should return John Doe', () => {
    let context = {
      prop1: {
        method: function (param: any) {
          return param;
        },
      },
      prop2: null,
    };

    expect(service.interpolate("{{prop1.method('John Doe')}}", context)).toBe(
      'John Doe'
    );
  });

  it('should return true', () => {
    let context: any = {
      firstName: 'John',
      lastName: 'Debik',
    };

    expect(
      service.interpolate("{{(firstName === 'John') ? true : false}}", context)
    ).toBe('true');
    expect(
      service.interpolate("{{firstName === 'John' ? true : false}}", context)
    ).toBe('true');
  });

  it('should return false', () => {
    let context: any = {
      firstName: 'John',
      lastName: 'Debik',
    };

    expect(
      service.interpolate("{{(lastName === 'Doe') ? true : false}}", context)
    ).toBe('false');
  });

  it('should return John Doe with the configured encapsulation delimiters', () => {
    let context: any = {
      firstName: 'John',
      lastName: 'Doe',
    };

    expect(
      service.interpolate('%firstName% %lastName%', context, {
        start: '%',
        end: '%',
      })
    ).toBe('John Doe');
  });

  it('should return (Alohaaa !)', () => {
    let context: any = {
      prop1: {
        prop2: {
          prop3: 'Alohaaa !',
        },
      },
    };

    expect(service.interpolate("{{prop1?.prop2?.['prop3']}}", context)).toBe(
      'Alohaaa !'
    );
  });

  it('should return (1,2.6,3)', () => {
    expect(service.interpolate('{{[1, 2.6, 3]}}', context)).toBe('1,2.6,3');
  });

  it('should return (true,12,Alohaaa !,Morocco,1.5)', () => {
    expect(
      service.interpolate("{{[true, 12, 'Alohaaa !', ['Morocco', 1.5]]}}")
    ).toBe('true,12,Alohaaa !,Morocco,1.5');
  });

  it('should return (100)', () => {
    expect(service.interpolate('{{100}}')).toBe('100');
  });

  it('should return (true)', () => {
    expect(service.interpolate('{{true}}')).toBe('true');
  });

  it('should return (100)', () => {
    expect(service.interpolate('{{({key: 100}).key}}')).toBe('100');
  });

  it('should return ([object Object])', () => {
    expect(service.interpolate('{{({key: 100})}}')).toBe('[object Object]');
  });

  it('should calculate', () => {
    expect(service.interpolate('{{1 + 2 * 3}}')).toBe('7');
    expect(service.interpolate('{{(1 + 2) * 3}}')).toBe('9');
    expect(service.interpolate("{{3 + 4 + '5'}}")).toBe('75');
  });

  it('should return (John is the husband of Maria Doe)', () => {
    const context: any = {
      firstName: 'John',
      lastName: 'Doe',
      wife: {
        fullName: 'Maria Doe',
      },
    };

    expect(
      service.interpolate(
        "{{firstName}} is the husband of {{wife['fullName']}}",
        context
      )
    ).toBe('John is the husband of Maria Doe');
  });

  it(`should return (Hello! my name is John Doe, I'm from Morocco)`, () => {
    const context: any = {
      firstName: 'John',
      lastName: 'Doe',
      getFullName: function () {
        return `${this.firstName} ${this.lastName}`;
      },
      country: (country: string) => {
        return country;
      },
    };

    expect(
      service.interpolate(
        "Hello! my name is {{getFullName()}}, I'm from {{country('Morocco')}}",
        context
      )
    ).toBe("Hello! my name is John Doe, I'm from Morocco");
  });

  it(`should return (Hello! my name is John Doe, I'm from Morocco)`, () => {
    let context: any = {
      prop1: {
        method: function (param: any) {
          return param;
        },
      },
      prop2: null,
    };

    expect(service.interpolate("{{prop1?.method('John Doe')}}", context)).toBe(
      'John Doe'
    );
    expect(service.interpolate("{{prop2?.method('John Doe')}}", context)).toBe(
      ''
    );
  });

  it(`should return (dummy value)`, () => {
    const context = {
      func: (ccc: string) => {
        return ccc;
      },
    };
    expect(service.interpolate("{{func?.('dummy value')}}", context)).toBe(
      'dummy value'
    );
  });

  it(`should return empty string`, () => {
    const context = {};
    expect(
      service.interpolate("{{someNonExistentMethod?.('dummy value')}}", context)
    ).toBe('');
  });

  it(`should return (dummy value)`, () => {
    const context = {
      arr: ['dummy value'],
    };
    expect(service.interpolate('{{arr[0]}}', context)).toBe('dummy value');
  });

  it(`should return empty string`, () => {
    const context = {
      arr: ['dummy value'],
    };
    expect(service.interpolate('{{arr[6]}}', context)).toBe('');
  });

  it(`should return (dummy value)`, () => {
    const context = {
      arr: ['dummy value'],
    };
    expect(service.interpolate('{{arr?.[0]}}', context)).toBe('dummy value');
  });

  it(`should return (dummy value)`, () => {
    const context = {};
    expect(service.interpolate('{{arr?.[0]}}', context)).toBe('');
  });

  it(`should return (true)`, () => {
    expect(service.interpolate('{{!false}}')).toBe('true');
  });

  it(`should return (false)`, () => {
    expect(service.interpolate('{{1 == 30}}')).toBe('false');
  });

  it(`should return (true)`, () => {
    expect(service.interpolate('{{!(1 == 30)}}')).toBe('true');
  });

  it(`should return (false)`, () => {
    expect(service.interpolate('{{!!(1 == 30)}}')).toBe('false');
  });

  it(`should return (20)`, () => {
    expect(service.interpolate("{{'' || 20}}")).toBe('20');
  });

  it(`should return (Hello)`, () => {
    expect(service.interpolate("{{'Hello' || 20}}")).toBe('Hello');
  });

  it(`should return (20)`, () => {
    expect(service.interpolate("{{'Hello' && 20}}")).toBe('20');
  });

  it(`should return (false)`, () => {
    expect(service.interpolate('{{!10 && 20}}')).toBe('false');
  });

  it(`should return (10,20,30)`, () => {
    const context: any = {
      arr: [[10, 20, 30]],
    };
    expect(service.interpolate('{{arr[0]}}', context)).toBe('10,20,30');
  });

  it(`should interpolate SafeKeyedRead`, () => {
    let context: any = {
      prop1: {
        prop2: {
          prop3: 'Salam Alikoum!',
        },
      },
      prop5: {
        prop6: {
          prop00008: 'Alohaaa !',
        },
      },
    };

    expect(service.interpolate("{{prop1?.prop2?.['prop3']}}", context)).toBe(
      'Salam Alikoum!'
    );
    expect(() =>
      service.interpolate("{{prop5?.prop6?.['prop7'].prop8}}", context)
    ).toThrowError("Cannot read properties of undefined (reading 'prop8')");
  });

  it('NonNullAssert: Must return Hello', () => {
    let context: any = {
      prop: {
        prop: 'Hello',
      },
    };

    expect(service.interpolate('{{prop!.prop}}', context)).toBe('Hello');
  });

  it('NonNullAssert: Must throw an error prop is not defined', () => {
    let context: any = {};

    expect(() => {
      service.interpolate('{{prop!}}', context);
    }).toThrowError(`Property 'prop' does not exist`);
  });

  it('visitTypeofExpression: Must return string', () => {
    expect(service.interpolate('{{ typeof "Hello" }}')).toBe('string');
  });

  it('visitTypeofExpression: Must return function', () => {
    const result = service.interpolate('{{ typeof foo }}', { foo: () => {} });
    expect(result).toBe('function');
  });

  it('visitTypeofExpression: Must return object', () => {
    const result = service.interpolate('{{ typeof obj }}', { obj: {} });
    expect(result).toBe('object');
  });

  it('visitTypeofExpression: Must return object', () => {
    const result = service.interpolate('{{ typeof null }}');
    expect(result).toBe('object');
  });

  it('visitTypeofExpression: Must return undefined', () => {
    const result = service.interpolate('{{ typeof undefined }}');
    expect(result).toBe('undefined');
  });

	it('should return a plain string literal', () => {
		expect(service.interpolate("{{'Hello world !'}}")).toBe('Hello world !');
	});

	it('should return a boolean false literal', () => {
		expect(service.interpolate('{{false}}')).toBe('false');
	});

	it('should read a key from a multi-key literal map', () => {
		expect(service.interpolate('{{({a: 1, b: 2}).b}}')).toBe('2');
	});

	it('should read a quoted key from a literal map', () => {
		expect(service.interpolate("{{({'my-key': 1})['my-key']}}")).toBe('1');
	});

	it('should resolve a keyed read with a dynamic key', () => {
		expect(
			service.interpolate('{{person[property]}}', {
				person: { name: 'John' },
				property: 'name',
			})
		).toBe('John');
	});

	it('should evaluate every supported binary operator', () => {
		const cases: Array<[string, string]> = [
			['{{10 - 3}}', '7'],
			['{{8 / 2}}', '4'],
			['{{10 % 3}}', '1'],
			['{{1 != 2}}', 'true'],
			['{{1 === 1}}', 'true'],
			['{{1 !== 2}}', 'true'],
			['{{1 < 2}}', 'true'],
			['{{2 > 1}}', 'true'],
			['{{1 <= 1}}', 'true'],
			['{{2 >= 3}}', 'false'],
		];

		for (const [expression, expected] of cases) {
			expect(service.interpolate(expression))
				.withContext(expression)
				.toBe(expected);
		}
	});

	it('should evaluate unary plus and minus expressions', () => {
		expect(service.interpolate('{{-5}}')).toBe('-5');
		expect(service.interpolate('{{+5}}')).toBe('5');
		expect(service.interpolate('{{-price}}', { price: 15 })).toBe('-15');
		expect(service.interpolate('{{-(2 + 3)}}')).toBe('-5');
	});

	it('should render a void expression as an empty string', () => {
		expect(service.interpolate('{{void 0}}')).toBe('');
	});

	it('should evaluate nested parenthesized expressions', () => {
		expect(service.interpolate('{{((1 + 2)) * 3}}')).toBe('9');
	});

	it('should interpolate several expressions surrounded by text', () => {
		expect(
			service.interpolate('Hi {{name}}, you are {{age}} years old.', {
				name: 'John',
				age: 42,
			})
		).toBe('Hi John, you are 42 years old.');
	});

	it('should render a missing context property as an empty string', () => {
		expect(service.interpolate('{{missing}}', {})).toBe('');
	});

	it('should fall back to the default delimiters when the config is null', () => {
		expect(service.interpolate('{{1 + 1}}', undefined, null)).toBe('2');
	});

	it('should leave text untouched when custom delimiters do not match', () => {
		expect(
			service.interpolate('{{1 + 1}}', {}, { start: '[[', end: ']]' })
		).toBe('{{1 + 1}}');
	});

	it('should return an empty string for an empty input', () => {
		expect(service.interpolate('')).toBe('');
	});

	it('should throw when an optional receiver exists but the method is missing', () => {
		expect(() => service.interpolate('{{obj?.missing()}}', { obj: {} }))
			.toThrowError('_ctx.missing is not a function');
	});

	it('should throw a clear error when a call targets a missing method without safe navigation', () => {
		expect(() => service.interpolate('{{obj.missing()}}', { obj: {} }))
			.toThrowError('_ctx.missing is not a function');
	});

	it('should throw when a pipe expression is used', () => {
		expect(() =>
			service.interpolate('{{value | uppercase}}', { value: 'john' })
		).toThrowError(
			"Pipe 'uppercase' is not supported by ngx-interpolation."
		);
	});

	it('should throw when a template literal expression is used', () => {
		expect(() => service.interpolate('{{ `Hello` }}')).toThrowError(
			'Template literals are not supported.'
		);
	});

	it('should resolve properties accessed through this', () => {
		expect(
			service.interpolate('{{this.firstName}}', { firstName: 'John' })
		).toBe('John');
	});

	it('should delegate an ASTWithSource to its inner AST', () => {
		const parser = new Parser(new Lexer());
		const source = '{{1 + 1}}';
		const file = new ParseSourceFile(source, 'spec');
		const span = new ParseSourceSpan(
			new ParseLocation(file, 0, 0, 0),
			new ParseLocation(file, source.length, 0, source.length)
		);
		const astWithSource = parser.parseInterpolation(
			source,
			span,
			0,
			null
		);

		const visitor = new NgxInterpolationVisitor();

		expect(visitor.visit(astWithSource!)).toBe(astWithSource!.ast);
	});

	it('should evaluate all chain expressions and return the last value', () => {
		const visitor = new NgxInterpolationVisitor();
		const span = new ParseSpan(0, 0);
		const sourceSpan = new AbsoluteSourceSpan(0, 0);
		const chain = new Chain(span, sourceSpan, [
			new LiteralPrimitive(span, sourceSpan, 1),
			new LiteralPrimitive(span, sourceSpan, 2),
		]);

		expect(visitor.visit(chain)).toBe(2);
	});

	it('should throw the parser errors when an expression is invalid', () => {
		let thrown: any;

		try {
			service.interpolate('{{1 +}}');
		} catch (errors) {
			thrown = errors;
		}

		if (!Array.isArray(thrown)) {
			fail('Expected interpolate() to throw an array of parser errors.');
			return;
		}

		expect(thrown.length).toBeGreaterThan(0);
		expect(thrown[0].msg).toContain('Unexpected end of expression');
	});

	it('should throw the parser errors when an expression is blank', () => {
		let thrown: any;

		try {
			service.interpolate('{{}}');
		} catch (errors) {
			thrown = errors;
		}

		if (!Array.isArray(thrown)) {
			fail('Expected interpolate() to throw an array of parser errors.');
			return;
		}

		expect(thrown.length).toBeGreaterThan(0);
		expect(thrown[0].msg).toContain('Blank expressions are not allowed');
	});

  describe('literal primitives', () => {
    it('should render numeric literals', () => {
      expect(service.interpolate('{{0}}')).toBe('0');
      expect(service.interpolate('{{3.14}}')).toBe('3.14');
    });

    it('should render null and undefined literals as empty strings', () => {
      expect(service.interpolate('{{null}}')).toBe('');
      expect(service.interpolate('{{undefined}}')).toBe('');
    });

    it('should render empty string literals as empty strings', () => {
      expect(service.interpolate("{{''}}")).toBe('');
      expect(service.interpolate('{{""}}')).toBe('');
    });

    it('should interpolate literals without a context', () => {
      expect(service.interpolate("{{'Hello'}}")).toBe('Hello');
      expect(service.interpolate('{{42}}')).toBe('42');
    });
  });

  describe('literal arrays and maps', () => {
    it('should render an empty literal array as an empty string', () => {
      expect(service.interpolate('{{[]}}')).toBe('');
    });

    it('should evaluate expressions inside a literal array', () => {
      expect(service.interpolate('{{[1 + 1, name]}}', { name: 'John' })).toBe(
        '2,John'
      );
    });

    it('should read properties of a literal array', () => {
      expect(service.interpolate('{{[1, 2, 3].length}}')).toBe('3');
    });

    it('should render an empty literal map as an object', () => {
      expect(service.interpolate('{{({})}}')).toBe('[object Object]');
    });

    it('should evaluate expressions inside a literal map', () => {
      expect(service.interpolate('{{({sum: 1 + 1}).sum}}')).toBe('2');
    });

    it('should read a literal map with a computed key', () => {
      expect(service.interpolate('{{({a: 1})[key]}}', { key: 'a' })).toBe('1');
    });

    it('should spread arrays and strings into a literal array', () => {
      expect(
        service.interpolate('{{[...first, ...second]}}', {
          first: [1, 2],
          second: [3, 4],
        })
      ).toBe('1,2,3,4');

      expect(service.interpolate("{{['a', ...'bc']}}")).toBe('a,b,c');
    });

    it('should spread objects into a literal map', () => {
      expect(
        service.interpolate('{{({...base, b: 2}).a}}', { base: { a: 1 } })
      ).toBe('1');

      expect(
        service.interpolate('{{({...base, ...override}).a}}', {
          base: { a: 1, b: 2 },
          override: { a: 9 },
        })
      ).toBe('9');
    });

    it('should expand any iterable and preserve spread order', () => {
      expect(
        service.interpolate('{{[...first, 2.5, ...second]}}', {
          first: [1],
          second: [3],
        })
      ).toBe('1,2.5,3');

      expect(
        service.interpolate('{{[...values]}}', {
          values: new Set([1, 2, 3]),
        })
      ).toBe('1,2,3');
    });

    it('should ignore nullish object spreads but reject non-iterable array spreads', () => {
      expect(
        service.interpolate('{{({...nil, ...missing, a: 1}).a}}', {
          nil: null,
          missing: undefined,
        })
      ).toBe('1');

      expect(() => service.interpolate('{{[...value]}}', { value: 1 }))
        .toThrowError(TypeError);
    });
  });

  describe('property reads', () => {
    it('should resolve a nested property path', () => {
      expect(
        service.interpolate('{{user.address.city}}', {
          user: { address: { city: 'Paris' } },
        })
      ).toBe('Paris');
    });

    it('should render a missing nested property as empty', () => {
      expect(service.interpolate('{{user.missing}}', { user: {} })).toBe('');
    });

    it('should throw when reading a property from null', () => {
      expect(() => service.interpolate('{{user.name}}', { user: null }))
        .toThrowError(
          "Cannot read properties of null (reading 'name')"
        );
    });

    it('should render a missing root property as empty without a context', () => {
      expect(service.interpolate('{{missing}}')).toBe('');
      expect(service.interpolate('{{missing}}', null)).toBe('');
    });

    it('should evaluate typeof a missing root property without a context', () => {
      expect(service.interpolate('{{typeof missing}}')).toBe('undefined');
    });

    it('should read a keyed property on this', () => {
      expect(
        service.interpolate("{{this['firstName']}}", { firstName: 'John' })
      ).toBe('John');
    });

    it('should resolve inherited properties and prototype methods', () => {
      const prototype = { inherited: 'from prototype' };
      const context: any = Object.create(prototype);

      expect(service.interpolate('{{inherited}}', context)).toBe(
        'from prototype'
      );

      class Person {
        constructor(public name: string) {}

        greet() {
          return `Hi ${this.name}`;
        }
      }

      const person = new Person('John');

      expect(service.interpolate('{{person.greet()}}', { person })).toBe(
        'Hi John'
      );
    });

    it('should invoke getters with the context as this and exactly once', () => {
      let calls = 0;
      const context = {
        firstName: 'John',
        get fullName() {
          calls++;
          return `${this.firstName} Doe`;
        },
      };

      expect(service.interpolate('{{fullName}}', context)).toBe('John Doe');
      expect(calls).toBe(1);
    });

    it('should bind this to the context for a method called through this', () => {
      const context = {
        firstName: 'John',
        getFullName() {
          return this.firstName;
        },
      };

      expect(service.interpolate('{{this.getFullName()}}', context)).toBe(
        'John'
      );
    });
  });

  describe('safe property reads', () => {
    it('should render a safe property read on null as empty', () => {
      expect(service.interpolate('{{user?.name}}', { user: null })).toBe('');
    });

    it('should preserve falsy values from safe property reads', () => {
      expect(service.interpolate('{{user?.age}}', { user: { age: 0 } })).toBe(
        '0'
      );
      expect(
        service.interpolate('{{user?.active}}', { user: { active: false } })
      ).toBe('false');
      expect(
        service.interpolate('{{user?.nickname}}', { user: { nickname: '' } })
      ).toBe('');
    });

    it('should short-circuit every link of a safe navigation chain', () => {
      expect(service.interpolate('{{obj?.a?.b?.c}}', { obj: null })).toBe('');
      expect(service.interpolate('{{obj?.a?.b?.c}}', { obj: { a: null } })).toBe(
        ''
      );
    });

    it('should short-circuit a safe call in the middle of a chain', () => {
      expect(
        service.interpolate('{{user?.getAddress()?.city}}', { user: null })
      ).toBe('');
      expect(
        service.interpolate('{{user?.getAddress()?.city}}', {
          user: { getAddress: () => null },
        })
      ).toBe('');
    });

    it('should short-circuit a safe property read on a call result', () => {
      expect(
        service.interpolate('{{getUser()?.getName()}}', {
          getUser: () => null,
        })
      ).toBe('');
      expect(
        service.interpolate('{{getUser()?.getName()}}', {
          getUser: () => ({ getName: () => 'John' }),
        })
      ).toBe('John');
    });
  });

  describe('keyed reads', () => {
    it('should read nested keys from an object', () => {
      expect(
        service.interpolate("{{obj['a']['b']}}", { obj: { a: { b: 'deep' } } })
      ).toBe('deep');
    });

    it('should render a missing key as empty', () => {
      expect(service.interpolate("{{obj['missing']}}", { obj: {} })).toBe('');
    });

    it('should throw when keyed-reading from null', () => {
      expect(() => service.interpolate("{{obj['a']}}", { obj: null }))
        .toThrowError(
          "Cannot read properties of null (reading 'a')"
        );
    });

    it('should evaluate a computed key expression', () => {
      expect(
        service.interpolate("{{obj[key + 'Name']}}", {
          obj: { firstName: 'John' },
          key: 'first',
        })
      ).toBe('John');
    });

    it('should read array indexes and string character indexes', () => {
      expect(
        service.interpolate('{{items[1]}}', { items: ['a', 'b'] })
      ).toBe('b');
      expect(service.interpolate("{{'abc'[1]}}")).toBe('b');
    });

    it('should restore the keyed receiver context after a dynamic key call', () => {
      const context = {
        obj: {
          value: 3,
          getValue() {
            return this.value;
          },
        },
        key: () => 'getValue',
      };

      expect(service.interpolate('{{obj[key()]()}}', context)).toBe('3');
      expect(service.interpolate('{{obj?.[key()]()}}', context)).toBe('3');
    });
  });

  describe('safe keyed reads', () => {
    it('should render a safe keyed read on null as empty', () => {
      expect(service.interpolate("{{obj?.['name']}}", { obj: null })).toBe('');
    });

    it('should preserve falsy values in safe keyed reads', () => {
      expect(service.interpolate("{{obj?.['zero']}}", { obj: { zero: 0 } })).toBe(
        '0'
      );
      expect(
        service.interpolate("{{obj?.['flag']}}", { obj: { flag: false } })
      ).toBe('false');
      expect(
        service.interpolate("{{obj?.['empty']}}", { obj: { empty: '' } })
      ).toBe('');
    });

    it('should evaluate a dynamic safe key', () => {
      expect(
        service.interpolate('{{obj?.[key]}}', {
          obj: { name: 'John' },
          key: 'name',
        })
      ).toBe('John');
    });

    it('should still evaluate a safe key when the receiver exists', () => {
      let calls = 0;
      const key = () => {
        calls++;
        return 'name';
      };

      expect(service.interpolate('{{obj?.[key()]}}', {
        obj: { name: 'John' },
        key,
      })).toBe('John');
      expect(calls).toBe(1);
    });
  });

  describe('calls', () => {
    it('should evaluate call arguments', () => {
      const functions = {
        format: (number: number, name: string) => `${number}-${name}`,
      };

      expect(
        service.interpolate('{{format(1 + 1, name)}}', {
          ...functions,
          name: 'John',
        })
      ).toBe('2-John');
    });

    it('should render a call that returns undefined as empty', () => {
      expect(
        service.interpolate('{{returnsUndefined()}}', {
          returnsUndefined: () => undefined,
        })
      ).toBe('');
    });

    it('should throw a clear error when calling a non-function property', () => {
      expect(() => service.interpolate('{{obj.value()}}', { obj: { value: 42 } }))
        .toThrowError('_ctx.value is not a function');
    });

    it('should throw when calling a missing root function', () => {
      expect(() => service.interpolate('{{missing()}}', {}))
        .toThrowError('_ctx.missing is not a function');
    });

    it('should call a function read through a keyed read', () => {
      expect(
        service.interpolate("{{obj['fn']()}}", { obj: { fn: () => 'called' } })
      ).toBe('called');
    });

    it('should bind this to the object owning the method', () => {
      const context = {
        person: {
          firstName: 'John',
          lastName: 'Doe',
          getFullName() {
            return `${this.firstName} ${this.lastName}`;
          },
        },
      };

      expect(service.interpolate('{{person.getFullName()}}', context)).toBe(
        'John Doe'
      );
    });

    it('should evaluate array and map arguments', () => {
      const context = {
        count: (items: any[]) => items.length,
        pick: (value: any) => value.a,
      };

      expect(service.interpolate('{{count([1, 2, 3])}}', context)).toBe('3');
      expect(service.interpolate('{{pick({a: 7})}}', context)).toBe('7');
    });

    it('should spread call arguments', () => {
      const context = {
        sum: (...values: number[]) =>
          values.reduce((total, value) => total + value, 0),
        values: [1, 2, 3],
      };

      expect(service.interpolate('{{sum(...values)}}', context)).toBe('6');
    });

    it('should spread arguments of a safe call', () => {
      const context = {
        obj: {
          sum: (...values: number[]) =>
            values.reduce((total, value) => total + value, 0),
        },
        values: [1, 2, 3],
      };

      expect(service.interpolate('{{obj.sum?.(...values)}}', context)).toBe(
        '6'
      );
    });

    it('should mix positional and spread arguments', () => {
      expect(
        service.interpolate('{{join("x", ...values)}}', {
          join: (...values: Array<string>) => values.join('-'),
          values: ['a', 'b'],
        })
      ).toBe('x-a-b');
    });

    it('should bind this to the object returned by a call', () => {
      expect(
        service.interpolate('{{factory().getValue()}}', {
          factory: () => ({
            value: 7,
            getValue() {
              return this.value;
            },
          }),
        })
      ).toBe('7');
    });

    it('should expose function properties', () => {
      const fn = (a: number, b: number) => a + b;

      expect(service.interpolate('{{fn.length}}', { fn })).toBe('2');
    });
  });

  describe('safe calls', () => {
    it('should render a safe method call on null as empty', () => {
      expect(service.interpolate('{{user?.getName()}}', { user: null })).toBe(
        ''
      );
    });

    it('should evaluate arguments of a safe call', () => {
      const context = {
        user: {
          name: 'John',
          greet(prefix: string) {
            return `${prefix} ${this.name}`;
          },
        },
      };

      expect(service.interpolate("{{user?.greet('Hi')}}", context)).toBe(
        'Hi John'
      );
    });

    it('should evaluate safe-call arguments once when the receiver exists', () => {
      let calls = 0;
      const arg = () => {
        calls++;
        return 2;
      };

      expect(
        service.interpolate('{{obj?.double(arg())}}', {
          obj: {
            double(value: number) {
              return value * 2;
            },
          },
          arg,
        })
      ).toBe('4');
      expect(calls).toBe(1);
    });

    it('should chain a safe call with a safe property read', () => {
      expect(
        service.interpolate('{{user?.getName()?.length}}', {
          user: { getName: () => 'John' },
        })
      ).toBe('4');
    });

    it('should render a safe call on an optional missing method as empty', () => {
      expect(service.interpolate('{{obj.method?.()}}', { obj: {} })).toBe('');
    });

    it('should throw a clear error when a safe call targets a non-function', () => {
      expect(() =>
        service.interpolate('{{obj.value?.()}}', { obj: { value: 42 } })
      ).toThrowError('_ctx.value is not a function');
    });
  });

  describe('safe navigation evaluation order', () => {
    it('should not evaluate call arguments when a safe receiver is null', () => {
      let calls = 0;
      const arg = () => {
        calls++;
        return 1;
      };

      expect(
        service.interpolate('{{obj?.method(arg())}}', { obj: null, arg })
      ).toBe('');
      expect(calls).toBe(0);

      expect(service.interpolate('{{fn?.(arg())}}', { fn: null, arg })).toBe(
        ''
      );
      expect(calls).toBe(0);

      expect(
        service.interpolate('{{obj?.method?.(arg())}}', { obj: null, arg })
      ).toBe('');
      expect(calls).toBe(0);
    });

    it('should not evaluate a safe key when the receiver is null', () => {
      let calls = 0;
      const key = () => {
        calls++;
        return 'name';
      };

      expect(service.interpolate('{{obj?.[key()]}}', { obj: null, key })).toBe(
        ''
      );
      expect(calls).toBe(0);
    });

    it('should evaluate the call receiver before its arguments', () => {
      const order: Array<string> = [];
      const context = {
        arg() {
          order.push('argument');
          return 'value';
        },
        getObj() {
          order.push('receiver');
          return {
            method(value: string) {
              order.push('call');
              return value;
            },
          };
        },
      };

      expect(service.interpolate('{{getObj().method(arg())}}', context)).toBe(
        'value'
      );
      expect(order).toEqual(['receiver', 'argument', 'call']);
    });

    it('should not leak a safe miss in an argument into the outer call', () => {
      expect(
        service.interpolate('{{format(obj?.name)}}', {
          obj: null,
          format: (value: any) => `[${value}]`,
        })
      ).toBe('[undefined]');
    });
  });

  describe('arrow functions', () => {
    it('should evaluate zero-parameter and parameterized arrow functions', () => {
      expect(service.interpolate('{{(() => 42)()}}')).toBe('42');
      expect(service.interpolate('{{(x => x * 2)(21)}}')).toBe('42');
      expect(service.interpolate('{{((a, b) => a + b)(1, 2)}}')).toBe('3');
    });

    it('should resolve the surrounding context from the arrow body', () => {
      expect(
        service.interpolate('{{((x) => x + offset)(1)}}', { offset: 5 })
      ).toBe('6');
      expect(
        service.interpolate('{{(() => this.name)()}}', { name: 'John' })
      ).toBe('John');
    });

    it('should pass arrow functions to array methods', () => {
      expect(
        service.interpolate('{{items.map(x => x * 2).join(",")}}', {
          items: [1, 2, 3],
        })
      ).toBe('2,4,6');
    });

    it('should resolve object properties in an arrow body with this binding', () => {
      expect(
        service.interpolate(
          '{{items.map(item => item.getLabel()).join(",")}}',
          {
            items: [
              {
                name: 'a',
                getLabel() {
                  return this.name.toUpperCase();
                },
              },
              {
                name: 'b',
                getLabel() {
                  return this.name.toUpperCase();
                },
              },
            ],
          }
        )
      ).toBe('A,B');
    });

    it('should support nested arrow functions', () => {
      expect(service.interpolate('{{(x => y => x + y)(1)(2)}}')).toBe('3');
    });

    it('should return an object literal from an arrow body', () => {
      expect(service.interpolate('{{(x => ({value: x}))(1).value}}')).toBe('1');
    });

    it('should pass an arrow comparator to sort', () => {
      expect(
        service.interpolate('{{[3, 1, 2].sort((a, b) => a - b).join(",")}}')
      ).toBe('1,2,3');
    });

    it('should keep the interpolation context as this when a callback is invoked elsewhere', () => {
      const context = {
        name: 'outer',
        obj: {
          name: 'inner',
          invoke(callback: () => string) {
            return callback.call(this);
          },
        },
      };

      expect(service.interpolate('{{obj.invoke(() => this.name)}}', context)).toBe(
        'outer'
      );
    });

    it('should let arrow parameters shadow context properties', () => {
      expect(
        service.interpolate('{{((name) => name)("inner")}}', { name: 'outer' })
      ).toBe('inner');
    });

    it('should keep this bound to the surrounding context', () => {
      const context: any = { name: 'outer' };
      context.self = context;
      context.context = context;

      expect(
        service.interpolate('{{ (() => this === self)() }}', context)
      ).toBe('true');
      expect(
        service.interpolate('{{ ((self) => this === self)({}) }}', context)
      ).toBe('false');
      expect(
        service.interpolate('{{ ((self) => this === context)({}) }}', context)
      ).toBe('true');
    });
  });

  describe('regular expression literals', () => {
    it('should evaluate regular expression literals', () => {
      expect(service.interpolate('{{/ab+/gi}}')).toBe('/ab+/gi');
      expect(service.interpolate('{{/ab+/gi.source}}')).toBe('ab+');
    });

    it('should call methods on regular expressions', () => {
      expect(service.interpolate('{{/ab+/i.test("ABBB")}}')).toBe('true');
      expect(service.interpolate('{{/ab+/i.test("cd")}}')).toBe('false');
    });

    it('should pass a regular expression to a string method', () => {
      expect(service.interpolate('{{"a-b-c".replace(/-/g, "_")}}')).toBe(
        'a_b_c'
      );
    });

    it('should expose regular expression flags and properties', () => {
      expect(service.interpolate('{{/a/g.flags}}')).toBe('g');
      expect(service.interpolate('{{/a/i.ignoreCase}}')).toBe('true');
      expect(service.interpolate('{{/a/g.global}}')).toBe('true');
    });

    it('should call methods on a regular expression from the context', () => {
      expect(
        service.interpolate('{{pattern.test(value)}}', {
          pattern: /ab+/i,
          value: 'ABBB',
        })
      ).toBe('true');
    });
  });

  describe('binary expressions', () => {
    it('should short-circuit && and ||', () => {
      let calls = 0;
      const fn = () => {
        calls++;
        return 'right';
      };

      expect(service.interpolate('{{false && fn()}}', { fn })).toBe('false');
      expect(service.interpolate('{{true || fn()}}', { fn })).toBe('true');
      expect(calls).toBe(0);

      expect(service.interpolate('{{true && fn()}}', { fn })).toBe('right');
      expect(service.interpolate('{{false || fn()}}', { fn })).toBe('right');
      expect(calls).toBe(2);
    });

    it('should compare null and undefined', () => {
      expect(service.interpolate('{{null == undefined}}')).toBe('true');
      expect(service.interpolate('{{null === undefined}}')).toBe('false');
    });

    it('should evaluate exponentiation with right associativity', () => {
      expect(service.interpolate('{{2 ** 3 ** 2}}')).toBe('512');
      expect(service.interpolate('{{2 * 3 ** 2}}')).toBe('18');
      expect(service.interpolate('{{(-2) ** 2}}')).toBe('4');
    });

    it('should nullish coalesce only null and undefined', () => {
      expect(service.interpolate('{{null ?? "fallback"}}')).toBe('fallback');
      expect(service.interpolate('{{undefined ?? "fallback"}}')).toBe(
        'fallback'
      );
      expect(service.interpolate('{{0 ?? "fallback"}}')).toBe('0');
      expect(service.interpolate('{{"" ?? "fallback"}}')).toBe('');
    });

    it('should short-circuit ??', () => {
      let calls = 0;
      const fn = () => {
        calls++;
        return 'right';
      };

      expect(service.interpolate('{{value ?? fn()}}', { value: 0, fn })).toBe(
        '0'
      );
      expect(calls).toBe(0);

      expect(
        service.interpolate('{{value ?? fn()}}', { value: null, fn })
      ).toBe('right');
      expect(calls).toBe(1);
    });

    it('should evaluate the in operator', () => {
      expect(
        service.interpolate("{{'name' in obj}}", { obj: { name: 'John' } })
      ).toBe('true');
      expect(service.interpolate("{{'missing' in obj}}", { obj: {} })).toBe(
        'false'
      );
    });

    it('should evaluate the instanceof operator', () => {
      class Person {}

      const person = new Person();

      expect(
        service.interpolate('{{person instanceof Person}}', { person, Person })
      ).toBe('true');
      expect(
        service.interpolate('{{person instanceof Date}}', { person, Date })
      ).toBe('false');
    });

    it('should return operands from && and ||', () => {
      expect(service.interpolate('{{0 || "fallback"}}')).toBe('fallback');
      expect(service.interpolate('{{"a" && "b"}}')).toBe('b');
      expect(service.interpolate('{{"" || 0}}')).toBe('0');
    });

    it('should treat false and NaN as non-nullish for ??', () => {
      expect(service.interpolate('{{value ?? "fallback"}}', { value: false })).toBe(
        'false'
      );
      expect(service.interpolate('{{value ?? "fallback"}}', { value: NaN })).toBe(
        'NaN'
      );
    });

    it('should compose ?? with the other logical operators when parenthesized', () => {
      expect(
        service.interpolate("{{(null ?? false) || 'fallback'}}")
      ).toBe('fallback');
      expect(
        service.interpolate("{{(false || null) ?? 'fallback'}}")
      ).toBe('fallback');
    });

    it('should evaluate inherited properties with in and subclasses with instanceof', () => {
      const prototype = { inherited: true };
      const instance: any = Object.create(prototype);

      class Animal {}
      class Dog extends Animal {}

      const dog = new Dog();

      expect(
        service.interpolate("{{'inherited' in instance}}", { instance })
      ).toBe('true');
      expect(
        service.interpolate('{{dog instanceof Animal}}', { dog, Animal })
      ).toBe('true');
    });
  });

  describe('conditional expressions', () => {
    it('should evaluate only the selected branch', () => {
      let calls = 0;
      const fn = () => {
        calls++;
        return 'called';
      };

      expect(
        service.interpolate("{{condition ? fn() : 'other'}}", {
          condition: true,
          fn,
        })
      ).toBe('called');
      expect(calls).toBe(1);

      expect(
        service.interpolate("{{condition ? fn() : 'other'}}", {
          condition: false,
          fn,
        })
      ).toBe('other');
      expect(calls).toBe(1);
    });

    it('should use truthiness for non-boolean conditions', () => {
      expect(
        service.interpolate("{{value ? 'yes' : 'no'}}", { value: 'x' })
      ).toBe('yes');
      expect(
        service.interpolate("{{value ? 'yes' : 'no'}}", { value: 0 })
      ).toBe('no');
      expect(
        service.interpolate("{{value ? 'yes' : 'no'}}", { value: '' })
      ).toBe('no');
    });

    it('should evaluate nested conditionals', () => {
      expect(
        service.interpolate("{{a ? (b ? 'both' : 'a') : 'none'}}", {
          a: true,
          b: false,
        })
      ).toBe('a');
    });

    it('should associate an unparenthesized conditional to the right', () => {
      expect(
        service.interpolate("{{a ? 'a' : b ? 'b' : 'c'}}", {
          a: false,
          b: false,
        })
      ).toBe('c');
    });
  });

  describe('prefix not', () => {
    it('should negate falsy values', () => {
      expect(service.interpolate('{{!""}}')).toBe('true');
      expect(service.interpolate('{{!0}}')).toBe('true');
      expect(service.interpolate('{{!name}}', { name: 'John' })).toBe('false');
    });
  });

  describe('unary expressions', () => {
    it('should coerce values with unary plus and minus', () => {
      expect(service.interpolate('{{-"5"}}')).toBe('-5');
      expect(service.interpolate('{{+"5"}}')).toBe('5');
    });
  });

  describe('typeof expressions', () => {
    it('should evaluate typeof primitive and call expressions', () => {
      expect(service.interpolate('{{typeof 1}}')).toBe('number');
      expect(service.interpolate('{{typeof true}}')).toBe('boolean');
      expect(service.interpolate('{{typeof fn()}}', { fn: () => 'x' })).toBe(
        'string'
      );
    });
  });

  describe('void expressions', () => {
    it('should evaluate the voided expression for side effects', () => {
      let calls = 0;
      const fn = () => {
        calls++;
        return 'ignored';
      };

      expect(service.interpolate('{{void fn()}}', { fn })).toBe('');
      expect(calls).toBe(1);
    });
  });

  describe('parenthesized expressions', () => {
    it('should evaluate a parenthesized property read', () => {
      expect(service.interpolate('{{(name)}}', { name: 'John' })).toBe('John');
      expect(
        service.interpolate('{{(user?.name)}}', { user: { name: 'John' } })
      ).toBe('John');
    });
  });

  describe('non-null assertions', () => {
    it('should pass falsy values through a non-null assertion', () => {
      expect(service.interpolate('{{prop!}}', { prop: 0 })).toBe('0');
      expect(service.interpolate('{{prop!}}', { prop: false })).toBe('false');
      expect(service.interpolate('{{prop!}}', { prop: '' })).toBe('');
    });

    it('should support non-null assertions on keyed reads and expressions', () => {
      expect(service.interpolate('{{arr![0]}}', { arr: ['x'] })).toBe('x');
      expect(service.interpolate('{{(1 + 2)!}}')).toBe('3');
    });
  });

  describe('pipes', () => {
    it('should include the pipe name when rejecting a pipe with arguments', () => {
      expect(() => service.interpolate('{{value | slice:0:2}}', { value: 'John' }))
        .toThrowError("Pipe 'slice' is not supported by ngx-interpolation.");
    });
  });

  describe('template literals', () => {
    it('should reject interpolation inside a template literal', () => {
      expect(() =>
        service.interpolate('{{ `Hi ${name}` }}', { name: 'John' })
      ).toThrowError('Template literals are not supported.');
    });

    it('should reject tagged template literals', () => {
      expect(() => service.interpolate('{{ tag`Hi` }}')).toThrowError(
        'Tagged template literals are not supported.'
      );
    });
  });

  describe('Angular 22 safe navigation semantics', () => {
    it('should produce undefined rather than null for a short-circuited chain', () => {
      let received: any = 'not called';
      const capture = (value: any) => {
        received = value;
        return value === undefined ? 'undefined' : String(value);
      };

      expect(
        service.interpolate('{{ capture(obj?.name) }}', { obj: null, capture })
      ).toBe('undefined');
      expect(received).toBeUndefined();
    });

    it('should expose undefined to typeof, equality and nullish coalescing', () => {
      expect(service.interpolate('{{ typeof obj?.name }}', { obj: null })).toBe(
        'undefined'
      );
      expect(
        service.interpolate('{{ obj?.name === undefined }}', { obj: null })
      ).toBe('true');
      expect(
        service.interpolate("{{ obj?.name ?? 'fallback' }}", { obj: null })
      ).toBe('fallback');
    });

    it('should support the $safeNavigationMigration helper', () => {
      const context = { obj: null };

      expect(
        service.interpolate(
          '{{ $safeNavigationMigration(obj?.name) === null }}',
          context
        )
      ).toBe('true');
      expect(
        service.interpolate(
          "{{ $safeNavigationMigration(obj?.name) ?? 'fallback' }}",
          context
        )
      ).toBe('fallback');
      expect(
        service.interpolate(
          '{{ $safeNavigationMigration(obj?.name) }}',
          context
        )
      ).toBe('');
    });

    it('should only guard the link that uses ?. and throw later', () => {
      expect(() =>
        service.interpolate('{{ obj?.missing.next }}', { obj: {} })
      ).toThrowError(TypeError);
      expect(() =>
        service.interpolate("{{ obj?.['missing'].next }}", { obj: {} })
      ).toThrowError(TypeError);
    });

    it('should break the optional chain when the expression is parenthesized', () => {
      expect(() =>
        service.interpolate('{{ (obj?.name).length }}', { obj: null })
      ).toThrowError(TypeError);
    });

    it('should throw when an optional receiver exists but its method is missing', () => {
      expect(() => service.interpolate('{{ obj?.missing() }}', { obj: {} }))
        .toThrowError('_ctx.missing is not a function');
    });

    it('should evaluate an empty expression as undefined', () => {
      const visitor = new NgxInterpolationVisitor();
      const empty = new EmptyExpr(
        new ParseSpan(0, 0),
        new AbsoluteSourceSpan(0, 0)
      );

      expect(visitor.visit(empty)).toBeUndefined();
    });
  });

  describe('Angular 22 assignment and update expressions', () => {
    it('should reject assignments outside an arrow function', () => {
      let thrown: any;

      try {
        service.interpolate('{{ count = 1 }}', { count: 0 });
      } catch (errors) {
        thrown = errors;
      }

      expect(Array.isArray(thrown)).toBe(true);
      expect(thrown[0].msg).toContain('Bindings cannot contain assignments');
    });

    it('should update a surrounding context property with postfix and prefix operators', () => {
      const context: any = { count: 1 };

      expect(service.interpolate('{{ (() => count++)() }}', context)).toBe('1');
      expect(context.count).toBe(2);

      expect(service.interpolate('{{ (() => ++count)() }}', context)).toBe('3');
      expect(context.count).toBe(3);

      // Postfix returns the original value, prefix returns the new one.
      expect(service.interpolate('{{ (() => count--)() }}', context)).toBe('3');
      expect(context.count).toBe(2);
      expect(service.interpolate('{{ (() => --count)() }}', context)).toBe('1');
    });

    it('should support every compound assignment operator', () => {
      const context: any = { count: 10 };

      expect(service.interpolate('{{ (() => count += 5)() }}', context)).toBe(
        '15'
      );
      expect(service.interpolate('{{ (() => count -= 3)() }}', context)).toBe(
        '12'
      );
      expect(service.interpolate('{{ (() => count *= 2)() }}', context)).toBe(
        '24'
      );
      expect(service.interpolate('{{ (() => count /= 4)() }}', context)).toBe(
        '6'
      );
      expect(service.interpolate('{{ (() => count %= 4)() }}', context)).toBe(
        '2'
      );
      expect(service.interpolate('{{ (() => count **= 3)() }}', context)).toBe(
        '8'
      );
    });

    it('should support simple assignment and return the assigned value', () => {
      const context: any = { count: 0 };

      expect(service.interpolate('{{ (() => count = 42)() }}', context)).toBe(
        '42'
      );
      expect(context.count).toBe(42);

      expect(
        service.interpolate('{{ (() => missing = "created")() }}', context)
      ).toBe('created');
      expect(context.missing).toBe('created');
    });

    it('should short-circuit logical assignments without evaluating the right side', () => {
      let calls = 0;
      const rhs = () => {
        calls++;
        return 5;
      };

      const context: any = { count: 1, rhs };

      expect(service.interpolate('{{ (() => count ||= rhs())() }}', context)).toBe(
        '1'
      );
      expect(calls).toBe(0);

      expect(service.interpolate('{{ (() => count &&= rhs())() }}', context)).toBe(
        '5'
      );
      expect(calls).toBe(1);

      context.count = 0;
      expect(service.interpolate('{{ (() => count &&= rhs())() }}', context)).toBe(
        '0'
      );
      expect(calls).toBe(1);

      context.count = null;
      expect(service.interpolate('{{ (() => count ??= rhs())() }}', context)).toBe(
        '5'
      );
      expect(calls).toBe(2);
      expect(context.count).toBe(5);
    });

    it('should keep parameter assignments local to the arrow function', () => {
      const context: any = { value: 1 };

      expect(
        service.interpolate('{{ ((value) => value = 5)(2) }}', context)
      ).toBe('5');
      expect(context.value).toBe(1);

      expect(
        service.interpolate('{{ ((value) => ++value)(2) }}', context)
      ).toBe('3');
      expect(context.value).toBe(1);
    });

    it('should update object properties and keyed values', () => {
      const state = { value: 1 };

      expect(
        service.interpolate('{{ (() => state.value += 2)() }}', { state })
      ).toBe('3');
      expect(state.value).toBe(3);

      expect(
        service.interpolate('{{ (() => state["value"]++)() }}', { state })
      ).toBe('3');
      expect(state.value).toBe(4);

      expect(
        service.interpolate('{{ (() => ++state["value"])() }}', { state })
      ).toBe('5');
      expect(state.value).toBe(5);
    });

    it('should evaluate an assignment receiver and key exactly once', () => {
      let receiverCalls = 0;
      let keyCalls = 0;
      const state = { value: 0 };
      const context = {
        getState: () => {
          receiverCalls++;
          return state;
        },
        getKey: () => {
          keyCalls++;
          return 'value';
        },
      };

      expect(
        service.interpolate('{{ (() => getState()[getKey()] = 7)() }}', context)
      ).toBe('7');
      expect(receiverCalls).toBe(1);
      expect(keyCalls).toBe(1);
      expect(state.value).toBe(7);
    });

    it('should coerce strings during an update, like JavaScript', () => {
      const context: any = { text: '1' };

      expect(service.interpolate('{{ (() => text++)() }}', context)).toBe('1');
      expect(typeof context.text).toBe('number');
      expect(context.text).toBe(2);
      expect(
        service.interpolate('{{ typeof (() => text++)() }}', context)
      ).toBe('number');
    });

    it('should support assignments through this', () => {
      const context: any = { count: 1 };

      expect(
        service.interpolate('{{ (() => this.count++)() }}', context)
      ).toBe('1');
      expect(context.count).toBe(2);
    });
  });

  describe('interpolation delimiters', () => {
    it('should interpolate adjacent expressions', () => {
      expect(service.interpolate('{{a}}{{b}}', { a: 'A', b: 'B' })).toBe('AB');
    });

    it('should ignore interpolation markers inside string literals', () => {
      expect(service.interpolate("{{'{{'}}")).toBe('{{');
      expect(service.interpolate("{{'}}'}}")).toBe('}}');
    });

    it('should interpolate multiple expressions with custom delimiters', () => {
      expect(
        service.interpolate('%a% and %b%', { a: 'A', b: 'B' }, {
          start: '%',
          end: '%',
        })
      ).toBe('A and B');
    });

    it('should leave an unclosed interpolation untouched', () => {
      expect(service.interpolate('Hello {{name', { name: 'John' })).toBe(
        'Hello {{name'
      );
    });

    it('should ignore whitespace inside the delimiters', () => {
      expect(service.interpolate('{{ 100 }}')).toBe('100');
    });

    it('should support Angular 21 expressions with custom delimiters', () => {
      expect(
        service.interpolate(
          '[[ [1, ...items] ]]',
          { items: [2, 3] },
          { start: '[[', end: ']]' }
        )
      ).toBe('1,2,3');
    });

    it('should support multi-character and multiline custom delimiters', () => {
      const config = { start: '@@', end: '@@' };

      expect(
        service.interpolate('@@name@@', { name: 'John' }, config)
      ).toBe('John');
      expect(
        service.interpolate('@@\nname\n@@', { name: 'John' }, config)
      ).toBe('John');
    });

    it('should preserve escaped quotes in custom expressions', () => {
      expect(
        service.interpolate("%'it\\'s'%", {}, { start: '%', end: '%' })
      ).toBe("it's");
    });

    it('should return plain text untouched with custom delimiters', () => {
      expect(
        service.interpolate('no interpolation here', {}, { start: '%', end: '%' })
      ).toBe('no interpolation here');
    });

    it('should ignore delimiters inside quoted strings', () => {
      expect(
        service.interpolate("%'100%'%", {}, { start: '%', end: '%' })
      ).toBe('100%');
    });

    it('should leave an unclosed custom interpolation untouched', () => {
      expect(
        service.interpolate('%name', { name: 'John' }, { start: '%', end: '%' })
      ).toBe('%name');
    });

    it('should reject a blank custom interpolation', () => {
      let thrown: any;

      try {
        service.interpolate('%%', {}, { start: '%', end: '%' });
      } catch (errors) {
        thrown = errors;
      }

      expect(Array.isArray(thrown)).toBe(true);
      expect(thrown[0].msg).toContain('Blank expressions are not allowed');
    });

    it('should reject empty custom delimiters', () => {
      expect(() =>
        service.interpolate('text', {}, { start: '', end: '' })
      ).toThrowError('Interpolation delimiters must be non-empty strings.');
    });

    it('should collect every custom expression error', () => {
      let thrown: any;

      try {
        service.interpolate('%1 +% and %2 +%', {}, { start: '%', end: '%' });
      } catch (errors) {
        thrown = errors;
      }

      expect(Array.isArray(thrown)).toBe(true);
      expect(thrown.length).toBe(2);
    });

    it('should report the source line for a failing custom expression', () => {
      let thrown: any;

      try {
        service.interpolate('first line\n%1 +%', {}, { start: '%', end: '%' });
      } catch (errors) {
        thrown = errors;
      }

      expect(Array.isArray(thrown)).toBe(true);
      expect(thrown[0].span.start.line).toBe(1);
    });

    it('should reject pipes in custom expressions', () => {
      expect(() =>
        service.interpolate(
          '%value | uppercase%',
          { value: 'john' },
          { start: '%', end: '%' }
        )
      ).toThrowError("Pipe 'uppercase' is not supported by ngx-interpolation.");
    });
  });
});
