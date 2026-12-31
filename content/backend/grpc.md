---
title: gRPC
tags: [backend]
date: 2026-10-26
description: A gRPC service is a protobuf contract over HTTP/2, with unary, server-streaming, client-streaming and bidirectional calls.
---

gRPC is a way to call a function on another machine as if it were local. You describe the service in a `.proto` file: its methods and their request and response messages, usually as protocol buffers. Code generation then gives the server a set of methods to fill in and the client a **stub** with the same methods. Calling the stub sends the request and returns the response.

## How it rides on HTTP/2

- A **channel** is the client's handle on a server. It can use several HTTP/2 connections underneath.
- Each **call** is one HTTP/2 stream, so many calls share one connection.
- **Messages** travel in HTTP/2 data frames. The default frame is 16 KB, so a big message spans frames and small ones can share a frame.

## Four kinds of call

```mermaid
flowchart LR
  U[unary: 1 request, 1 response]
  SS[server streaming: 1 request, many responses]
  CS[client streaming: many requests, 1 response]
  BI[bidirectional: both sides stream]
```

- **Unary.** One request, one response. The response ends with a status code, an optional message and optional trailing metadata.
- **Server streaming.** One request, then the client reads responses until the server is done. Order is kept within the call.
- **Client streaming.** The client sends many requests, then waits for one response. The server may answer early or after reading everything.
- **Bidirectional.** Both sides send streams, and the two directions are independent. Order is kept within each direction.

## Deadlines and cancelling

The client can set a deadline. If it passes, the call fails with `DEADLINE_EXCEEDED`. Some languages take a timeout length, others a point in time. The server can check how much time is left.

Either side can cancel. Work stops, but anything already done stays done. There is no rollback.

### Both sides can disagree

The client and server each decide on their own whether the call worked. The server may finish and send its reply just as the client's deadline passes. If the client retries, the method runs twice.

So if an action must happen once, the server needs an idempotency key and a conditional update. gRPC does not give you that, see [[Idempotency]].

## Metadata

Metadata is a list of key-value pairs sent with a call, like HTTP headers. Keys are case-insensitive ASCII and must not start with `grpc-`. Binary values go under keys ending in `-bin`. gRPC does not read your metadata; it is the usual place for auth tokens and trace ids, so keep secrets you do not need out of it.

A channel has a state, such as connected or idle. Channel options change defaults like compression. How you close a channel depends on the language.

## Sources

- [gRPC core concepts](https://grpc.io/docs/what-is-grpc/core-concepts/)
- [Introduction to gRPC](https://grpc.io/docs/what-is-grpc/introduction/)
- [gRPC on HTTP/2](https://grpc.io/blog/grpc-on-http2/)
