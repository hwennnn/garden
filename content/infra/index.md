---
title: Infra
tags: [infra, hub]
date: 2026-10-26
description: How a container image becomes a replaceable workload with a stable network name, and how that workload is observed.
---

Infra is everything between "my program runs on my laptop" and "it runs for real users". On one machine you just start the process. Across many machines, something has to decide where it runs, restart it when it dies, give clients a stable address, and record enough to tell a slow request from a dead one.

```mermaid
flowchart LR
  Image[container image] --> Pod[Pod]
  Pod --> Deploy[Deployment]
  Deploy --> Svc[Service]
  Svc --> Signals[traces, metrics, logs]
```

## Running the process

Think of Kubernetes as four layers, each with one job:

- **Image:** the files and the start command.
- **Pod:** one or more containers that share a network address and storage. Kubernetes schedules Pods, not bare containers.
- **Deployment:** keeps the right number of Pods running and rolls out new versions.
- **Service:** a stable address in front of Pods that come and go. Clients talk to the Service, never to a Pod's own IP.

A Helm chart sits one step earlier. It is a set of template files that render into the Kubernetes manifests you apply. The cluster still runs the same Pods, Deployments and Services.

- [[containers-and-docker|Containers and Docker]]: Linux namespaces, cgroups, OverlayFS, and Dockerfile layer caching
- [[Kubernetes]]: Pods vs containers, Deployments, Services, and Helm charts

## Seeing what it does

Once the app is running, "it restarted 3 times" is a symptom, not a diagnosis. Each signal answers a different question:

- **Metrics:** did latency or error rate change, and when?
- **Traces:** for one request, which hop was slow?
- **Logs:** what did that hop say?

OpenTelemetry collects all three in one standard format, so each service doesn't invent its own.

- [[Observability]]: traces, metrics and logs as the signals a running system emits
- [[log-storage-at-scale|Log Storage at Scale]]: why a columnar store copes with 1 to 10 TB of logs a day

## Which page do I need?

Use [[Kubernetes]] when the question is where the process runs and how traffic reaches it. For example, a Pod that fails its readiness check should drop out of the Service until it can serve. Use [[Observability]] when the process is up but a request is slow, and you need a trace to show where the time went.

## Letting an agent run it

An agent can watch the alerts for you, as long as its only way to change anything is a reviewed pull request.

- [[agent-operated-cluster|Agent-Operated Cluster]]: the alert-to-PR loop, measured thresholds, three tiers of self-healing, and drift outside the cluster

## Sources

- [Kubernetes: Pods](https://kubernetes.io/docs/concepts/workloads/pods/)
- [Kubernetes: Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)
- [Kubernetes: Service](https://kubernetes.io/docs/concepts/services-networking/service/)
- [Helm: Charts](https://helm.sh/docs/topics/charts/)
- [OpenTelemetry: Signals](https://opentelemetry.io/docs/concepts/signals/)
