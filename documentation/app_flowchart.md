flowchart TD
  A[User opens application] --> B[Sign In Page]
  B --> C{Authentication Success}
  C -->|Yes| D{User Role}
  C -->|No| Z[Access Denied]
  D -->|Admin| E[Admin Dashboard]
  D -->|Teacher| F[Teacher Dashboard]
  D -->|Homeroom Teacher| G[Homeroom Dashboard]
  F --> H[Navigate to Grade Input]
  H --> I[List Objectives]
  I --> J[Fill Grades]
  J --> K[Submit Grades]
  K --> L[Save Grades in DB]
  L --> M[Generate PDF Report]
  M --> N[Download PDF]