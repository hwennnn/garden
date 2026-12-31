---
title: React Local State
description: When useState starts to pile up, group or derive it, and move complex updates into a reducer with useReducer and dispatch.
tags: [frontend]
date: 2026-10-30
---

Local state is the data a React component remembers between renders, like a form field or whether a menu is open. `useState` is the simple tool for it. `useReducer` moves all the update logic for that state into one function.

This matters most when code is written fast, by people or by coding agents. The easy move is to add one more `useState` for every new need. Soon a component has nine pieces of state that should have been one, and keeping them in sync is where the bugs live.

## Why piles of useState break

Each extra state variable is one more thing every event handler has to remember to update. Common problems:

- **Contradictions.** `isSending` and `isSent` can both end up `true` if one setter call is forgotten.
- **Redundant state.** `fullName` stored next to `firstName` and `lastName` goes stale the moment one handler skips it.
- **Duplicated state.** Storing a copy of the selected object, not its id, means editing that object leaves the selection showing old data.
- **Sync effects.** Copying props into state with `useEffect` adds an extra render and another place to forget a dependency.

The fixes are plain. Merge state that always changes together. Replace clashing booleans with one `status` value. Calculate anything you can during render instead of storing it.

## Moving to useReducer

A reducer is a pure function: it takes the current state and an action and returns the next state. Event handlers stop saying how to change state and only say what happened.

```js
function formReducer(state, action) {
  switch (action.type) {
    case 'submitted':
      return { ...state, status: 'sending' };
    case 'succeeded':
      return { ...state, status: 'sent' };
    default:
      throw Error('Unknown action: ' + action.type);
  }
}

const initial = { text: '', status: 'typing' };
const [state, dispatch] = useReducer(formReducer, initial);
dispatch({ type: 'submitted' });
```

| | `useState` | `useReducer` |
|---|---|---|
| Code size | Less up front | Reducer plus actions |
| Simple toggles | Easy to read | Overkill |
| Many handlers, related fields | Logic spread across handlers | Logic in one place |
| Debugging | Hard to see who set what | Log every action in the reducer |
| Testing | Through the component | Test the reducer on its own |

`useState` is fine for a simple on/off switch. Reach for a reducer when one component has several related fields or keeps hitting bugs from wrong updates. The two are equivalent, so you can convert back and forth and mix them in one component.

Two rules keep reducers clean. A reducer must be pure: no requests, timers or alerts inside it. Each action should describe one user interaction, like `reset_form`, not five separate `set_field` calls.

## Enforcing it with lint

A rule in an agent's instructions can be ignored. A lint error can't, and the agent sees it on its own lint run. ESLint's `no-restricted-imports` can ban the `useState` import from `react`, and its `message` field tells the reader what to use instead.

```js
"no-restricted-imports": ["error", {
  paths: [{
    name: "react",
    importNames: ["useState"],
    message: "Use useReducer, or derive the value in render."
  }]
}]
```

Put the alternative in the message, since the error text becomes the next prompt. A bare ban tends to push an agent toward the next workaround. The React Hooks lint rule `set-state-in-effect` also flags state set synchronously inside an effect, which catches the derive-in-an-effect habit.

> [!important]
> Before adding state, ask if the value can be calculated from props or existing state. If it can, don't store it.

Related: [[engineering-practice/agent-friendly-codebase|Agent-Friendly Codebase]], [[engineering-practice/code-review|Code Review]].

## Sources

- [Post on banning useState in React apps](https://x.com/mattpocockuk/status/2115442777647726835)
- [Reply suggesting useReducer and lint rules for complex local state](https://x.com/vikingmute/status/2115797935401369801)
- [Reply on enforcing the ban with ESLint](https://x.com/BitsandMettle/status/2115489990239252673)
- [Reply on putting the alternative in the lint message](https://x.com/buildwith_yash/status/2115486242683163111)
- [Extracting State Logic into a Reducer](https://react.dev/learn/extracting-state-logic-into-a-reducer)
- [Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure)
- [set-state-in-effect lint rule](https://react.dev/reference/eslint-plugin-react-hooks/lints/set-state-in-effect)
- [ESLint no-restricted-imports](https://eslint.org/docs/latest/rules/no-restricted-imports)
