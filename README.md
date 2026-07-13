# Repro: Meteor Rspack integration - ROOT_URL prefix, native addons, nested Blaze templates

Minimal reproduction for [meteor/meteor#14523](https://github.com/meteor/meteor/issues/14523), fixed by [meteor/meteor#14567](https://github.com/meteor/meteor/pull/14567).

This is a `meteor create --blaze` skeleton (Meteor 3.5, published `rspack`/`@meteorjs/rspack` packages) with the three smallest possible additions - one nested template + stylesheet, one native-addon npm dependency (import commented out), and nothing else.

## Setup

```sh
meteor npm install
```

## Issue 1: asset URLs ignore the ROOT_URL path prefix

```sh
ROOT_URL=http://localhost:3000/live/ meteor run
```

Open `http://localhost:3000/live/`. The server boilerplate renders, but the app client bundle never executes: the injected script tag requests `/__rspack__/client-rspack.js` **without** the `/live` prefix and 404s.

Verify from a second terminal:

```sh
# The URL the page actually requests (unprefixed) - fails:
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/__rspack__/client-rspack.js

# The correctly prefixed URL - works:
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/live/__rspack__/client-rspack.js

# The boilerplate shows the unprefixed URL being emitted:
curl -s http://localhost:3000/live/ | grep -o 'src="[^"]*__rspack__[^"]*"'
```

## Issue 2: npm packages with native addons fail to bundle

Uncomment the `import '@vlasky/shacrypt';` line in `server/main.js`, then `meteor run`. The server Rspack build fails:

```
ERROR ... Module not found: Can't resolve './build/Release/shacrypt'
```

`@vlasky/shacrypt` is an ordinary node-gyp package; its entry uses the extension-less `require('./build/Release/shacrypt')` convention shared by virtually every native addon. Adding `resolve.extensions: ['.node']` only moves the failure to a parse error on the `.node` binary itself. Since `node_modules` exists at server runtime anyway, such packages should be externalized automatically.

## Issue 3: nested Blaze templates and stylesheets are silently dropped

Already wired into the app: `client/widgets/nested.html` defines `nestedWidget`, `client/main.html` includes `{{> nestedWidget}}`, and `client/widgets/nested.css` styles it.

Run the app (with or without a prefix) and open it in the browser:

- **Observed:** the nested template's paragraph does not render; the browser console shows `No such template: nestedWidget`. The nested CSS is also missing. No build-time warning or error is emitted - the files silently vanish.
- **Expected:** nested `client/**/*.html` / `*.css` behave like their top-level counterparts (`client/main.html` works fine), or at minimum the build warns about unimported `.html` files when Blaze is enabled.

You can also confirm neither file made it into the build (compare against the top-level `hello` template, which works):

```sh
B=.meteor/local/build/programs/web.browser
grep -c 'Template._migrateTemplate("hello"' $B/app/app.js          # 1 - top-level compiles
grep -c 'Template._migrateTemplate("nestedWidget"' $B/app/app.js   # 0 - nested dropped
grep -c 'nested-widget' $B/merged-stylesheets.css                  # 0 - nested css dropped
```

## Workarounds

App-side workarounds for all three issues are documented in the issue body of [meteor/meteor#14523](https://github.com/meteor/meteor/issues/14523).
