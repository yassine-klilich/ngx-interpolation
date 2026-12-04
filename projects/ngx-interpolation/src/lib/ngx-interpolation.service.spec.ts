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
});
