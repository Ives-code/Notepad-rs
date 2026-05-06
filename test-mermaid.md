# Mermaid Test

## Flowchart
```mermaid
graph TD
    A[Start] --> B{Is it?}
    B -->|Yes| C[OK]
    B -->|No| D[End]
```

## Sequence Diagram
```mermaid
sequenceDiagram
    Alice->>Bob: Hello
    Bob-->>Alice: Hi there
```

## Invalid syntax
```mermaid
graph TD
    A --> B --> C
    invalid syntax here!!!
```
