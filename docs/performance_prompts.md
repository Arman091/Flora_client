# Performance Investigation Guide

Use this guide with OpenCode and Chrome DevTools MCP. Run one focused investigation at a time.

## Core Workflow

**Reproduce → Measure → Identify → Hypothesize → Change → Remeasure → Compare**

- Measure before modifying code.
- Investigate only the requested area.
- Diagnose first; do not modify code unless explicitly asked.
- Identify bottlenecks using evidence, not assumptions.
- Make one isolated change per experiment.
- Preserve existing behavior and run relevant checks.
- Verify improvements using the same scenario and measurement procedure.

## Investigation Prompts

### 1. Establish a Baseline

> Measure the current page's performance using Chrome DevTools MCP. Do not modify code. Capture a clean page load and report key metrics: LCP, TBT if available, long tasks, network requests, payload sizes, JavaScript resources, image weight, and major main-thread activity.
>
> Identify evidence-backed bottlenecks, their likely impact, relevant source files, and production relevance. Prioritize the next investigation without performing it.

### 2. Investigate Network and API Performance

> Inspect network requests and API responses. Do not modify code. Identify slow, duplicate, sequential, unnecessary, or oversized requests. Check request timing, TTFB, payload size, initiators, and which response fields the frontend actually consumes.
>
> Trace relevant requests to their source when possible. Report the strongest evidence-backed opportunity.

### 3. Investigate JavaScript and Main-Thread Work

> Use a Chrome Performance trace to identify expensive application-owned JavaScript, long tasks, parsing, execution, and CPU hotspots. Trace suspicious work to source files or functions when possible.
>
> Separate application work from browser, framework, development-server, and profiling overhead. Identify one bottleneck to investigate next.

### 4. Investigate React Rendering

> Use React Profiler, if available, to inspect one representative slow interaction. Identify commits, expensive renders, repeated calculations, and state or context updates affecting unrelated components.
>
> Do not assume every rerender is a problem. Identify one unnecessary or expensive rendering pattern supported by evidence.

### 5. Investigate Core Web Vitals and Rendering

> Investigate the relevant metric or symptom using Lighthouse and Chrome DevTools:
>
> - **LCP:** element, resource discovery, TTFB, download time, and render delay.
> - **CLS:** layout shifts, affected elements, missing dimensions, and dynamically inserted content.
> - **INP:** event-handler work, JavaScript execution, rendering, and presentation delay.
> - **Images/CSS/Layout:** image weight, loading behavior, style recalculation, layout, and forced reflow.
>
> Focus only on the requested metric or area. Identify the dominant cause with evidence; do not recommend unrelated fixes.

### 6. Investigate Bundle Size and JavaScript Coverage

> Inspect JavaScript resources, large dependencies, application chunks, and unused code using available DevTools tools.
>
> Distinguish application code, third-party dependencies, and development-only resources. Trace relevant dependencies to their imports when possible. Identify one production-relevant opportunity.

### 7. Verify an Optimization

> Reproduce the original scenario and repeat the same measurements after the single change. Do not make further code changes.
>
> Compare **before → after → change** using relevant metrics, such as request count, payload size, long tasks, React commits, or Core Web Vitals.
>
> Report improvement, no meaningful change, or regression. Attribute results to the change only when measurements support that conclusion.

### 8. Compare Development and Production

> If needed, measure the same scenario in development and production builds. Separate application bottlenecks from development-only overhead. Do not change application code during this comparison.

## Investigation Order

When the cause is unknown:

1. Baseline
2. Network and API payloads
3. Core Web Vitals
4. Main-thread and JavaScript CPU
5. React rendering
6. Bundle, images, and CSS/layout as indicated by evidence
7. One isolated optimization
8. Before-and-after verification

Skip investigations that are not relevant to the evidence.

## Optimization Principles

Prefer, in order:

1. Eliminate unnecessary work.
2. Reduce the amount of work.
3. Avoid repeating work unnecessarily.
4. Defer or lazy-load noncritical work.
5. Split code when it meaningfully reduces initial loading.
6. Move CPU-heavy work off the main thread when justified.

Do not blindly add memoization, debounce, transitions, virtualization, or Web Workers. Use them only when measurements justify them.

## Reporting Format

Keep every investigation concise:

- **Finding:** What is slow?
- **Evidence:** What did the measurements show?
- **Location:** Which file, component, request, or dependency is involved?
- **Impact:** Why does it matter, and is it production-relevant?
- **Next step:** One focused experiment.

Avoid speculative issues, unrelated recommendations, and broad optimization plans without supporting evidence.
