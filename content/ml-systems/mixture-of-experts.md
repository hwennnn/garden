---
title: Mixture of Experts
tags: [ml-systems]
date: 2026-10-26
description: A sparse gate sends each example to a few feed-forward experts, so parameter count can grow while each token uses a subset.
---

A mixture of experts (MoE) layer holds many feed-forward networks, called experts, and a small router that sends each token to only a few of them. The model can have a huge number of parameters while each token only pays for the experts it uses.

A normal [[Transformers|Transformer]] block runs the same feed-forward weights on every token. MoE swaps that one feed-forward network for many, and picks per token.

## How routing works

```mermaid
flowchart LR
  X[token hidden state] --> R[router: score each expert]
  R -->|top choice| E2[expert 2]
  R -.->|not picked| E1[expert 1]
  R -.->|not picked| E3[expert 3]
  E2 --> Y[scale by router weight]
  Y --> O[layer output]
```

The router is a small learned layer. It looks at a token's hidden state and gives each expert a score. The top-scoring experts run on that token, and their outputs are combined using the router's weights. Experts that were not picked do no work for that token.

The original sparsely-gated MoE layer had up to thousands of experts and picked a sparse mix for each example. Its largest model, with up to 137 billion parameters, placed MoE layers between stacked LSTM layers, not inside a Transformer.

## What Switch Transformer changed

Earlier MoE models were hard to use because of complexity, communication cost and unstable training. Switch Transformer simplified routing: each token goes to **only one expert**. That cuts router work, and each expert's capacity (how many tokens it must be ready to take) can be at least halved.

The paper also showed large sparse models could be trained in bfloat16, a 16-bit format. Models based on T5-Base and T5-Large reached up to 7× faster pre-training for the same compute, and the authors pre-trained models up to a trillion parameters. Those are training results on one corpus. Serving speed on your hardware is a separate measurement.

## Expert capacity: a worked example

Each expert has a fixed number of token slots per batch:

$$
\text{capacity} = \frac{\text{tokens per batch}}{\text{number of experts}} \times \text{capacity factor}
$$

Say 16 tokens and 4 experts.

- Capacity factor 1.0: each expert takes $16 / 4 \times 1.0 = 4$ tokens.
- The router sends 7 tokens to expert 1. Three of them overflow.
- An overflowing token is **dropped**: the expert skips it, and its value passes to the next layer unchanged through the residual connection.
- Capacity factor 1.5: each expert takes 6 tokens, so only 1 drops. But the spare slots in the quieter experts are wasted compute and memory.

To keep tokens spread out, Switch adds an extra load-balancing loss during training that pushes the router toward an even split.

## Serving across GPUs

On one GPU, skipping idle experts saves math, but their weights still take memory. Spreading experts across GPUs is how the parameter count gets past one [[GPU Systems|GPU]]. It also brings back communication:

1. Each token is sent to the GPU that holds its expert.
2. That GPU runs the expert on the tokens it received.
3. The results are sent back and combined.

The step now waits for the slowest expert. If the router piles tokens onto one expert, that expert becomes a queue while the others idle. So measure three things, not the parameter count: tokens per expert, bytes sent between GPUs, and time per step. [[Inference Scheduling]] still works step by step, but each step now includes this send, compute and gather.

> [!important]
> MoE trades compute per token for memory and communication. An unbalanced router turns the saving into a queue at one expert.

## Sources
- [The Sparsely-Gated Mixture-of-Experts Layer](https://arxiv.org/abs/1701.06538)
- [Switch Transformers, JMLR](https://jmlr.org/papers/v23/21-0998.html)
- [Switch Transformers, arXiv](https://arxiv.org/abs/2101.03961)
