---
title: TCP and UDP
tags: [os-networking]
date: 2026-10-26
aliases: [TCP, UDP]
description: "TCP is a reliable, ordered byte stream set up with a handshake. UDP sends independent datagrams with no delivery promise."
---

TCP and UDP are the two main ways programs send data over IP. TCP gives you a reliable, ordered stream of bytes. UDP sends separate packets, called datagrams, and makes no promise that they arrive.

Think of TCP as a phone call: you connect first, and everything said arrives in order. UDP is more like postcards: each one travels alone, and some may get lost or arrive out of order.

## Side by side

| | TCP | UDP |
|---|---|---|
| Setup | 3-way handshake; closed with FIN/ACK | none, just send |
| Delivery | acknowledged, resent if lost, in order | may be lost, duplicated or reordered |
| Data shape | a byte stream, no message boundaries | one datagram = one message |
| Speed control | flow control and congestion control | none built in |
| Header size | 20 to 60 bytes | 8 bytes |
| One lost packet | stalls everything behind it | affects only that datagram |
| Multicast (one sender, many receivers) | no | yes |

## The TCP handshake

Before any data flows, the two sides agree on starting sequence numbers. Every byte after that is numbered, which is how the receiver puts them back in order and spots gaps.

```mermaid
sequenceDiagram
  participant C as Client
  participant S as Server
  C->>S: SYN (my seq = x)
  S->>C: SYN-ACK (my seq = y, ack x+1)
  C->>S: ACK (ack y+1)
  C->>S: data...
```

TCP also slows down when the network looks busy. Congestion control algorithms like Reno, CUBIC and BBR decide how fast to send.

## When to pick which

Use **TCP** when every byte must arrive, in order: web pages, APIs, file transfers, database connections.

Use **UDP** when late data is useless or the app wants to handle loss itself:

- **DNS** lookups are one small question and one answer, so a handshake would double the cost.
- **Voice, video and games** would rather skip a lost frame than wait for it.
- **Live feeds to many receivers** use UDP multicast. Senders number each packet, and a receiver that sees a gap fetches the missing data over a separate recovery channel.
- **QUIC** builds its own reliability on top of UDP, and HTTP/3 runs on QUIC. See [[HTTP Versions]].

## Gotchas

### Messages get merged or split

**Symptom:** the receiver reads half a message, or two messages glued together.

**Cause:** TCP is a byte stream. It keeps no message boundaries.

**Fix:** frame messages yourself, for example with a length prefix before each one.

### Small writes are slow

**Symptom:** small request and response messages take much longer than the network round trip.

**Cause:** Nagle's algorithm holds small writes until earlier data is acknowledged, and the other side's delayed ACK makes it wait.

**Fix:** set `TCP_NODELAY` on the socket for latency-sensitive traffic.

## The socket calls

A server calls `socket`, `bind`, `listen`, then `accept` for each new client, then `recv` and `send`. A client calls `socket`, then `connect`. To handle many sockets on one thread, Linux offers non-blocking sockets with `epoll`, and the newer `io_uring`. For the full trip from URL to page, see [[Request Path]].

## Sources

- [RFC 9293: Transmission Control Protocol](https://www.rfc-editor.org/rfc/rfc9293)
- [RFC 768: User Datagram Protocol](https://www.rfc-editor.org/rfc/rfc768)
- [RFC 896: Congestion control in IP/TCP (Nagle's algorithm)](https://www.rfc-editor.org/rfc/rfc896)
- [tcp(7): TCP_NODELAY](https://man7.org/linux/man-pages/man7/tcp.7.html)
- [RFC 1112: Host extensions for IP multicasting](https://www.rfc-editor.org/rfc/rfc1112)
