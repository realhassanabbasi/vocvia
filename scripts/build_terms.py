#!/usr/bin/env python3
"""Build Vocvia's static vocabulary bundle from the curated core plus field lenses."""
from __future__ import annotations
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data" / "vocvia-terms.json"
BROWSER_BUNDLE = ROOT / "public" / "assets" / "vocvia-terms.js"
BUNDLE_CHUNK_SIZE = 2100
MAX_STATIC_ASSET_BYTES = 5 * 1024 * 1024

# Each technical field has at least 84 foundation topics and 12 practical lenses.
# Lens-qualified entries are described as applied subtopics, not standard terms.
COLLECTIONS = {
    "Product & UX": {
        "roots": """Accessibility
Affordance
Card sorting
Cognitive walkthrough
Content design
Contextual inquiry
Customer journey
Design critique
Design principles
Design sprint
Diary study
Error prevention
Error recovery
Experience map
Form design
Heuristic evaluation
Information architecture
Information scent
Interaction design
Interaction pattern
Interview guide
Jobs to be done
Journey map
Keyboard navigation
Mental model
Microcopy
Navigation model
Onboarding
Opportunity mapping
Paper prototype
Participant screener
Persona
Plain language
Product discovery
Product hypothesis
Product requirement
Product roadmap
Progressive disclosure
Prototype testing
Research repository
Responsive layout
Screen reader support
Search experience
Service blueprint
Stakeholder map
Survey design
Task analysis
Task flow
Tree testing
Trust signal
Usability benchmark
Usability heuristic
Usability testing
User interview
User need
User research
User story
User journey
User testing
Validation plan
Value proposition
Visual hierarchy
Voice and tone
WCAG conformance
Wayfinding
Wireframe
Workflow design
Accessibility audit
Acceptance criteria
Behavioral design
Content hierarchy
Design token
Empty state
Focus order
Inclusive design
Information hierarchy
Localization
Modal dialog
Navigation drawer
Prototype fidelity
Research synthesis
Service design
Touch target
Usability issue
User feedback
User flow""",
        "lenses": [
            ("discovery", "Scoping the user problem, audience, and constraints before committing to a solution."),
            ("research", "Gathering relevant user evidence and recording how it informs the design."),
            ("accessibility", "Checking keyboard, assistive-technology, language, and inclusive-use needs."),
            ("prototyping", "Making the idea concrete enough to inspect or test before implementation."),
            ("evaluation", "Reviewing whether the experience supports the intended task and outcome."),
            ("measurement", "Choosing observable signals that indicate whether the experience is working."),
            ("content", "Clarifying the words, labels, instructions, and feedback people encounter."),
            ("documentation", "Capturing decisions, assumptions, and reusable guidance for the team."),
            ("handoff", "Transferring intent and implementation details without losing important context."),
            ("governance", "Keeping ownership, standards, and change decisions understandable over time."),
            ("iteration", "Using feedback and evidence to make a considered next improvement."),
            ("quality review", "Checking the result against user needs, product constraints, and agreed standards."),
        ],
        "example": "A team redesigning a community-service website uses {name} to make the user goal, edge cases, and next action explicit before release.",
    },
    "Software engineering": {
        "roots": """API
API gateway
Abstraction
Access control
Algorithm
Application architecture
Asynchronous processing
Authentication
Authorization
Autoscaling
Backpressure
Caching
CI/CD
Code review
Concurrency
Configuration management
Container
Continuous integration
Database index
Dependency injection
Deployment
Design pattern
Distributed system
Domain model
Event-driven architecture
Feature flag
Function
Garbage collection
GraphQL
HTTP
Idempotency
Infrastructure as code
Integration testing
Interface
Logging
Message queue
Microservice
Monolith
Network protocol
Object-oriented programming
Observability
OpenAPI
Package manager
Parallelism
Parser
Performance profiling
Rate limiting
Refactoring
Release management
Retry policy
Rollback
Runtime
Secure coding
Service discovery
Service mesh
Software architecture
Software testing
SQL
State machine
Static analysis
System design
Technical debt
Test coverage
Test-driven development
Thread
Transaction
Type system
Unit testing
Version control
Webhooks
WebSocket
Zero-downtime deployment
API contract
Build system
Circuit breaker
Command line interface
Data structure
Error handling
Fault tolerance
Load balancing
Modular design
Schema migration
Secrets management
Software supply chain
Structured logging
Tracing
""",
        "lenses": [
            ("architecture", "Choosing boundaries, dependencies, and structures that fit the system's needs."),
            ("API design", "Defining predictable contracts between clients, services, and integrations."),
            ("security", "Reducing attack surface and protecting identity, data, and system capabilities."),
            ("performance", "Finding and improving the resource costs that affect response time or throughput."),
            ("testing", "Selecting checks that expose regressions at useful points in the development cycle."),
            ("deployment", "Moving a change into a target environment with a safe, repeatable procedure."),
            ("observability", "Making internal system behavior diagnosable from logs, metrics, and traces."),
            ("reliability", "Planning for faults, recovery, and dependable service under real operating conditions."),
            ("migration", "Changing code, data, or infrastructure while managing compatibility and rollback."),
            ("versioning", "Communicating change over time while keeping consumers and dependencies compatible."),
            ("automation", "Replacing repeatable manual work with a controlled, testable process."),
            ("code review", "Inspecting a change for correctness, maintainability, security, and shared understanding."),
        ],
        "example": "Before a service launch, engineers use {name} to agree on the contract, failure behavior, and evidence they will monitor.",
    },
    "Data & analytics": {
        "roots": """A/B testing
Anomaly detection
Attribution
Bayesian inference
Benchmark
Business intelligence
Causal inference
Cohort analysis
Confidence interval
Correlation
Customer lifetime value
Data catalog
Data contract
Data governance
Data lake
Data lineage
Data mart
Data mesh
Data model
Data observability
Data pipeline
Data quality
Data retention
Data warehouse
Database normalization
Descriptive statistics
Dimensional modeling
Distribution
Experiment design
Feature engineering
Feature store
Forecasting
Funnel analysis
Hypothesis test
Incrementality
K-anonymity
Key performance indicator
Metric
Metric tree
Missing data
Monte Carlo simulation
Null value
Outlier
P-value
Privacy budget
Propensity score
Query optimization
Randomization
Regression analysis
Sampling
Schema evolution
Segmentation
Sensitivity analysis
Statistical power
Survival analysis
Time series
Tracking plan
Transformation
Treatment effect
Uplift modeling
Variance
Visualization
Window function
Data dashboard
Data dictionary
Data freshness
Data profiling
Data validation
Event taxonomy
False positive
False negative
Join key
Logistic regression
Mean
Median
Mode
Percentile
Precision and recall
Root cause analysis
Seasonality
Standard deviation
Statistical significance
Survey weighting
Target leakage
Validation set
""",
        "lenses": [
            ("definition", "Specifying the population, calculation, units, and interpretation before using a measure."),
            ("data modeling", "Representing entities, relationships, and business rules in a usable structure."),
            ("pipeline design", "Moving and transforming data through stages with clear inputs and outputs."),
            ("validation", "Checking that a result is accurate, reproducible, and appropriate for its intended use."),
            ("quality", "Making completeness, consistency, freshness, and known limitations visible."),
            ("analysis", "Selecting a method that fits the question and separating evidence from assumptions."),
            ("visualization", "Presenting the result so readers can see the comparison, pattern, and uncertainty."),
            ("monitoring", "Watching for meaningful changes, failures, or unexpected behavior over time."),
            ("lineage", "Tracing where information came from and how it was transformed."),
            ("privacy", "Limiting exposure and use of data to what is justified and appropriately protected."),
            ("interpretation", "Explaining what the evidence supports, what it does not, and why it matters."),
            ("decision use", "Connecting an analysis to a specific choice, owner, and follow-up action."),
        ],
        "example": "An analyst uses {name} to state the assumptions and checks behind a report before a team acts on it.",
    },
}


def validate_browser_bundle_references(term_count: int) -> None:
    index_path = ROOT / "public" / "index.html"
    html = index_path.read_text(encoding="utf-8")
    start_marker = "  <!-- VOCVIA_CATALOGUE_BUNDLES_START -->"
    end_marker = "  <!-- VOCVIA_CATALOGUE_BUNDLES_END -->"
    if start_marker not in html or end_marker not in html:
        raise ValueError("Homepage is missing catalogue bundle markers")
    start = html.index(start_marker)
    end = html.index(end_marker, start)
    block = html[start:end]
    chunk_count = (term_count + BUNDLE_CHUNK_SIZE - 1) // BUNDLE_CHUNK_SIZE
    expected = []
    for index in range(chunk_count):
        suffix = "" if index == 0 else f"-{index + 1}"
        expected.append(f'<script defer src="/assets/vocvia-terms{suffix}.js"></script>')
    current = [line.strip() for line in block.splitlines() if line.strip().startswith('<script defer src="/assets/vocvia-terms')]
    if current != expected:
        raise ValueError(
            f"Data-only update needs {len(expected)} catalogue bundles, but the homepage references {len(current)}; "
            "no homepage/UI files were modified."
        )


def write_browser_bundles(terms: list[dict], *, update_index: bool = True) -> None:
    if not update_index:
        validate_browser_bundle_references(len(terms))
    expected_paths = set()
    for index, start in enumerate(range(0, len(terms), BUNDLE_CHUNK_SIZE)):
        suffix = "" if index == 0 else f"-{index + 1}"
        bundle_path = BROWSER_BUNDLE.with_name(f"vocvia-terms{suffix}.js")
        chunk = terms[start:start + BUNDLE_CHUNK_SIZE]
        bundle_path.write_text("window.VOCVIA_TERMS = (window.VOCVIA_TERMS || []).concat(" + json.dumps(chunk, ensure_ascii=False, separators=(",", ":")) + ");\n", encoding="utf-8")
        if bundle_path.stat().st_size > MAX_STATIC_ASSET_BYTES:
            raise AssertionError(f"{bundle_path.name} exceeds Cloudflare's 5 MiB static-asset limit")
        expected_paths.add(bundle_path)
    for stale_path in BROWSER_BUNDLE.parent.glob("vocvia-terms-[0-9]*.js"):
        if stale_path not in expected_paths:
            stale_path.unlink()

    if not update_index:
        return

    index_path = ROOT / "public" / "index.html"
    html = index_path.read_text(encoding="utf-8")
    start_marker = "  <!-- VOCVIA_CATALOGUE_BUNDLES_START -->"
    end_marker = "  <!-- VOCVIA_CATALOGUE_BUNDLES_END -->"
    if start_marker not in html or end_marker not in html:
        raise ValueError("Homepage is missing catalogue bundle markers")
    scripts = [start_marker]
    for index in range(len(expected_paths)):
        suffix = "" if index == 0 else f"-{index + 1}"
        scripts.append(f'  <script defer src="/assets/vocvia-terms{suffix}.js"></script>')
    scripts.append(end_marker)
    start = html.index(start_marker)
    end = html.index(end_marker, start) + len(end_marker)
    index_path.write_text(html[:start] + "\n".join(scripts) + html[end:], encoding="utf-8")


def build() -> list[dict]:
    terms = [item for item in json.loads(SOURCE.read_text(encoding="utf-8")) if not item.get("kind")]
    names = {item["name"].casefold() for item in terms}
    for field, collection in COLLECTIONS.items():
        roots = [line.strip() for line in collection["roots"].splitlines() if line.strip()]
        lenses = collection["lenses"]
        if len(roots) < 84:
            raise ValueError(f"{field}: expected at least 84 foundation topics, got {len(roots)}")
        if len(lenses) != 12:
            raise ValueError(f"{field}: expected 12 learning lenses, got {len(lenses)}")
        generated = []
        for root_index, root in enumerate(roots):
            for lens_index, (lens, lens_note) in enumerate(lenses):
                name = f"{root} — {lens}"
                key = name.casefold()
                if key in names:
                    raise ValueError(f"Duplicate vocabulary entry: {name}")
                names.add(key)
                prior_lens = lenses[(lens_index - 1) % len(lenses)][0]
                next_lens = lenses[(lens_index + 1) % len(lenses)][0]
                related = [f"{root} — {prior_lens}", f"{root} — {next_lens}"]
                if root_index:
                    related.append(f"{roots[root_index - 1]} — {lens}")
                generated.append({
                    "name": name,
                    "field": field,
                    "tags": f"{root.lower()} {lens} learning lens {field.lower()}",
                    "definition": f"{name} means applying {root} to the {lens} part of a task.",
                    "example": collection["example"].format(name=name),
                    "usage": f"The team used {name} to make its decisions and checks clear before moving to the next step.",
                    "works": f"Start with the core idea of {root}, then use this {lens} lens to identify the people, constraints, and evidence that matter. Record the decision, check the result in context, and revisit it when new information appears. The right method depends on the product and the risks involved.",
                    "prompt": f"Help me apply {name} to [specific scenario]. Explain the key choices, assumptions, risks, evidence to collect, and a practical next step. Keep the advice grounded in the people and constraints involved.",
                    "related": related,
                    "kind": "applied subtopic",
                })
        expected = len(roots) * len(lenses)
        if len(generated) != expected or expected < 1000:
            raise AssertionError(f"{field}: expected at least 1,000 generated entries")
        terms.extend(generated)
    # Add linked topic roots, curated practical skills, and the color tree.
    from enrich_catalog import enrich
    terms = enrich(terms)
    SOURCE.write_text(json.dumps(terms, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    write_browser_bundles(terms)
    return terms


if __name__ == "__main__":
    built = build()
    from collections import Counter
    counts = Counter(item["field"] for item in built)
    print("Built", len(built), "unique entries")
    for field, count in sorted(counts.items()):
        print(f"{field}: {count}")
