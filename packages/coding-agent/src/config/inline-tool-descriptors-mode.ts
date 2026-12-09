import { classifyModel } from "@oh-my-pi/pi-catalog/identity";

/** Model metadata inspected when deciding whether to inline tool descriptors. */
export interface InlineToolDescriptorsModel {
	id: string;
	api?: string;
	provider?: string;
}

function isAntigravityAcp(model: string | InlineToolDescriptorsModel | null | undefined): boolean {
	if (!model) return false;
	if (typeof model === "string") {
		return model.trim().toLowerCase().startsWith("antigravity-cli/");
	}
	return (
		model.api === "antigravity-acp" ||
		model.provider === "antigravity-cli" ||
		model.id.trim().toLowerCase().startsWith("antigravity-cli/")
	);
}

/**
 * Resolves whether full tool descriptors should be inlined into the system
 * prompt (and stripped from provider tool schemas) for a given model and
 * setting.
 *
 * `auto` enforces a per-model policy: inline for Gemini models, off otherwise.
 * Gemini benefits from descriptors in-prompt; other providers keep them in the
 * tool schemas. `on`/`off` are explicit user overrides, except `antigravity-acp`
 * (`antigravity-cli`), which bridges tools exclusively over MCP and stalls if
 * `namespace functions` is inlined into `systemPrompt.append`.
 *
 * @param model Model id or model metadata used to classify `auto`.
 */
export function shouldInlineToolDescriptors(
	setting: "auto" | "on" | "off" | undefined,
	model: string | InlineToolDescriptorsModel | null | undefined,
): boolean {
	if (isAntigravityAcp(model)) return false;
	const modelId = typeof model === "string" ? model : model?.id;
	switch (setting ?? "auto") {
		case "on":
			return true;
		case "off":
			return false;
		default:
			return modelId !== undefined && classifyModel("", modelId, { lenient: true }).class === "gemini";
	}
}
