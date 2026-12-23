/**
 * Next.js and React expect a newer browser than the one in older Samsung TVs.
 * This runs inline before every other script, so it must stay plain ES5.
 */
export const POLYFILLS = `
(function () {
  function add(target, name, value) {
    if (!target[name]) Object.defineProperty(target, name, { value: value, writable: true, configurable: true });
  }
  if (typeof globalThis === 'undefined') add(window, 'globalThis', window);
  add(window, 'queueMicrotask', function (fn) {
    Promise.resolve().then(fn).catch(function (e) { setTimeout(function () { throw e; }); });
  });
  add(Object, 'fromEntries', function (entries) {
    var result = {};
    Array.from(entries).forEach(function (e) { result[e[0]] = e[1]; });
    return result;
  });
  add(Object, 'hasOwn', function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); });
  add(Array.prototype, 'at', function (i) { return this[i < 0 ? this.length + i : i]; });
  add(Array.prototype, 'flat', function (depth) {
    var d = depth === undefined ? 1 : depth;
    return this.reduce(function (acc, x) {
      return acc.concat(Array.isArray(x) && d > 1 ? x.flat(d - 1) : x);
    }, []);
  });
  add(String.prototype, 'trimStart', function () { return this.replace(/^\\s+/, ''); });
  add(Promise.prototype, 'finally', function (fn) {
    return this.then(
      function (v) { return Promise.resolve(fn()).then(function () { return v; }); },
      function (e) { return Promise.resolve(fn()).then(function () { throw e; }); }
    );
  });
  add(Promise, 'allSettled', function (list) {
    return Promise.all(Array.from(list).map(function (p) {
      return Promise.resolve(p).then(
        function (v) { return { status: 'fulfilled', value: v }; },
        function (e) { return { status: 'rejected', reason: e }; }
      );
    }));
  });
})();
`;
