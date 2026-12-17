/**
 * A small ICU-style message formatter.
 *   "Hello {name}"
 *   "{count, plural, one {# stem} other {# stems}}"
 * Supported: {name} substitution and plural with zero/one/two/few/many/other and "#".
 * Not supported (by design, to stay small): select, nested number/date skeletons, apostrophe escaping.
 * Dates, numbers and currency are formatted by passing pre-formatted strings or numbers (numbers use Intl).
 */
export type MessageParams = Record<string, string | number>;

type Node =
  | { type: 'text'; value: string }
  | { type: 'arg'; name: string }
  | { type: 'plural'; name: string; options: Record<string, Node[]> };

export class MessageSyntaxError extends Error {}

export function parseMessage(source: string): Node[] {
  const [nodes, end] = parseNodes(source, 0, false);
  if (end !== source.length) throw new MessageSyntaxError(`Unexpected "}" in message: ${source}`);
  return nodes;
}

function parseNodes(src: string, start: number, nested: boolean): [Node[], number] {
  const nodes: Node[] = [];
  let text = '';
  let i = start;
  const flush = () => {
    if (text) nodes.push({ type: 'text', value: text });
    text = '';
  };
  while (i < src.length) {
    const ch = src[i];
    if (ch === '}') {
      if (nested) break;
      throw new MessageSyntaxError(`Unexpected "}" in message: ${src}`);
    }
    if (ch === '{') {
      flush();
      const [node, next] = parseArgument(src, i);
      nodes.push(node);
      i = next;
      continue;
    }
    text += ch;
    i++;
  }
  flush();
  return [nodes, i];
}

function parseArgument(src: string, open: number): [Node, number] {
  let i = open + 1;
  const readUntil = (stops: string): string => {
    const begin = i;
    while (i < src.length && !stops.includes(src[i] as string)) i++;
    return src.slice(begin, i).trim();
  };
  const name = readUntil(',}');
  if (i >= src.length) throw new MessageSyntaxError(`Unclosed "{" in message: ${src}`);
  if (src[i] === '}') return [{ type: 'arg', name }, i + 1];

  i++; // comma
  const kind = readUntil(',}');
  if (kind !== 'plural' || src[i] !== ',') throw new MessageSyntaxError(`Unsupported argument type "${kind}" in message: ${src}`);
  i++; // comma
  const options: Record<string, Node[]> = {};
  for (;;) {
    while (i < src.length && /\s/.test(src[i] as string)) i++;
    if (i >= src.length) throw new MessageSyntaxError(`Unclosed plural in message: ${src}`);
    if (src[i] === '}') return [{ type: 'plural', name, options }, i + 1];
    const category = readUntil('{');
    if (src[i] !== '{') throw new MessageSyntaxError(`Expected "{" after "${category}" in message: ${src}`);
    const [body, end] = parseNodes(src, i + 1, true);
    if (src[end] !== '}') throw new MessageSyntaxError(`Unclosed plural option in message: ${src}`);
    options[category] = body;
    i = end + 1;
  }
}

export interface RenderContext {
  locale: string;
  params: MessageParams;
  /** Applied to literal text only (used for pseudolocalization). */
  transformText?: (text: string) => string;
  onMissingParam?: (name: string) => void;
}

export function renderMessage(nodes: readonly Node[], ctx: RenderContext, pluralNumber?: string): string {
  let out = '';
  for (const node of nodes) {
    if (node.type === 'text') {
      const withHash = pluralNumber === undefined ? node.value : node.value.replaceAll('#', pluralNumber);
      out += ctx.transformText ? ctx.transformText(withHash) : withHash;
    } else if (node.type === 'arg') {
      out += formatValue(ctx, node.name);
    } else {
      const raw = ctx.params[node.name];
      const value = typeof raw === 'number' ? raw : Number(raw);
      if (raw === undefined || Number.isNaN(value)) {
        ctx.onMissingParam?.(node.name);
        continue;
      }
      const category = new Intl.PluralRules(ctx.locale).select(value);
      const exact = node.options[`=${value}`];
      const chosen = exact ?? node.options[category] ?? node.options['other'];
      if (chosen) out += renderMessage(chosen, ctx, new Intl.NumberFormat(ctx.locale).format(value));
    }
  }
  return out;
}

function formatValue(ctx: RenderContext, name: string): string {
  const value = ctx.params[name];
  if (value === undefined) {
    ctx.onMissingParam?.(name);
    return '';
  }
  return typeof value === 'number' ? new Intl.NumberFormat(ctx.locale).format(value) : value;
}
