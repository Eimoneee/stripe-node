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

  describe('isOptionsHash', () => {
    it('returns true for objects with recognized option keys', () => {
      expect(utils.isOptionsHash({apiKey: 'sk_test_123'})).to.equal(true);
      expect(utils.isOptionsHash({idempotencyKey: 'idem_123'})).to.equal(true);
      expect(utils.isOptionsHash({stripeAccount: 'acct_123'})).to.equal(true);
      expect(utils.isOptionsHash({apiVersion: '2024-01-01'})).to.equal(true);
      expect(utils.isOptionsHash({maxNetworkRetries: 3})).to.equal(true);
      expect(utils.isOptionsHash({timeout: 5000})).to.equal(true);
      expect(utils.isOptionsHash({streaming: true})).to.equal(true);
      expect(utils.isOptionsHash({stripeContext: 'ctx_123'})).to.equal(true);
      expect(utils.isOptionsHash({headers: {}})).to.equal(true);
      expect(utils.isOptionsHash({additionalHeaders: {}})).to.equal(true);
    });

    it('returns false for objects without recognized option keys', () => {
      expect(utils.isOptionsHash({amount: 100})).to.equal(false);
      expect(utils.isOptionsHash({currency: 'usd'})).to.equal(false);
      expect(utils.isOptionsHash({})).to.equal(false);
    });

    it('returns falsy for non-object types', () => {
      expect(utils.isOptionsHash(null)).to.not.be.ok;
      expect(utils.isOptionsHash(undefined)).to.not.be.ok;
      expect(utils.isOptionsHash('')).to.not.be.ok;
      expect(utils.isOptionsHash(123)).to.not.be.ok;
      expect(utils.isOptionsHash(true)).to.not.be.ok;
    });

    it('returns true when at least one recognized key is present among others', () => {
      expect(
        utils.isOptionsHash({amount: 100, apiKey: 'sk_test_123'})
      ).to.equal(true);
    });

    it('does not match inherited properties', () => {
      const parent = {apiKey: 'sk_test_123'};
      const child = Object.create(parent);
      child.amount = 100;
      expect(utils.isOptionsHash(child)).to.equal(false);
    });
  });

  describe('validateApiBase', () => {
    it('returns true for valid base addresses', () => {
      expect(utils.validateApiBase('api')).to.equal(true);
      expect(utils.validateApiBase('files')).to.equal(true);
      expect(utils.validateApiBase('connect')).to.equal(true);
      expect(utils.validateApiBase('meter_events')).to.equal(true);
    });

    it('returns false for unknown string base addresses', () => {
      expect(utils.validateApiBase('unknown')).to.equal(false);
      expect(utils.validateApiBase('')).to.equal(false);
      expect(utils.validateApiBase('https://api.stripe.com')).to.equal(false);
    });

    it('throws for non-string arguments', () => {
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
    });
  });

  describe('processOptions', () => {
    it('returns defaults when options is undefined', () => {
      const result = utils.processOptions(undefined);
      expect(result.authenticator).to.equal(null);
      expect(result.headers).to.deep.equal({});
      expect(result.settings).to.deep.equal({});
      expect(result.streaming).to.equal(false);
      expect(result.apiBase).to.equal(null);
    });

    it('sets Authorization via authenticator when apiKey is provided', async () => {
      const result = utils.processOptions({apiKey: 'sk_test_123'});
      expect(result.authenticator).to.be.a('function');
      const mockRequest = {headers: {}};
      await result.authenticator(mockRequest);
      expect(mockRequest.headers.Authorization).to.equal('Bearer sk_test_123');
    });

    it('sets Idempotency-Key header', () => {
      const result = utils.processOptions({idempotencyKey: 'idem_abc'});
      expect(result.headers['Idempotency-Key']).to.equal('idem_abc');
    });

    it('sets Stripe-Account header', () => {
      const result = utils.processOptions({stripeAccount: 'acct_123'});
      expect(result.headers['Stripe-Account']).to.equal('acct_123');
    });

    it('sets Stripe-Context header', () => {
      const result = utils.processOptions({stripeContext: 'ctx_456'});
      expect(result.headers['Stripe-Context']).to.equal('ctx_456');
    });

    it('throws when both stripeAccount and stripeContext are provided', () => {
      expect(() =>
        utils.processOptions({
          stripeAccount: 'acct_123',
          stripeContext: 'ctx_456',
        })
      ).to.throw("Can't specify both stripeAccount and stripeContext.");
    });

    it('sets Stripe-Version header from apiVersion', () => {
      const result = utils.processOptions({apiVersion: '2024-06-20'});
      expect(result.headers['Stripe-Version']).to.equal('2024-06-20');
    });

    it('sets maxNetworkRetries in settings', () => {
      const result = utils.processOptions({maxNetworkRetries: 5});
      expect(result.settings.maxNetworkRetries).to.equal(5);
    });

    it('ignores non-integer maxNetworkRetries', () => {
      const result = utils.processOptions({maxNetworkRetries: 2.5});
      expect(result.settings.maxNetworkRetries).to.equal(undefined);
    });

    it('sets timeout in settings', () => {
      const result = utils.processOptions({timeout: 30000});
      expect(result.settings.timeout).to.equal(30000);
    });

    it('ignores non-integer timeout', () => {
      const result = utils.processOptions({timeout: 1.5});
      expect(result.settings.timeout).to.equal(undefined);
    });

    it('accepts a custom authenticator function', () => {
      const customAuth = (request) => {
        request.headers.Authorization = 'Custom token_abc';
        return Promise.resolve();
      };
      const result = utils.processOptions({authenticator: customAuth});
      expect(result.authenticator).to.equal(customAuth);
    });

    it('throws when both apiKey and authenticator are provided', () => {
      expect(() =>
        utils.processOptions({
          apiKey: 'sk_test_123',
          authenticator: async () => {},
        })
      ).to.throw("Can't specify both apiKey and authenticator.");
    });

    it('throws when authenticator is not a function', () => {
      expect(() =>
        utils.processOptions({authenticator: 'not_a_function'})
      ).to.throw('The authenticator must be a function');
    });

    it('merges custom headers', () => {
      const result = utils.processOptions({
        headers: {'X-Custom': 'value', 'X-Another': 'val2'},
      });
      expect(result.headers['X-Custom']).to.equal('value');
      expect(result.headers['X-Another']).to.equal('val2');
    });

    it('sets streaming to true when provided', () => {
      const result = utils.processOptions({streaming: true});
      expect(result.streaming).to.equal(true);
    });

    it('handles multiple options simultaneously', () => {
      const result = utils.processOptions({
        apiKey: 'sk_test_multi',
        idempotencyKey: 'idem_multi',
        stripeAccount: 'acct_multi',
        apiVersion: '2024-01-01',
        maxNetworkRetries: 2,
        timeout: 10000,
        headers: {'X-Extra': 'extra'},
        streaming: true,
      });
      expect(result.authenticator).to.be.a('function');
      expect(result.headers['Idempotency-Key']).to.equal('idem_multi');
      expect(result.headers['Stripe-Account']).to.equal('acct_multi');
      expect(result.headers['Stripe-Version']).to.equal('2024-01-01');
      expect(result.headers['X-Extra']).to.equal('extra');
      expect(result.settings.maxNetworkRetries).to.equal(2);
      expect(result.settings.timeout).to.equal(10000);
      expect(result.streaming).to.equal(true);
    });
  });

  describe('normalizeHeaders', () => {
    it('normalizes header keys to Title-Case', () => {
      expect(
        utils.normalizeHeaders({
          'content-type': 'application/json',
          'x-custom-header': 'value',
        })
      ).to.deep.equal({
        'Content-Type': 'application/json',
        'X-Custom-Header': 'value',
      });
    });

    it('returns null for null input', () => {
      expect(utils.normalizeHeaders(null)).to.equal(null);
    });

    it('returns falsy input as-is for non-object types', () => {
      expect(utils.normalizeHeaders(undefined)).to.equal(undefined);
      expect(utils.normalizeHeaders(false)).to.equal(false);
      expect(utils.normalizeHeaders(0)).to.equal(0);
      expect(utils.normalizeHeaders('')).to.equal('');
    });

    it('handles already-normalized headers', () => {
      expect(
        utils.normalizeHeaders({'Content-Type': 'text/plain'})
      ).to.deep.equal({'Content-Type': 'text/plain'});
    });

    it('handles all-uppercase headers', () => {
      expect(
        utils.normalizeHeaders({'CONTENT-TYPE': 'text/html'})
      ).to.deep.equal({'Content-Type': 'text/html'});
    });

    it('handles single-word headers', () => {
      expect(
        utils.normalizeHeaders({authorization: 'Bearer tok'})
      ).to.deep.equal({Authorization: 'Bearer tok'});
    });

    it('handles empty object', () => {
      expect(utils.normalizeHeaders({})).to.deep.equal({});
    });
  });

  describe('normalizeHeader', () => {
    it('capitalizes first letter of each dash-separated segment', () => {
      expect(utils.normalizeHeader('content-type')).to.equal('Content-Type');
      expect(utils.normalizeHeader('x-forwarded-for')).to.equal(
        'X-Forwarded-For'
      );
    });

    it('lowercases remaining characters in each segment', () => {
      expect(utils.normalizeHeader('CONTENT-TYPE')).to.equal('Content-Type');
      expect(utils.normalizeHeader('X-CUSTOM-HEADER')).to.equal(
        'X-Custom-Header'
      );
    });

    it('handles single-word headers', () => {
      expect(utils.normalizeHeader('authorization')).to.equal('Authorization');
      expect(utils.normalizeHeader('HOST')).to.equal('Host');
    });

    it('handles empty string', () => {
      expect(utils.normalizeHeader('')).to.equal('');
    });

    it('handles headers with multiple dashes', () => {
      expect(utils.normalizeHeader('x-rate-limit-remaining')).to.equal(
        'X-Rate-Limit-Remaining'
      );
    });
  });

  describe('pascalToCamelCase', () => {
    it('converts PascalCase to camelCase', () => {
      expect(utils.pascalToCamelCase('Customers')).to.equal('customers');
      expect(utils.pascalToCamelCase('PaymentIntents')).to.equal(
        'paymentIntents'
      );
      expect(utils.pascalToCamelCase('Balance')).to.equal('balance');
    });

    it('handles special case OAuth', () => {
      expect(utils.pascalToCamelCase('OAuth')).to.equal('oauth');
    });

    it('handles single character names', () => {
      expect(utils.pascalToCamelCase('A')).to.equal('a');
    });

    it('preserves already-camelCase input (lowercases first char)', () => {
      expect(utils.pascalToCamelCase('alreadyCamel')).to.equal('alreadyCamel');
    });
  });

  describe('emitWarning', () => {
    it('emits a warning with the Stripe prefix', (done) => {
      handleWarnings(
        () => {
          utils.emitWarning('Test warning message');
        },
        (message) => {
          expect(message).to.include('Test warning message');
          done();
        }
      );
    });

    it('emits different warning messages', (done) => {
      handleWarnings(
        () => {
          utils.emitWarning('Another warning');
        },
        (message) => {
          expect(message).to.include('Another warning');
          done();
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
      expect(utils.isObject([1, 2, 3])).to.equal(true);
    });

    it('returns true for functions', () => {
      expect(utils.isObject(() => {})).to.equal(true);
      expect(
        utils.isObject(function namedFn() {
          /* noop */
        })
      ).to.equal(true);
    });

    it('returns true for class instances', () => {
      expect(utils.isObject(new Date())).to.equal(true);
      expect(utils.isObject(new RegExp(''))).to.equal(true);
    });

    it('returns false for null', () => {
      expect(utils.isObject(null)).to.equal(false);
    });

    it('returns false for primitives', () => {
      expect(utils.isObject(undefined)).to.equal(false);
      expect(utils.isObject(0)).to.equal(false);
      expect(utils.isObject('')).to.equal(false);
      expect(utils.isObject(false)).to.equal(false);
      expect(utils.isObject(42)).to.equal(false);
      expect(utils.isObject('string')).to.equal(false);
    });
  });

  describe('determineProcessUserAgentProperties', () => {
    it('returns lang_version matching process.version', () => {
      const result = utils.determineProcessUserAgentProperties();
      expect(result).to.have.property('lang_version');
      expect(result.lang_version).to.equal(process.version);
    });
  });

  describe('detectAIAgent', () => {
    it('returns agent name when matching env var is set', () => {
      expect(utils.detectAIAgent({CLAUDECODE: '1'})).to.equal('claude_code');
      expect(utils.detectAIAgent({CURSOR_AGENT: 'true'})).to.equal('cursor');
      expect(utils.detectAIAgent({CLINE_ACTIVE: 'yes'})).to.equal('cline');
    });

    it('returns empty string when no matching env var is set', () => {
      expect(utils.detectAIAgent({})).to.equal('');
      expect(utils.detectAIAgent({UNRELATED_VAR: '1'})).to.equal('');
    });

    it('returns the first matching agent when multiple are set', () => {
      const result = utils.detectAIAgent({
        CLAUDECODE: '1',
        CURSOR_AGENT: '1',
      });
      // CLAUDECODE appears before CURSOR_AGENT in the AI_AGENTS list
      expect(result).to.equal('claude_code');
    });

    it('ignores env vars with empty string values', () => {
      expect(utils.detectAIAgent({CLAUDECODE: ''})).to.equal('');
    });

    it('ignores env vars with undefined values', () => {
      expect(utils.detectAIAgent({CLAUDECODE: undefined})).to.equal('');
    });

    it('detects codex from any of its multiple env vars', () => {
      expect(utils.detectAIAgent({CODEX_SANDBOX: '1'})).to.equal('codex_cli');
      expect(utils.detectAIAgent({CODEX_THREAD_ID: 'abc'})).to.equal(
        'codex_cli'
      );
      expect(
        utils.detectAIAgent({CODEX_SANDBOX_NETWORK_DISABLED: '1'})
      ).to.equal('codex_cli');
      expect(utils.detectAIAgent({CODEX_CI: 'true'})).to.equal('codex_cli');
    });
  });

  describe('createApiKeyAuthenticator', () => {
    it('returns an authenticator that sets Bearer token', async () => {
      const auth = utils.createApiKeyAuthenticator('sk_test_xyz');
      const request = {headers: {}};
      await auth(request);
      expect(request.headers.Authorization).to.equal('Bearer sk_test_xyz');
    });

    it('exposes _apiKey for testing', () => {
      const auth = utils.createApiKeyAuthenticator('sk_test_abc');
      expect(auth._apiKey).to.equal('sk_test_abc');
    });

    it('returns a promise that resolves', () => {
      const auth = utils.createApiKeyAuthenticator('sk_test_promise');
      const result = auth({headers: {}});
      expect(result).to.be.an.instanceOf(Promise);
    });

    it('handles empty api key', async () => {
      const auth = utils.createApiKeyAuthenticator('');
      const request = {headers: {}};
      await auth(request);
      expect(request.headers.Authorization).to.equal('Bearer ');
    });

    it('handles keys with special characters', async () => {
      const key = 'sk_test_4eC39HqLyjWDarjtT1zdp7dc';
      const auth = utils.createApiKeyAuthenticator(key);
      const request = {headers: {}};
      await auth(request);
      expect(request.headers.Authorization).to.equal('Bearer ' + key);
    });
  });

  describe('jsonStringifyRequestData', () => {
    it('stringifies basic objects', () => {
      expect(
        utils.jsonStringifyRequestData({amount: 100, currency: 'usd'})
      ).to.equal('{"amount":100,"currency":"usd"}');
    });

    it('converts Date objects to Unix timestamps', () => {
      const date = new Date('2009-02-13T23:31:30Z');
      const result = JSON.parse(
        utils.jsonStringifyRequestData({created: date})
      );
      expect(result.created).to.equal('1234567890');
    });

    it('handles nested Date objects', () => {
      const data = {
        filter: {
          start: new Date('2024-01-01T00:00:00Z'),
          end: new Date('2024-12-31T23:59:59Z'),
        },
      };
      const result = JSON.parse(utils.jsonStringifyRequestData(data));
      expect(result.filter.start).to.equal('1704067200');
      expect(result.filter.end).to.equal('1735689599');
    });

    it('handles strings', () => {
      expect(utils.jsonStringifyRequestData('already a string')).to.equal(
        '"already a string"'
      );
    });

    it('handles null values', () => {
      expect(utils.jsonStringifyRequestData({key: null})).to.equal(
        '{"key":null}'
      );
    });

    it('handles arrays', () => {
      expect(utils.jsonStringifyRequestData({items: [1, 2, 3]})).to.equal(
        '{"items":[1,2,3]}'
      );
    });

    it('handles empty objects', () => {
      expect(utils.jsonStringifyRequestData({})).to.equal('{}');
    });

    it('handles boolean values', () => {
      expect(
        utils.jsonStringifyRequestData({active: true, deleted: false})
      ).to.equal('{"active":true,"deleted":false}');
    });

    it('handles Date objects in arrays', () => {
      const data = {
        dates: [
          new Date('2024-01-01T00:00:00Z'),
          new Date('2024-06-15T12:00:00Z'),
        ],
      };
      const result = JSON.parse(utils.jsonStringifyRequestData(data));
      expect(result.dates[0]).to.equal('1704067200');
      expect(result.dates[1]).to.equal('1718452800');
    });
  });

  describe('getAPIMode', () => {
    it('returns v2 for paths starting with /v2', () => {
      expect(utils.getAPIMode('/v2/billing/meter_events')).to.equal('v2');
      expect(utils.getAPIMode('/v2/core/events')).to.equal('v2');
      expect(utils.getAPIMode('/v2')).to.equal('v2');
    });

    it('returns v1 for paths starting with /v1', () => {
      expect(utils.getAPIMode('/v1/customers')).to.equal('v1');
      expect(utils.getAPIMode('/v1/charges')).to.equal('v1');
    });

    it('returns v1 for paths not starting with /v2', () => {
      expect(utils.getAPIMode('/v3/something')).to.equal('v1');
      expect(utils.getAPIMode('/other/path')).to.equal('v1');
    });

    it('returns v1 for undefined path', () => {
      expect(utils.getAPIMode(undefined)).to.equal('v1');
    });

    it('returns v1 for empty string', () => {
      expect(utils.getAPIMode('')).to.equal('v1');
    });

    it('does not match v2 in the middle of a path', () => {
      expect(utils.getAPIMode('/v1/v2/nested')).to.equal('v1');
    });
  });

  describe('parseHttpHeaderAsString', () => {
    it('returns a string header as-is', () => {
      expect(utils.parseHttpHeaderAsString('value')).to.equal('value');
    });

    it('joins array headers with comma-space', () => {
      expect(utils.parseHttpHeaderAsString(['val1', 'val2', 'val3'])).to.equal(
        'val1, val2, val3'
      );
    });

    it('converts number headers to string', () => {
      expect(utils.parseHttpHeaderAsString(200)).to.equal('200');
    });

    it('handles single-element arrays', () => {
      expect(utils.parseHttpHeaderAsString(['only'])).to.equal('only');
    });

    it('handles empty string', () => {
      expect(utils.parseHttpHeaderAsString('')).to.equal('');
    });
  });

  describe('parseHttpHeaderAsNumber', () => {
    it('returns a number header directly', () => {
      expect(utils.parseHttpHeaderAsNumber(42)).to.equal(42);
    });

    it('converts a string header to number', () => {
      expect(utils.parseHttpHeaderAsNumber('200')).to.equal(200);
    });

    it('uses first element of array headers', () => {
      expect(utils.parseHttpHeaderAsNumber(['100', '200'])).to.equal(100);
    });

    it('returns NaN for non-numeric strings', () => {
      expect(utils.parseHttpHeaderAsNumber('not-a-number')).to.be.NaN;
    });

    it('handles numeric string in array', () => {
      expect(utils.parseHttpHeaderAsNumber(['42'])).to.equal(42);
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
        Authorization: 'Bearer tok',
      });
      expect(result).to.deep.equal([
        ['Content-Type', 'application/json'],
        ['Authorization', 'Bearer tok'],
      ]);
    });

    it('joins array header values with comma-space', () => {
      const result = utils.parseHeadersForFetch({
        Accept: ['text/html', 'application/json'],
      });
      expect(result).to.deep.equal([['Accept', 'text/html, application/json']]);
    });

    it('converts number header values to strings', () => {
      const result = utils.parseHeadersForFetch({
        'Content-Length': 1234,
      });
      expect(result).to.deep.equal([['Content-Length', '1234']]);
    });

    it('handles empty headers object', () => {
      expect(utils.parseHeadersForFetch({})).to.deep.equal([]);
    });

    it('handles mixed header value types', () => {
      const result = utils.parseHeadersForFetch({
        'X-String': 'str',
        'X-Number': 42,
        'X-Array': ['a', 'b'],
      });
      expect(result).to.deep.equal([
        ['X-String', 'str'],
        ['X-Number', '42'],
        ['X-Array', 'a, b'],
      ]);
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
