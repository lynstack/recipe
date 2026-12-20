---
"@lynstack/recipe": major
"@lynstack/class-recipe": major
---

A recipe whose type annotation gives a variant a default that its config lacks is now a type error. It compiled before, and a call that left the variant out then added nothing for it. Add the default to the config, or leave it out of the annotation.
