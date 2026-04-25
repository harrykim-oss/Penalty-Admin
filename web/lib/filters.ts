import type { Tutor } from "./types";

// 학교 분류 — 사용자 정의 규칙.
//   SKY:  서울대 / 연세대 / 고려대 본교 (university 이름에 '원주', '세종', '미래' 들어가면 분교라 제외)
//   교대:  university 이름에 '교육' 포함 (서울교대, 경인교대 등)
//   사범대: university 이름엔 '교육' 없고 major 이름에 '교육' 포함, 단 '체육' 제외
export type SchoolGroup = "SKY" | "교대" | "사범대" | "기타";

const SKY_KEYWORDS = ["서울대", "연세대", "고려대"];
const SKY_BRANCH_EXCLUDE = ["원주", "세종", "미래"];

export function classifySchool(t: Pick<Tutor, "university" | "major">): SchoolGroup {
  const uni = (t.university ?? "").trim();
  const major = (t.major ?? "").trim();

  if (uni && SKY_KEYWORDS.some((k) => uni.includes(k))) {
    if (!SKY_BRANCH_EXCLUDE.some((b) => uni.includes(b))) return "SKY";
  }
  if (uni.includes("교육")) return "교대";
  if (!uni.includes("교육") && major.includes("교육") && !major.includes("체육")) {
    return "사범대";
  }
  return "기타";
}

export const SCHOOL_GROUPS: SchoolGroup[] = ["SKY", "교대", "사범대", "기타"];
