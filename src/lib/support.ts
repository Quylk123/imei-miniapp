import { followOA, getUserInfo, openChat } from "zmp-sdk/apis";

import { withTimeout } from "@/lib/async";
import { isDevPreviewEnabled } from "@/lib/dev-preview";

export const SUPPORT_OA_ID = "3321539507154088075";
export const HOTLINE_NUMBER = "0888527999";
export const HOTLINE_HOURS = "8h–22h hàng ngày";

/**
 * Ghi nhớ trong phiên hiện tại khi user vừa bấm Quan tâm OA thành công
 * (vì Zalo đôi khi đồng bộ lại `userInfo.followedOA` chậm vài giây).
 */
let oaFollowedInSession = false;

export interface FollowOAResult {
  followed: boolean;
  declined?: boolean;
  message?: string;
}

export interface RequestFollowOAOptions {
  declinedMessage?: string;
}

const DEFAULT_FOLLOW_OA_DECLINED_MESSAGE =
  "Bạn cần quan tâm Zalo OA Viễn Thông 88 để mở khóa video hướng dẫn.";

export async function checkFollowedOA(): Promise<boolean> {
  if (oaFollowedInSession) return true;
  try {
    const res = await withTimeout(
      getUserInfo({ autoRequestPermission: false }),
      8000,
    );
    const followed = Boolean(res?.userInfo?.followedOA);
    if (followed) oaFollowedInSession = true;
    return followed;
  } catch (err) {
    console.warn("[support] checkFollowedOA failed:", err);
    return false;
  }
}

export async function requestFollowOA(
  options?: RequestFollowOAOptions,
): Promise<FollowOAResult> {
  if (import.meta.env.DEV && isDevPreviewEnabled()) {
    oaFollowedInSession = true;
    return { followed: true };
  }
  try {
    await followOA({ id: SUPPORT_OA_ID });
    oaFollowedInSession = true;
    return { followed: true };
  } catch (err: any) {
    const code = err?.code;
    if (code === -201) {
      return {
        followed: false,
        declined: true,
        message:
          options?.declinedMessage ?? DEFAULT_FOLLOW_OA_DECLINED_MESSAGE,
      };
    }
    console.warn("[support] followOA failed:", err);
    return {
      followed: false,
      message: "Chưa thể xác nhận quan tâm OA. Vui lòng thử lại.",
    };
  }
}

export async function openSupportChat(message?: unknown) {
  const text = typeof message === "string" ? message.trim() : "";
  try {
    await openChat({
      type: "oa",
      id: SUPPORT_OA_ID,
      ...(text ? { message: text } : {}),
    });
  } catch (err) {
    console.warn("[support] openChat failed:", err);
  }
}

/** Mở dialer điện thoại để gọi hotline. */
export function dialHotline() {
  window.location.href = `tel:${HOTLINE_NUMBER.replace(/\s/g, "")}`;
}
