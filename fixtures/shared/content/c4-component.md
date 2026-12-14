---
title: C4 component diagram
---

```mermaid
C4Component
  title Components
  Component(api, "API", "Node")
  ComponentDb(db, "Database", "SQLite")
  Rel(api, db, "Reads")
```
