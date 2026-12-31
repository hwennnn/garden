---
title: Phone Agents on Android
description: How an on-device agent drives any Android app on a hidden virtual screen, using a shell-level helper started over wireless debugging plus the accessibility service.
tags: [ai-infra]
date: 2026-10-31
---

A phone agent is an [[agent-harness|agent loop]] that runs on your Android phone and operates the apps on it for you: it reads the screen, taps, types and scrolls. Any installed app works with no per-app integration, because the agent looks at the screen like a person does.

The hard part is doing this without root, without a computer, and without taking over the screen you are using. One open-source agent, Mika, solves it by combining two Android features: a shell-level helper and the accessibility service.

## How it gets control

```mermaid
flowchart LR
  App[agent app] -->|pairs once| ADB[wireless debugging]
  ADB -->|starts| Helper[helper process, shell identity]
  Helper --> Display[virtual display]
  App --> A11y[accessibility service]
  A11y -->|read tree, gestures| Display
  Display --> Target[target app runs here]
```

- **A shell-level helper.** The app pairs with the phone's own wireless debugging once, using the 6-digit pairing code. It speaks the ADB protocol itself, so no computer is needed. Through that connection it starts a helper process that runs with shell identity, the same rights you get from `adb shell`. This is similar to how Shizuku-style tools work.
- **A virtual display.** The helper creates a separate screen the same size as the real one. Target apps open there, so you keep using your phone while the agent works. On Android 14 and up that screen has its own input focus. On 12 and 13, background work can briefly steal focus from your main screen.
- **The accessibility service.** It reads each app's control tree and performs gestures on a chosen display.

If wireless debugging gets turned off (after a reboot or a Wi-Fi change), the app can turn it back on and reconnect, with your permission.

## Reading screens the tree can't describe

Some apps draw their own UI or leave controls unnamed, so the accessibility tree is thin. Each screen read first checks whether the tree is good enough: enough named elements, and no big blank region in the app window. If not, on-device text recognition (shipped inside the APK) reads the visible text, with a position and tap point for each line. A vision-capable model can also find icons and input fields from a screenshot. Screens that block screenshots, such as password and payment pages, are not read.

## Keeping actions safe and quick

Every action that changes the outside world goes through a single executor. The order is fixed: guard checks, lock-screen check, irreversible-action check and consent, run, verify the effect, record.

| Situation | What happens |
|---|---|
| Spending money (order, payment) | Asks you first by default; you pay yourself |
| Login, verification code | Notifies you; the app moves to your main screen, you hand it back |
| Sending messages, submitting forms | Done directly in the default mode |
| Repeated sends on one site or app | Random 8 to 20 second gaps between them |

To cut model round trips, the agent can pass a list of 1 to 20 known steps in one call. Each step can carry a wait condition (text appears, text disappears, a certain app is in front, the screen is stable). Code reads the screen and waits for that condition, instead of asking the model whether the page is still loading.

> [!important]
> The combination that makes it work: shell rights from wireless debugging for the hidden screen, and the accessibility service for reading and tapping. Neither alone is enough.

Related: [[prompt-injection|Prompt Injection]], [[agent-budgets|Agent Budgets]].

## Sources

- [Mika on GitHub](https://github.com/wangzan101/Mika)
- [Mika open-source announcement](https://x.com/wangzan101/status/2115957353648664966)
- [Fast phone control with adb plus accessibility](https://x.com/xiaoduoya_/status/2116161546183418310)
