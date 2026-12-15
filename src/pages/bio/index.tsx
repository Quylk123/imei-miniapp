import { useAtomValue, useSetAtom } from "jotai";
import { useState, type FormEvent } from "react";
import {
  Briefcase,
  Calendar,
  Call,
  Copy,
  Gallery,
  Heart,
  Home2,
  Location,
  Lock1,
  MessageText1,
  More,
  Send2,
  Teacher,
  UserAdd,
  UserTick,
} from "iconsax-react";

import Sheet from "@/components/ui/sheet";
import { copyText } from "@/lib/clipboard";
import {
  authErrorAtom,
  authInitializedAtom,
  authLoadingAtom,
  customerAtom,
  registerMemberAtom,
} from "@/state/atoms";

import {
  BIO_PROFILE,
  BIO_PROFILE_URL,
  type BioComment,
  type BioIntroItem,
  type BioPost,
  type IntroIconType,
} from "./profile-data";

type ProfileTab = "posts" | "photos" | "about";

interface LightboxPhoto {
  image: string;
  caption: string;
}

const SAFE_TOP = "max(env(safe-area-inset-top), 32px)";
const ZALO_CAPSULE_RESERVED = 96;
const BIO_VERIFICATION_NOTE = "Xác minh từ trang /bio";

function IntroIcon({ type }: { type: IntroIconType }) {
  const cls = "shrink-0 text-[#65676B]";
  switch (type) {
    case "education":
    case "school":
      return <Teacher size={20} variant="Bold" className={cls} aria-hidden="true" />;
    case "home":
      return <Home2 size={20} variant="Bold" className={cls} aria-hidden="true" />;
    case "location":
      return <Location size={20} variant="Bold" className={cls} aria-hidden="true" />;
    case "work":
      return <Briefcase size={20} variant="Bold" className={cls} aria-hidden="true" />;
    case "relationship":
      return <Heart size={20} variant="Bold" className={cls} aria-hidden="true" />;
    case "joined":
      return <Calendar size={20} variant="Bold" className={cls} aria-hidden="true" />;
  }
}

function IntroLine({ item }: { item: BioIntroItem }) {
  return (
    <div className="flex items-start gap-3 text-[15px] leading-[1.38] text-[#050505]">
      <span className="mt-0.5">
        <IntroIcon type={item.icon} />
      </span>
      <p className="min-w-0 flex-1">
        {item.prefix}
        <span className="font-semibold">{item.highlight}</span>
        {item.suffix}
      </p>
    </div>
  );
}

function PublicGlobeIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      className="inline-block text-[#65676B]"
    >
      <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm4.93 5.5h-2.18a9.9 9.9 0 0 0-.9-3.07A5.52 5.52 0 0 1 12.93 6.5zM8 2.58c.66.85 1.19 2.21 1.44 3.92H6.56C6.81 4.79 7.34 3.43 8 2.58zM2.66 9.5a5.54 5.54 0 0 1 0-3h2.33a12.3 12.3 0 0 0 0 3H2.66zm.41 1.5h2.18c.23 1.15.56 2.2.9 3.07A5.52 5.52 0 0 1 3.07 11zm2.18-6H3.07a5.52 5.52 0 0 1 3.08-3.07c-.34.87-.67 1.92-.9 3.07zM8 13.42c-.66-.85-1.19-2.21-1.44-3.92h2.88c-.25 1.71-.78 3.07-1.44 3.92zM9.67 8h-3.34a10.9 10.9 0 0 1 0-1.5h3.34a10.9 10.9 0 0 1 0 1.5zm.18 4.57c.34-.87.67-1.92.9-3.07h2.18a5.52 5.52 0 0 1-3.08 3.07zm1.16-3.07a12.3 12.3 0 0 0 0-3h2.33a5.54 5.54 0 0 1 0 3h-2.33z" />
    </svg>
  );
}

function ThumbUpSvg({ active = false }: { active?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill={active ? "#0866FF" : "none"}
      stroke={active ? "#0866FF" : "#65676B"}
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 10v12" />
      <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
    </svg>
  );
}

function CommentSvg() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#65676B"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
    </svg>
  );
}

function ShareSvg() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#65676B"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" />
      <polyline points="16 6 12 2 8 6" />
      <line x1="12" y1="2" x2="12" y2="15" />
    </svg>
  );
}

function ReactionBadges() {
  return (
    <span className="inline-flex items-center -space-x-1">
      <span className="relative z-10 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#0866FF] ring-2 ring-white">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true">
          <path d="M2 20h3V10H2v10zm19.5-9.5c0-1.1-.9-2-2-2h-5.6l.85-4.06.03-.32c0-.41-.17-.79-.44-1.06L13.17 2 7.59 7.59C7.22 7.95 7 8.45 7 9v9c0 1.1.9 2 2 2h8c.83 0 1.54-.5 1.84-1.22l2.53-5.9c.09-.23.13-.47.13-.73v-1.65z" />
        </svg>
      </span>
      <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#F33E58] ring-2 ring-white">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      </span>
    </span>
  );
}

function renderFormattedCaption(text: string) {
  return text.split(/(#[^\s#]+)/g).map((part, idx) =>
    part.startsWith("#") ? (
      <span key={idx} className="font-medium text-[#0866FF]">
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    ),
  );
}

export default function BioPage() {
  const customer = useAtomValue(customerAtom);
  const authInitialized = useAtomValue(authInitializedAtom);
  const authLoading = useAtomValue(authLoadingAtom);
  const authError = useAtomValue(authErrorAtom);
  const registerMember = useSetAtom(registerMemberAtom);

  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ProfileTab>("posts");
  const [friendRequested, setFriendRequested] = useState(false);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [extraComments, setExtraComments] = useState<Record<string, BioComment[]>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const [lightbox, setLightbox] = useState<LightboxPhoto | null>(null);
  const [messageOpen, setMessageOpen] = useState(false);
  const [messageDraft, setMessageDraft] = useState("");
  const [sentMessages, setSentMessages] = useState<string[]>([
    "Chào cậu! Cảm ơn đã ghé thăm trang cá nhân của mình nha ✨",
  ]);
  const [moreOpen, setMoreOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }

  function handleToggleFriend() {
    setFriendRequested((prev) => {
      const next = !prev;
      showToast(next ? "Đã gửi lời mời kết bạn tới Minh Anh" : "Đã hủy lời mời kết bạn");
      return next;
    });
  }

  function handleToggleLike(postId: string) {
    setLikedIds((prev) => ({ ...prev, [postId]: !prev[postId] }));
  }

  function handleToggleComments(postId: string) {
    setOpenComments((prev) => ({ ...prev, [postId]: !prev[postId] }));
  }

  function handleSubmitComment(e: FormEvent, postId: string) {
    e.preventDefault();
    const text = (commentDrafts[postId] ?? "").trim();
    if (!text) return;

    const newComment: BioComment = {
      id: `local-${Date.now()}`,
      author: "Bạn",
      initials: "B",
      bgColor: "#E7F2FF",
      textColor: "#0866FF",
      time: "Vừa xong",
      text,
    };

    setExtraComments((prev) => ({
      ...prev,
      [postId]: [...(prev[postId] ?? []), newComment],
    }));
    setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
    setOpenComments((prev) => ({ ...prev, [postId]: true }));
  }

  async function handleCopyProfileLink() {
    const ok = await copyText(BIO_PROFILE_URL);
    showToast(ok ? "Đã sao chép liên kết trang cá nhân" : "Không thể sao chép liên kết");
  }

  function handleSendMessage(e: FormEvent) {
    e.preventDefault();
    const trimmed = messageDraft.trim();
    if (!trimmed) return;
    setSentMessages((prev) => [...prev, trimmed]);
    setMessageDraft("");
    showToast("Đã gửi tin nhắn xem trước tới Minh Anh");
  }

  const hasVerifiedPhone = Boolean(
    customer && /^0\d{9}$/.test((customer.phone ?? "").trim()),
  );
  const isUnlocked = authInitialized && hasVerifiedPhone;
  const displayedVerifyError = verifyError ?? authError;

  async function handleVerifyAccount() {
    setVerifyError(null);
    try {
      const result = await registerMember({ note: BIO_VERIFICATION_NOTE });
      const verifiedPhone = (result?.customer?.phone ?? "").trim();
      if (/^0\d{9}$/.test(verifiedPhone)) {
        showToast("Xác minh tài khoản thành công");
      } else {
        setVerifyError(
          "Chưa nhận được số điện thoại Zalo. Vui lòng đồng ý chia sẻ số điện thoại để xem thông tin.",
        );
      }
    } catch {
      // Lỗi từ chối quyền hoặc lỗi kết nối đã được đặt trong authErrorAtom
    }
  }

  const educationAndWork = BIO_PROFILE.intro.filter(
    (i) => i.group === "education" || i.group === "work",
  );
  const placesItems = BIO_PROFILE.intro.filter((i) => i.group === "places");
  const basicItems = BIO_PROFILE.intro.filter((i) => i.group === "basic");

  return (
    <div
      className={
        isUnlocked
          ? "min-h-full bg-[#F0F2F5] text-[#050505] font-sans pb-8"
          : "relative h-full overflow-hidden bg-[#F0F2F5] text-[#050505] font-sans"
      }
    >
      <div
        aria-hidden={!isUnlocked}
        className={isUnlocked ? undefined : "pointer-events-none select-none blur-[14px] scale-[1.02]"}
      >
      {/* Sticky Facebook-style Top Bar (safe-area + Zalo capsule reserved) */}
      <header
        className="sticky top-0 z-30 bg-white border-b border-[#E4E6EB]"
        style={{
          paddingTop: SAFE_TOP,
          paddingRight: `${ZALO_CAPSULE_RESERVED}px`,
        }}
      >
        <div className="flex h-12 items-center px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-[17px] font-bold tracking-[-0.2px] text-[#050505]">
              {BIO_PROFILE.fullName}
            </span>
            <span
              className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#0866FF] text-white"
              aria-label="Đã xác minh"
            >
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-xl">
        {/* Profile Header Card */}
        <section className="bg-white pb-3 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
          {/* Cover Photo */}
          <button
            type="button"
            onClick={() =>
              setLightbox({
                image: BIO_PROFILE.cover,
                caption: BIO_PROFILE.coverCaption,
              })
            }
            className="relative block h-[196px] w-full overflow-hidden bg-[#D8DADF] text-left focus:outline-none"
            aria-label="Xem ảnh bìa"
          >
            <img
              src={BIO_PROFILE.cover}
              alt="Ảnh bìa trang cá nhân"
              className="h-full w-full object-cover object-[50%_55%]"
            />
          </button>

          {/* Avatar + Identity */}
          <div className="px-4">
            <div className="relative -mt-[68px] inline-block">
              <button
                type="button"
                onClick={() =>
                  setLightbox({
                    image: BIO_PROFILE.avatar,
                    caption: `${BIO_PROFILE.fullName} (${BIO_PROFILE.nickname})`,
                  })
                }
                className="relative block rounded-full p-[3px] bg-[#0866FF] shadow-md focus:outline-none"
                aria-label="Xem ảnh đại diện"
              >
                <span className="block rounded-full bg-white p-[3px]">
                  <img
                    src={BIO_PROFILE.avatar}
                    alt={BIO_PROFILE.fullName}
                    className="h-[130px] w-[130px] rounded-full object-cover object-[50%_20%]"
                  />
                </span>
              </button>
              <span
                title="Đang hoạt động"
                className="absolute bottom-2 right-2 h-6 w-6 rounded-full border-[3px] border-white bg-[#31A24C]"
              />
            </div>

            <div className="mt-2.5">
              <h1 className="text-[23px] font-bold leading-[1.2] tracking-[-0.3px] text-[#050505]">
                {BIO_PROFILE.fullName}{" "}
                <span className="font-normal text-[#65676B]">({BIO_PROFILE.nickname})</span>
              </h1>
              <p className="mt-1.5 text-[14px] leading-[1.45] text-[#050505]">
                {BIO_PROFILE.bio}
              </p>
              <p className="mt-2 text-[14px] text-[#65676B]">
                <span className="font-semibold text-[#050505]">
                  {BIO_PROFILE.friendsCountLabel}
                </span>{" "}
                bạn bè ·{" "}
                <span className="font-semibold text-[#050505]">
                  {BIO_PROFILE.followersCountLabel}
                </span>{" "}
                người theo dõi
              </p>
            </div>

            {/* Action Buttons Row */}
            <div className="mt-3.5 flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleFriend}
                className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[8px] px-3 text-[14px] font-semibold transition-colors active:opacity-85 ${
                  friendRequested
                    ? "bg-[#E4E6EB] text-[#050505]"
                    : "bg-[#0866FF] text-white"
                }`}
              >
                {friendRequested ? (
                  <>
                    <UserTick size={18} variant="Bold" aria-hidden="true" />
                    Đã gửi lời mời
                  </>
                ) : (
                  <>
                    <UserAdd size={18} variant="Bold" aria-hidden="true" />
                    Thêm bạn bè
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setMessageOpen(true)}
                className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-[#E4E6EB] px-3 text-[14px] font-semibold text-[#050505] transition-colors active:bg-[#D8DADF]"
              >
                <MessageText1 size={18} variant="Bold" aria-hidden="true" />
                Nhắn tin
              </button>

              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                aria-label="Tùy chọn khác"
                className="flex h-9 w-11 shrink-0 items-center justify-center rounded-[8px] bg-[#E4E6EB] text-[#050505] transition-colors active:bg-[#D8DADF]"
              >
                <More size={18} variant="Linear" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Facebook Profile Tabs */}
          <nav
            aria-label="Mục trang cá nhân"
            className="mt-3 flex border-t border-[#E4E6EB] px-4 pt-1"
          >
            {(
              [
                { key: "posts", label: "Bài viết" },
                { key: "photos", label: "Ảnh" },
                { key: "about", label: "Giới thiệu" },
              ] as const
            ).map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`relative mr-2 rounded-lg px-3.5 py-2.5 text-[14px] font-semibold transition-colors ${
                    isActive
                      ? "text-[#0866FF]"
                      : "text-[#65676B] active:bg-[#F0F2F5]"
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-[#0866FF]" />
                  )}
                </button>
              );
            })}
          </nav>
        </section>

        {/* Tab Content */}
        {activeTab === "posts" && (
          <div className="mt-2.5 space-y-2.5">
            {/* Chi tiết (Intro) */}
            <section className="bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
              <h2 className="text-[17px] font-bold text-[#050505]">Chi tiết</h2>
              <div className="mt-3 space-y-3">
                {BIO_PROFILE.intro.map((item) => (
                  <IntroLine key={item.id} item={item} />
                ))}
              </div>

              {/* Hobbies */}
              <div className="mt-3.5 flex flex-wrap gap-2">
                {BIO_PROFILE.hobbies.map((hobby) => (
                  <span
                    key={hobby}
                    className="inline-flex items-center rounded-full border border-[#E4E6EB] bg-[#F0F2F5] px-3 py-1 text-[13px] font-medium text-[#050505]"
                  >
                    {hobby}
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setActiveTab("about")}
                className="mt-3.5 flex h-9 w-full items-center justify-center rounded-[8px] bg-[#E7F3FF] text-[14px] font-semibold text-[#0866FF] transition-colors active:bg-[#DCEBFF]"
              >
                Xem thông tin giới thiệu của {BIO_PROFILE.shortName}
              </button>
            </section>

            {/* Đáng chú ý (Featured) */}
            <section className="bg-white py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
              <div className="flex items-center justify-between px-4">
                <h2 className="text-[17px] font-bold text-[#050505]">Đáng chú ý</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("photos")}
                  className="text-[14px] font-medium text-[#0866FF]"
                >
                  Xem tất cả
                </button>
              </div>
              <div className="no-scrollbar mt-2.5 flex gap-2.5 overflow-x-auto px-4">
                {BIO_PROFILE.featured.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setLightbox({ image: item.image, caption: item.caption })
                    }
                    className="w-[108px] shrink-0 text-left focus:outline-none"
                  >
                    <div className="aspect-[3/4] w-full overflow-hidden rounded-[12px] border border-[#E4E6EB] bg-[#F0F2F5]">
                      <img
                        src={item.image}
                        alt={item.title}
                        className={`h-full w-full object-cover ${item.objectPositionClass ?? "object-center"}`}
                      />
                    </div>
                    <p className="mt-1.5 truncate text-center text-[12px] font-semibold text-[#050505]">
                      {item.title}
                    </p>
                  </button>
                ))}
              </div>
            </section>

            {/* Posts Header */}
            <div className="bg-white px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
              <h2 className="text-[17px] font-bold text-[#050505]">Bài viết</h2>
            </div>

            {/* Timeline Posts */}
            {BIO_PROFILE.posts.map((post: BioPost) => {
              const isLiked = !!likedIds[post.id];
              const likeCount = post.likes + (isLiked ? 1 : 0);
              const commentsList = [
                ...post.comments,
                ...(extraComments[post.id] ?? []),
              ];
              const commentsExpanded = !!openComments[post.id];

              return (
                <article
                  key={post.id}
                  className="bg-white pt-3 shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                >
                  {/* Post Header */}
                  <div className="flex items-center justify-between px-4">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={BIO_PROFILE.avatar}
                        alt={BIO_PROFILE.fullName}
                        className="h-10 w-10 rounded-full object-cover object-[50%_20%] ring-1 ring-[#E4E6EB]"
                      />
                      <div>
                        <p className="text-[15px] font-semibold leading-[1.25] text-[#050505]">
                          {BIO_PROFILE.fullName}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[12px] text-[#65676B]">
                          <span>{post.time}</span>
                          <span>·</span>
                          <PublicGlobeIcon />
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMoreOpen(true)}
                      aria-label="Tùy chọn bài viết"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[#65676B] active:bg-[#F0F2F5]"
                    >
                      <More size={18} variant="Linear" />
                    </button>
                  </div>

                  {/* Caption */}
                  <p className="mt-2.5 whitespace-pre-line px-4 text-[14.5px] leading-[1.45] text-[#050505]">
                    {renderFormattedCaption(post.content)}
                  </p>

                  {/* Photo(s) */}
                  {post.images.length > 1 ? (
                    <div className="mt-2.5 grid grid-cols-2 gap-[2px] bg-[#F0F2F5]">
                      {post.images.map((media, idx) => (
                        <button
                          key={`${post.id}-img-${idx}`}
                          type="button"
                          onClick={() =>
                            setLightbox({
                              image: media.image,
                              caption: media.caption,
                            })
                          }
                          className="aspect-[3/4] w-full overflow-hidden bg-[#F0F2F5] focus:outline-none"
                          aria-label={media.caption}
                        >
                          <img
                            src={media.image}
                            alt={media.caption}
                            loading="lazy"
                            className={`h-full w-full object-cover ${media.objectPositionClass ?? "object-center"}`}
                          />
                        </button>
                      ))}
                    </div>
                  ) : (
                    post.images[0] && (
                      <button
                        type="button"
                        onClick={() =>
                          setLightbox({
                            image: post.images[0].image,
                            caption: post.images[0].caption,
                          })
                        }
                        className="mt-2.5 block w-full bg-[#F0F2F5] focus:outline-none"
                        aria-label={post.images[0].caption}
                      >
                        <img
                          src={post.images[0].image}
                          alt={post.images[0].caption}
                          loading="lazy"
                          className={`max-h-[480px] w-full object-cover ${post.images[0].objectPositionClass ?? "object-center"}`}
                        />
                      </button>
                    )
                  )}

                  {/* Reaction & Comment Counts */}
                  <div className="flex items-center justify-between px-4 py-2.5 text-[13px] text-[#65676B]">
                    <div className="flex items-center gap-1.5">
                      <ReactionBadges />
                      <span>{likeCount}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      {commentsList.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleToggleComments(post.id)}
                          className="active:underline"
                        >
                          {commentsList.length} bình luận
                        </button>
                      )}
                      <span>{post.shares} lượt chia sẻ</span>
                    </div>
                  </div>

                  {/* Action Bar */}
                  <div className="mx-3 grid grid-cols-3 border-t border-[#E4E6EB] py-1">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(post.id)}
                      className={`flex h-9 items-center justify-center gap-1.5 rounded-md text-[13px] font-semibold transition-colors active:bg-[#F0F2F5] ${
                        isLiked ? "text-[#0866FF]" : "text-[#65676B]"
                      }`}
                    >
                      <ThumbUpSvg active={isLiked} />
                      <span>Thích</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleComments(post.id)}
                      className="flex h-9 items-center justify-center gap-1.5 rounded-md text-[13px] font-semibold text-[#65676B] transition-colors active:bg-[#F0F2F5]"
                    >
                      <CommentSvg />
                      <span>Bình luận</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopyProfileLink()}
                      className="flex h-9 items-center justify-center gap-1.5 rounded-md text-[13px] font-semibold text-[#65676B] transition-colors active:bg-[#F0F2F5]"
                    >
                      <ShareSvg />
                      <span>Chia sẻ</span>
                    </button>
                  </div>

                  {/* Comments Section */}
                  {commentsExpanded && (
                    <div className="border-t border-[#E4E6EB] px-4 py-3 space-y-2.5">
                      {commentsList.map((comment) => (
                        <div key={comment.id} className="flex items-start gap-2">
                          <div
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                            style={{
                              backgroundColor: comment.bgColor,
                              color: comment.textColor,
                            }}
                          >
                            {comment.initials}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="inline-block max-w-full rounded-[16px] bg-[#F0F2F5] px-3 py-2">
                              <p className="text-[13px] font-semibold leading-[1.2] text-[#050505]">
                                {comment.author}
                              </p>
                              <p className="mt-0.5 break-words text-[13.5px] leading-[1.35] text-[#050505]">
                                {comment.text}
                              </p>
                            </div>
                            <div className="mt-0.5 flex items-center gap-3 px-2 text-[11px] font-semibold text-[#65676B]">
                              <span className="font-normal">{comment.time}</span>
                              <span>Thích</span>
                              <span>Phản hồi</span>
                            </div>
                          </div>
                        </div>
                      ))}

                      <form
                        onSubmit={(e) => handleSubmitComment(e, post.id)}
                        className="flex items-center gap-2 pt-1"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E7F3FF] text-[12px] font-bold text-[#0866FF]">
                          B
                        </div>
                        <input
                          type="text"
                          value={commentDrafts[post.id] ?? ""}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                          placeholder="Viết bình luận công khai..."
                          className="h-9 min-w-0 flex-1 rounded-full bg-[#F0F2F5] px-3.5 text-[13.5px] text-[#050505] placeholder:text-[#65676B] focus:outline-none focus:ring-1 focus:ring-[#0866FF]"
                        />
                        {(commentDrafts[post.id] ?? "").trim().length > 0 && (
                          <button
                            type="submit"
                            aria-label="Gửi bình luận"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0866FF] text-white active:opacity-85"
                          >
                            <Send2 size={16} variant="Bold" />
                          </button>
                        )}
                      </form>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {activeTab === "photos" && (
          <section className="mt-2.5 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold text-[#050505]">
                Ảnh của {BIO_PROFILE.shortName}
              </h2>
              <span className="text-[13px] text-[#65676B]">
                {BIO_PROFILE.photos.length} ảnh
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {BIO_PROFILE.photos.map((photo) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() =>
                    setLightbox({ image: photo.image, caption: photo.caption })
                  }
                  className="aspect-square overflow-hidden rounded-[6px] bg-[#F0F2F5] focus:outline-none"
                  aria-label={photo.caption}
                >
                  <img
                    src={photo.image}
                    alt={photo.caption}
                    className={`h-full w-full object-cover ${photo.objectPositionClass ?? "object-center"}`}
                  />
                </button>
              ))}
            </div>
          </section>
        )}

        {activeTab === "about" && (
          <div className="mt-2.5 space-y-2.5">
            <section className="bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
              <h2 className="text-[16px] font-bold text-[#050505]">
                Học vấn &amp; Hoạt động
              </h2>
              <div className="mt-3 space-y-3">
                {educationAndWork.map((item) => (
                  <IntroLine key={item.id} item={item} />
                ))}
              </div>
            </section>

            <section className="bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
              <h2 className="text-[16px] font-bold text-[#050505]">Nơi từng sống</h2>
              <div className="mt-3 space-y-3">
                {placesItems.map((item) => (
                  <IntroLine key={item.id} item={item} />
                ))}
              </div>
            </section>

            <section className="bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
              <h2 className="text-[16px] font-bold text-[#050505]">Thông tin cơ bản</h2>
              <div className="mt-3 space-y-3">
                {basicItems.map((item) => (
                  <IntroLine key={item.id} item={item} />
                ))}
              </div>
            </section>

            <section className="bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
              <h2 className="text-[16px] font-bold text-[#050505]">Sở thích</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {BIO_PROFILE.hobbies.map((hobby) => (
                  <span
                    key={hobby}
                    className="inline-flex items-center rounded-full border border-[#E4E6EB] bg-[#F0F2F5] px-3 py-1.5 text-[13px] font-medium text-[#050505]"
                  >
                    {hobby}
                  </span>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
      </div>

      {/* Verification Gate Overlay */}
      {!isUnlocked && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bio-verify-title"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#F0F2F5]/45 backdrop-blur-[6px] px-5"
        >
          <div className="w-full max-w-[340px] rounded-[20px] bg-white p-6 text-center shadow-[0_12px_36px_rgba(0,0,0,0.14)] border border-[#E4E6EB]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E7F3FF] text-[#0866FF]">
              <Lock1 size={26} variant="Bold" aria-hidden="true" />
            </div>

            <h2
              id="bio-verify-title"
              className="mt-4 text-[19px] font-bold leading-[1.25] text-[#050505]"
            >
              Trang cá nhân giới hạn
            </h2>

            <p className="mt-2 text-[14px] leading-[1.45] text-[#65676B]">
              Không phải ai cũng có thể xem thông tin này. Vui lòng xác minh tài khoản để tiếp tục.
            </p>

            {displayedVerifyError && (
              <div
                role="alert"
                className="mt-3.5 rounded-[12px] bg-[#FDEBEA] px-3.5 py-2.5 text-[13px] leading-[1.4] text-[#A6262F]"
              >
                {displayedVerifyError}
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleVerifyAccount()}
              disabled={!authInitialized || authLoading}
              className="mt-5 flex h-11 w-full items-center justify-center rounded-[10px] bg-[#0866FF] px-4 text-[15px] font-semibold text-white transition-opacity active:opacity-85 disabled:opacity-60"
            >
              {!authInitialized
                ? "Đang kiểm tra..."
                : authLoading
                  ? "Đang xác minh..."
                  : "Xác minh tài khoản"}
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[12px] text-[#65676B]">
              <Call size={14} variant="Linear" className="shrink-0 text-[#0866FF]" aria-hidden="true" />
              <span>Xác minh bằng số điện thoại Zalo của bạn</span>
            </p>
          </div>
        </div>
      )}

      {/* Photo Lightbox Overlay */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-black/95 text-white"
        >
          <div
            className="flex items-center justify-between px-4 pb-2"
            style={{
              paddingTop: SAFE_TOP,
              paddingRight: `${ZALO_CAPSULE_RESERVED}px`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Đóng ảnh"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white active:bg-white/25"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
            <span className="text-[13px] font-medium text-white/80">
              {BIO_PROFILE.fullName}
            </span>
          </div>

          <div
            className="flex flex-1 items-center justify-center px-2"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightbox.image}
              alt={lightbox.caption}
              className="max-h-[72vh] w-auto max-w-full rounded-lg object-contain"
            />
          </div>

          <div
            className="px-4 pb-[max(env(safe-area-inset-bottom),20px)] pt-3 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[14px] leading-[1.4] text-white/90">{lightbox.caption}</p>
          </div>
        </div>
      )}

      {/* Demo Messenger Bottom Sheet */}
      <Sheet
        open={messageOpen}
        onClose={() => setMessageOpen(false)}
        title={`Nhắn tin cho ${BIO_PROFILE.shortName}`}
      >
        <div className="space-y-3 px-4 pb-[env(safe-area-inset-bottom)]">
          <div className="flex items-center gap-2.5 rounded-xl bg-[#F0F2F5] p-2.5">
            <img
              src={BIO_PROFILE.avatar}
              alt={BIO_PROFILE.fullName}
              className="h-10 w-10 rounded-full object-cover object-[50%_20%]"
            />
            <div>
              <p className="text-[14px] font-semibold text-[#050505]">
                {BIO_PROFILE.fullName}
              </p>
              <p className="text-[12px] text-[#31A24C]">Đang hoạt động</p>
            </div>
          </div>

          <div className="max-h-48 space-y-2 overflow-y-auto py-1">
            {sentMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${idx === 0 ? "justify-start" : "justify-end"}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-[14px] leading-[1.35] ${
                    idx === 0
                      ? "bg-[#F0F2F5] text-[#050505]"
                      : "bg-[#0866FF] text-white"
                  }`}
                >
                  {msg}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSendMessage} className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={messageDraft}
              onChange={(e) => setMessageDraft(e.target.value)}
              placeholder="Nhập tin nhắn gửi Minh Anh..."
              className="h-10 min-w-0 flex-1 rounded-full bg-[#F0F2F5] px-4 text-[14px] text-[#050505] placeholder:text-[#65676B] focus:outline-none focus:ring-1 focus:ring-[#0866FF]"
            />
            <button
              type="submit"
              aria-label="Gửi tin nhắn"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0866FF] text-white active:opacity-85"
            >
              <Send2 size={18} variant="Bold" />
            </button>
          </form>
        </div>
      </Sheet>

      {/* More Options Bottom Sheet */}
      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="Cài đặt trang cá nhân">
        <div className="space-y-1 px-3 pb-[env(safe-area-inset-bottom)]">
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              void handleCopyProfileLink();
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[15px] font-medium text-[#050505] active:bg-[#F0F2F5]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F0F2F5]">
              <Copy size={18} variant="Linear" />
            </span>
            <span>Sao chép liên kết trang cá nhân</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              setLightbox({
                image: BIO_PROFILE.avatar,
                caption: `${BIO_PROFILE.fullName} (${BIO_PROFILE.nickname})`,
              });
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[15px] font-medium text-[#050505] active:bg-[#F0F2F5]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F0F2F5]">
              <Gallery size={18} variant="Linear" />
            </span>
            <span>Xem ảnh đại diện</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              setLightbox({
                image: BIO_PROFILE.cover,
                caption: BIO_PROFILE.coverCaption,
              });
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[15px] font-medium text-[#050505] active:bg-[#F0F2F5]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F0F2F5]">
              <Gallery size={18} variant="Linear" />
            </span>
            <span>Xem ảnh bìa</span>
          </button>
        </div>
      </Sheet>

      {/* Toast Feedback */}
      {toast && (
        <div className="pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center">
          <div
            role="status"
            className="rounded-full bg-[#050505]/90 px-4 py-2 text-[13px] font-medium text-white shadow-lg"
          >
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
