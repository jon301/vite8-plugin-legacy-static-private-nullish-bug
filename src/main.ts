// Minimal reproduction of a Vite 8 / Rolldown miscompilation.
//
// `??=` on a `static #private?` field with a `new T()` RHS gets bundled
// such that the constructor invocation is replaced by `null` in the
// emitted assignment. The singleton is therefore stuck at `null` forever
// and any access throws `TypeError: Cannot read properties of null`.
//
// Expected output (and dev mode actually does this):
//   "hello from singleton"
// Actual output in `vite build` + `vite preview`:
//   Uncaught TypeError: Cannot read properties of null (reading 'hello')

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

const out = document.getElementById("out");
try {
  const message = Singleton.shared.hello();
  if (out) out.textContent = message;
  console.log(message);
} catch (err) {
  if (out) out.textContent = String(err);
  console.error(err);
}
