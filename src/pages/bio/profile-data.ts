import avatarImg from "@/static/bio/avatar.jpg";
import post1aImg from "@/static/bio/post-1a.jpg";
import post1bImg from "@/static/bio/post-1b.jpg";
import post2Img from "@/static/bio/post-2.jpg";
import post3Img from "@/static/bio/post-3.jpg";

export const BIO_PROFILE_URL = "https://zalo.me/s/3621082239322355630/bio";

export type IntroIconType =
  | "education"
  | "school"
  | "home"
  | "location"
  | "work"
  | "relationship"
  | "joined";

export interface BioIntroItem {
  id: string;
  icon: IntroIconType;
  prefix?: string;
  highlight: string;
  suffix?: string;
  group: "education" | "places" | "work" | "basic";
}

export interface BioFeaturedItem {
  id: string;
  title: string;
  image: string;
  caption: string;
  objectPositionClass?: string;
}

export interface BioComment {
  id: string;
  author: string;
  initials: string;
  bgColor: string;
  textColor: string;
  time: string;
  text: string;
}

export interface BioPostMedia {
  image: string;
  caption: string;
  objectPositionClass?: string;
}

export interface BioPost {
  id: string;
  time: string;
  content: string;
  images: BioPostMedia[];
  likes: number;
  shares: number;
  comments: BioComment[];
}

export interface BioPhotoItem {
  id: string;
  image: string;
  caption: string;
  objectPositionClass?: string;
}

export const BIO_PROFILE = {
  fullName: "Nguyễn Minh Anh",
  shortName: "Minh Anh",
  nickname: "Mimi",
  bio: "Chút nắng Sài Gòn, ly cà phê sữa đá và những ngày chạy deadline ở giảng đường ✨📚",
  avatar: avatarImg,
  cover: post2Img,
  coverCaption: "Ảnh bìa · Góc vườn xanh nắng chiều ở khu nghỉ dưỡng",
  friendsCountLabel: "1,4K",
  followersCountLabel: "892",
  intro: [
    {
      id: "edu-ussh",
      icon: "education",
      prefix: "Học ",
      highlight: "Truyền thông Đa phương tiện",
      suffix:
        " tại Trường Đại học Khoa học Xã hội và Nhân văn - ĐHQG TP.HCM (Khóa K23 · Năm 3)",
      group: "education",
    },
    {
      id: "edu-ntmk",
      icon: "school",
      prefix: "Từng học tại ",
      highlight: "THPT Nguyễn Thị Minh Khai - TP.HCM",
      group: "education",
    },
    {
      id: "place-hcm",
      icon: "home",
      prefix: "Sống tại ",
      highlight: "Thành phố Hồ Chí Minh",
      group: "places",
    },
    {
      id: "place-from-hcm",
      icon: "location",
      prefix: "Đến từ ",
      highlight: "Thành phố Hồ Chí Minh",
      group: "places",
    },
    {
      id: "work-club",
      icon: "work",
      prefix: "Thành viên Ban Truyền thông tại ",
      highlight: "CLB Nhiếp ảnh & Sáng tạo Sinh viên",
      group: "work",
    },
    {
      id: "basic-rel",
      icon: "relationship",
      highlight: "Độc thân",
      group: "basic",
    },
    {
      id: "basic-joined",
      icon: "joined",
      prefix: "Tham gia Facebook từ ",
      highlight: "Tháng 9 năm 2021",
      group: "basic",
    },
  ] satisfies BioIntroItem[],
  hobbies: [
    "📷 Chụp ảnh film",
    "☕ Cà phê đọc sách",
    "🎵 Nhạc Indie",
    "✈️ Du lịch",
    "🎨 Thiết kế đồ họa",
    "🐶 Thú cưng",
  ],
  featured: [
    {
      id: "feat-resort",
      title: "Kỳ nghỉ dưỡng",
      image: post1aImg,
      caption: "Chiều thảnh thơi trong khu vườn resort ngập nắng",
      objectPositionClass: "object-center",
    },
    {
      id: "feat-garden",
      title: "Nắng chiều",
      image: post2Img,
      caption: "Ánh nắng cuối ngày xuyên qua tán cây sứ xanh mát",
      objectPositionClass: "object-center",
    },
    {
      id: "feat-portrait",
      title: "Studio look",
      image: post3Img,
      caption: "Góc chân dung tối giản trong buổi chụp cuối tuần",
      objectPositionClass: "object-[50%_15%]",
    },
    {
      id: "feat-saigon",
      title: "Đêm Sài Gòn",
      image: avatarImg,
      caption: "Một tối lộng gió bên bờ sông Sài Gòn lấp lánh ánh đèn",
      objectPositionClass: "object-[50%_20%]",
    },
  ] satisfies BioFeaturedItem[],
  posts: [
    {
      id: "post-1",
      time: "2 giờ trước",
      content:
        "Trốn phố vài ngày về khu vườn xanh mát nghe gió biển và nạp lại năng lượng 🌿🤍 Lâu lắm rồi mới có một chuyến đi thảnh thơi không cần nhìn đồng hồ. #ResortVibes #WeekendGetaway #Chill",
      images: [
        {
          image: post1aImg,
          caption: "Góc vườn xanh mát trong kỳ nghỉ cuối tuần",
        },
        {
          image: post1bImg,
          caption: "Nắng nhẹ và khoảng lặng bình yên ở khu nghỉ dưỡng",
        },
      ],
      likes: 184,
      shares: 6,
      comments: [],
    },
    {
      id: "post-2",
      time: "Hôm qua lúc 16:40",
      content:
        "Thích nhất khoảnh khắc nắng chiều xiên qua tán cây sứ rồi trải dài lên thảm cỏ ☀️🍃 Không khí dịu nhẹ đến mức chỉ muốn đi dạo mãi thôi. #AfternoonLight #TropicalGarden #Peaceful",
      images: [
        {
          image: post2Img,
          caption: "Nắng chiều nhẹ rơi trên lối đi rợp bóng cây xanh",
        },
      ],
      likes: 267,
      shares: 11,
      comments: [],
    },
    {
      id: "post-3",
      time: "4 ngày trước",
      content:
        "Một chút tối giản cho buổi chụp chân dung tối cuối tuần 🖤✨ Thỉnh thoảng đổi sang tone đen trắng nhẹ nhàng cũng hay phết. #Portrait #MinimalStyle #WeekendMood",
      images: [
        {
          image: post3Img,
          caption: "Chân dung tone tối giản trong buổi chụp cuối tuần",
          objectPositionClass: "object-[50%_15%]",
        },
      ],
      likes: 312,
      shares: 14,
      comments: [],
    },
  ] satisfies BioPost[],
  photos: [
    {
      id: "ph-1",
      image: avatarImg,
      caption: "Ảnh đại diện — Đêm lộng gió bên bờ sông Sài Gòn",
      objectPositionClass: "object-[50%_20%]",
    },
    {
      id: "ph-2",
      image: post1aImg,
      caption: "Chiều thảnh thơi giữa khu vườn xanh ở resort",
      objectPositionClass: "object-[50%_40%]",
    },
    {
      id: "ph-3",
      image: post1bImg,
      caption: "Khoảnh khắc nghỉ dưỡng cuối tuần",
      objectPositionClass: "object-[50%_40%]",
    },
    {
      id: "ph-4",
      image: post2Img,
      caption: "Nắng chiều xuyên qua tán cây sứ xanh mát",
    },
    {
      id: "ph-5",
      image: post3Img,
      caption: "Ảnh chân dung phong cách tối giản",
      objectPositionClass: "object-[50%_15%]",
    },
  ] satisfies BioPhotoItem[],
};
