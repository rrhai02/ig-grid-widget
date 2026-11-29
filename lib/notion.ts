import { Client } from "@notionhq/client";

export interface VisualMedia {
  name: string;
  url: string;
  isVideo: boolean;
}

export interface InstagramPost {
  id: string;
  title: string;
  caption: string;
  status: string;
  publishDateRaw: string | null;
  publishDateFormatted: string;
  visuals: VisualMedia[];
}

const ALLOWED_STATUSES = ["ready for review", "approved", "scheduled"];
const VIDEO_EXTENSIONS = [".mp4", ".mov", ".webm", ".m4v", ".avi"];

/**
 * Extracts a clean 32-character Notion ID even if a full Notion URL or view query was pasted.
 */
export function normalizeNotionId(rawId: string): string {
  const cleaned = rawId.trim();
  const match = cleaned.match(/([a-f0-9]{32})/i);
  if (match) {
    return match[1];
  }
  return cleaned.replace(/-/g, "");
}

function checkIsVideo(fileName: string, fileUrl: string): boolean {
  const lowerName = fileName.toLowerCase();
  const lowerUrlPath = fileUrl.split("?")[0].toLowerCase();
  return VIDEO_EXTENSIONS.some(
    (ext) => lowerName.endsWith(ext) || lowerUrlPath.endsWith(ext)
  );
}

function formatPublishDate(dateString: string | null): string {
  if (!dateString) return "Unscheduled";

  const hasTime = dateString.includes("T");
  const parsed = new Date(dateString);

  if (Number.isNaN(parsed.getTime())) {
    return dateString;
  }

  if (hasTime) {
    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export async function fetchInstagramPosts(
  databaseIdOverride?: string
): Promise<{ posts: InstagramPost[]; error: string | null }> {
  const token = process.env.NOTION_TOKEN;
  const rawDatabaseId = databaseIdOverride || process.env.NOTION_DATABASE_ID;

  if (!token || !rawDatabaseId) {
    return {
      posts: [],
      error:
        "Missing NOTION_TOKEN or NOTION_DATABASE_ID. Add them in Vercel Environment Variables (or pass ?db=YOUR_DATABASE_ID in the URL).",
    };
  }

  const databaseId = normalizeNotionId(rawDatabaseId);

  // Force no-store on every Notion API call so 1-hour S3 image/video URLs never expire
  const notion = new Client({
    auth: token,
    fetch: (url, init) =>
      fetch(url, {
        ...init,
        cache: "no-store",
      }),
  });

  try {
    // @notionhq/client v5 queries data sources; resolve data_source_id from database_id
    let dataSourceId = databaseId;
    try {
      const dbResponse: any = await notion.databases.retrieve({
        database_id: databaseId,
      });
      if (
        Array.isArray(dbResponse?.data_sources) &&
        dbResponse.data_sources.length > 0 &&
        dbResponse.data_sources[0]?.id
      ) {
        dataSourceId = dbResponse.data_sources[0].id;
      }
    } catch {
      // Fallback: if the provided ID is already a data_source_id, use it directly
      dataSourceId = databaseId;
    }

    // Fetch all rows across pages (supports unlimited posts)
    const allPages: any[] = [];
    let cursor: string | undefined = undefined;

    do {
      const response: any = await notion.dataSources.query({
        data_source_id: dataSourceId,
        sorts: [
          {
            property: "Publish Date",
            direction: "descending",
          },
        ],
        page_size: 100,
        start_cursor: cursor,
      });

      if (Array.isArray(response?.results)) {
        allPages.push(...response.results);
      }

      cursor = response?.has_more ? response.next_cursor : undefined;
    } while (cursor);

    const posts: InstagramPost[] = [];

    for (const page of allPages) {
      const props = page?.properties || {};

      // 1. Platform filter: only include "Instagram" (works for Select or Multi-select)
      const platformProp = props["Platform"];
      let platforms: string[] = [];
      if (platformProp?.type === "select" && platformProp.select?.name) {
        platforms = [platformProp.select.name];
      } else if (
        platformProp?.type === "multi_select" &&
        Array.isArray(platformProp.multi_select)
      ) {
        platforms = platformProp.multi_select.map((item: any) => item.name);
      }

      const isInstagram = platforms.some(
        (p) => p.trim().toLowerCase() === "instagram"
      );
      if (!isInstagram) continue;

      // 2. Status filter: hide "Idea / Drafting", show only Ready for Review, Approved, Scheduled
      const statusProp = props["Status"];
      let status = "";
      if (statusProp?.type === "status" && statusProp.status?.name) {
        status = statusProp.status.name;
      } else if (statusProp?.type === "select" && statusProp.select?.name) {
        status = statusProp.select.name;
      }

      if (!ALLOWED_STATUSES.includes(status.trim().toLowerCase())) {
        continue;
      }

      // 3. Visuals (Files & media property)
      const visualsProp = props["Visuals"];
      const rawFiles = Array.isArray(visualsProp?.files)
        ? visualsProp.files
        : [];

      const visuals: VisualMedia[] = rawFiles
        .map((file: any) => {
          const url =
            file.type === "file"
              ? file.file?.url
              : file.type === "external"
              ? file.external?.url
              : "";
          const name = file.name || "Media";
          if (!url) return null;
          return {
            name,
            url,
            isVideo: checkIsVideo(name, url),
          };
        })
        .filter(Boolean) as VisualMedia[];

      // Skip rows that do not have any visual uploaded yet
      if (visuals.length === 0) continue;

      // 4. Post Title ("Name" Title property)
      const nameProp = props["Name"];
      const title = Array.isArray(nameProp?.title)
        ? nameProp.title.map((t: any) => t.plain_text).join("")
        : "Untitled Post";

      // 5. Caption ("Caption" Rich text property)
      const captionProp = props["Caption"];
      const caption = Array.isArray(captionProp?.rich_text)
        ? captionProp.rich_text.map((t: any) => t.plain_text).join("")
        : "";

      // 6. Publish Date ("Publish Date" Date property)
      const dateProp = props["Publish Date"];
      const publishDateRaw: string | null = dateProp?.date?.start || null;

      posts.push({
        id: page.id,
        title: title || "Untitled Post",
        caption,
        status,
        publishDateRaw,
        publishDateFormatted: formatPublishDate(publishDateRaw),
        visuals,
      });
    }

    // Ensure descending sort by Publish Date (newest / upcoming at top-left)
    posts.sort((a, b) => {
      if (!a.publishDateRaw && !b.publishDateRaw) return 0;
      if (!a.publishDateRaw) return 1;
      if (!b.publishDateRaw) return -1;
      return b.publishDateRaw.localeCompare(a.publishDateRaw);
    });

    return { posts, error: null };
  } catch (err: any) {
    console.error("Notion API Error:", err);
    return {
      posts: [],
      error:
        err?.message ||
        "Unable to fetch posts from Notion. Verify your NOTION_TOKEN, Database ID, and Notion Connection permissions.",
    };
  }
}
