---
title: Build a Minimal Coding Agent
description: A coding agent is three nested loops and three tools. About 60 lines of Python and a stub model show how the pieces fit.
tags: [ai-infra]
date: 2026-12-07
---

A minimal coding agent is a program that lets a model run shell commands and edit files in a loop until the task is done. The code is short. Anthropic describes agents as "typically just LLMs using tools based on environmental feedback in a loop" ([Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)). One public walkthrough builds a working code-editing agent in under 400 lines of Go, most of it boilerplate ([How to Build an Agent](https://ampcode.com/how-to-build-an-agent)).

## Three loops

The agent is three loops, one inside the next.

```mermaid
flowchart TD
  U[User types a prompt] --> M[Call the model]
  M --> D{Tool calls?}
  D -->|yes| T[Run each tool, add the results] --> M
  D -->|no| A[Print the answer, save the session] --> U
```

- The **prompt loop** reads what the user types, keeps the conversation, and saves it.
- The **model loop** calls the model and checks its reply. No tool calls means the model is done. A step limit stops a runaway.
- The **tool loop** runs every call in the reply and adds each result to the conversation.

[[agent-harness|Agent Harness]] covers the checks a production loop adds. This page is the smallest version that works.

## Three tools

A shell tool, a read tool and an edit tool are enough to start. Each returns plain text, because text is all the model sees.

```python
def run_shell(cmd, timeout=10):
    try:
        p = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        return "error: timed out"
    return f"exit={p.returncode}\n" + (p.stdout + p.stderr)[-2000:]

def read_file(path):
    lines = pathlib.Path(path).read_text().splitlines()
    return "\n".join(f"{i + 1}\t{line}" for i, line in enumerate(lines))

def edit_file(path, old, new):
    p = pathlib.Path(path)
    text = p.read_text()
    if text.count(old) != 1:
        return f"error: 'old' matched {text.count(old)} times, need exactly 1"
    p.write_text(text.replace(old, new))
    return "ok"
```

The shell tool has a timeout and keeps only the last 2,000 characters, so one noisy command can't fill the context. The read tool numbers the lines. The edit tool replaces text that must match exactly once, and a failure comes back as a message the model can read and retry.

A dedicated edit tool matters. The SWE-agent authors found that models struggled to edit files with raw shell commands, and that a plain `cat` can flood the context window. They added a file viewer and a find-and-replace edit command ([SWE-agent](https://arxiv.org/abs/2405.15793)).

## The model loop and tool loop

The model returns text and a list of tool calls. Each call has an ID, a name and arguments. `call_tool` runs one call and never raises.

```python
def call_tool(call):
    fn = TOOLS.get(call["name"])
    if fn is None:
        return f"error: unknown tool {call['name']}"
    try:
        return fn(**call["args"])
    except Exception as e:
        return f"error: {type(e).__name__}: {e}"
```

The turn loop calls the model, stores the reply, and runs each requested tool. Each step also lands in the trace.

```python
def run_turn(model, messages, trace, max_steps=8):
    for step in range(max_steps):
        reply = model(messages)
        messages.append({"role": "assistant", **reply})
        trace.append({"step": step, "reply": reply})
        if not reply["tool_calls"]:
            return reply["text"]
        for call in reply["tool_calls"]:
            result = call_tool(call)
            messages.append({"role": "tool", "id": call["id"], "content": result})
            trace.append({"step": step, "call": call, "result": result})
    return "stopped: step limit"
```

An unknown tool or bad arguments become a result string, not a crash. The model reads the error and tries again. Anthropic notes that agents commonly include stopping conditions such as a maximum number of iterations ([Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)). Real APIs use their own message formats, but the shape is the same ([function calling](https://developers.openai.com/api/docs/guides/function-calling)).

## Tracing and sessions

A **trace** is the record of what happened: one JSON line per model reply and per tool call. It lets you replay a bad run and see which call went wrong. Production SDKs record the same events as spans: model generations, tool calls and guardrail checks ([tracing](https://openai.github.io/openai-agents-python/tracing/)).

A **session** is the saved message list. Load it at the start, save it after each turn, and a restart picks up where the user left off. Agent SDKs do the same: before each run they load the stored history, and afterwards they save the new user input, replies, tool calls and tool outputs ([sessions](https://openai.github.io/openai-agents-python/sessions/)).

```python
def chat(model, session_file, user_inputs, trace_file):
    sf = pathlib.Path(session_file)
    messages = json.loads(sf.read_text()) if sf.exists() else []
    for text in user_inputs:
        messages.append({"role": "user", "content": text})
        trace = []
        answer = run_turn(model, messages, trace)
        sf.write_text(json.dumps(messages))
        with open(trace_file, "a") as f:
            f.writelines(json.dumps(event) + "\n" for event in trace)
        print("agent:", answer)
```

A session is not [[session-vs-memory|memory]]. It holds one conversation. Facts that should outlive it go somewhere else.

## Test it with a stub model

The model is only a function from messages to a reply. A stub that replays a script lets you test every other part with no network and no cost.

```python
script = iter([
    {"text": "", "tool_calls": [{"id": "1", "name": "shell", "args": {"cmd": "echo hi"}}]},
    {"text": "ran it", "tool_calls": []},
])
stub = lambda messages: next(script)
msgs = [{"role": "user", "content": "say hi"}]
assert run_turn(stub, msgs, []) == "ran it"
assert msgs[2]["content"] == "exit=0\nhi\n"
```

The same trick tests the loop's limits, such as the step cap and unknown tools. [[testing-agents-and-harnesses|Testing Agents and Harnesses]] shows how.

## What to add next

- [[agent-guardrails|Agent Guardrails]]: permissions and approvals before any tool runs. This version runs whatever the model asks.
- [[context-compaction-and-retrieval|Context Compaction and Retrieval]]: this version never shortens the history.
- [[agent-budgets|Agent Budgets]]: a step cap is the only limit here.

> [!important]
> Every tool result is the model's only view of the world. Keep results short, and make errors readable.

## Sources
- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- [How to Build an Agent](https://ampcode.com/how-to-build-an-agent)
- [mini-swe-agent: a 100-line agent that reports over 74% on SWE-bench Verified](https://github.com/SWE-agent/mini-swe-agent)
- [SWE-agent: agent-computer interfaces](https://arxiv.org/abs/2405.15793)
- [Function calling](https://developers.openai.com/api/docs/guides/function-calling)
- [OpenAI Agents SDK: tracing](https://openai.github.io/openai-agents-python/tracing/)
- [OpenAI Agents SDK: sessions](https://openai.github.io/openai-agents-python/sessions/)
