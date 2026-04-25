import { familyRepository, type FamilyRepository } from "@/db/repositories/family-repository";
import { goalRepository, type GoalRepository } from "@/db/repositories/goal-repository";
import { memberRepository, type MemberRepository } from "@/db/repositories/member-repository";
import type { BootstrapFamilyPayload } from "@/types/inputs";

export interface OnboardingService {
  bootstrapFamily(payload: BootstrapFamilyPayload): Promise<{ familyId: string }>;
  hasCompletedOnboarding(): Promise<boolean>;
}

export class LocalOnboardingService implements OnboardingService {
  constructor(
    private readonly families: FamilyRepository,
    private readonly members: MemberRepository,
    private readonly goals: GoalRepository,
  ) {}

  async bootstrapFamily(payload: BootstrapFamilyPayload): Promise<{ familyId: string }> {
    const family = await this.families.createFamily(payload.family);

    const createdMembers = await Promise.all(
      payload.members.map((member) =>
        this.members.create({
          ...member,
          familyId: family.id,
        }),
      ),
    );

    const memberIdByName = new Map(createdMembers.map((member) => [member.name, member.id]));

    await Promise.all(
      payload.goals.map((goal) =>
        this.goals.create({
          ...goal,
          familyId: family.id,
          targetMemberIds: (goal.targetMemberIds ?? []).map(
            (memberNameOrId) => memberIdByName.get(memberNameOrId) ?? memberNameOrId,
          ),
          ownerMemberId:
            goal.ownerMemberId && memberIdByName.has(goal.ownerMemberId)
              ? memberIdByName.get(goal.ownerMemberId) ?? null
              : goal.ownerMemberId ?? null,
        }),
      ),
    );

    return { familyId: family.id };
  }

  async hasCompletedOnboarding(): Promise<boolean> {
    const family = await this.families.getCurrentFamily();
    return Boolean(family);
  }
}

export const onboardingService = new LocalOnboardingService(
  familyRepository,
  memberRepository,
  goalRepository,
);
