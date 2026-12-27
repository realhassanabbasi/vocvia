#!/usr/bin/env python3
"""Add explicit learning hierarchies and curated term families to Vocvia."""
from __future__ import annotations
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data" / "vocvia-terms.json"
BUNDLE = ROOT / "public" / "assets" / "vocvia-terms.js"
PRACTICAL_SKILLS = ROOT / "data" / "practical-skills.json"

FIELD_ROOTS = {
    "Product & UX": "A foundation concept in product and experience design. Its learning lenses show how the idea changes across discovery, research, accessibility, prototyping, and quality review.",
    "Software engineering": "A foundation concept in software engineering. Its learning lenses connect the core idea to architecture, security, performance, testing, deployment, and reliability.",
    "Data & analytics": "A foundation concept in data and analytics. Its learning lenses connect the idea to data quality, analysis, validation, privacy, interpretation, and decisions.",
}

COLOR_GROUPS = [
    {
        "name": "Color attributes",
        "definition": "The measurable and perceptual properties that distinguish one color from another, including hue, saturation, and relative lightness.",
        "children": ["Hue", "Saturation", "Value", "Brightness", "Chroma", "Luminance"],
        "related": ["Color theory", "Color contrast"],
    },
    {
        "name": "Color harmony and schemes",
        "definition": "Ways of selecting and arranging colors so their relationships support a coherent visual composition.",
        "children": ["Color harmony", "Color palette", "Complementary colors", "Analogous colors", "Monochromatic color scheme", "Triadic color scheme", "Split-complementary colors"],
        "related": ["Color theory", "Color contrast"],
    },
    {
        "name": "Color variation",
        "definition": "Ways a color is made lighter, darker, softer, or more vivid while preserving or intentionally changing its character.",
        "children": ["Color tint", "Color shade", "Color tone", "Vibrance", "Vivid color", "Color temperature"],
        "related": ["Color attributes", "Color harmony and schemes"],
    },
    {
        "name": "Color contrast",
        "definition": "The difference between neighboring colors and how clearly that difference separates information or forms.",
        "children": ["Contrast ratio", "Text contrast", "Non-text contrast", "Contrast threshold", "Contrast testing"],
        "related": ["Color attributes", "Color theory"],
        "synonyms": ["Chromatic contrast", "Colour contrast"],
    },
    {
        "name": "Color in image-making",
        "definition": "The correction and creative adjustment of color in photographs, illustrations, and moving images.",
        "children": ["Color correction", "Color grading"],
        "related": ["Color variation", "Color theory"],
    },
]

COLOR_DEFINITIONS = {
    "Color harmony": "A considered relationship among colors that makes a palette feel coherent for its intended purpose. Harmony does not always mean low contrast; a balanced palette can include vivid differences.",
    "Monochromatic color scheme": "A palette built from variations of one hue, often using tints, shades, and tones to create hierarchy without introducing unrelated hues.",
    "Triadic color scheme": "A palette using three hues spaced around a color wheel. The hues can feel lively together, so designers often vary their proportions and saturation.",
    "Split-complementary colors": "A color scheme that pairs one hue with the two hues beside its complement, offering contrast with more options than a direct complementary pair.",
    "Color tint": "A lighter version of a hue, traditionally made by adding white. In digital tools, a tint is usually represented by moving the color toward a lighter neutral.",
    "Color shade": "A darker version of a hue, traditionally made by adding black. In a digital palette, shades help create depth and stronger emphasis.",
    "Color tone": "A hue softened by adding gray, or a muted variation of that hue. Tone can reduce intensity while keeping a related color identity.",
    "Vibrance": "In image-editing tools, a selective color-intensity adjustment that tends to lift less-saturated colors more than already vivid ones. It is related to, but not identical to, saturation.",
    "Vivid color": "A color that appears strongly saturated or high in chroma for its lightness. Vividness describes intensity, not luminance or accessibility contrast.",
    "Color temperature": "The warm or cool impression associated with a color. Temperature is relational: nearby colors and surrounding context influence whether a color feels warmer or cooler.",
    "Contrast ratio": "A numerical comparison of the relative luminance of two colors. In interface design it helps evaluate text contrast against a background; perceived legibility also depends on size, weight, and context.",
    "Text contrast": "The visible difference between text and its background. It can be checked with a contrast ratio, but readable type also depends on size, weight, spacing, and context.",
    "Non-text contrast": "The visible difference between meaningful interface parts—such as control boundaries, icons, focus indicators, or chart marks—and nearby colors.",
    "Contrast threshold": "A minimum contrast ratio specified by an accessibility criterion. The required value depends on the content, text size, weight, and applicable conformance level.",
    "Contrast testing": "Checking a foreground/background color pair with a suitable contrast method, then reviewing it in the actual interface and viewing conditions.",
    "Color correction": "Adjusting an image's color and exposure toward a consistent, natural, or technically intended baseline before creative styling.",
    "Color grading": "Creative adjustment of color and tonal balance to establish mood, guide attention, or create consistency across a set of images or scenes.",
    "Chroma": "The perceived strength or vividness of a color relative to a neutral gray of similar lightness. Chroma is related to saturation, though the terms are not interchangeable in every color model.",
    "Luminance": "A measure of the light emitted or reflected by a surface, weighted to approximate human visual sensitivity. It is important for contrast and perceived brightness.",
    "Brightness": "How light or intense a color appears to an observer or within a particular display or editing model. Brightness is related to, but not identical with, luminance or artistic value.",
}

COLOR_EXAMPLES = {
    "Color harmony": "A dashboard uses a restrained base palette with one contrasting accent for the action that matters most.",
    "Monochromatic color scheme": "A product page uses several blues from pale backgrounds to deep headings to create hierarchy with one hue family.",
    "Triadic color scheme": "An illustrator tests three widely spaced hues, then gives one color most of the visual weight.",
    "Split-complementary colors": "A poster pairs one main hue with two neighboring hues on the opposite side of the wheel.",
    "Color tint": "A designer makes a pale tint of a brand hue for a quiet panel behind supporting information.",
    "Color shade": "A button hover state uses a deeper shade of its main hue to signal interaction without changing its identity.",
    "Color tone": "A muted tone of a bright accent keeps a dense chart from feeling too loud.",
    "Vibrance": "A photo editor raises vibrance to bring out muted greens while leaving already vivid reds less affected.",
    "Vivid color": "A designer uses a vivid orange for the primary action, then checks that its text and nearby information remain distinguishable.",
    "Color temperature": "A warm orange next to a cool blue can feel more prominent because the pair creates a temperature contrast.",
    "Contrast ratio": "A designer checks the contrast ratio of small interface text against its surface before release.",
    "Text contrast": "A team checks a text color against its panel background, then verifies the type remains comfortable to read at its intended size.",
    "Non-text contrast": "A designer checks whether a focused control's outline remains visible against both the control and the surrounding page.",
    "Contrast threshold": "A team consults the relevant accessibility criterion before deciding what contrast ratio its small body text needs.",
    "Contrast testing": "A designer tests a button label/background pair, then views the button beside neighboring colors instead of relying on a palette swatch alone.",
    "Color correction": "A team corrects a set of indoor photos so neutral objects look consistent before applying a creative look.",
    "Color grading": "A film sequence receives a restrained teal-and-amber grade to keep its scenes visually cohesive.",
    "Chroma": "A chart uses a lower-chroma version of an accent for secondary series and a stronger version for the key series.",
    "Luminance": "Two colors with similar luminance may be hard to distinguish in grayscale even if their hues differ.",
    "Brightness": "A color can appear brighter on a dark canvas than the same color on a light background.",
}

def key(field: str, name: str) -> tuple[str, str]:
    return field.casefold(), name.casefold()


def find(terms: list[dict], field: str, name: str) -> dict | None:
    wanted = key(field, name)
    return next((term for term in terms if key(term["field"], term["name"]) == wanted), None)


def add_term(terms: list[dict], *, name: str, field: str, definition: str, example: str,
             kind: str, tags: str, related: list[str] | None = None,
             synonyms: list[str] | None = None, parent: str | None = None,
             children: list[str] | None = None, topic: str | None = None,
             family: str | None = None, usage: str = "", works: str = "", prompt: str = "",
             daily_example: str = "", field_example: str = "", prompts: list[str] | None = None) -> dict:
    existing = find(terms, field, name)
    if existing:
        term = existing
        term.update({"parent": parent, "children": children or [], "topic": topic or name})
        if related is not None:
            term["related"] = related
        if synonyms is not None:
            term["synonyms"] = synonyms
        if family:
            term["family"] = family
        if daily_example:
            term["dailyExample"] = daily_example
        if field_example:
            term["fieldExample"] = field_example
        if prompts:
            term["prompts"] = prompts
        return term
    term = {
        "name": name,
        "field": field,
        "tags": tags,
        "definition": definition,
        "example": example,
        "usage": usage or f"Use {name} when the goal, audience, and surrounding constraints make it relevant.",
        "works": works or f"Start by clarifying what {name} should help achieve. Notice the context, choose a fitting approach, and check whether it improves understanding or results.",
        "prompt": prompt or f"Help me apply {name} in [specific context]. Explain the relevant choices, assumptions, trade-offs, and a practical next step.",
        "related": related or [],
        "kind": kind,
        "parent": parent,
        "children": children or [],
        "topic": topic or name,
        "synonyms": synonyms or [],
    }
    if daily_example:
        term["dailyExample"] = daily_example
    if field_example:
        term["fieldExample"] = field_example
    if prompts:
        term["prompts"] = prompts
    if family:
        term["family"] = family
    terms.append(term)
    return term


def enrich(terms: list[dict]) -> list[dict]:
    # Give every generated learning lens an explicit, traversable topic root and path.
    for field, root_definition in FIELD_ROOTS.items():
        applied = [term for term in terms if term["field"] == field and term.get("kind") == "applied subtopic"]
        roots = sorted({term["name"].split(" — ", 1)[0] for term in applied}, key=str.casefold)
        for root in roots:
            children = [t for t in applied if t["name"].startswith(root + " — ")]
            root_term = add_term(
                terms, name=root, field=field,
                definition=f"{root} is {root_definition.lower()}",
                example=(children[0].get("example") if children else f"A team makes {root} concrete by explaining its assumptions and checking the outcome."),
                kind="topic root", tags=f"{root.lower()} foundation {field.lower()}",
                related=[t["name"] for t in children[:4]], children=[children[0]["name"]] if children else [],
                topic=root, usage=f"Begin with the core idea of {root}, then follow a practical learning lens that fits the situation.",
                works=f"This topic opens into applied lenses. Use the parent idea to orient yourself, then move from one lens to the next while keeping the underlying concept in view.",
                prompt=f"Explain {root} in [specific context]. Connect the core idea to the practical choices, evidence, and risks that matter.")
            root_term["children"] = [children[0]["name"]] if children else []
            for index, child in enumerate(children):
                parent = root if index == 0 else children[index - 1]["name"]
                child["parent"] = parent
                child["topic"] = root
                child["children"] = [children[index + 1]["name"]] if index + 1 < len(children) else []
                child.setdefault("synonyms", [])
                # Keep existing related ideas, but ensure the visible chain is always followable.
                nearby = list(child.get("related", []))
                for link in (parent, child["children"][0] if child["children"] else None):
                    if link and link not in nearby:
                        nearby.append(link)
                child["related"] = nearby

    # Replace the retired interpersonal Soft skills catalogue with practical creative,
    # media, marketing, and development topics. Keep the tree small and readable.
    practical_rows = json.loads(PRACTICAL_SKILLS.read_text(encoding="utf-8"))
    if len(practical_rows) < 10:
        raise ValueError(f"Expected at least 10 practical skill areas, found {len(practical_rows)}")

    def prompts_for(term_name: str, area: str) -> list[str]:
        if area in {"Graphic design", "AI image creation", "Photography", "Lighting", "Brand design", "Social media content"}:
            first = f"Create a visual that clearly demonstrates {term_name}. Specify the subject, composition, color, lighting, and intended style."
            second = f"Make a beginner-friendly {area.lower()} project using {term_name}. Give a short brief, three steps, and a quality checklist."
        elif area in {"Video production", "Video editing"}:
            first = f"Plan a 10-second video that uses {term_name}. Specify shot size, camera angle, movement, lens in mm, lighting, and sound."
            second = f"Create a simple video exercise for {term_name}, with a shot list, editing steps, and a checklist for the finished clip."
        elif area == "Photography":
            first = f"Write a photo brief demonstrating {term_name}. Include subject, framing, lens or camera setting, light, and the look to aim for."
            second = f"Give me a beginner photo exercise for {term_name}, with camera settings to try and what to compare in the results."
        elif area in {"Content writing", "Search engine optimization", "SEO", "Social media content"}:
            first = f"Write a short example that applies {term_name}. State the reader, purpose, structure, and a clear next step."
            second = f"Improve this draft using {term_name}: [paste text]. Explain the changes and give me a reusable checklist."
        elif area in {"Prompt engineering", "Prompt design"}:
            first = f"Write a reusable AI prompt using {term_name}. Include the goal, context, constraints, output format, and a way to check quality."
            second = f"Show a weak and strong example of {term_name}, explain the difference, and give me a short practice task."
        elif area in {"Full-stack development", "Web design"}:
            first = f"Build a small beginner-friendly feature that demonstrates {term_name}. Outline the UI, data flow, steps, and a test."
            second = f"Review this implementation for {term_name}: [paste code or describe it]. Find one risk and suggest a practical improvement."
        else:
            first = f"Show me how to use {term_name} in a realistic {area.lower()} example. Explain the steps and why each one matters."
            second = f"Give me a small project to practice {term_name}, with a clear goal, steps, and a checklist for success."
        third = f"Explain {term_name} in plain language, give one everyday example, then ask me one question to check my understanding."
        return [first, second, third]

    for row in practical_rows:
        root = row["name"]
        facets = row["facets"]
        if not facets:
            raise ValueError(f"{root}: expected at least one practical term")
        names = [facet["name"] for facet in facets]
        root_term = add_term(
            terms, name=root, field="Practical skills", definition=row["summary"],
            example=row["fieldExample"], daily_example=row["dailyExample"], field_example=row["fieldExample"],
            kind="skill area", tags=f"practical skills {root.lower()} {row['summary'].lower()}",
            related=names[:4], synonyms=row.get("synonyms", []), children=names, topic=root,
            prompts=prompts_for(root, root))
        root_term.update({"parent": None, "children": names, "topic": root})
        for index, facet in enumerate(facets):
            name = facet["name"]
            nearby = [root]
            if index:
                nearby.append(names[index - 1])
            if index + 1 < len(names):
                nearby.append(names[index + 1])
            child = add_term(
                terms, name=name, field="Practical skills", definition=facet["meaning"],
                example=facet.get("fieldExample", row["fieldExample"]),
                daily_example=facet.get("dailyExample", row["dailyExample"]),
                field_example=facet.get("fieldExample", row["fieldExample"]),
                kind="practical term", tags=f"practical skills {root.lower()} {name.lower()}",
                related=nearby, synonyms=facet.get("synonyms", []), parent=root, children=[], topic=root,
                prompts=facet.get("prompts") or prompts_for(name, root))
            child.update({"parent": root, "children": [], "topic": root})

    # Organize the color-theory collection as a usable sub-tree. Existing core entries
    # are reused; only genuinely missing concepts are added.
    color_lookup = {"Color theory": find(terms, "Graphic design", "Color theory")}
    if not color_lookup["Color theory"]:
        raise ValueError("Graphic design foundation term 'Color theory' is missing")
    for group in COLOR_GROUPS:
        color_lookup[group["name"]] = add_term(
            terms, name=group["name"], field="Graphic design", definition=group["definition"],
            example=f"A visual designer uses {group['name'].lower()} to make a deliberate, consistent choice.",
            kind="color concept group", tags=f"graphic design color {group['name'].lower()}",
            related=group["related"], synonyms=group.get("synonyms", []), parent="Color theory", children=group["children"], topic="Color theory",
            usage=f"Use {group['name'].lower()} to explain one part of a color decision rather than treating color as decoration alone.")
    for name, definition in COLOR_DEFINITIONS.items():
        parent = next(group["name"] for group in COLOR_GROUPS if name in group["children"])
        synonyms = ["Monochromatic palette"] if name == "Monochromatic color scheme" else []
        term = add_term(
            terms, name=name, field="Graphic design", definition=definition,
            example=COLOR_EXAMPLES[name], kind="color concept", tags=f"graphic design color theory {name.lower()}",
            related=[parent, "Color theory"], synonyms=synonyms, parent=parent, topic="Color theory",
            usage=f"When choosing {name.lower()}, consider the medium, neighboring colors, accessibility, and the visual job the color must do.",
            works=f"Compare the color in context rather than in isolation. Check its relationship to nearby colors, the viewing conditions, and the role it plays in the composition.",
            prompt=f"Help me apply {name.lower()} to [design context]. Explain the visual effect, useful checks, and how it differs from nearby color concepts.")
        term.update({"parent": parent, "topic": "Color theory"})
    # Attach pre-existing color terms to their conceptual parent and give each branch its children.
    for group in COLOR_GROUPS:
        parent = color_lookup[group["name"]]
        valid_children = []
        for child_name in group["children"]:
            child = find(terms, "Graphic design", child_name)
            if child is None:
                raise ValueError(f"Missing color child term: {child_name}")
            child["parent"] = group["name"]
            child["topic"] = "Color theory"
            child.setdefault("children", [])
            child.setdefault("synonyms", [])
            related = list(child.get("related", []))
            if group["name"] not in related:
                related.append(group["name"])
            child["related"] = related
            valid_children.append(child_name)
        parent["children"] = valid_children
    color_lookup["Color theory"]["children"] = [group["name"] for group in COLOR_GROUPS]
    color_lookup["Color theory"].setdefault("parent", None)
    color_lookup["Color theory"]["topic"] = "Color theory"
    color_lookup["Color theory"]["synonyms"] = []
    # Correct a stray irrelevant legacy edge and make the major attribute chain useful.
    hue = find(terms, "Graphic design", "Hue")
    if hue and "Sans serif" in hue.get("related", []):
        hue["related"] = [name for name in hue["related"] if name != "Sans serif"]
    return terms


def write_bundle(terms: list[dict]) -> None:
    SOURCE.write_text(json.dumps(terms, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    BUNDLE.write_text("window.VOCVIA_TERMS = " + json.dumps(terms, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")


if __name__ == "__main__":
    from build_terms import build
    built = build()
    print(f"Enriched {len(built):,} terms across {len({t['field'] for t in built})} top-level fields.")
