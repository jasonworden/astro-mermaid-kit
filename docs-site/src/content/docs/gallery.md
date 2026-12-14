---
title: Gallery
description: One diagram of each type the kit draws, besides ZenUML.
sidebar:
  order: 9
---

One diagram of each type, each written as a plain `mermaid` fence: 26 diagrams, and an
architecture diagram drawn with icons. Two keywords are
not shown: ZenUML, which needs Mermaid's separate ZenUML plugin that the kit does not load, and
`graph`, an alias of `flowchart`. Each figure has its caption, the Enlarge button and the source
view.

## Architecture

```mermaid
architecture-beta
  group api(cloud)[API]
  service db(database)[Database] in api
  service server(server)[Server] in api
  db:L -- R:server
```

## Architecture with icons

This site registers four icons as two inline [icon packs](../options/#iconpacks): three
full-colour logos from Iconify's `logos` set, and Astro's from `simple-icons`. The full-colour logos
keep their colours in both modes. `logos:astro-icon` is a dark rocket that vanishes in dark mode,
so Astro's comes from `simple-icons`, whose icons are drawn in the colour of the text.

```mermaid
architecture-beta
  group edge(logos:cloudflare-icon)[Cloudflare]
  service site(simple-icons:astro)[Astro site] in edge
  service ci(logos:github-actions)[CI]
  service db(logos:postgresql)[Database]
  ci:R --> L:site
  site:R --> L:db
```

## Block

```mermaid
block
  columns 2
  a b
  c d
```

## C4 context

```mermaid
C4Context
  title System context
  Person(user, "User")
  System(site, "Site")
  Rel(user, site, "Reads")
```

## C4 container

```mermaid
C4Container
  title Containers
  Person(user, "User")
  Container(web, "Web app", "Astro")
  Rel(user, web, "Uses")
```

## C4 component

```mermaid
C4Component
  title Components
  Component(api, "API", "Node")
  ComponentDb(db, "Database", "SQLite")
  Rel(api, db, "Reads")
```

## C4 dynamic

```mermaid
C4Dynamic
  title Sign in
  Person(user, "User")
  Container(web, "Web app")
  Rel(user, web, "Signs in")
```

## C4 deployment

```mermaid
C4Deployment
  title Deployment
  Deployment_Node(cdn, "CDN") {
    Container(site, "Site", "Static HTML")
  }
```

## Class

```mermaid
classDiagram
  Animal <|-- Duck
  Animal : +int age
  Duck : +swim()
```

## Entity-relationship

```mermaid
erDiagram
  CUSTOMER ||--o{ ORDER : places
  ORDER ||--|{ LINE-ITEM : contains
```

## Flowchart

```mermaid
flowchart LR
  A[Start] --> B{Ready?}
  B -->|Yes| C[Ship]
  B -->|No| A
```

## Gantt

```mermaid
gantt
  title A Gantt chart
  dateFormat YYYY-MM-DD
  section Section
    A task: a1, 2026-01-01, 30d
    Another task: after a1, 20d
```

## Git graph

```mermaid
gitGraph
  commit
  branch develop
  checkout develop
  commit
  checkout main
  merge develop
```

## User journey

```mermaid
journey
  title My working day
  section Go to work
    Make tea: 5: Me
    Do work: 1: Me, Cat
```

## Kanban

```mermaid
kanban
  todo[To do]
    task1[Write the docs]
  done[Done]
    task2[Ship it]
```

## Mindmap

```mermaid
mindmap
  root((Mermaid))
    Diagrams
    Themes
```

## Packet

```mermaid
packet
  0-15: "Source Port"
  16-31: "Destination Port"
```

## Pie

```mermaid
pie title Pets
  "Dogs" : 386
  "Cats" : 85
```

## Quadrant

```mermaid
quadrantChart
  title Reach and engagement
  x-axis Low Reach --> High Reach
  y-axis Low Engagement --> High Engagement
  quadrant-1 Expand
  quadrant-2 Promote
  quadrant-3 Re-evaluate
  quadrant-4 Improve
  Campaign A: [0.3, 0.6]
```

## Radar

```mermaid
radar-beta
  axis a["Speed"], b["Size"], c["Cost"]
  curve x["Plan"]{1, 2, 3}
```

## Requirement

```mermaid
requirementDiagram
  requirement test_req {
    id: 1
    text: the test text.
    risk: high
    verifymethod: test
  }
  element test_entity {
    type: simulation
  }
  test_entity - satisfies -> test_req
```

## Sankey

```mermaid
sankey
Source,Target,10
Source,Other,5
```

## Sequence

```mermaid
sequenceDiagram
  Alice->>Bob: Hello Bob
  Bob-->>Alice: Hi Alice
```

## State

```mermaid
stateDiagram-v2
  [*] --> Still
  Still --> Moving
  Moving --> [*]
```

## Timeline

```mermaid
timeline
  title Releases
  2025 : Planning
  2026 : First release
```

## Treemap

```mermaid
treemap-beta
"Root"
    "Leaf A": 10
    "Leaf B": 20
```

## XY chart

```mermaid
xychart
  title "Sales"
  x-axis [jan, feb, mar]
  y-axis "Revenue" 0 --> 100
  bar [20, 50, 80]
```
