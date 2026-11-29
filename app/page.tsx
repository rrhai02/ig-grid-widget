import InstagramWidget from "@/components/InstagramWidget";
import { fetchInstagramPosts } from "@/lib/notion";
import { DEFAULT_PROFILE, type ProfileConfig } from "@/lib/profile";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function getSingleParam(
  params: { [key: string]: string | string[] | undefined },
  key: string
): string | undefined {
  const val = params[key];
  if (Array.isArray(val)) return val[0];
  return val;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;

  // Allow overriding the Notion database ID via ?db=... for multiple client portals
  const dbOverride = getSingleParam(params, "db");

  // Optional URL parameter overrides for client profile headers
  const profile: ProfileConfig = {
    ...DEFAULT_PROFILE,
    username: getSingleParam(params, "username") || DEFAULT_PROFILE.username,
    displayName: getSingleParam(params, "name") || DEFAULT_PROFILE.displayName,
    avatarUrl: getSingleParam(params, "avatar") || DEFAULT_PROFILE.avatarUrl,
    postsCount: getSingleParam(params, "posts") || DEFAULT_PROFILE.postsCount,
    followersCount:
      getSingleParam(params, "followers") || DEFAULT_PROFILE.followersCount,
    followingCount:
      getSingleParam(params, "following") || DEFAULT_PROFILE.followingCount,
    bio: getSingleParam(params, "bio") || DEFAULT_PROFILE.bio,
    websiteLabel:
      getSingleParam(params, "websiteLabel") ||
      getSingleParam(params, "website") ||
      DEFAULT_PROFILE.websiteLabel,
    websiteUrl:
      getSingleParam(params, "website") || DEFAULT_PROFILE.websiteUrl,
  };

  const { posts, error } = await fetchInstagramPosts(dbOverride);

  return <InstagramWidget posts={posts} profile={profile} error={error} />;
}
