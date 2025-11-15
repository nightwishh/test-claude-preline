# Records API
Supabase-backed generic document store with CRUD operations.
## Types
```typescript
type ComparisonOp = "eq" | "ilike" | "gt" | "gte" | "lt" | "lte";
type FieldFilter = { field: string; op?: ComparisonOp; value: unknown };
type OrFilter = { or: FieldFilter[] };
type Filter = FieldFilter | OrFilter;
type ListDocsOptions = {
  select?: string;
  filters?: Filter | Filter[];
  limit?: number;
  cursor?: { created_at: string; id: string };
  orderDesc?: boolean;
};
type RecordsRow = {
  id: string;
  site_id: string;
  collection: string;
  data: Record<string, unknown>;
  created_at: string;
  deleted_at: string | null;
};
```
## Methods
```typescript
// Query documents with filtering, sorting, pagination
async function listDocs<T = RecordsRow>(
  collection: string,
  opts?: ListDocsOptions
): Promise<T[]>
// Create new document
async function insertDoc(
  collection: string,
  doc: Record<string, unknown>
): Promise<string>
// Replace entire document data
async function updateDoc(
  collection: string,
  id: string,
  doc: Record<string, unknown>
): Promise<void>
// Patch nested field via JSONB path
async function patchField(
  id: string,
  path: string[],
  value: unknown
): Promise<void>
// Soft delete (sets deleted_at)
async function removeDoc(
  collection: string,
  id: string
): Promise<void>
```
**Implementation Notes**: Fields auto-prefixed with `data->>` or `data->`. All methods throw on error.
