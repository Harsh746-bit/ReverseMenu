# ReverseMenu — Design System & Component Library

## 1. Brand Tokens

| Token | Hex | Usage |
| --- | --- | --- |
| Primary Orange | `#FC8019` | Primary CTAs, active indicators, progress bars |
| Deep Orange | `#E9680C` | Hover states, active nav text |
| Soft Orange | `#FFF3E8` | Active nav backgrounds, icon badges |
| Background | `#F8F9FB` | App canvas |
| White | `#FFFFFF` | Cards, navbars, modals |
| Primary Text | `#18181B` | Headings, body copy |
| Secondary Text | `#71717A` | Captions, muted metadata |
| Success | `#16A34A` | Verified badges, unlocked prices, healthy status |
| Error | `#DC2626` | Validation errors, destructive actions |
| Border | `#E5E7EB` | Hairline borders and dividers |

**Typography:** `Plus Jakarta Sans` and `Inter`.

## 2. Shared Component Usage (`@/components`)

Members 1 and 2 must import shared UI primitives from `@/components` instead of duplicating components:

```tsx
import { Button, Card, Badge, StatCard, DashboardLayout, EmptyState } from "@/components";
```

Available exports:
- **Actions:** `Button`, `IconButton`
- **Forms:** `Input`, `PasswordInput`, `Select`, `Checkbox`, `RadioGroup`, `Textarea`
- **Data Display:** `Card`, `Badge`, `Avatar`, `ProgressBar`, `StatCard`, `DataTable`, `Pagination`, `Tabs`
- **Overlays:** `Modal`, `ConfirmationDialog`, `Dropdown`
- **Feedback:** `LoadingSpinner`, `LoadingSkeleton`, `EmptyState`, `ErrorState`, `ToastProvider`, `useToast`
- **Layout & Auth:** `Navbar`, `Sidebar`, `MobileNavigation`, `DashboardLayout`, `ProtectedRoute`
