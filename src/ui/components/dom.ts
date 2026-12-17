type Child = Node | string;

export function el<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  props: { className?: string; attrs?: Record<string, string> } = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  if (props.className) node.className = props.className;
  for (const [k, v] of Object.entries(props.attrs ?? {})) node.setAttribute(k, v);
  for (const c of children) node.append(c);
  return node;
}

/** Collects "set this text from the translator" functions so a screen can re-render on language change. */
export class Bindings {
  private readonly fns: Array<() => void> = [];

  add(fn: () => void): void {
    this.fns.push(fn);
    fn();
  }

  text(node: HTMLElement, read: () => string): void {
    this.add(() => {
      node.textContent = read();
    });
  }

  attr(node: HTMLElement, name: string, read: () => string): void {
    this.add(() => node.setAttribute(name, read()));
  }

  refresh(): void {
    for (const fn of this.fns) fn();
  }
}
