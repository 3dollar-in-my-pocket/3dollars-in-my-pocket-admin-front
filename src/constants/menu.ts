import {AdminRole} from "@/types/admin";

/** 메뉴 항목 타입 정의 */
export interface MenuItem {
  path: string;
  label: string;
  icon: string; // Bootstrap Icons 클래스명 (예: "bi-search")
  allowedRoles?: AdminRole[]; // 접근 가능한 역할 목록 (정의되지 않으면 OWNER만 접근 가능)
}

/** 메뉴 그룹 타입 정의 */
export interface MenuGroup {
  title: string;
  icon: string;
  description: string;
  items: MenuItem[];
}

export const menuGroups: MenuGroup[] = [
  {
    title: "유저 & 사장님 관리",
    icon: "bi-people-fill",
    description: "유저 정보를 조회하고 사장님 가입 신청을 관리합니다",
    items: [
      {path: "/manage/user-search", label: "유저 검색", icon: "bi-search", allowedRoles: [AdminRole.OPERATOR]},
      {
        path: "/manage/registration",
        label: "사장님 가입 신청 관리",
        icon: "bi-person-lines-fill",
        allowedRoles: [AdminRole.OPERATOR, AdminRole.VIEWER]
      },
    ],
  },
  {
    title: "가게 관리",
    icon: "bi-shop",
    description: "등록된 가게 정보와 리뷰·쿠폰·신고·AI 보정을 관리합니다",
    items: [
      {
        path: "/manage/store-search",
        label: "가게 검색",
        icon: "bi-shop",
        allowedRoles: [AdminRole.OPERATOR, AdminRole.VIEWER]
      },
      {
        path: "/manage/store-activity",
        label: "가게 활동 관리",
        icon: "bi-collection",
        allowedRoles: [AdminRole.OPERATOR, AdminRole.VIEWER]
      },
      {
        path: "/manage/store-duplicate-candidate",
        label: "중복 가게 관리",
        icon: "bi-files",
        allowedRoles: [AdminRole.OPERATOR]
      },
      {
        path: "/manage/store-info-ai-correction",
        label: "가게 정보 AI 보정",
        icon: "bi-stars",
        allowedRoles: [AdminRole.OPERATOR, AdminRole.VIEWER]
      },
      {
        path: "/manage/store-file-upload",
        label: "가게 일괄 등록",
        icon: "bi-file-earmark-arrow-up",
        allowedRoles: [AdminRole.OPERATOR]
      },
    ],
  },
  {
    title: "콘텐츠 관리",
    icon: "bi-megaphone-fill",
    description: "광고, 메달, FAQ, 가게 지도 핀·카테고리 등 콘텐츠를 관리합니다",
    items: [
      {path: "/manage/advertisement", label: "광고 관리", icon: "bi-bullseye", allowedRoles: [AdminRole.OPERATOR]},
      {path: "/manage/medal", label: "메달 관리", icon: "bi-award-fill", allowedRoles: [AdminRole.OPERATOR]},
      {path: "/manage/faq", label: "FAQ 관리", icon: "bi-question-circle-fill", allowedRoles: [AdminRole.OPERATOR]},
      {
        path: "/manage/store-marker",
        label: "가게 지도 핀 관리",
        icon: "bi-geo-alt-fill",
        allowedRoles: [AdminRole.OPERATOR]
      },
      {
        path: "/manage/store-category",
        label: "가게 카테고리 관리",
        icon: "bi-grid-3x3-gap",
        allowedRoles: [AdminRole.OPERATOR]
      },
    ]
  },
  {
    title: "프로모션 & 이벤트",
    icon: "bi-gift-fill",
    description: "미션, 포인트 응모·잔액 등 프로모션·이벤트를 관리합니다",
    items: [
      {
        path: "/manage/mission",
        label: "미션 관리",
        icon: "bi-flag-fill",
        allowedRoles: [AdminRole.OPERATOR]
      },
      {
        path: "/manage/raffle",
        label: "응모 관리",
        icon: "bi-ticket-perforated-fill",
        allowedRoles: [AdminRole.OPERATOR, AdminRole.VIEWER]
      },
      {
        path: "/manage/point-balance",
        label: "포인트 잔액 조회",
        icon: "bi-coin",
        allowedRoles: [AdminRole.OPERATOR, AdminRole.VIEWER]
      },
    ],
  },
  {
    title: "커뮤니티 관리",
    icon: "bi-chat-dots-fill",
    description: "투표 등 커뮤니티 기능을 관리합니다",
    items: [
      {
        path: "/manage/poll",
        label: "투표 관리",
        icon: "bi-bar-chart-fill",
        allowedRoles: [AdminRole.OPERATOR, AdminRole.VIEWER]
      },
    ],
  },
  {
    title: "운영 툴",
    icon: "bi-tools",
    description: "푸시, 정책, 캐시 등 운영 도구를 사용합니다",
    items: [
      {path: "/manage/push-message", label: "푸시 발송", icon: "bi-send-fill", allowedRoles: [AdminRole.OPERATOR]},
      {
        path: "/manage/screen-section-layout",
        label: "UI 구성 관리",
        icon: "bi-layout-text-window",
        allowedRoles: [AdminRole.OPERATOR]
      },
      {path: "/manage/policy", label: "정책 설정", icon: "bi-shield-fill-check", allowedRoles: [AdminRole.OPERATOR]},
      {
        path: "/manage/push-ab-test",
        label: "A/B 테스트 대상 관리",
        icon: "bi-shuffle",
      },
      {path: "/manage/prompt", label: "AI 프롬프트 관리", icon: "bi-robot"},
      {path: "/manage/tool/cache", label: "캐시 툴", icon: "bi-brush-fill"},
      {
        path: "/manage/tool/upload",
        label: "이미지 업로드 툴",
        icon: "bi-image-fill",
        allowedRoles: [AdminRole.OPERATOR, AdminRole.VIEWER]
      },
    ],
  },
  {
    title: "PoC",
    icon: "bi-stars",
    description: "출시 전 기능을 테스트합니다",
    items: [
      {
        path: "/manage/proto/ai-menu-image-extract",
        label: "AI 메뉴 이미지 추출",
        icon: "bi-stars",
        allowedRoles: [AdminRole.OPERATOR]
      },
    ],
  },
  {
    title: "시스템 설정",
    icon: "bi-gear-fill",
    description: "관리자 계정 및 시스템 설정을 관리합니다",
    items: [
      {path: "/manage/admin", label: "관리자 관리", icon: "bi-people-fill"},
    ],
  },
  {
    title: "기타",
    icon: "bi-link-45deg",
    description: "서비스 통계, 외부 링크, 유저 랜덤 닉네임을 관리합니다",
    items: [
      {path: "/manage/tool/random-name", label: "유저 랜덤 닉네임 관리", icon: "bi-person-badge"},
      {
        path: "/info/statistics",
        label: "통계",
        icon: "bi-graph-up",
        allowedRoles: [AdminRole.OPERATOR, AdminRole.VIEWER]
      },
      {
        path: "/info/etc-link",
        label: "기타 링크",
        icon: "bi-link-45deg",
        allowedRoles: [AdminRole.OPERATOR, AdminRole.VIEWER]
      },
    ],
  },
];
