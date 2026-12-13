import { LuAward, LuBadgeCheck, LuBookOpen, LuBriefcase, LuBug, LuCrown, LuFlame, LuGlobe, LuGraduationCap, LuHandshake, LuMedal, LuShield, LuSprout, LuStar, LuTarget, LuTrophy, LuZap } from 'react-icons/lu';

export const BADGES = {
  first_steps: { name: 'First Steps', icon: LuSprout }, streak_3: { name: 'On a Roll', icon: LuFlame }, streak_7: { name: 'Week Warrior', icon: LuZap },
  streak_30: { name: 'Unstoppable', icon: LuTrophy }, xp_100: { name: 'Rising Star', icon: LuStar }, xp_500: { name: 'Code Knight', icon: LuShield },
  xp_1000: { name: 'Code Master', icon: LuCrown }, perfect: { name: 'Perfectionist', icon: LuBadgeCheck }, polyglot: { name: 'Polyglot', icon: LuGlobe },
  chapter_master: { name: 'Chapter Master', icon: LuBookOpen }, course_complete: { name: 'Graduate', icon: LuGraduationCap }, challenger: { name: 'Challenger', icon: LuTarget },
  pair_partner: { name: 'Pair Partner', icon: LuHandshake }, interview_ready: { name: 'Interview Ready', icon: LuBriefcase }, debugger: { name: 'Bug Hunter', icon: LuBug },
};
export const FallbackBadgeIcon = LuMedal;
export const CertIcon = LuAward;
