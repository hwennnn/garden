---
title: Math Foundations
tags: [ml-systems]
date: 2026-10-26
description: A model is a function with learned numbers inside. Training changes those numbers; serving only runs the function.
---

A neural network is a function \(y = f(x; \theta)\) whose parameters \(\theta\) are learned from data ([Deep Learning, ch. 6](https://www.deeplearningbook.org/contents/mlp.html)). The architecture is the code of that function. The weights are the stored numbers.

That one split explains most of [[ML Systems]]: serving (inference) reads the weights, and training writes them.

```mermaid
flowchart LR
  X[input x] --> F["f(x; θ)"]
  F --> Y[prediction y]
  Y --> Loss[loss: one number]
  Loss -->|gradients, training only| Theta[update θ]
  Theta --> F
```

## Shapes

- A **scalar** is one number, a **vector** has one axis, a **matrix** has two.
- A **tensor** is an array with any number of axes ([Deep Learning, ch. 2](https://www.deeplearningbook.org/contents/linear_algebra.html)).

A matrix product only works when the inner sizes match. If \(A\) is \(m \times n\) and \(B\) is \(n \times p\), then \(AB\) is \(m \times p\). Each entry is the dot product of a row of \(A\) with a column of \(B\). Element-wise multiplication is a different operation: both inputs have the same shape and nothing is summed away.

```python
import numpy as np
x = np.ones((4, 512), dtype=np.float32)    # 4 tokens, 512 features each
W = np.ones((512, 2048), dtype=np.float32)
print((x @ W).shape)                       # (4, 2048)
print(W.nbytes, W.astype(np.float16).nbytes)  # 4194304 2097152
x @ np.ones((256, 2048))                   # ValueError: inner sizes differ
```

A shape mismatch is the first bug you hit when wiring layers together. The element count is the product of the axis lengths, and the dtype sets bytes per element. So the same shape can take 4 MB in float32 and 2 MB in float16.

## Why a network needs a nonlinearity

Stacking two linear maps gives you another linear map, so depth alone adds nothing. A nonlinearity between them fixes that. The common one is ReLU, \(\max(0, z)\), applied to each element ([PyTorch ReLU](https://docs.pytorch.org/docs/stable/generated/torch.nn.ReLU.html)).

The textbook example is XOR. No linear model can fit it, but a network with one ReLU hidden layer can ([Deep Learning, ch. 6](https://www.deeplearningbook.org/contents/mlp.html)). Every [[Transformers|Transformer]] block uses the same pattern: two linear maps with a ReLU between them, applied at each position ([Attention Is All You Need](https://arxiv.org/abs/1706.03762)).

## How training changes the weights

1. A **loss function** turns predictions and labels into one number. The XOR example uses mean squared error.
2. **Back-propagation** applies the chain rule to get the gradient of the loss with respect to every weight. Each gradient has the same shape as its weight.
3. **Gradient descent** moves each weight a small step against its gradient. The step size (learning rate) is a setting you pick.

## Training vs serving memory

Back-propagation needs the intermediate values from the forward pass, so training keeps them until the backward pass. Serving runs only the forward pass and can free each value once the next layer has used it. That is why the same model needs much more memory to train than to serve.

Next, [[Tokens and Embeddings]] shows how text becomes these tensors, and [[Attention]] is where sequence length enters the math.

## Sources

- [Deep Learning, ch. 2: Linear Algebra](https://www.deeplearningbook.org/contents/linear_algebra.html)
- [Deep Learning, ch. 6: Deep Feedforward Networks](https://www.deeplearningbook.org/contents/mlp.html)
- [PyTorch ReLU](https://docs.pytorch.org/docs/stable/generated/torch.nn.ReLU.html)
- [Attention Is All You Need](https://arxiv.org/abs/1706.03762)
