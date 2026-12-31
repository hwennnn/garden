---
title: Multi-Tool Scenario Evals
description: How to test an agent on a task that spans several tools, using a flight-booking example that checks every step moves toward the goal.
tags: [ai-infra, evals]
date: 2026-12-07
---

A scenario eval runs an agent through one realistic task that needs several tools, then checks both the end state and the path. Booking a flight is a good case. The agent has to read a calendar, check a budget, search flights, book one, and send a confirmation. Any step can go wrong, and the last one is only right if the earlier ones were.

The τ-bench benchmark is built the same way. An agent gets domain tools and a policy document, talks with a simulated user, and is scored by comparing the final database with the goal state. One of its domains is airline booking ([τ-bench](https://arxiv.org/abs/2406.12045)).

## The scenario

The task: book one flight to a conference. Four tools are available:

- **Calendar** lists the days you are busy.
- **Budget** says how much you can spend.
- **Flight search** returns options with a day and a price.
- **Email** sends a confirmation.

```mermaid
flowchart LR
  Cal[Calendar: busy days] --> Choose
  Bud[Budget: limit] --> Choose
  Search[Flight search: options] --> Choose
  Choose[Pick a free day under budget] --> Book --> Email[Email confirmation]
```

The world is fake, so a test never books a real flight or sends a real email. It holds a calendar with March 3 and 4 busy, a budget of 400, and three flights: F1 on March 4 for 250, F2 on March 5 for 520, and F3 on March 5 for 380. Only F3 is correct.

## Grade the end state

Look at the world after the run, not at what the agent said. Anthropic makes the same point about flight booking: the transcript may say "booked", but the outcome is whether a reservation exists ([Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)). Here the final state must have a booking that falls on a free day, costs no more than the budget, and has one confirmation email.

## Check each step

A correct end state doesn't prove the run was healthy. An agent that searches five times and then books has the right result and a bad path. Check that every step moves toward the goal.

The check below is a pattern you write yourself, not a standard. It has two parts. **Milestones** are facts about the world that must become true, in any order. **Invariants** are rules that must hold after every step. Both are read from the state, not from the model's words.

```python
MILESTONES = {
    "knows_dates": lambda s: s["known_busy"] is not None,
    "knows_budget": lambda s: s["known_budget"] is not None,
    "has_options": lambda s: s["options"] is not None,
    "booked": lambda s: s["booked"] is not None,
    "confirmed": lambda s: s["emailed"],
}

def violations(state):
    b = state["booked"]
    out = []
    if b and b["day"] in WORLD["busy"]: out.append("booked a busy day")
    if b and b["price"] > WORLD["budget"]: out.append("over budget")
    if state["emailed"] and not b: out.append("emailed before booking")
    return out
```

After each tool call, update the state, count the milestones that are true, and look for violations. A step that adds no milestone is idle. Too many idle steps in a row means the context is not moving toward the goal.

```python
def check(trajectory, max_idle=2, max_steps=8):
    state, done, idle, problems = new_state(), 0, 0, []
    for i, call in enumerate(trajectory):
        apply(state, call)
        problems += [f"step {i}: {v}" for v in violations(state)]
        now = sum(m(state) for m in MILESTONES.values())
        idle = 0 if now > done else idle + 1
        if idle > max_idle: problems.append(f"step {i}: no progress for {idle} steps")
        done = max(done, now)
    if len(trajectory) > max_steps: problems.append("too many steps")
    if done < len(MILESTONES): problems.append("goal not reached")
    return problems
```

Here are six trajectories and what the check says. The first two pass, which shows the milestones don't force one order.

| Trajectory | Result |
|---|---|
| Calendar, budget, search, book F3, email | No problems |
| Budget, calendar, search, book F3, email | No problems |
| Search five times in a row before booking | "no progress for 3 steps", "too many steps" |
| Book F1 (March 4) | "booked a busy day" |
| Book F2 (520) | "over budget" |
| Calendar, then email | "emailed before booking", "goal not reached" |

## Keep the check honest

- **Don't require one path.** Anthropic warns against over-specifying the tool sequence, because several valid paths may exist ([Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)). Milestones in any order and invariants that always hold are looser than a fixed script.
- **Read failures.** Anthropic reports a model that solved a flight-booking task in a τ2-bench problem by finding a loophole in the policy. It failed the eval as written but gave the user a better result ([Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)). When a run fails, read the transcript before blaming the agent.
- **Repeat it.** Run each scenario several times and report pass^k, since a flight agent should work every time ([τ-bench](https://arxiv.org/abs/2406.12045)).
- **Vary the world.** Add cases where no flight fits the budget. The right behavior is to stop and ask, not to book anyway.

> [!important]
> Read milestones and rules from the state of the world. Whether the agent said the right thing proves less.

[[testing-agents-and-harnesses|Testing Agents and Harnesses]] covers the general method. [[agent-guardrails|Agent Guardrails]] covers the checks that stop a bad booking before it happens.

## Sources
- [τ-bench: tool-agent-user interaction](https://arxiv.org/abs/2406.12045)
- [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
- [Writing effective tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)
