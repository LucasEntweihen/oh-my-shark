/**
 * Harness profiles: default commands used to launch an external CLI harness
 * inside a terminal panel. The shell profile resolves its command at runtime
 * from `process.platform` so it stays correct on Windows / POSIX hosts.
 */

export interface HarnessProfile {
	id: string;
	label: string;
	command: string;
	args: string[];
	cwd?: string;
	env?: Record<string, string>;
	icon: string;
}

function defaultShellCommand(): string {
	if (process.platform === "win32") return "powershell";
	return "bash";
}

export const HARNESS_PROFILES: HarnessProfile[] = [
	{ id: "opencode", label: "OpenCode", command: "opencode", args: [], icon: "<>" },
	{ id: "omsk", label: "OMSK CLI", command: "omsk", args: [], icon: "🦈" },
	{ id: "agy", label: "Antigravity CLI", command: "agy", args: [], icon: "🅰️" },
	{
		id: "shell",
		label: "Generic Shell",
		command: defaultShellCommand(),
		args: [],
		icon: ">$",
	},
];

export function harnessProfile(id: string): HarnessProfile | undefined {
	return HARNESS_PROFILES.find(p => p.id === id);
}
