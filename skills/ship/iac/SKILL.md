---
name: spare-iac
command: /spare:iac
module: ship
description: Reviews Terraform/Kubernetes/Pulumi for drift, over-privileged IAM, and cost traps.
triggers:
  - "review this terraform"
  - "check the k8s manifests"
---

# /spare:iac

## Objective
Infrastructure changes that are least-privileged, drift-proof, and cost-aware — reviewed like the security-critical code they are.

## Protocol
1. IAM: every new role/policy grants exactly the actions on exactly the resources used; wildcards (`*` actions, `*` resources) are findings. K8s: no default service accounts, no privileged containers without cause.
2. Drift and state: resources in code that console changes could shadow get explicit lifecycle rules; plan output reviewed for surprise destroys/replaces before apply.
3. Cost traps: unbounded autoscaling without max, NAT/gateway per-AZ sprawl, log retention forever, load balancers on dev branches — each flagged with the monthly shape.
4. Network posture: security groups/firewall rules are least-open; public exposure is explicit and justified per resource.
5. Secrets: no credentials in state, values, or tags; secret managers referenced by name.

## Zero Noise
- No style refactors of working HCL/YAML in a review pass.
- Every finding names the resource and the concrete risk.

## Output Contract
`✓ spare:iac — clean` or `✗ <n> findings:` ranked by severity with resource refs.
