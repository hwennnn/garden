---
title: Tokens and Embeddings
tags: [ml-systems]
date: 2026-12-24
description: Text becomes token IDs, IDs become vectors, and the model turns its output scores into probabilities for the next token.
---

A language model cannot read letters directly; it works on numbers. To turn a sentence into a reply, it splits text into small pieces called **tokens**, looks up a list of numbers (an **embedding vector**) for each token, and predicts the probability of every possible next token.

Take the word `"chatting"`. A tokenizer might split it into two pieces—`"chat"` and `"ting"`—and assign them integer IDs like `[14203, 1280]`. Those IDs become vectors that pass through the model, which outputs a score for every token in its vocabulary so a sampler can pick the next piece.

Formally, the model splits the probability of a sequence into one prediction per step ([GPT-2 paper](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf)):

$$
p(x) = \prod_i p(s_i \mid s_1, \ldots, s_{i-1})
$$

Both training and generation walk that product one token at a time. Token count also sets the cost of [[Attention]] and the memory size of the [[KV Cache]].

```mermaid
flowchart LR
  T[text] --> Tok[tokenizer] --> IDs[token IDs]
  IDs --> E[embedding table] --> V[vectors]
  V --> M[model] --> L[logits] --> S[softmax] --> P[next-token probabilities]
```

## From text to token IDs

A model needs a fixed dictionary (its **vocabulary**), but human language has endless words, typos, and code identifiers. The fix is to break rare words into common **subword** pieces.

**Byte-pair encoding (BPE)** builds that dictionary by starting with single characters or bytes and repeatedly merging the most frequent adjacent pair ([Sennrich et al.](https://arxiv.org/abs/1508.07909)). The original Transformer used BPE with a vocabulary of about 37,000 tokens ([Attention Is All You Need](https://arxiv.org/abs/1706.03762)).

GPT-2 runs BPE on raw bytes instead of characters. Because every Unicode string is made of bytes (only 256 possible values), any text can be encoded without "unknown token" errors. GPT-2 ends up with 50,257 tokens and a 1,024-token context window ([GPT-2 paper](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf)).

Both numbers matter for serving: vocabulary size sets the width of the final output layer, and context length caps how many tokens the model can see at once.

## IDs are rows in a table

An **embedding layer** is a lookup table where row `i` holds the vector of numbers representing token `i`. In PyTorch, `nn.Embedding(num_embeddings, embedding_dim)` takes the vocabulary size and vector length ([PyTorch Embedding](https://docs.pytorch.org/docs/stable/generated/torch.nn.Embedding.html)). The original Transformer even shares this table with its final output layer ([Attention Is All You Need](https://arxiv.org/abs/1706.03762)).

A token ID means nothing outside its own tokenizer version. Change the tokenizer merges and the same string turns into different IDs and a different token count.

## From scores to probabilities

The model's last layer outputs **logits**: one raw, unnormalized score per token in the vocabulary (positive or negative). **Softmax** turns those scores into probabilities between 0 and 1 that add up to 1, by taking `exp` of each score and dividing by the sum ([PyTorch softmax](https://docs.pytorch.org/docs/stable/generated/torch.nn.functional.softmax.html)).

```python
import numpy as np
logits = np.array([2.0, 1.0, -1.0])
p = np.exp(logits) / np.exp(logits).sum()
print(p.round(3))   # [0.705 0.259 0.035], sums to 1
```

During training, **cross-entropy loss** compares the raw logits against the true next token and nudges the model's weights to raise the probability of that token ([PyTorch CrossEntropyLoss](https://docs.pytorch.org/docs/stable/generated/torch.nn.CrossEntropyLoss.html)).

## Sampling the next token

During generation, three knobs control how the decoder picks the next token from the logits:

- **Temperature ($T$):** divides every logit by $T$ before softmax. Lower $T$ sharpens the peak toward the top token ($T = 0$ is **greedy decoding**, always picking the single highest score). Higher $T$ flattens the curve and raises randomness.
- **Top-$k$:** keeps only the $k$ highest-probability tokens and drops the rest before renormalizing.
- **Top-$p$ (nucleus sampling):** keeps the smallest set of top tokens whose probabilities add up to $p$ (for example 0.9), cutting off the flat low-probability tail that produces rambling or off-topic text ([Holtzman et al.](https://arxiv.org/abs/1904.09751)).

```python
import numpy as np
logits = np.array([2.0, 1.0, -1.0])
def sample_probs(z, temp=1.0):
    s = z / temp
    e = np.exp(s - s.max())
    return (e / e.sum()).round(3)
print("T=0.5:", sample_probs(logits, 0.5))  # [0.879 0.119 0.002]
print("T=1.5:", sample_probs(logits, 1.5))  # [0.606 0.311 0.082]
```

Use low or zero temperature for JSON extraction, classification, and tool calls where repeatability matters. Raise temperature or top-$p$ only when variety helps, such as brainstorming or generating multiple candidate answers for a verifier.

## Why length is the expensive part

Self-attention compares every token with every earlier token, so its time and memory grow with the square of the sequence length ([FlashAttention](https://arxiv.org/abs/2205.14135)). A tokenizer that splits the same text into more tokens makes every attention pass slower and the key-value cache larger. That is why [[Production Serving]] checks a request's token length before admitting it. [[Transformers]] shows where these vectors go inside the model.

## Sources
- [The Curious Case of Neural Text Degeneration (Nucleus Sampling)](https://arxiv.org/abs/1904.09751)
- [Language Models are Unsupervised Multitask Learners (GPT-2)](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf)
- [Neural Machine Translation of Rare Words with Subword Units (BPE)](https://arxiv.org/abs/1508.07909)
- [Attention Is All You Need](https://arxiv.org/abs/1706.03762)
- [FlashAttention](https://arxiv.org/abs/2205.14135)
- [PyTorch nn.Embedding](https://docs.pytorch.org/docs/stable/generated/torch.nn.Embedding.html)
- [PyTorch softmax](https://docs.pytorch.org/docs/stable/generated/torch.nn.functional.softmax.html)
- [PyTorch CrossEntropyLoss](https://docs.pytorch.org/docs/stable/generated/torch.nn.CrossEntropyLoss.html)
