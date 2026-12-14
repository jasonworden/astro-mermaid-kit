---
title: Architecture diagram with icons
---

```mermaid
architecture-beta
  group app(kit:square)[App]
  service web(kit:square)[Web] in app
  service db(kitremote:circle)[Database] in app
  web:R -- L:db
```
