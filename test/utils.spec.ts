// @ts-nocheck
import * as utils from '../src/utils.js';
import {expect} from 'chai';

describe('utils', () => {
  describe('makeURLInterpolator', () => {
    it('Interpolates values into a prepared template', () => {
      const template = utils.makeURLInterpolator('/some/url/{foo}/{baz}?ok=1');

      expect(template({foo: 1, baz: 2})).to.equal('/some/url/1/2?ok=1');

      expect(template({foo: '', baz: ''})).to.equal('/some/url//?ok=1');

      expect(template({foo: 0, baz: 't'})).to.equal('/some/url/0/t?ok=1');

      expect(
        // Test encoding:
        template({foo: 'FOO', baz: '__::baz::__'})
      ).to.equal('/some/url/FOO/__%3A%3Abaz%3A%3A__?ok=1');
    });
  });

  describe('extractUrlParams', () => {
    it('works with multiple params', () => {
      expect(
        utils.extractUrlParams(
          'accounts/{accountId}/external_accounts/{externalAccountId}'
        )
      ).to.deep.equal(['accountId', 'externalAccountId']);
    });
  });

  describe('queryStringifyRequestData', () => {
    it('Handles basic types', () => {
      expect(
        utils.queryStringifyRequestData({
          a: 1,
          b: 'foo',
        })
      ).to.equal('a=1&b=foo');
    });

    it('Handles Dates', () => {
      expect(
        utils.queryStringifyRequestData({
          date: new Date('2009-02-13T23:31:30Z'),
          created: {
            gte: new Date('2009-02-13T23:31:30Z'),
            lt: new Date('2044-05-01T01:28:21Z'),
          },
        })
      ).to.equal(
        [
          'date=1234567890',
          'created[gte]=1234567890',
          'created[lt]=2345678901',
        ].join('&')
      );
    });

    it('Handles deeply nested object', () => {
      expect(
        utils.queryStringifyRequestData({
          a: {
            b: {
              c: {
                d: 2,
              },
            },
          },
        })
      ).to.equal('a[b][c][d]=2');
    });

    it('Handles arrays of objects', () => {
      expect(
        utils.queryStringifyRequestData({
          a: [{b: 'c'}, {b: 'd'}],
        })
      ).to.equal('a[0][b]=c&a[1][b]=d');
    });

    it('Handles indexed arrays', () => {
      expect(
        utils.queryStringifyRequestData({
          a: {
            0: {b: 'c'},
            1: {b: 'd'},
          },
        })
      ).to.equal('a[0][b]=c&a[1][b]=d');
    });

    it('Creates a string from an object, handling shallow nested objects', () => {
      expect(
        utils.queryStringifyRequestData({
          test: 1,
          foo: 'baz',
          somethingElse: '::""%&',
          nested: {
            1: 2,
            'a n o t h e r': null,
          },
        })
      ).to.equal(
        [
          'test=1',
          'foo=baz',
          'somethingElse=%3A%3A%22%22%25%26',
          'nested[1]=2',
          'nested[a%20n%20o%20t%20h%20e%20r]=',
        ].join('&')
      );
    });

    it('Handles v2 arrays', () => {
      expect(
        utils.queryStringifyRequestData(
          {
            include: ['a', 'b'],
          },
          'v2'
        )
      ).to.equal('include[0]=a&include[1]=b');
    });

    // Additional comprehensive tests for edge cases
    it('Handles empty object', () => {
      expect(utils.queryStringifyRequestData({})).to.equal('');
    });

    it('Handles empty string value', () => {
      expect(utils.queryStringifyRequestData({a: ''})).to.equal('a=');
    });

    it('Handles boolean values', () => {
      expect(
        utils.queryStringifyRequestData({
          t: true,
          f: false,
        })
      ).to.equal('t=true&f=false');
    });

    it('Handles zero and negative numbers', () => {
      expect(
        utils.queryStringifyRequestData({
          zero: 0,
          negative: -42,
          float: 3.14,
        })
      ).to.equal('zero=0&negative=-42&float=3.14');
    });

    it('Handles undefined values by omitting them', () => {
      expect(
        utils.queryStringifyRequestData({
          a: 1,
          b: undefined,
          c: 3,
        })
      ).to.equal('a=1&c=3');
    });

    it('Handles null values as empty string', () => {
      expect(
        utils.queryStringifyRequestData({
          a: null,
        })
      ).to.equal('a=');
    });

    it('Handles arrays of primitives', () => {
      expect(
        utils.queryStringifyRequestData({
          arr: [1, 2, 3],
        })
      ).to.equal('arr[0]=1&arr[1]=2&arr[2]=3');
    });

    it('Handles empty arrays', () => {
      expect(
        utils.queryStringifyRequestData({
          arr: [],
        })
      ).to.equal('');
    });

    it('Handles arrays with mixed types', () => {
      expect(
        utils.queryStringifyRequestData({
          arr: ['a', 1, true],
        })
      ).to.equal('arr[0]=a&arr[1]=1&arr[2]=true');
    });

    it('Handles special characters in values', () => {
      expect(
        utils.queryStringifyRequestData({
          special: '!@#$%^&*()+=',
        })
      ).to.equal('special=%21%40%23%24%25%5E%26%2A%28%29%2B%3D');
    });

    it('Handles unicode characters', () => {
      expect(
        utils.queryStringifyRequestData({
          emoji: '\u{1F600}',
          chinese: '\u4E2D\u6587',
        })
      ).to.equal('emoji=%F0%9F%98%80&chinese=%E4%B8%AD%E6%96%87');
    });

    it('Handles keys with special characters', () => {
      expect(
        utils.queryStringifyRequestData({
          'key with spaces': 'value',
        })
      ).to.equal('key%20with%20spaces=value');
    });

    it('Handles nested arrays of objects', () => {
      expect(
        utils.queryStringifyRequestData({
          items: [
            {name: 'a', qty: 1},
            {name: 'b', qty: 2},
          ],
        })
      ).to.equal(
        'items[0][name]=a&items[0][qty]=1&items[1][name]=b&items[1][qty]=2'
      );
    });

    it('Handles deeply nested arrays', () => {
      expect(
        utils.queryStringifyRequestData({
          a: {
            b: [{c: 1}, {c: 2}],
          },
        })
      ).to.equal('a[b][0][c]=1&a[b][1][c]=2');
    });

    it('Handles Date at midnight UTC', () => {
      expect(
        utils.queryStringifyRequestData({
          date: new Date('2000-01-01T00:00:00Z'),
        })
      ).to.equal('date=946684800');
    });

    it('Handles nested empty objects', () => {
      expect(
        utils.queryStringifyRequestData({
          a: {},
        })
      ).to.equal('');
    });

    it('Handles mixed nested structures', () => {
      expect(
        utils.queryStringifyRequestData({
          user: {
            name: 'John',
            emails: ['a@b.com', 'c@d.com'],
            address: {
              city: 'NYC',
            },
          },
        })
      ).to.equal(
        'user[name]=John&user[emails][0]=a%40b.com&user[emails][1]=c%40d.com&user[address][city]=NYC'
      );
    });

    it('Handles sparse arrays by including indices', () => {
      const sparseArray: (number | undefined)[] = [];
      sparseArray[0] = 1;
      sparseArray[2] = 3;
      expect(
        utils.queryStringifyRequestData({
          arr: sparseArray,
        })
      ).to.equal('arr[0]=1&arr[2]=3');
    });

    it('Handles objects with numeric string keys', () => {
      expect(
        utils.queryStringifyRequestData({
          obj: {
            '0': 'zero',
            '1': 'one',
          },
        })
      ).to.equal('obj[0]=zero&obj[1]=one');
    });

    it('Preserves order of object keys', () => {
      expect(
        utils.queryStringifyRequestData({
          z: 1,
          a: 2,
          m: 3,
        })
      ).to.equal('z=1&a=2&m=3');
    });

    it('Handles URL-like values', () => {
      expect(
        utils.queryStringifyRequestData({
          url: 'https://example.com/path?query=1',
        })
      ).to.equal('url=https%3A%2F%2Fexample.com%2Fpath%3Fquery%3D1');
    });

    it('Handles newlines and tabs in values', () => {
      expect(
        utils.queryStringifyRequestData({
          text: 'line1\nline2\ttab',
        })
      ).to.equal('text=line1%0Aline2%09tab');
    });

    // Additional edge cases from qs library patterns
    it('Handles currency symbols and extended unicode', () => {
      expect(
        utils.queryStringifyRequestData({
          euro: '€',
          hebrew: 'א',
          surrogate: '𐐷',
        })
      ).to.equal('euro=%E2%82%AC&hebrew=%D7%90&surrogate=%F0%90%90%B7');
    });

    // This is important behavior to enforce since this is how users can
    // unset emptyable fields. Client-side they are set to `null`, and
    // we send them to the server as empty strings. The server will then
    // unset that field.
    it('Handles nested null values', () => {
      expect(
        utils.queryStringifyRequestData({
          a: {
            b: null,
            c: 'value',
          },
        })
      ).to.equal('a[b]=&a[c]=value');
    });

    it('Handles nested undefined values by omitting them', () => {
      expect(
        utils.queryStringifyRequestData({
          a: {
            b: undefined,
            c: 'value',
          },
        })
      ).to.equal('a[c]=value');
    });

    it('Handles arrays with null elements', () => {
      expect(
        utils.queryStringifyRequestData({
          arr: [1, null, 3],
        })
      ).to.equal('arr[0]=1&arr[1]=&arr[2]=3');
    });

    it('Handles arrays with undefined elements by omitting them', () => {
      expect(
        utils.queryStringifyRequestData({
          arr: [1, undefined, 3],
        })
      ).to.equal('arr[0]=1&arr[2]=3');
    });

    it('Handles very large numbers', () => {
      expect(
        utils.queryStringifyRequestData({
          big: Number.MAX_SAFE_INTEGER,
          scientific: 1e10,
        })
      ).to.equal('big=9007199254740991&scientific=10000000000');
    });

    it('Handles keys with brackets', () => {
      expect(
        utils.queryStringifyRequestData({
          'a[b]': 'c',
        })
      ).to.equal('a[b]=c');
    });

    it('Handles keys with equals signs', () => {
      expect(
        utils.queryStringifyRequestData({
          'a=b': 'c',
        })
      ).to.equal('a%3Db=c');
    });

    it('Handles keys with ampersands', () => {
      expect(
        utils.queryStringifyRequestData({
          'a&b': 'c',
        })
      ).to.equal('a%26b=c');
    });

    it('Handles values with equals signs', () => {
      expect(
        utils.queryStringifyRequestData({
          a: 'b=c',
        })
      ).to.equal('a=b%3Dc');
    });

    it('Handles values with ampersands', () => {
      expect(
        utils.queryStringifyRequestData({
          a: 'b&c',
        })
      ).to.equal('a=b%26c');
    });

    it('Handles empty string keys', () => {
      expect(
        utils.queryStringifyRequestData({
          '': 'value',
        })
      ).to.equal('=value');
    });

    it('Handles multiple levels of empty objects', () => {
      expect(
        utils.queryStringifyRequestData({
          a: {b: {}},
        })
      ).to.equal('');
    });

    it('Handles arrays containing empty objects', () => {
      expect(
        utils.queryStringifyRequestData({
          arr: [{}, {a: 1}],
        })
      ).to.equal('arr[1][a]=1');
    });

    it('Handles arrays containing empty arrays', () => {
      expect(
        utils.queryStringifyRequestData({
          arr: [[], [1, 2]],
        })
      ).to.equal('arr[1][0]=1&arr[1][1]=2');
    });

    it('Handles dates before Unix epoch (negative timestamps)', () => {
      expect(
        utils.queryStringifyRequestData({
          date: new Date('1960-01-01T00:00:00Z'),
        })
      ).to.equal('date=-315619200');
    });

    it('Handles single element arrays', () => {
      expect(
        utils.queryStringifyRequestData({
          arr: ['only'],
        })
      ).to.equal('arr[0]=only');
    });

    it('Handles only own properties, not inherited ones', () => {
      const parent = {inherited: 'should not appear'};
      const child = Object.create(parent);
      child.own = 'should appear';
      expect(utils.queryStringifyRequestData(child)).to.equal(
        'own=should%20appear'
      );
    });

    it('Handles plus signs in values', () => {
      expect(
        utils.queryStringifyRequestData({
          a: 'b+c',
        })
      ).to.equal('a=b%2Bc');
    });

    it('Handles tilde characters (should not encode)', () => {
      expect(
        utils.queryStringifyRequestData({
          a: '~test~',
        })
      ).to.equal('a=~test~');
    });

    it('Handles very deeply nested structures (6+ levels)', () => {
      expect(
        utils.queryStringifyRequestData({
          a: {b: {c: {d: {e: {f: 'deep'}}}}},
        })
      ).to.equal('a[b][c][d][e][f]=deep');
    });

    it('Handles arrays at different nesting depths', () => {
      expect(
        utils.queryStringifyRequestData({
          a: {
            shallow: ['x'],
            deep: {
              arr: ['y', 'z'],
            },
          },
        })
      ).to.equal('a[shallow][0]=x&a[deep][arr][0]=y&a[deep][arr][1]=z');
    });

    it('Handles carriage returns', () => {
      expect(
        utils.queryStringifyRequestData({
          text: 'line1\r\nline2',
        })
      ).to.equal('text=line1%0D%0Aline2');
    });

    it('Handles backslashes', () => {
      expect(
        utils.queryStringifyRequestData({
          path: 'C:\\Users\\test',
        })
      ).to.equal('path=C%3A%5CUsers%5Ctest');
    });

    it('Handles quotes in values', () => {
      expect(
        utils.queryStringifyRequestData({
          single: "it's",
          double: 'say "hello"',
        })
      ).to.equal('single=it%27s&double=say%20%22hello%22');
    });

    it('Handles mixed array with all falsy values', () => {
      expect(
        utils.queryStringifyRequestData({
          arr: [0, false, '', null],
        })
      ).to.equal('arr[0]=0&arr[1]=false&arr[2]=&arr[3]=');
    });

    it('Handles object with all undefined values', () => {
      expect(
        utils.queryStringifyRequestData({
          a: undefined,
          b: undefined,
        })
      ).to.equal('');
    });

    it('Handles realistic Stripe metadata pattern', () => {
      expect(
        utils.queryStringifyRequestData({
          metadata: {
            order_id: '12345',
            customer_email: 'test@example.com',
          },
        })
      ).to.equal(
        'metadata[order_id]=12345&metadata[customer_email]=test%40example.com'
      );
    });

    it('Handles realistic Stripe expand pattern', () => {
      expect(
        utils.queryStringifyRequestData({
          expand: ['customer', 'invoice.subscription'],
        })
      ).to.equal('expand[0]=customer&expand[1]=invoice.subscription');
    });

    it('Handles realistic Stripe line_items pattern', () => {
      expect(
        utils.queryStringifyRequestData({
          line_items: [
            {price: 'price_123', quantity: 2},
            {price: 'price_456', quantity: 1},
          ],
        })
      ).to.equal(
        'line_items[0][price]=price_123&line_items[0][quantity]=2&line_items[1][price]=price_456&line_items[1][quantity]=1'
      );
    });

    it('Handles realistic Stripe date filter pattern', () => {
      expect(
        utils.queryStringifyRequestData({
          created: {
            gte: 1609459200,
            lte: 1640995199,
          },
          limit: 100,
        })
      ).to.equal('created[gte]=1609459200&created[lte]=1640995199&limit=100');
    });

    it('Handles percent signs in values', () => {
      expect(
        utils.queryStringifyRequestData({
          discount: '20%',
        })
      ).to.equal('discount=20%25');
    });

    it('Handles hash/pound signs in values', () => {
      expect(
        utils.queryStringifyRequestData({
          color: '#ffffff',
        })
      ).to.equal('color=%23ffffff');
    });

    it('Handles at signs in values', () => {
      expect(
        utils.queryStringifyRequestData({
          email: 'test@test.com',
        })
      ).to.equal('email=test%40test.com');
    });

    it('Handles colons in values', () => {
      expect(
        utils.queryStringifyRequestData({
          time: '12:30:00',
        })
      ).to.equal('time=12%3A30%3A00');
    });

    it('Handles semicolons in values', () => {
      expect(
        utils.queryStringifyRequestData({
          list: 'a;b;c',
        })
      ).to.equal('list=a%3Bb%3Bc');
    });

    it('Handles nested arrays at top level', () => {
      expect(
        utils.queryStringifyRequestData({
          matrix: [
            [1, 2],
            [3, 4],
          ],
        })
      ).to.equal('matrix[0][0]=1&matrix[0][1]=2&matrix[1][0]=3&matrix[1][1]=4');
    });

    it('Handles Date objects with milliseconds precision', () => {
      // 1234567890123 ms = 1234567890 seconds (floor)
      expect(
        utils.queryStringifyRequestData({
          date: new Date(1234567890123),
        })
      ).to.equal('date=1234567890');
    });

    // Client-side, it is possible to set a field to `NaN` by accident.
    // E.g. `value = undefined / 100`. When we convert this to a string,
    // the user will get a clear error from the server:
    // {
    //   "error": {
    //     "message": "Invalid decimal: NaN",
    //     "param": "percent_off",
    //     ...
    //   }
    // }
    // In the future, we may decide to throw an error instead of converting
    // to string.
    it('Handles NaN by converting to string', () => {
      expect(
        utils.queryStringifyRequestData({
          value: NaN,
        })
      ).to.equal('value=NaN');
    });

    // Client-side, it is possible to set a field to `Infinity` by accident.
    // E.g. `value = 1 / 0`. When we convert this to a string,
    // the user will get a clear error from the server:
    // {
    //   "error": {
    //     "message": "Invalid decimal: Infinity",
    //     "param": "value",
    //     ...
    //   }
    // }
    // In the future, we may decide to throw an error instead of converting
    // to string.
    it('Handles Infinity by converting to string', () => {
      expect(
        utils.queryStringifyRequestData({
          value: Infinity,
          neg: -Infinity,
        })
      ).to.equal('value=Infinity&neg=-Infinity');
    });
  });

  describe('removeNullish', () => {
    it('removes empty properties and leaves non-empty ones', () => {
      expect(
        utils.removeNullish({
          cat: 3,
          dog: false,
          rabbit: undefined,
          pointer: null,
        })
      ).to.eql({
        cat: 3,
        dog: false,
      });
    });

    it('throws an error if not given an object', () => {
      expect(() => {
        utils.removeNullish('potato');
      }).to.throw();
    });
  });

  describe('flattenAndStringify', () => {
    it('Stringifies primitive types', () => {
      expect(
        utils.flattenAndStringify({
          a: 1,
          b: 'foo',
          c: true,
          d: null,
        })
      ).to.eql({a: '1', b: 'foo', c: 'true', d: 'null'});
    });

    it('Flattens nested values', () => {
      expect(
        utils.flattenAndStringify({
          x: {
            a: 1,
            b: 'foo',
          },
        })
      ).to.eql({'x[a]': '1', 'x[b]': 'foo'});
    });

    it('Does not flatten File objects', () => {
      expect(
        utils.flattenAndStringify({
          file: {
            data: 'foo',
          },
          x: {
            a: 1,
          },
        })
      ).to.eql({file: {data: 'foo'}, 'x[a]': '1'});
    });

    it('Does not flatten Buffer objects', () => {
      const buf = Buffer.from('Hi!');
      const flattened = utils.flattenAndStringify({
        buf,
        x: {
          a: 1,
        },
      });
      expect(flattened).to.have.property('buf');
      expect(flattened.buf).to.deep.equal(buf);
      expect(flattened).to.have.property('x[a]');
      expect(flattened['x[a]']).to.equal('1');
    });
  });

  describe('validateInteger', () => {
    it("Returns the given value if it's a valid integer", () => {
      const cases = [1, 0x123, 1e3, Number.MAX_SAFE_INTEGER];

      cases.forEach((int) => {
        expect(utils.validateInteger('magicNumber', int)).to.equal(int);
      });
    });

    it('Throws an error if the value is not an integer', () => {
      const cases = ['foo', 1.2, Number.POSITIVE_INFINITY];

      cases.forEach((val) => {
        expect(() => {
          utils.validateInteger('magicNumber', val);
        }).to.throw();
      });
    });

    it('Returns a default value if n is not provided', () => {
      const expected = 1000;
      [null, undefined].forEach((t) => {
        expect(utils.validateInteger('magicNumber', t, expected)).to.equal(
          expected
        );
      });
    });

    it('Throws if neither value nor default is set', () => {
      expect(() => {
        utils.validateInteger('magicNumber');
      }).to.throw();
    });
  });

  describe('isOptionsHash', () => {
    it('returns true for objects with known option keys', () => {
      expect(utils.isOptionsHash({apiKey: 'sk_test_123'})).to.equal(true);
      expect(utils.isOptionsHash({idempotencyKey: 'abc'})).to.equal(true);
      expect(utils.isOptionsHash({stripeAccount: 'acct_123'})).to.equal(true);
      expect(utils.isOptionsHash({apiVersion: '2024-01-01'})).to.equal(true);
      expect(utils.isOptionsHash({maxNetworkRetries: 3})).to.equal(true);
      expect(utils.isOptionsHash({timeout: 5000})).to.equal(true);
      expect(utils.isOptionsHash({streaming: true})).to.equal(true);
      expect(utils.isOptionsHash({stripeContext: 'ctx'})).to.equal(true);
      expect(utils.isOptionsHash({headers: {}})).to.equal(true);
      expect(utils.isOptionsHash({additionalHeaders: {}})).to.equal(true);
    });

    it('returns true when object has multiple option keys', () => {
      expect(
        utils.isOptionsHash({apiKey: 'sk_test_123', timeout: 5000})
      ).to.equal(true);
    });

    it('returns false for objects without any known option keys', () => {
      expect(utils.isOptionsHash({amount: 100, currency: 'usd'})).to.equal(
        false
      );
    });

    it('returns falsy for null', () => {
      expect(utils.isOptionsHash(null)).to.not.be.ok;
    });

    it('returns falsy for undefined', () => {
      expect(utils.isOptionsHash(undefined)).to.not.be.ok;
    });

    it('returns falsy for primitive types', () => {
      expect(utils.isOptionsHash('apiKey')).to.not.be.ok;
      expect(utils.isOptionsHash(42)).to.not.be.ok;
      expect(utils.isOptionsHash(true)).to.not.be.ok;
    });

    it('returns false for empty object', () => {
      expect(utils.isOptionsHash({})).to.equal(false);
    });

    it('ignores inherited properties', () => {
      const parent = {apiKey: 'sk_test_123'};
      const child = Object.create(parent);
      // hasOwnProperty check means inherited props don't count
      expect(utils.isOptionsHash(child)).to.equal(false);
    });

    it('detects authenticator option key', () => {
      expect(utils.isOptionsHash({authenticator: () => {}})).to.equal(true);
    });
  });

  describe('validateApiBase', () => {
    it('returns true for valid base addresses', () => {
      expect(utils.validateApiBase('api')).to.equal(true);
      expect(utils.validateApiBase('files')).to.equal(true);
      expect(utils.validateApiBase('connect')).to.equal(true);
      expect(utils.validateApiBase('meter_events')).to.equal(true);
    });

    it('returns false for unknown string values', () => {
      expect(utils.validateApiBase('unknown')).to.equal(false);
      expect(utils.validateApiBase('https://api.stripe.com')).to.equal(false);
      expect(utils.validateApiBase('')).to.equal(false);
    });

    it('throws an error for non-string types', () => {
      expect(() => utils.validateApiBase(123)).to.throw(
        'API base must be a string'
      );
      expect(() => utils.validateApiBase(null)).to.throw(
        'API base must be a string'
      );
      expect(() => utils.validateApiBase(undefined)).to.throw(
        'API base must be a string'
      );
      expect(() => utils.validateApiBase({})).to.throw(
        'API base must be a string'
      );
      expect(() => utils.validateApiBase(true)).to.throw(
        'API base must be a string'
      );
    });
  });

  describe('processOptions', () => {
    it('returns defaults when called with undefined', () => {
      const result = utils.processOptions(undefined);
      expect(result).to.eql({
        authenticator: null,
        headers: {},
        settings: {},
        streaming: false,
        apiBase: null,
      });
    });

    it('returns defaults when called with empty object', () => {
      const result = utils.processOptions({});
      expect(result).to.eql({
        authenticator: null,
        headers: {},
        settings: {},
        streaming: false,
        apiBase: null,
      });
    });

    it('sets authenticator from apiKey', () => {
      const result = utils.processOptions({apiKey: 'sk_test_abc'});
      expect(result.authenticator).to.be.a('function');
      expect(result.authenticator._apiKey).to.equal('sk_test_abc');
    });

    it('sets Idempotency-Key header', () => {
      const result = utils.processOptions({idempotencyKey: 'idem_123'});
      expect(result.headers['Idempotency-Key']).to.equal('idem_123');
    });

    it('sets Stripe-Account header', () => {
      const result = utils.processOptions({stripeAccount: 'acct_123'});
      expect(result.headers['Stripe-Account']).to.equal('acct_123');
    });

    it('sets Stripe-Context header', () => {
      const result = utils.processOptions({stripeContext: 'ctx_123'});
      expect(result.headers['Stripe-Context']).to.equal('ctx_123');
    });

    it('throws when both stripeAccount and stripeContext are provided', () => {
      expect(() => {
        utils.processOptions({
          stripeAccount: 'acct_123',
          stripeContext: 'ctx_123',
        });
      }).to.throw("Can't specify both stripeAccount and stripeContext.");
    });

    it('sets Stripe-Version header from apiVersion', () => {
      const result = utils.processOptions({apiVersion: '2024-01-01'});
      expect(result.headers['Stripe-Version']).to.equal('2024-01-01');
    });

    it('sets maxNetworkRetries in settings', () => {
      const result = utils.processOptions({maxNetworkRetries: 5});
      expect(result.settings.maxNetworkRetries).to.equal(5);
    });

    it('ignores non-integer maxNetworkRetries', () => {
      const result = utils.processOptions({maxNetworkRetries: 2.5});
      expect(result.settings.maxNetworkRetries).to.be.undefined;
    });

    it('sets timeout in settings', () => {
      const result = utils.processOptions({timeout: 30000});
      expect(result.settings.timeout).to.equal(30000);
    });

    it('ignores non-integer timeout', () => {
      const result = utils.processOptions({timeout: 1.5});
      expect(result.settings.timeout).to.be.undefined;
    });

    it('accepts a custom authenticator function', () => {
      const auth = async (request) => {
        request.headers.Authorization = 'Custom token';
      };
      const result = utils.processOptions({authenticator: auth});
      expect(result.authenticator).to.equal(auth);
    });

    it('throws when both apiKey and authenticator are provided', () => {
      expect(() => {
        utils.processOptions({
          apiKey: 'sk_test_abc',
          authenticator: async () => {},
        });
      }).to.throw("Can't specify both apiKey and authenticator.");
    });

    it('throws when authenticator is not a function', () => {
      expect(() => {
        utils.processOptions({authenticator: 'not_a_function'});
      }).to.throw('The authenticator must be a function');
    });

    it('merges custom headers', () => {
      const result = utils.processOptions({
        headers: {'X-Custom': 'value'},
      });
      expect(result.headers['X-Custom']).to.equal('value');
    });

    it('sets streaming to true', () => {
      const result = utils.processOptions({streaming: true});
      expect(result.streaming).to.equal(true);
    });

    it('handles all options together', () => {
      const result = utils.processOptions({
        idempotencyKey: 'idem_abc',
        stripeAccount: 'acct_xyz',
        apiVersion: '2024-06-01',
        maxNetworkRetries: 2,
        timeout: 10000,
        streaming: true,
        headers: {'X-Foo': 'bar'},
        apiKey: 'sk_test_all',
      });
      expect(result.headers['Idempotency-Key']).to.equal('idem_abc');
      expect(result.headers['Stripe-Account']).to.equal('acct_xyz');
      expect(result.headers['Stripe-Version']).to.equal('2024-06-01');
      expect(result.headers['X-Foo']).to.equal('bar');
      expect(result.settings.maxNetworkRetries).to.equal(2);
      expect(result.settings.timeout).to.equal(10000);
      expect(result.streaming).to.equal(true);
      expect(result.authenticator).to.be.a('function');
    });
  });

  describe('normalizeHeaders', () => {
    it('normalizes lowercase headers', () => {
      expect(utils.normalizeHeaders({'foo-bar': 'hi'})).to.eql({
        'Foo-Bar': 'hi',
      });
    });

    it('normalizes uppercase headers', () => {
      expect(utils.normalizeHeaders({'FOO-BAR': 'hi'})).to.eql({
        'Foo-Bar': 'hi',
      });
    });

    it('normalizes mixed case headers', () => {
      expect(
        utils.normalizeHeaders({'content-TYPE': 'json', 'X-custom-HEADER': 'v'})
      ).to.eql({
        'Content-Type': 'json',
        'X-Custom-Header': 'v',
      });
    });

    it('returns null for null input', () => {
      expect(utils.normalizeHeaders(null)).to.equal(null);
    });

    it('returns falsy for non-object input', () => {
      expect(utils.normalizeHeaders(undefined)).to.not.be.ok;
    });

    it('handles empty object', () => {
      expect(utils.normalizeHeaders({})).to.eql({});
    });

    it('handles single-word headers', () => {
      expect(utils.normalizeHeaders({authorization: 'Bearer tok'})).to.eql({
        Authorization: 'Bearer tok',
      });
    });

    it('handles headers with many dashes', () => {
      expect(utils.normalizeHeaders({'a-b-c-d': 'v'})).to.eql({
        'A-B-C-D': 'v',
      });
    });
  });

  describe('normalizeHeader', () => {
    it('capitalizes first letter of each dash-separated segment', () => {
      expect(utils.normalizeHeader('content-type')).to.equal('Content-Type');
    });

    it('lowercases non-initial letters', () => {
      expect(utils.normalizeHeader('CONTENT-TYPE')).to.equal('Content-Type');
    });

    it('handles single word', () => {
      expect(utils.normalizeHeader('authorization')).to.equal('Authorization');
    });

    it('handles empty string', () => {
      expect(utils.normalizeHeader('')).to.equal('');
    });

    it('handles already-normalized header', () => {
      expect(utils.normalizeHeader('Content-Type')).to.equal('Content-Type');
    });

    it('handles triple-dash segments', () => {
      expect(utils.normalizeHeader('x-forwarded-for')).to.equal(
        'X-Forwarded-For'
      );
    });
  });

  describe('pascalToCamelCase', () => {
    it('lowercases the first character of a PascalCase string', () => {
      expect(utils.pascalToCamelCase('Customers')).to.equal('customers');
      expect(utils.pascalToCamelCase('PaymentIntents')).to.equal(
        'paymentIntents'
      );
    });

    it('special-cases OAuth to all lowercase', () => {
      expect(utils.pascalToCamelCase('OAuth')).to.equal('oauth');
    });

    it('preserves rest of string after first character', () => {
      expect(utils.pascalToCamelCase('ABC')).to.equal('aBC');
    });

    it('handles single character', () => {
      expect(utils.pascalToCamelCase('X')).to.equal('x');
    });

    it('handles already camelCase string', () => {
      expect(utils.pascalToCamelCase('alreadyCamel')).to.equal('alreadyCamel');
    });
  });

  describe('emitWarning', () => {
    it('emits a warning with Stripe prefix', (done) => {
      handleWarnings(
        () => {
          utils.emitWarning('test warning message');
        },
        (warning) => {
          try {
            expect(warning).to.contain('test warning message');
            expect(warning).to.contain('Stripe');
            done();
          } catch (e) {
            done(e);
          }
        }
      );
    });
  });

  describe('isObject', () => {
    it('returns true for plain objects', () => {
      expect(utils.isObject({})).to.equal(true);
      expect(utils.isObject({a: 1})).to.equal(true);
    });

    it('returns true for arrays', () => {
      expect(utils.isObject([])).to.equal(true);
      expect(utils.isObject([1, 2])).to.equal(true);
    });

    it('returns true for functions', () => {
      expect(utils.isObject(() => {})).to.equal(true);
      expect(
        utils.isObject(function () {})
      ).to.equal(true);
    });

    it('returns true for Date objects', () => {
      expect(utils.isObject(new Date())).to.equal(true);
    });

    it('returns true for RegExp objects', () => {
      expect(utils.isObject(/regex/)).to.equal(true);
    });

    it('returns false for null', () => {
      expect(utils.isObject(null)).to.equal(false);
    });

    it('returns false for undefined', () => {
      expect(utils.isObject(undefined)).to.equal(false);
    });

    it('returns false for primitive types', () => {
      expect(utils.isObject(42)).to.equal(false);
      expect(utils.isObject('string')).to.equal(false);
      expect(utils.isObject(true)).to.equal(false);
      expect(utils.isObject(Symbol('s'))).to.equal(false);
    });

    it('returns false for zero and empty string', () => {
      expect(utils.isObject(0)).to.equal(false);
      expect(utils.isObject('')).to.equal(false);
    });
  });

  describe('determineProcessUserAgentProperties', () => {
    it('returns an object with lang_version when process is defined', () => {
      const props = utils.determineProcessUserAgentProperties();
      expect(props).to.have.property('lang_version');
      expect(props.lang_version).to.equal(process.version);
    });

    it('returns lang_version matching semver pattern', () => {
      const props = utils.determineProcessUserAgentProperties();
      expect(props.lang_version).to.match(/^v\d+\.\d+\.\d+/);
    });
  });

  describe('detectAIAgent', () => {
    it('returns empty string when no agent env vars are set', () => {
      expect(utils.detectAIAgent({})).to.equal('');
    });

    it('detects claude_code agent', () => {
      expect(utils.detectAIAgent({CLAUDECODE: '1'})).to.equal('claude_code');
    });

    it('detects cursor agent', () => {
      expect(utils.detectAIAgent({CURSOR_AGENT: 'true'})).to.equal('cursor');
    });

    it('detects cline agent', () => {
      expect(utils.detectAIAgent({CLINE_ACTIVE: '1'})).to.equal('cline');
    });

    it('detects codex_cli from CODEX_SANDBOX', () => {
      expect(utils.detectAIAgent({CODEX_SANDBOX: '1'})).to.equal('codex_cli');
    });

    it('detects codex_cli from CODEX_THREAD_ID', () => {
      expect(utils.detectAIAgent({CODEX_THREAD_ID: 'abc'})).to.equal(
        'codex_cli'
      );
    });

    it('detects gemini_cli agent', () => {
      expect(utils.detectAIAgent({GEMINI_CLI: '1'})).to.equal('gemini_cli');
    });

    it('detects antigravity agent', () => {
      expect(utils.detectAIAgent({ANTIGRAVITY_CLI_ALIAS: 'ag'})).to.equal(
        'antigravity'
      );
    });

    it('returns the first matching agent when multiple are set', () => {
      const result = utils.detectAIAgent({
        CLAUDECODE: '1',
        CURSOR_AGENT: 'true',
      });
      // CLAUDECODE comes before CURSOR_AGENT in AI_AGENTS
      expect(result).to.equal('claude_code');
    });

    it('ignores empty string env var values', () => {
      expect(utils.detectAIAgent({CLAUDECODE: ''})).to.equal('');
    });

    it('ignores undefined env var values', () => {
      expect(utils.detectAIAgent({CLAUDECODE: undefined})).to.equal('');
    });

    it('ignores unrecognized env vars', () => {
      expect(utils.detectAIAgent({UNKNOWN_AGENT: '1'})).to.equal('');
    });
  });

  describe('createApiKeyAuthenticator', () => {
    it('returns a function', () => {
      const auth = utils.createApiKeyAuthenticator('sk_test_123');
      expect(auth).to.be.a('function');
    });

    it('exposes the API key via _apiKey for testing', () => {
      const auth = utils.createApiKeyAuthenticator('sk_test_xyz');
      expect(auth._apiKey).to.equal('sk_test_xyz');
    });

    it('sets Authorization header with Bearer prefix', async () => {
      const auth = utils.createApiKeyAuthenticator('sk_test_abc');
      const request = {
        host: 'api.stripe.com',
        port: '443',
        path: '/v1/charges',
        method: 'POST',
        headers: {},
        body: '',
        protocol: 'https',
      };
      await auth(request);
      expect(request.headers.Authorization).to.equal('Bearer sk_test_abc');
    });

    it('returns a resolved promise', () => {
      const auth = utils.createApiKeyAuthenticator('sk_test_123');
      const request = {
        host: 'api.stripe.com',
        port: '443',
        path: '/v1/charges',
        method: 'GET',
        headers: {},
        body: '',
        protocol: 'https',
      };
      const result = auth(request);
      expect(result).to.be.an.instanceOf(Promise);
    });

    it('handles empty string API key', async () => {
      const auth = utils.createApiKeyAuthenticator('');
      const request = {
        host: '',
        port: '',
        path: '',
        method: '',
        headers: {},
        body: '',
        protocol: '',
      };
      await auth(request);
      expect(request.headers.Authorization).to.equal('Bearer ');
    });
  });

  describe('jsonStringifyRequestData', () => {
    it('stringifies a simple object', () => {
      expect(
        utils.jsonStringifyRequestData({key: 'value', num: 42})
      ).to.equal('{"key":"value","num":42}');
    });

    it('converts Date objects to Unix timestamps', () => {
      const date = new Date('2009-02-13T23:31:30Z');
      const result = JSON.parse(utils.jsonStringifyRequestData({d: date}));
      expect(result.d).to.equal('1234567890');
    });

    it('converts nested Date objects to Unix timestamps', () => {
      const date = new Date('2009-02-13T23:31:30Z');
      const result = JSON.parse(
        utils.jsonStringifyRequestData({outer: {inner: date}})
      );
      expect(result.outer.inner).to.equal('1234567890');
    });

    it('handles Date in arrays', () => {
      const date = new Date('2009-02-13T23:31:30Z');
      const result = JSON.parse(
        utils.jsonStringifyRequestData({dates: [date]})
      );
      expect(result.dates[0]).to.equal('1234567890');
    });

    it('handles null values', () => {
      expect(utils.jsonStringifyRequestData({a: null})).to.equal('{"a":null}');
    });

    it('handles boolean values', () => {
      expect(
        utils.jsonStringifyRequestData({t: true, f: false})
      ).to.equal('{"t":true,"f":false}');
    });

    it('handles empty object', () => {
      expect(utils.jsonStringifyRequestData({})).to.equal('{}');
    });

    it('handles nested objects without dates normally', () => {
      expect(
        utils.jsonStringifyRequestData({a: {b: {c: 1}}})
      ).to.equal('{"a":{"b":{"c":1}}}');
    });

    it('handles string input', () => {
      expect(utils.jsonStringifyRequestData('hello')).to.equal('"hello"');
    });

    it('floors Date timestamps (removes milliseconds)', () => {
      // 1234567890123ms = 1234567890.123s => floor to 1234567890
      const date = new Date(1234567890123);
      const result = JSON.parse(utils.jsonStringifyRequestData({d: date}));
      expect(result.d).to.equal('1234567890');
    });
  });

  describe('getAPIMode', () => {
    it('returns v1 for undefined path', () => {
      expect(utils.getAPIMode(undefined)).to.equal('v1');
    });

    it('returns v1 for empty string', () => {
      expect(utils.getAPIMode('')).to.equal('v1');
    });

    it('returns v1 for v1 paths', () => {
      expect(utils.getAPIMode('/v1/charges')).to.equal('v1');
      expect(utils.getAPIMode('/v1/customers')).to.equal('v1');
      expect(utils.getAPIMode('/v1/payment_intents')).to.equal('v1');
    });

    it('returns v2 for v2 paths', () => {
      expect(utils.getAPIMode('/v2/billing/meter_events')).to.equal('v2');
      expect(utils.getAPIMode('/v2/core/events')).to.equal('v2');
    });

    it('returns v1 for paths without version prefix', () => {
      expect(utils.getAPIMode('/charges')).to.equal('v1');
      expect(utils.getAPIMode('/some/random/path')).to.equal('v1');
    });

    it('returns v1 for paths that contain but do not start with /v2', () => {
      expect(utils.getAPIMode('/v1/something/v2')).to.equal('v1');
    });

    it('returns v2 for exactly /v2', () => {
      expect(utils.getAPIMode('/v2')).to.equal('v2');
    });

    it('returns v1 for v3 or other version prefixes', () => {
      expect(utils.getAPIMode('/v3/something')).to.equal('v1');
    });
  });

  describe('parseHttpHeaderAsString', () => {
    it('returns string value as-is', () => {
      expect(utils.parseHttpHeaderAsString('text/html')).to.equal('text/html');
    });

    it('converts number to string', () => {
      expect(utils.parseHttpHeaderAsString(200)).to.equal('200');
    });

    it('joins array values with comma and space', () => {
      expect(
        utils.parseHttpHeaderAsString(['text/html', 'application/json'])
      ).to.equal('text/html, application/json');
    });

    it('handles single-element array', () => {
      expect(utils.parseHttpHeaderAsString(['only'])).to.equal('only');
    });

    it('handles empty string', () => {
      expect(utils.parseHttpHeaderAsString('')).to.equal('');
    });
  });

  describe('parseHttpHeaderAsNumber', () => {
    it('returns number for numeric string', () => {
      expect(utils.parseHttpHeaderAsNumber('200')).to.equal(200);
    });

    it('returns number for number value', () => {
      expect(utils.parseHttpHeaderAsNumber(404)).to.equal(404);
    });

    it('returns first element as number for array', () => {
      expect(utils.parseHttpHeaderAsNumber(['301', '302'])).to.equal(301);
    });

    it('returns NaN for non-numeric string', () => {
      expect(utils.parseHttpHeaderAsNumber('text')).to.be.NaN;
    });

    it('handles zero', () => {
      expect(utils.parseHttpHeaderAsNumber(0)).to.equal(0);
      expect(utils.parseHttpHeaderAsNumber('0')).to.equal(0);
    });
  });

  describe('parseHeadersForFetch', () => {
    it('converts headers object to array of [key, value] pairs', () => {
      const result = utils.parseHeadersForFetch({
        'Content-Type': 'application/json',
        Authorization: 'Bearer sk_test_123',
      });
      expect(result).to.deep.equal([
        ['Content-Type', 'application/json'],
        ['Authorization', 'Bearer sk_test_123'],
      ]);
    });

    it('handles empty headers', () => {
      expect(utils.parseHeadersForFetch({})).to.deep.equal([]);
    });

    it('stringifies numeric header values', () => {
      const result = utils.parseHeadersForFetch({
        'Content-Length': 42,
      });
      expect(result).to.deep.equal([['Content-Length', '42']]);
    });

    it('joins array header values with comma and space', () => {
      const result = utils.parseHeadersForFetch({
        Accept: ['text/html', 'application/json'],
      });
      expect(result).to.deep.equal([
        ['Accept', 'text/html, application/json'],
      ]);
    });

    it('handles multiple headers with mixed types', () => {
      const result = utils.parseHeadersForFetch({
        'X-String': 'val',
        'X-Number': 100,
        'X-Array': ['a', 'b'],
      });
      expect(result).to.have.lengthOf(3);
      expect(result[0]).to.deep.equal(['X-String', 'val']);
      expect(result[1]).to.deep.equal(['X-Number', '100']);
      expect(result[2]).to.deep.equal(['X-Array', 'a, b']);
    });
  });

  describe('concat', () => {
    it('should return a joined Uint8Array', () => {
      const arr1 = new Uint8Array([1, 2, 3]);
      const arr2 = new Uint8Array([4, 5]);
      const arrs = [arr1, arr2];
      expect(utils.concat(arrs)).to.eql(new Uint8Array([1, 2, 3, 4, 5]));
    });

    it('should return an empty Uint8Array given an empty array', () => {
      expect(utils.concat([])).to.eql(new Uint8Array(0));
    });

    it('should work with Buffers', () => {
      const buf1 = Buffer.from('foo');
      const buf2 = Buffer.from('bar');
      const mergedBufToString = new TextDecoder('utf8').decode(
        utils.concat([buf1, buf2])
      );
      expect(mergedBufToString).to.equal('foobar');
    });
  });
});

function handleWarnings(doWithShimmedConsoleWarn, onWarn): void {
  if (typeof process.emitWarning !== 'function') {
    /* eslint-disable no-console */

    // Shim `console.warn`
    const _warn = console.warn;
    console.warn = onWarn;

    doWithShimmedConsoleWarn();

    // Un-shim `console.warn`,
    console.warn = _warn;

    /* eslint-enable no-console */
  } else {
    /* eslint-disable-next-line no-inner-declarations */
    function onProcessWarn(warning): any {
      onWarn(`${warning.name}: ${warning.message}`);
    }

    process.on('warning', onProcessWarn);

    doWithShimmedConsoleWarn();

    process.nextTick(() => {
      process.removeListener('warning', onProcessWarn);
    });
  }
}
