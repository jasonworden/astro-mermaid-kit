---
title: C4 container diagram
---

```mermaid
C4Container
  title Containers
  Person(user, "User")
  Container(web, "Web app", "Astro")
  Rel(user, web, "Uses")
```
