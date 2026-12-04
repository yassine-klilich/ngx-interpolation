import { TestBed } from '@angular/core/testing';
import {
  AbsoluteSourceSpan,
  Chain,
  DEFAULT_INTERPOLATION_CONFIG,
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
    expect(
      service.interpolate("{{prop5?.prop6?.['prop7'].prop8}}", context)
    ).toBe('');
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

	it('should return an empty string when a safe call targets a missing method', () => {
		expect(service.interpolate('{{obj?.missing()}}', { obj: {} })).toBe('');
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
			null,
			DEFAULT_INTERPOLATION_CONFIG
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

  describe('interpolation delimiters', () => {
    it('should interpolate adjacent expressions', () => {
      expect(service.interpolate('{{a}}{{b}}', { a: 'A', b: 'B' })).toBe('AB');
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
  });
});
