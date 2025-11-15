import { getSiteClient } from './siteClient';

type ComparisonOp = 'eq' | 'ilike' | 'gt' | 'gte' | 'lt' | 'lte';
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

export async function listDocs<T = RecordsRow>(
  collection: string,
  opts?: ListDocsOptions
): Promise<T[]> {
  try {
    const { sb, siteId } = await getSiteClient();
    let query = sb
      .from('records')
      .select(opts?.select || '*')
      .eq('site_id', siteId)
      .eq('collection', collection)
      .is('deleted_at', null);

    // Apply filters
    if (opts?.filters) {
      const filters = Array.isArray(opts.filters) ? opts.filters : [opts.filters];
      filters.forEach((filter) => {
        if ('or' in filter) {
          const orConditions = filter.or
            .map((f) => `data->>${f.field}.${f.op || 'eq'}.${f.value}`)
            .join(',');
          query = query.or(orConditions);
        } else {
          const op = filter.op || 'eq';
          query = query.filter(`data->>${filter.field}`, op, filter.value);
        }
      });
    }

    // Apply ordering
    query = query.order('created_at', { ascending: !opts?.orderDesc });

    // Apply cursor pagination
    if (opts?.cursor) {
      query = query
        .lt('created_at', opts.cursor.created_at)
        .neq('id', opts.cursor.id);
    }

    // Apply limit
    if (opts?.limit) {
      query = query.limit(opts.limit);
    }

    const { data, error } = await query;

    if (error) throw error;
    return (data || []) as T[];
  } catch (error) {
    console.error('Error listing documents:', error);
    throw error;
  }
}

export async function insertDoc(
  collection: string,
  doc: Record<string, unknown>
): Promise<string> {
  try {
    const { sb, siteId } = await getSiteClient();
    const { data, error } = await sb
      .from('records')
      .insert({
        site_id: siteId,
        collection,
        data: doc,
      })
      .select('id')
      .single();

    if (error) throw error;
    return data.id;
  } catch (error) {
    console.error('Error inserting document:', error);
    throw error;
  }
}

export async function updateDoc(
  collection: string,
  id: string,
  doc: Record<string, unknown>
): Promise<void> {
  try {
    const { sb, siteId } = await getSiteClient();
    const { error } = await sb
      .from('records')
      .update({ data: doc })
      .eq('site_id', siteId)
      .eq('collection', collection)
      .eq('id', id)
      .is('deleted_at', null);

    if (error) throw error;
  } catch (error) {
    console.error('Error updating document:', error);
    throw error;
  }
}

export async function patchField(
  id: string,
  path: string[],
  value: unknown
): Promise<void> {
  try {
    const { sb, siteId } = await getSiteClient();
    const pathStr = `{${path.join(',')}}`;
    const { error } = await sb.rpc('jsonb_set', {
      target_id: id,
      site_id: siteId,
      path: pathStr,
      new_value: JSON.stringify(value),
    });

    if (error) throw error;
  } catch (error) {
    console.error('Error patching field:', error);
    throw error;
  }
}

export async function removeDoc(
  collection: string,
  id: string
): Promise<void> {
  try {
    const { sb, siteId } = await getSiteClient();
    const { error } = await sb
      .from('records')
      .update({ deleted_at: new Date().toISOString() })
      .eq('site_id', siteId)
      .eq('collection', collection)
      .eq('id', id);

    if (error) throw error;
  } catch (error) {
    console.error('Error removing document:', error);
    throw error;
  }
}