---
title: Agent Guardrails
description: Checks on input, output, tool calls and run size that stop an agent from doing harm, and where each one belongs in the loop.
tags: [ai-infra, security]
date: 2026-12-07
---

Guardrails are checks around a model and its tools that stop bad input, bad output and bad actions. The model proposes. Your code decides what runs. A guardrail is any rule in that code that can say no.

The OpenAI Agents SDK splits guardrails by where they run. Input guardrails check the user's first message, output guardrails check the final answer, and tool guardrails run before and after each function-tool call ([guardrails](https://openai.github.io/openai-agents-python/guardrails/)).

```mermaid
flowchart TD
  In[User input] --> IG{Input check}
  IG -->|pass| Model
  Model -->|proposes a tool call| P{Permission}
  P -->|deny| Err[Return an error to the model]
  P -->|ask| H[Human approves or rejects]
  P -->|allow| Tool
  H -->|yes| Tool[Run the tool]
  H -->|no| Err
  Tool -->|result| Model
  Model -->|final answer| OG{Output check}
  OG -->|pass| Out[Reply]
  Lim[Limits: steps, calls, cost] -.-> Model
```

## Input and output checks

A guardrail can be a small, cheap model or a classifier. The OpenAI docs give the example of a fast model that blocks off-topic requests so the expensive model never starts ([guardrails](https://openai.github.io/openai-agents-python/guardrails/)). Anthropic describes the same idea: one model instance handles the query while another screens it, which tends to work better than one call doing both jobs ([Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)).

Pick a mode. A guardrail that runs in parallel with the agent is fastest, but the agent may already have used tokens and run tools when the guardrail trips. A blocking guardrail finishes before the agent starts, which avoids that cost and any side effects ([guardrails](https://openai.github.io/openai-agents-python/guardrails/)).

Placement matters in multi-agent systems. In that SDK, input guardrails run only for the first agent and output guardrails only for the agent that gives the final answer. Checks around each function-tool call need tool guardrails ([guardrails](https://openai.github.io/openai-agents-python/guardrails/)). Text checks lower the risk of [[prompt-injection|prompt injection]] but can't rule it out ([agent safety](https://developers.openai.com/api/docs/guides/agent-builder-safety)), so rely on the next layers too.

## Tool permissions

Most damage comes through tools. OWASP names three root causes of excessive agency: too much functionality, too many permissions, and too much autonomy ([LLM06: Excessive Agency](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/)). Its fixes read like a checklist:

- Offer only the tools the task needs.
- Prefer narrow tools over open-ended ones. A "write this file" tool is safer than "run any shell command".
- Give tools the least privilege, such as a read-only database identity.
- Run tools as the current user, not a shared admin account.
- Check authorization in the downstream system, not in the model's judgment.

Claude Code shows a practical rule order. Each call matches a deny, ask or allow rule, checked in that order, and the first match wins. A broad deny can't be undone by a narrower allow ([permissions](https://code.claude.com/docs/en/permissions)). Unknown tools should fall to deny.

```python
SAFE_CMDS = {"ls", "pytest"}
SHELL_META = set(";&|<>$`()\n")

def inside(path, root):
    return pathlib.Path(root).resolve() in pathlib.Path(root, path).resolve().parents

def decide(call, root):
    name, args = call["name"], call["args"]
    if name == "read_file":
        return "allow" if inside(args["path"], root) else "deny"
    if name == "edit_file":
        return "ask" if inside(args["path"], root) else "deny"
    if name == "shell":
        cmd = args["cmd"]
        plain = not (SHELL_META & set(cmd))
        return "allow" if plain and shlex.split(cmd)[0] in SAFE_CMDS else "ask"
    return "deny"  # unknown tools never run
```

### An allow-list that lets everything through
**Symptom:** `ls; rm -rf ~` runs without a prompt.

**Cause:** The check looked only at the first word, `ls`. The shell runs the whole string.

**Fix:** Reject shell metacharacters, as above, or run commands as an argument list with no shell. For the shell tool, add a [[untrusted-code-sandbox|sandbox]] too, because string checks are easy to get wrong.

## Approvals

A person should approve actions with a big blast radius, such as sending, deleting, paying or posting. OWASP lists user approval for high-impact actions as a mitigation ([LLM06](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/)). Show the real destination and arguments in the prompt ([agent safety](https://developers.openai.com/api/docs/guides/agent-builder-safety)).

Too many prompts backfire. Anthropic calls this approval fatigue: people stop reading what they approve. Its answer was to define a sandbox in which the agent works freely, and it reports that sandboxing cut permission prompts by 84% in internal use. It says a useful sandbox needs both filesystem and network isolation ([sandboxing](https://www.anthropic.com/engineering/claude-code-sandboxing)). Ask only when the action leaves the safe zone.

A paused run must resume cleanly. The Agents SDK resumes a run that stopped for approval from the same stored session ([sessions](https://openai.github.io/openai-agents-python/sessions/)).

## Limits

Limits cap the damage when everything else fails. Anthropic's advice for agents is to include stopping conditions such as a maximum number of iterations ([Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)). OWASP adds logging and rate-limiting. They don't prevent a bad action, but they limit its size and help you spot it ([LLM06](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/)). [[agent-budgets|Agent Budgets]] covers cost and token caps.

```python
def gate(call, root, approve, calls_so_far, max_calls=20):
    if calls_so_far >= max_calls:
        return "error: tool-call limit reached"
    verdict = decide(call, root)
    if verdict == "ask" and not approve(call):
        verdict = "deny"
    return None if verdict == "allow" or verdict == "ask" else f"error: {call['name']} denied"
```

`gate` returns `None` when the call may run, and an error string otherwise. Put it between the model's reply and the tool call in the loop from [[minimal-coding-agent|Build a Minimal Coding Agent]].

## Put rules in code

A prompt that says "never delete files" is advice. Claude Code's docs say instruction files are read as context and are not enforced configuration. To block an action whatever the model decides, they use a hook that runs before the tool ([memory docs](https://code.claude.com/docs/en/memory)). Test each guardrail with a stub model, as in [[testing-agents-and-harnesses|Testing Agents and Harnesses]]: send the forbidden call and assert it never ran.

> [!important]
> Enforce guardrails in code the model can't edit or talk around. Treat a prompt as a hint.

## Sources
- [Guardrails (OpenAI Agents SDK)](https://openai.github.io/openai-agents-python/guardrails/)
- [LLM06:2025 Excessive Agency (OWASP)](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/)
- [Configure permissions (Claude Code)](https://code.claude.com/docs/en/permissions)
- [Making Claude Code safer with sandboxing](https://www.anthropic.com/engineering/claude-code-sandboxing)
- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- [Safety in building agents (OpenAI)](https://developers.openai.com/api/docs/guides/agent-builder-safety)
- [How Claude remembers your project](https://code.claude.com/docs/en/memory)
