// Minimal loader to return CSS as a JS string module. Works in CJS/ESM builds.
export default function loader(this: any) {
  const options = this.getOptions ? this.getOptions() : this.query || {};
  const css = options?.css ?? '';
  return `module.exports = ${JSON.stringify(css)};`;
}