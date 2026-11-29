"use client";

import React, { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { InstagramPost } from "@/lib/notion";
import type { ProfileConfig } from "@/lib/profile";

interface InstagramWidgetProps {
  posts: InstagramPost[];
  profile: ProfileConfig;
  error: string | null;
}

function getStatusBadgeStyles(status: string): string {
  const normalized = status.trim().toLowerCase();
  if (normalized === "approved") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (normalized === "scheduled") {
    return "bg-sky-50 text-sky-700 border-sky-200";
  }
  return "bg-amber-50 text-amber-700 border-amber-200";
}

export default function InstagramWidget({
  posts,
  profile,
  error,
}: InstagramWidgetProps) {
  const router = useRouter();
  const [isRefreshing, startTransition] = useTransition();
  const [selectedPost, setSelectedPost] = useState<InstagramPost | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  const handleRefresh = () => {
    startTransition(() => {
      router.refresh();
    });
  };

  const openPostModal = (post: InstagramPost) => {
    setSelectedPost(post);
    setActiveSlideIndex(0);
  };

  const closeModal = () => {
    setSelectedPost(null);
    setActiveSlideIndex(0);
  };

  const handlePrevSlide = () => {
    if (!selectedPost) return;
    setActiveSlideIndex((prev) =>
      prev === 0 ? selectedPost.visuals.length - 1 : prev - 1
    );
  };

  const handleNextSlide = () => {
    if (!selectedPost) return;
    setActiveSlideIndex((prev) =>
      prev === selectedPost.visuals.length - 1 ? 0 : prev + 1
    );
  };

  // Keyboard navigation for Lightbox Modal (Escape, Left Arrow, Right Arrow)
  useEffect(() => {
    if (!selectedPost) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
      if (e.key === "ArrowLeft" && selectedPost.visuals.length > 1) {
        handlePrevSlide();
      }
      if (e.key === "ArrowRight" && selectedPost.visuals.length > 1) {
        handleNextSlide();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const displayPostCount =
    profile.postsCount.trim().toLowerCase() === "auto"
      ? posts.length.toLocaleString()
      : profile.postsCount;

  const currentMedia = selectedPost?.visuals[activeSlideIndex];

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <div className="mx-auto max-w-[540px] pb-12">
        {/* Top Bar: Username + Refresh Button */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-neutral-100 bg-white/95 px-4 py-3 backdrop-blur-sm">
          <div className="flex items-center gap-1.5">
            <span className="text-[15px] font-semibold tracking-tight text-neutral-900">
              {profile.username}
            </span>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            title="Sync latest posts from Notion"
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100 active:scale-95 disabled:opacity-60"
          >
            <svg
              className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
              <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
              <path d="M16 16h5v5" />
            </svg>
            <span>{isRefreshing ? "Syncing..." : "Refresh"}</span>
          </button>
        </header>

        {/* Instagram Profile Header */}
        <section className="px-4 pt-5 pb-4">
          <div className="flex items-center gap-6">
            {/* Circular Avatar */}
            <div className="shrink-0">
              <div className="h-20 w-20 rounded-full bg-gradient-to-tr from-amber-400 via-rose-500 to-purple-600 p-[2.5px]">
                <div className="h-full w-full overflow-hidden rounded-full border-2 border-white bg-neutral-100">
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.displayName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-neutral-900 text-xl font-semibold text-white">
                      {profile.username.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Post / Follower / Following Stats */}
            <div className="grid flex-1 grid-cols-3 text-center">
              <div>
                <div className="text-[15px] font-semibold text-neutral-900">
                  {displayPostCount}
                </div>
                <div className="text-xs text-neutral-500">Posts</div>
              </div>
              <div>
                <div className="text-[15px] font-semibold text-neutral-900">
                  {profile.followersCount}
                </div>
                <div className="text-xs text-neutral-500">Followers</div>
              </div>
              <div>
                <div className="text-[15px] font-semibold text-neutral-900">
                  {profile.followingCount}
                </div>
                <div className="text-xs text-neutral-500">Following</div>
              </div>
            </div>
          </div>

          {/* Display Name, Bio & Website */}
          <div className="mt-3.5 space-y-1">
            {profile.displayName && (
              <h1 className="text-sm font-semibold text-neutral-900">
                {profile.displayName}
              </h1>
            )}
            {profile.bio && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-700">
                {profile.bio}
              </p>
            )}
            {profile.websiteUrl && (
              <a
                href={profile.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm font-medium text-sky-700 hover:underline"
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
                <span>{profile.websiteLabel || profile.websiteUrl}</span>
              </a>
            )}
          </div>

          {/* Circular Story Highlights */}
          {profile.highlights.length > 0 && (
            <div className="no-scrollbar mt-5 flex gap-4 overflow-x-auto pb-1">
              {profile.highlights.map((highlight) => (
                <div
                  key={highlight.id}
                  className="flex w-16 shrink-0 flex-col items-center gap-1.5"
                >
                  <div className="h-15 w-15 rounded-full border border-neutral-200 p-[2px]">
                    <div className="h-full w-full overflow-hidden rounded-full bg-neutral-100">
                      {highlight.image ? (
                        <img
                          src={highlight.image}
                          alt={highlight.label}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-neutral-100 to-neutral-200 text-xs font-medium text-neutral-600">
                          {highlight.label.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="w-full truncate text-center text-[11px] text-neutral-700">
                    {highlight.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Grid Divider Tab Bar */}
        <div className="flex justify-center border-t border-neutral-200">
          <div className="-mt-[1px] flex items-center gap-1.5 border-t border-neutral-900 px-6 py-2.5 text-xs font-semibold tracking-wider text-neutral-900 uppercase">
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
            <span>Grid</span>
          </div>
        </div>

        {/* Error Notice */}
        {error && (
          <div className="mx-4 mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-xs leading-relaxed text-red-700">
            <p className="font-semibold">Notion Sync Notice</p>
            <p className="mt-1">{error}</p>
          </div>
        )}

        {/* Empty State */}
        {!error && posts.length === 0 && (
          <div className="mx-4 mt-6 rounded-xl border border-dashed border-neutral-200 p-8 text-center">
            <p className="text-sm font-medium text-neutral-800">
              No Instagram posts ready to preview
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Add posts with Platform set to &ldquo;Instagram&rdquo;, upload
              media in Visuals, and set Status to Ready for Review, Approved, or
              Scheduled.
            </p>
          </div>
        )}

        {/* True 3:4 Vertical Grid */}
        {posts.length > 0 && (
          <div className="grid grid-cols-3 gap-1">
            {posts.map((post) => {
              const firstVisual = post.visuals[0];
              const isCarousel = post.visuals.length > 1;
              const isVideo = firstVisual.isVideo;

              return (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => openPostModal(post)}
                  className="group relative aspect-[3/4] w-full overflow-hidden bg-neutral-100 focus:outline-none"
                >
                  {isVideo ? (
                    <video
                      src={firstVisual.url}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <img
                      src={firstVisual.url}
                      alt={post.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                  )}

                  {/* Top-Right Corner Badge: Carousel or Video Icon */}
                  {(isCarousel || isVideo) && (
                    <div className="pointer-events-none absolute top-2 right-2 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]">
                      {isCarousel ? (
                        <svg
                          className="h-4 w-4 text-white"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                        >
                          <path d="M18 2H8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm-2 16H6a2 2 0 0 1-2-2V6H2v10a4 4 0 0 0 4 4h10v-2z" />
                        </svg>
                      ) : (
                        <svg
                          className="h-4 w-4 text-white"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                        >
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      )}
                    </div>
                  )}

                  {/* Subtle Hover Overlay with Status */}
                  <div className="absolute inset-0 flex items-end bg-black/0 p-2 opacity-0 transition duration-200 group-hover:bg-black/25 group-hover:opacity-100">
                    <span className="truncate rounded bg-white/95 px-1.5 py-0.5 text-[10px] font-medium text-neutral-900 shadow-sm">
                      {post.status}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Clickable Post Lightbox Modal */}
      {selectedPost && currentMedia && (
        <div
          onClick={closeModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-xs sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl md:flex-row"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close modal"
              className="absolute top-3 right-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>

            {/* Media Viewer (Left / Top) */}
            <div className="relative flex aspect-[3/4] w-full shrink-0 items-center justify-center bg-neutral-950 md:w-[55%]">
              {currentMedia.isVideo ? (
                <video
                  key={currentMedia.url}
                  src={currentMedia.url}
                  controls
                  autoPlay
                  playsInline
                  className="h-full w-full object-contain"
                />
              ) : (
                <img
                  src={currentMedia.url}
                  alt={`${selectedPost.title} - Slide ${activeSlideIndex + 1}`}
                  className="h-full w-full object-contain"
                />
              )}

              {/* Carousel Next / Previous Arrows */}
              {selectedPost.visuals.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevSlide}
                    aria-label="Previous slide"
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-md transition hover:bg-white"
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    onClick={handleNextSlide}
                    aria-label="Next slide"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-md transition hover:bg-white"
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </button>

                  {/* Slide Counter & Dots */}
                  <div className="absolute top-3 left-3 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-medium text-white">
                    {activeSlideIndex + 1} / {selectedPost.visuals.length}
                  </div>

                  <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                    {selectedPost.visuals.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveSlideIndex(idx)}
                        aria-label={`Go to slide ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === activeSlideIndex
                            ? "w-4 bg-white"
                            : "w-1.5 bg-white/50"
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Post Details Panel (Right / Bottom) */}
            <div className="flex flex-1 flex-col overflow-y-auto p-5">
              {/* Account Mini Header */}
              <div className="flex items-center gap-2.5 border-b border-neutral-100 pb-3.5">
                <div className="h-8 w-8 overflow-hidden rounded-full bg-neutral-900">
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.username}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-white">
                      {profile.username.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <span className="text-sm font-semibold text-neutral-900">
                  {profile.username}
                </span>
              </div>

              {/* Status Badge & Publish Date */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getStatusBadgeStyles(
                    selectedPost.status
                  )}`}
                >
                  {selectedPost.status}
                </span>
                <span className="text-xs text-neutral-500">
                  {selectedPost.publishDateFormatted}
                </span>
              </div>

              {/* Post Title */}
              <h2 className="mt-3 text-sm font-semibold text-neutral-900">
                {selectedPost.title}
              </h2>

              {/* Full Caption */}
              <div className="mt-2.5 flex-1 overflow-y-auto pr-1">
                {selectedPost.caption ? (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-700">
                    {selectedPost.caption}
                  </p>
                ) : (
                  <p className="text-xs italic text-neutral-400">
                    No caption written yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
