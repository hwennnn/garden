---
title: HTTP Versions
tags: [os-networking]
date: 2026-10-26
aliases: [HTTP]
description: "HTTP/1.1, HTTP/2 and HTTP/3 speak the same requests and responses but move them over connections differently."
---

HTTP/1.1, HTTP/2 and HTTP/3 all carry the same thing: a method, a path, headers and a body. What changes between versions is how those messages travel over the network.

Think of HTTP/3 as HTTP/2's ideas rebuilt on top of UDP, so one lost packet no longer holds up everything else.

```mermaid
flowchart TB
  H1[HTTP/1.1<br/>text, one request at a time] --> TCP1[TCP]
  H2[HTTP/2<br/>binary frames, many streams] --> TLS2[TLS] --> TCP2[TCP]
  H3[HTTP/3<br/>streams] --> QUIC[QUIC<br/>reliability + TLS 1.3] --> UDP[UDP]
```

## HTTP/1.1: one request at a time

Messages are plain text. A connection stays open by default (keep-alive), so the next request skips the TCP handshake. But each connection handles one request at a time. Pipelining, sending several requests without waiting, exists in the spec but is rarely used, so browsers open several connections per site instead.

## HTTP/2: many streams on one connection

HTTP/2 splits messages into binary frames. Each request gets its own stream, and frames from many streams interleave on one TCP connection. Headers are compressed with HPACK, which helps because requests repeat the same headers.

The catch is TCP itself. TCP delivers bytes in order, so if one packet is lost, every stream on that connection waits for the resend. This is TCP head-of-line blocking.

## HTTP/3: streams over QUIC

HTTP/3 runs over QUIC, which runs over UDP. QUIC does its own retransmission per stream, so a lost packet only stalls the stream it belonged to. TLS 1.3 is built into QUIC, so transport and encryption setup happen in one handshake.

A QUIC connection is identified by a connection ID instead of the IP and port. When a phone switches from Wi-Fi to mobile data, the connection can move to the new address instead of starting over.

## Side by side

| | HTTP/1.1 | HTTP/2 | HTTP/3 |
|---|---|---|---|
| Format | text | binary frames | binary frames |
| Requests per connection at once | one | many | many |
| Transport | TCP | TCP | QUIC over UDP |
| A lost packet stalls | that connection | all streams | only its stream |
| Encryption | optional TLS | TLS in practice | always (TLS 1.3) |

## Two-way protocols

Plain HTTP is request then response. When the server needs to push data whenever it likes, other protocols sit beside it:

- **WebSocket** starts as an HTTP request, then upgrades to a full-duplex channel over the same TCP connection. It suits chat and live dashboards.
- **gRPC** streams messages both ways over HTTP/2. See [[gRPC]].

For the transport underneath, see [[TCP and UDP]]. For how a request travels from browser to server, see [[Request Path]].

## Sources

- [RFC 9112: HTTP/1.1](https://www.rfc-editor.org/rfc/rfc9112)
- [RFC 9113: HTTP/2](https://www.rfc-editor.org/rfc/rfc9113)
- [RFC 9114: HTTP/3](https://www.rfc-editor.org/rfc/rfc9114)
- [RFC 9000: QUIC](https://www.rfc-editor.org/rfc/rfc9000)
- [RFC 6455: The WebSocket Protocol](https://www.rfc-editor.org/rfc/rfc6455)
