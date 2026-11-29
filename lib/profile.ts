export interface StoryHighlight {
  id: string;
  label: string;
  image: string; // Paste any direct image URL, or leave "" for a clean gradient circle
}

export interface ProfileConfig {
  username: string;
  displayName: string;
  avatarUrl: string; // Paste a direct image URL, or leave "" for an initial badge
  postsCount: string; // Set to "auto" to count your live Notion posts automatically, or use e.g. "128"
  followersCount: string;
  followingCount: string;
  bio: string;
  websiteLabel: string;
  websiteUrl: string;
  highlights: StoryHighlight[];
}

export const DEFAULT_PROFILE: ProfileConfig = {
  username: "yourbrand.studio",
  displayName: "Your Brand Studio",
  avatarUrl: "",
  postsCount: "auto",
  followersCount: "4,820",
  followingCount: "312",
  bio: "Minimalist visual storytelling & creative direction.\nNew edits weekly ✨",
  websiteLabel: "yourbrand.com",
  websiteUrl: "https://yourbrand.com",
  highlights: [
    {
      id: "1",
      label: "Services",
      image: "",
    },
    {
      id: "2",
      label: "Reviews",
      image: "",
    },
    {
      id: "3",
      label: "Behind Scenes",
      image: "",
    },
    {
      id: "4",
      label: "FAQ",
      image: "",
    },
  ],
};
