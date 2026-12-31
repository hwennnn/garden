---
title: Go Concurrency
tags: [backend]
date: 2026-10-26
description: Goroutines and channels structure waiting and I/O; a mutex guards a shared field, and a channel passes a value.
aliases: [goroutine]
---

Go concurrency means running many **goroutines** at once and letting them talk through **channels**. The Go motto is "share memory by communicating": pass a value through a channel instead of having two goroutines poke at the same variable.

Concurrency is about structure, not speed. It pays off when you combine independent work or wait on I/O, such as network calls or disk reads. It rarely helps a fast in-memory algorithm or a chain of steps where each needs the one before. Benchmark before you add it.

## Goroutines

A goroutine is a function the Go runtime runs alongside others in the same address space. It is much cheaper to create and switch than an OS thread, and its stack starts small and grows as needed. You start one with `go f()`.

Every goroutine you start needs a way to finish. One that blocks forever on a channel nobody writes to is a leak: it holds memory until the program exits.

Before Go 1.22, a `for` loop reused one variable for every iteration, so goroutines that captured it often all saw the last value. Since Go 1.22, each iteration gets a fresh variable, so the example below works as you'd expect. It uses `wg.Go` (Go 1.25+), which starts the goroutine and tracks it in one call, so you can't forget `Add` or `Done`.

```go
var mu sync.Mutex
var wg sync.WaitGroup
total := 0
for i := 1; i <= 3; i++ {
	wg.Go(func() {
		mu.Lock()
		defer mu.Unlock()
		total += i
	})
}
wg.Wait()
fmt.Println(total) // 6
```

## Channels

- An **unbuffered** channel (the default) makes the sender wait until a receiver takes the value.
- A **buffered** channel makes the sender wait only when the buffer is full. Use one when you know how many goroutines will send, or when you want to cap how much work is queued.
- The sender closes the channel, never the receiver.
- Sending on a closed channel, or closing it twice, panics.
- Receiving from a closed channel first drains what's left in the buffer, then returns the zero value.
- A nil channel blocks forever on send and receive, and panics on close.

## Channel or mutex?

| Need | Use |
|---|---|
| Hand a value from one goroutine to another | channel |
| Coordinate goroutines (done, cancel, timeout) | channel with `select` |
| Protect a shared struct field | mutex |
| A channel shows up as hot in a profile | mutex, after a benchmark |

`sync.Mutex` lets one goroutine in at a time. `sync.RWMutex` lets many readers in at once, or one writer. A Go mutex is not reentrant, so locking it twice from the same goroutine deadlocks. Don't copy a mutex after first use, `defer` the unlock, and avoid holding the lock while calling code you don't control.

`sync.Map` suits two cases: keys that are written once and read many times (a cache that only grows), or goroutines that each work on their own separate set of keys. For most other cases a plain map with a mutex is simpler. Other common helpers are `sync.WaitGroup` (wait for a group to finish), `sync.Once` (run setup once) and the `context` package for cancellation and timeouts.

## Common production mistakes

- **Missing context deadlines.** Every outbound HTTP and DB call should take a `context.Context` with a timeout; without one, a hung dependency pins goroutines indefinitely ([[remote-calls-and-deadlines|Remote Calls and Deadlines]]).
- **Unbounded fan-out.** Spawning one goroutine per item on large inputs creates memory and GC spikes; bound concurrency with a worker pool or semaphore, and always stop `time.Ticker` instances so they do not leak.
- **Copying a mutex.** Passing a struct containing a `sync.Mutex` by value copies the lock state and causes subtle races or deadlocks; pass a pointer instead.
- **New `http.Client` per request.** Creating a fresh client on every call throws away its pool of open TCP connections, forcing a new handshake each time and piling up half-closed (`TIME_WAIT`) sockets; share one configured `http.Client` with explicit timeouts ([Go net/http docs](https://pkg.go.dev/net/http), [Go concurrency mistakes](https://x.com/0xlelouch_/status/2087542843212439846)).

For how goroutines compare with coroutines in other languages, see [[Coroutines]].

## Sources

- [Package net/http](https://pkg.go.dev/net/http)
- [Top 10 Go production mistakes](https://x.com/0xlelouch_/status/2087542843212439846)
- [Learning Go](https://www.oreilly.com/library/view/learning-go/9781492077206/)
- [Package sync](https://pkg.go.dev/sync)
- [Fixing for loops in Go 1.22](https://go.dev/blog/loopvar-preview)
- [Go tutorial examples repo](https://github.com/hwennnn/golang-tutorials)
