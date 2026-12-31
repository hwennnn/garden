---
title: Feature and Model Serving
tags: [distributed-systems]
date: 2026-10-26
aliases: [model serving]
description: "Return a prediction only when the feature versions, the model version, and the freshness rule all match the request."
---

**Model serving** answers a request with a prediction from a trained model, under a deadline. **Feature serving** supplies the model's inputs (features) at request time. The tricky part isn't running the model. It's making sure the inputs are the same kind of data the model was trained on.

## What a feature value really is

A feature isn't just a number. To trust it you also need:

- the entity it describes (a user, an item) and the event time it's about,
- when it became available, and when it expires,
- the version of the transform that computed it.

The same transform definitions should feed both the offline training data and the online store. Shared code still doesn't prove the windows, missing-value handling, or time zones match, so check those too.

## One bundle per request

A deployment alias such as `ranker-prod` should point to one fixed model plus one feature schema version, and switch atomically.

Resolve that bundle once at the start of a request. Otherwise an alias can move mid-request, and you read half the features as schema v1 and half as v2. If the model needs several features from the same moment, read them as one snapshot, not as separate "latest" reads.

For each prediction, log the request id, model digest, feature versions, output, and whether it met the deadline. That makes any single prediction replayable later.

## Stale or missing inputs

Pick a freshness rule up front. For example: if a feature is more than two seconds old, return "no prediction" instead of a guess. Another service might fall back to a simpler model instead.

Don't fill a missing feature with zero unless the model was trained and tested that way.

## Latency

Say the whole request has 100 ms. Split it across admission, feature reads, inference and serialization, and leave headroom. Pass the remaining deadline to each call instead of giving every hop a fresh full timeout. See [[remote-calls-and-deadlines|Remote Calls and Deadlines]].

Per-stage p99s don't add up to the end-to-end p99, so trace whole requests.

Batching requests saves compute but adds waiting time, so cap both the wait and the batch size.

Watch the thread count too. Native ML libraries run their own thread pools. If you also start many Python worker processes (often done to get around the [[Global Interpreter Lock (GIL)|GIL]]), each one brings its own pool, and together they can ask for far more threads than the machine has cores.

## Rolling out a new model

```mermaid
flowchart LR
  Offline[Validate offline] --> Shadow[Shadow: run, don't act]
  Shadow --> Compare[Compare latency and outputs]
  Compare --> Cohort[Serve a small cohort]
  Cohort --> Full[Full rollout]
```

Keep the previous compatible bundle ready for rollback. Rolling back the weights alone fails if the feature schema already changed.

If the model's output affects later requests from the same user, assign the new model per user or account, not randomly per request.

## Healthy endpoint, wrong prediction

Work from one bad prediction, step by step:

1. Look up its prediction id and recover the model digest and the exact inputs.
2. Check the inputs: units, feature order, normalization, missing values, windows, time zones, freshness and transform version.
3. Replay the inference and compare it with the offline calculation.

Only blame the model once the inputs check out.

Input drift means the data's distribution changed. It doesn't by itself prove the predictions got worse.

> [!important]
> Version everything a prediction depended on. A dedicated feature-store product is optional; versioned contracts and storage are not.
