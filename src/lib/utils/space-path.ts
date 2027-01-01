/** Title is the filename stem; paths are space-relative POSIX `.md` files. */

export function stemOf(path: string): string {
	const name = path.split('/').pop() ?? path;
	return name.toLowerCase().endsWith('.md') ? name.slice(0, -3) : name;
}

export function folderOf(path: string): string {
	const idx = path.lastIndexOf('/');
	return idx === -1 ? '' : path.slice(0, idx);
}

export function pathForTitle(title: string, folder = ''): string {
	const stem = title.trim().replace(/[/\\]/g, '-');
	const file = `${stem || 'Untitled'}.md`;
	return folder ? `${folder}/${file}` : file;
}

export function uniqueNotePath(title: string, taken: Iterable<string>, folder = ''): string {
	const used = new Set([...taken].map((path) => path.toLowerCase()));
	const base = pathForTitle(title, folder);
	if (!used.has(base.toLowerCase())) return base;
	const stem = stemOf(base);
	for (let n = 2; n < 1000; n++) {
		const candidate = pathForTitle(`${stem} ${n}`, folder);
		if (!used.has(candidate.toLowerCase())) return candidate;
	}
	return pathForTitle(`${stem} ${Date.now()}`, folder);
}

export function wikiLinkTarget(path: string, files: { path: string }[]): string {
	const stem = stemOf(path);
	const same = files.filter((file) => stemOf(file.path).toLowerCase() === stem.toLowerCase());
	if (same.length === 1) return stem;
	return path.toLowerCase().endsWith('.md') ? path.slice(0, -3) : path;
}
