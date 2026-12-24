export const config = {
  runtime: "edge",
};

declare const process: {
  env: Record<string, string | undefined>;
};

interface DbTarget {
  url: string;
  key: string;
}

function getDbTargets(): { primary: DbTarget; secondary: DbTarget | null } {
  const primaryUrl = (
    process.env.VITE_SUPABASE_URL_OLD ||
    process.env.VITE_SUPABASE_URL ||
    ""
  ).replace(/\/$/, "");
  const primaryKey =
    process.env.VITE_SUPABASE_KEY_OLD ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    "";

  const secondaryUrl = (process.env.VITE_SUPABASE_URL_NEW || "").replace(/\/$/, "");
  const secondaryKey = process.env.VITE_SUPABASE_KEY_NEW || "";

  const hasSplit = Boolean(
    secondaryUrl && secondaryKey && secondaryUrl !== primaryUrl
  );

  return {
    primary: { url: primaryUrl, key: primaryKey },
    secondary: hasSplit ? { url: secondaryUrl, key: secondaryKey } : null,
  };
}

async function queryRest<T>(target: DbTarget, pathAndQuery: string): Promise<T | null> {
  if (!target.url || !target.key) return null;
  const res = await fetch(`${target.url}/rest/v1/${pathAndQuery}`, {
    headers: {
      apikey: target.key,
      Authorization: `Bearer ${target.key}`,
      Accept: "application/json",
    },
  });
  if (!res.ok) return null;
  return (await res.json()) as T;
}

function jsonResponse(data: unknown, maxAge = 300): Response {
  return new Response(JSON.stringify({ data }), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": `public, s-maxage=${maxAge}, stale-while-revalidate=86400`,
    },
  });
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "GET") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { primary, secondary } = getDbTargets();
  if (!primary.url || !primary.key) {
    return new Response(JSON.stringify({ error: "Edge env not configured" }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }

  const url = new URL(req.url);
  const type = url.searchParams.get("type");

  try {
    if (type === "semesters") {
      const queries = [queryRest<Record<string, unknown>[]>(primary, "semesters?select=*&order=order.asc")];
      if (secondary) {
        queries.push(queryRest<Record<string, unknown>[]>(secondary, "semesters?select=*&order=order.asc"));
      }
      const results = await Promise.allSettled(queries);
      const merged: Record<string, unknown>[] = [];
      for (const r of results) {
        if (r.status === "fulfilled" && Array.isArray(r.value)) {
          merged.push(...r.value);
        }
      }
      const unique = Array.from(new Map(merged.map((s) => [s.id, s])).values()).sort(
        (a, b) => Number(a.order ?? 0) - Number(b.order ?? 0)
      );
      return jsonResponse(unique);
    }

    if (type === "semester") {
      const id = parseInt(url.searchParams.get("id") || "0", 10);
      if (!id) return jsonResponse(null);
      const queries = [
        queryRest<Record<string, unknown>[]>(primary, `semesters?select=*&id=eq.${id}&limit=1`),
      ];
      if (secondary) {
        queries.push(
          queryRest<Record<string, unknown>[]>(secondary, `semesters?select=*&id=eq.${id}&limit=1`)
        );
      }
      const results = await Promise.allSettled(queries);
      for (const r of results) {
        if (r.status === "fulfilled" && Array.isArray(r.value) && r.value[0]) {
          return jsonResponse(r.value[0]);
        }
      }
      return jsonResponse(null);
    }

    if (type === "subjects") {
      const semesterId = parseInt(url.searchParams.get("semesterId") || "0", 10);
      const order = parseInt(url.searchParams.get("order") || "1", 10);
      if (!semesterId) return jsonResponse([]);
      const target = order >= 4 && secondary ? secondary : primary;
      const rows = await queryRest<Record<string, unknown>[]>(
        target,
        `subjects?select=*&semester_id=eq.${semesterId}&order=code.asc`
      );
      return jsonResponse(rows || []);
    }

    if (type === "subject") {
      const id = parseInt(url.searchParams.get("id") || "0", 10);
      if (!id) return jsonResponse(null);
      const path = `subjects?select=*,semesters(name,order),resources(*)&id=eq.${id}&limit=1`;
      const queries = [queryRest<Record<string, unknown>[]>(primary, path)];
      if (secondary) queries.push(queryRest<Record<string, unknown>[]>(secondary, path));

      const results = await Promise.allSettled(queries);
      const primaryRow =
        results[0]?.status === "fulfilled" && Array.isArray(results[0].value)
          ? results[0].value[0] || null
          : null;
      const secondaryRow =
        results[1]?.status === "fulfilled" && Array.isArray(results[1].value)
          ? results[1].value[0] || null
          : null;

      const hasRes = (r: Record<string, unknown> | null) =>
        Boolean(r && Array.isArray(r.resources) && r.resources.length > 0);

      const picked = hasRes(secondaryRow)
        ? secondaryRow
        : hasRes(primaryRow)
          ? primaryRow
          : primaryRow || secondaryRow;

      return jsonResponse(picked);
    }

    if (type === "notices") {
      const queries = [
        queryRest<Record<string, unknown>[]>(primary, "notices?select=*&order=created_at.desc"),
      ];
      if (secondary) {
        queries.push(
          queryRest<Record<string, unknown>[]>(secondary, "notices?select=*&order=created_at.desc")
        );
      }
      const results = await Promise.allSettled(queries);
      const merged: Record<string, unknown>[] = [];
      for (const r of results) {
        if (r.status === "fulfilled" && Array.isArray(r.value)) {
          merged.push(...r.value);
        }
      }
      const unique = Array.from(new Map(merged.map((n) => [n.id, n])).values()).sort(
        (a, b) =>
          new Date(String(b.created_at || 0)).getTime() -
          new Date(String(a.created_at || 0)).getTime()
      );
      return new Response(JSON.stringify({ data: unique }), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=0, s-maxage=0, must-revalidate",
        },
      });
    }

    if (type === "syllabi") {
      const queries = [
        queryRest<Record<string, unknown>[]>(primary, "semester_syllabi?select=*&order=created_at.desc"),
      ];
      if (secondary) {
        queries.push(
          queryRest<Record<string, unknown>[]>(secondary, "semester_syllabi?select=*&order=created_at.desc")
        );
      }
      const results = await Promise.allSettled(queries);
      const merged: Record<string, unknown>[] = [];
      for (const r of results) {
        if (r.status === "fulfilled" && Array.isArray(r.value)) {
          merged.push(...r.value);
        }
      }
      const unique = Array.from(new Map(merged.map((s) => [s.id, s])).values()).sort(
        (a, b) =>
          new Date(String(b.created_at || 0)).getTime() -
          new Date(String(a.created_at || 0)).getTime()
      );
      return jsonResponse(unique, 120);
    }

    return new Response(JSON.stringify({ error: "Unknown catalog type" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Catalog edge fetch error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
