# Vite 8 + `@vitejs/plugin-legacy` — `??=` on a `static #private` field with `new T()` RHS is miscompiled

When [`@vitejs/plugin-legacy`](https://github.com/vitejs/vite/tree/main/packages/plugin-legacy) is enabled under Vite 8, a `static get` accessor that uses `this.#priv ??= new T()` to lazy-init a static private field gets bundled such that the **constructor invocation is replaced by `null`** in the generated assignment.

The singleton is therefore stuck at `null` forever, and any access throws `TypeError: Cannot read properties of null` on the first call.

## Reproduce

```bash
pnpm install
pnpm build
pnpm preview
```

Open the served page and you'll see:

```
TypeError: Cannot read properties of null (reading 'hello')
```

instead of `hello from singleton`.

## Source

```ts
class Singleton {
  static #shared?: Singleton;

  static get shared(): Singleton {
    this.#shared ??= new Singleton();
    return this.#shared;
  }

  hello(): string {
    return "hello from singleton";
  }
}

console.log(Singleton.shared.hello());
```

## Bundled output (broken)

```js
// dist/assets/index-*.js
static get shared() {
  return t(e, this, r)._ ?? (r._ = t(e, this, null)), t(e, this, r)._;
}
```

The third arg to the helper should hold the assigned value (i.e. the `new Singleton()` expression), but the build emits `null`. So `r._` is set to `null` and stays `null` on every subsequent call.

## What's needed to trigger it

- Vite 8 (`^8.0.8` tested)
- `@vitejs/plugin-legacy` enabled (`^8.0.1` tested) — this is the trigger; it forces the static private field to be lowered to a helper-based form, and the lowering miscompiles the `??=` RHS.
- A `static #priv?: T` field
- A `static get` accessor using `this.#priv ??= new T()`
- The `new` expression must be on the RHS of `??=`

## What does NOT trigger it

- Vite 8 **without** `@vitejs/plugin-legacy` — the modern bundle keeps the native `??=` and `new T()` forms intact, and runs correctly.
- The `??=` operator on regular (non-static, non-private) fields like a React `ref.current` — works fine.

## Workaround

Replace `??=` with an explicit `if`:

```ts
static get shared(): Singleton {
  if (!this.#shared) {
    this.#shared = new Singleton();
  }
  return this.#shared;
}
```

The modern bundle then correctly emits `r._ = t(e, this, new e())` and the singleton works.
