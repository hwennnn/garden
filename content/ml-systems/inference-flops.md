---
title: Counting Inference FLOPs
description: How to count the multiplications in prefill and decode, including KV cache generation and attention, for a 7-billion-parameter model.
tags: [ml-systems]
date: 2027-01-01
---

A FLOP is one floating-point operation, such as multiplying or adding two decimal numbers. Counting FLOPs tells you how much math a language model does for each token, before you measure how long the GPU takes.

Take the vectors $[1, 2]$ and $[3, 4]$. Multiply matching entries and add: $1 \times 3 + 2 \times 4 = 11$. This is a **dot product**. By convention, count 2 FLOPs per pair, one multiply and one add, so this costs 4 FLOPs. Multiplying a vector of length 3 by a $3 \times 5$ weight matrix then costs $2 \times 3 \times 5 = 30$ FLOPs. Each weight used costs about 2 FLOPs per token.

## One layer, step by step

A language model splits text into **tokens**, pieces of words, and turns each token into a list of numbers called a vector. The length of that vector is the hidden size $d$. Each layer repeats the steps below with its own learned weights (see [[Transformers]] and [[Attention]]).

```mermaid
flowchart TD
  X["X (T × d)"] --> Q["Q = X W_Q"]
  X --> K["K = X W_K, V = X W_V"]
  K --> C[(KV cache)]
  Q --> S["scores = Q Kᵀ / sqrt(d_h)"]
  C -->|keys| S
  S --> A["weights = softmax(scores)"]
  A --> M["A times values"]
  C -->|values| M
  M --> O["output projection"]
  O --> F[feed-forward network]
```

Put $T$ new tokens into a matrix $X$ with $T$ rows and $d$ columns. Multiplying $X$ by a weight matrix is called a **projection**. $Q$ holds the queries (what each token looks for), $K$ the keys (what each token is matched on), and $V$ the values (what each token passes along).

In full multi-head attention, $Q$, $K$ and $V$ are split into $h$ heads of width $d_h = d / h$. The transpose $K^\top$ flips $K$ so rows become columns. For one head:

$$
(T \times d_h) \times (d_h \times S) = T \times S
\qquad
(T \times S) \times (S \times d_h) = T \times d_h
$$

Here $S$ is the number of tokens the layer can read. The first product scores every new query against every key. Softmax turns each row into positive weights that sum to 1. The second product uses those weights to mix the values. The heads are then joined and passed through an output projection.

## A 7B model, counted

Use the [Llama 2 7B configuration](https://huggingface.co/NousResearch/Llama-2-7b-hf/blob/main/config.json): 32 layers, $d = 4096$, 32 query heads and 32 key-value heads. Its feed-forward network uses 3 matrices: two widen each token to 11,008 numbers and combine their results, and the third projects back. Ignore normalization, softmax and positional operations, which cost far less.

| Operation for one token, one layer | Calculation | FLOPs |
|---|---|---:|
| Make query $Q$ | $2 \times 4096 \times 4096$ | 33.6 million |
| Make key $K$ and value $V$ | $2 \times 2 \times 4096 \times 4096$ | 67.1 million |
| Attention scores and value mixing | $2 \times (2 \times S \times 4096)$ | $16{,}384 \times S$ |
| Output projection $W_O$ | $2 \times 4096 \times 4096$ | 33.6 million |
| Feed-forward network | $3 \times 2 \times 4096 \times 11008$ | 270.5 million |

All 32 layers together cost 12.95 billion FLOPs in weight multiplications per token, plus attention. The feed-forward network is two thirds of that. Generating the cache entries costs $32 \times 2 \times 2 \times 4096 \times 4096 \approx 2.15$ billion FLOPs per token. Later reads of those entries are counted in the attention row.

After the last layer, the model scores every possible next token in its vocabulary of 32,000. That costs $2 \times 4096 \times 32000 \approx 0.26$ billion FLOPs. Looking up the input token's vector only copies a row, so it adds no FLOPs.

## Prefill vs decode

**Prefill** reads the whole prompt at once. **Decode** then feeds in one newly generated token per step.

For a 1,024-token prompt with an empty cache:

- Weight multiplications in the layers: $1024 \times 12.95$ billion $\approx 13.26$ trillion FLOPs.
- Of that, building the KV cache: $1024 \times 2.15$ billion $\approx 2.20$ trillion FLOPs.
- Attention: the first token reads 1 position, the second reads 2, and so on, because no token reads later tokens. That is $1 + 2 + \dots + 1024 = 1024 \times 1025 / 2 = 524{,}800$ pairs. Across 32 layers, $524{,}800 \times 16{,}384 \times 32 \approx 0.275$ trillion FLOPs.
- Vocabulary scores, needed only for the last token: 0.26 billion FLOPs.

The total is about 13.54 trillion FLOPs. An implementation that computes every score and then hides future positions does about twice this attention math.

One decode step at position 2,048 feeds in a single token. It still does 12.95 billion FLOPs in the layers, including 2.15 billion to make its own $K$ and $V$. Add $16{,}384 \times 2048 \times 32 \approx 1.07$ billion for attention and 0.26 billion for vocabulary scores, for about 14.29 billion FLOPs.

Now suppose you generate 100 tokens after the 1,024-token prompt. With a cache, the model processes 100 token positions. Without one, each step reprocesses the whole sequence, for $1025 + \dots + 1124 = 107{,}450$ token positions.

## When the count changes

Grouped-query attention lets several query heads share one key-value head. With 8 key-value heads instead of 32, making $K$ and $V$ costs a quarter as much. Attention still scores every query head, but reads less cache (see [[kv-cache|KV Cache]]).

Doubling the prompt doubles the weight multiplications but roughly quadruples prefill attention. In this model, attention is about 4.4 trillion of the 57.45 trillion FLOPs for a 4,096-token prompt. At longer contexts its share keeps growing. A [[mixture-of-experts|mixture-of-experts]] model counts only the experts that each token uses.

> [!important]
> Fewer FLOPs does not always mean less time. A decode step does little math but reads all the weights, so memory traffic usually sets its speed. See [[prefill-and-decode|Prefill and Decode Performance]].

## Sources

- [Attention Is All You Need](https://arxiv.org/abs/1706.03762)
- [Llama 2 7B configuration (mirror)](https://huggingface.co/NousResearch/Llama-2-7b-hf/blob/main/config.json)
- [Scaling Laws for Neural Language Models](https://arxiv.org/abs/2001.08361)
- [All About Transformer Inference](https://jax-ml.github.io/scaling-book/inference/)
