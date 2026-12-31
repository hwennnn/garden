---
title: Model Adaptation
description: Choosing between in-context learning, retrieval, fine-tuning with LoRA, and distillation by what actually needs to change.
tags: [ml-systems]
date: 2026-10-26
---

Model adaptation is how you change what a model does without training a new one from scratch. Before picking a method, ask what actually needs to change: the request, the knowledge the model can see, the weights, or the size of the model.

## Four options

- **In-context learning (ICL):** put instructions or examples in the prompt. The weights stay frozen.
- **Retrieval-augmented generation (RAG):** fetch relevant records at request time and pass them to the model. Knowledge can be updated and checked without touching weights. It does not guarantee the right records are found, or that the answer sticks to them.
- **Fine-tuning:** keep training the model on your examples so its weights change. **LoRA** (low-rank adaptation) is a cheap form: freeze the original weights and train small extra matrices stored as an adapter.
- **Distillation:** train a smaller student model to copy a larger teacher.

Distillation is not [[quantization|quantization]]. Distillation trains a new, smaller model. Quantization stores the same model's numbers in fewer bits.

## Picking one

```mermaid
flowchart TD
  A[Model behaves wrongly] --> B{Do a few examples in the prompt fix it?}
  B -->|yes| ICL[Use ICL]
  B -->|no| C{Is it missing facts that change over time?}
  C -->|yes| RAG[Use RAG]
  C -->|no| D{Still wrong on many labeled cases?}
  D -->|yes| FT[Try fine-tuning or LoRA]
  FT --> E{Need a smaller, cheaper model?}
  E -->|yes| DI[Distill from the tuned teacher]
```

| Method | What you add | Good when | Watch out for |
|---|---|---|---|
| ICL | Prompt tokens on every request | A few examples fit, and you need instant rollback | Sensitive to wording, pays the tokens every time |
| RAG | An index and a retrieval step | Facts change on their own schedule | Stale or wrong records |
| Fine-tuning / LoRA | A dataset, training runs, stored models or adapters | Behavior stays wrong after prompt and retrieval fixes | Label quality, forgetting old skills, picking the right adapter, rollback |
| Distillation | Teacher outputs, student training | The teacher is stable and serving cost matters | Teacher errors get copied, student has a lower ceiling |

## Why LoRA is cheap: a worked example

LoRA leaves a weight matrix $W$ frozen and learns an update $BA$, where $B$ and $A$ are thin matrices of rank $r$.

Take one 4096 × 4096 matrix:

- Full fine-tuning trains $4096 \times 4096 \approx 16.8$ million numbers.
- LoRA with $r = 8$ trains $A$ (8 × 4096) and $B$ (4096 × 8): $2 \times 4096 \times 8 = 65{,}536$ numbers, 256 times fewer.

On GPT-3 175B, the LoRA paper reports 10,000 times fewer trainable parameters and 3 times less GPU memory than full fine-tuning with Adam, with quality on par or better. The update can be merged into $W$, so it adds no extra latency at inference.

For the retrieval side in more detail, see [[retrieval-and-grounding|Retrieval and Grounding]].

> [!important]
> Start with the cheapest change that is easy to undo: prompt, then retrieval, then weights. Distill only once the teacher is good and stable.

## Sources

- [Language Models are Few-Shot Learners](https://proceedings.neurips.cc/paper_files/paper/2020/hash/1457c0d6bfcb4967418bfb8ac142f64a-Abstract.html)
- [Retrieval-Augmented Generation](https://arxiv.org/abs/2005.11401)
- [LoRA: Low-Rank Adaptation of Large Language Models](https://arxiv.org/abs/2106.09685)
- [Distilling the Knowledge in a Neural Network](https://research.google/pubs/distilling-the-knowledge-in-a-neural-network/)
