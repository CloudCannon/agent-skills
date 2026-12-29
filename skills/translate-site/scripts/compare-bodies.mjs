/**
 * Compares a translated Markdown/MDX body with its source: fenced code, heading
 * levels, link targets and component tags.
 */

/** Describe each difference, or return an empty array. */
export function compareBodies(source, translated) {
	const before = splitCode(source);
	const after = splitCode(translated);
	return [
		...compareCode(before.blocks, after.blocks),
		...compareHeadings(headingLevels(before.text), headingLevels(after.text)),
		...compareCounts("link target", linkTargets(before.text), linkTargets(after.text)),
		...compareCounts("component tag", componentTags(before.text), componentTags(after.text)),
	];
}

// ---------------------------------------------------------------------------
// Code
// ---------------------------------------------------------------------------

/** Separate fenced code blocks from the text, and blank out inline code. */
function splitCode(body) {
	const blocks = [];
	const text = [];
	let fence = null;

	for (const line of body.replace(/\r\n/g, "\n").split("\n")) {
		if (fence) {
			blocks[blocks.length - 1] += `\n${line}`;
			const close = line.match(/^[\s>]*(`{3,}|~{3,})\s*$/);
			if (close && close[1][0] === fence[0] && close[1].length >= fence.length) fence = null;
			continue;
		}
		// A fence can open inside a blockquote or list item
		const open = line.match(/^[\s>]*(?:(?:[-*+]|\d+[.)])\s+)?(`{3,}(?=[^`]*$)|~{3,})/);
		if (open) {
			fence = open[1];
			blocks.push(line);
			text.push("");
		} else {
			text.push(line);
		}
	}

	const inlineCode = /(?<!`)(`+)(?!`)(?:(?!\n\s*\n)[\s\S])*?(?<!`)\1(?!`)/g;
	return { blocks, text: text.join("\n").replace(inlineCode, "code") };
}

function compareCode(before, after) {
	if (before.length !== after.length) {
		return [`${before.length} code blocks in the source, ${after.length} in the translation`];
	}
	return before.flatMap((block, i) =>
		block === after[i] ? [] : [`code block ${i + 1} (${block.split("\n")[0].trim()}) was changed`],
	);
}

// ---------------------------------------------------------------------------
// Headings
// ---------------------------------------------------------------------------

function headingLevels(text) {
	const lines = text.split("\n");
	return lines.flatMap((line, i) => {
		const atx = line.match(/^ {0,3}(#{1,6})(?=\s|$)/);
		if (atx) return [atx[1].length];
		const underline = line.match(/^ {0,3}(=+|-{2,})\s*$/);
		if (underline && lines[i - 1]?.trim()) return [underline[1][0] === "=" ? 1 : 2];
		return [];
	});
}

function compareHeadings(before, after) {
	if (before.join() === after.join()) return [];
	const list = (levels) => levels.map((level) => `h${level}`).join(" ") || "none";
	return [`headings are ${list(before)} in the source, ${list(after)} in the translation`];
}

// ---------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------

function linkTargets(text) {
	const targets = [];
	let rest = text;
	const collect = (pattern) => {
		rest = rest.replace(pattern, (_, ...groups) => {
			const target = groups.slice(0, -2).find((group) => group !== undefined);
			// A translated heading has a different ID, so fragments aren't compared
			targets.push(target.replace(/#.*$/s, "") || "#");
			return " ";
		});
	};
	// [text](target), ![alt](<target>), [text]({{< ref "page" >}})
	collect(/\]\(\s*(?:<([^>\n]+)>|(\{\{[\s\S]*?\}\})|((?:[^\s()]|\([^\s()]*\))+))/g);
	collect(/^ {0,3}\[(?!\^)[^\]\n]+\]:\s*<?([^\s>]+)>?/gm);
	collect(/\b(?:href|src)=(?:"([^"]+)"|'([^']+)')/g);
	collect(/(https?:\/\/[^\s<>()"'\]}]*[^\s<>()"'\]}.,;:!?])/g);
	return targets;
}

// ---------------------------------------------------------------------------
// Components
// ---------------------------------------------------------------------------

/** Every opening and closing tag, by name. */
function componentTags(text) {
	const tags = text.matchAll(/<(\/?(?:[A-Z][\w.]*|[a-z]\w*\.[\w.]+))(?=[\s/>])/g);
	return [...tags].map(([, name]) => `<${name}>`);
}

// ---------------------------------------------------------------------------

/** Compare two lists without regard to order. */
function compareCounts(label, before, after) {
	const count = (list, item) => list.filter((other) => other === item).length;
	return [...new Set([...before, ...after])].flatMap((item) => {
		const expected = count(before, item);
		const actual = count(after, item);
		if (expected === actual) return [];
		return [`${label} ${item}: ${expected} in the source, ${actual} in the translation`];
	});
}
