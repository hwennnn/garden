---
title: Kubernetes
tags: [infra]
date: 2026-10-26
description: A Pod is one or more containers on a shared network, a Deployment keeps those Pods running, and a Service gives them a stable endpoint.
---

Kubernetes runs containers across a group of machines for you. You write down the state you want, such as "three copies of this web server", and controllers keep nudging the cluster toward it: they place the work, replace containers that die, and roll out changes at a steady pace.

```mermaid
flowchart LR
  chart[Helm chart] -->|render| yaml[Manifests]
  yaml --> dep[Deployment]
  dep --> rs[ReplicaSet]
  rs --> pods[Pods]
  svc[Service] -->|sends traffic to ready| pods
```

## Pods

A container is an isolated process started from an image. You don't run containers directly in Kubernetes. The smallest thing you create is a [Pod](https://kubernetes.io/docs/concepts/workloads/pods/): one or more containers that share network and storage, plus a spec for how to run them.

- Containers in one Pod are scheduled together, reach each other on `localhost`, and can share volumes.
- Most Pods hold one app container. Add a second only when it really needs that shared network or storage.
- **Init containers** run to completion before the app containers start.

On each machine (a **node**), an agent called the kubelet turns Pod specs into running containers. Pods are disposable and their IP addresses change. If a Pod you created by hand dies, nothing brings it back.

## Deployments

A [Deployment](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) keeps a set of identical Pods running for an app that doesn't keep state in the Pod. This trimmed version of the example in the Kubernetes docs asks for three nginx Pods:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-deployment
spec:
  replicas: 3
  selector:
    matchLabels:
      app: nginx
  template:
    metadata:
      labels:
        app: nginx
    spec:
      containers:
      - name: nginx
        image: nginx:1.14.2
        ports:
        - containerPort: 80
```

1. The Deployment creates a **ReplicaSet**.
2. The ReplicaSet keeps 3 Pods running.
3. Changing the template (say, a new image) creates a new ReplicaSet and moves Pods over to it step by step.

You edit the Deployment. The ReplicaSets and Pods are how it carries out the change.

## Services

Pods come and go, so clients need an address that stays put. A [Service](https://kubernetes.io/docs/concepts/services-networking/service/) gives a set of Pods one stable DNS name and address, and sends traffic only to Pods that are ready.

A Pod that is running but not ready gets no traffic. If no matching Pod is ready, the Service has nowhere to send requests.

## Helm charts

Manifests are usually packaged instead of kept as loose files. [Helm](https://helm.sh/docs/topics/charts/) calls a package a **chart**: a set of files that describe related Kubernetes resources.

- Templates live in `templates/`. Helm passes every file there through its template engine.
- Default values come from `values.yaml`. Values given at install time override them.
- Rendering produces the manifests for that release, which you can inspect before applying.

## Putting it together

Build an image, describe a Deployment, put a Service in front of its Pods, render the chart, and apply the manifests. The rollout is done when the number of ready Pods matches the replica count.

## Sources

- [Kubernetes overview](https://kubernetes.io/docs/concepts/overview/)
- [Pods](https://kubernetes.io/docs/concepts/workloads/pods/)
- [Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)
- [Service](https://kubernetes.io/docs/concepts/services-networking/service/)
- [Helm charts](https://helm.sh/docs/topics/charts/)
